import base64
import json
import logging
import os
import re
from datetime import datetime, timedelta

import requests
from django.db import transaction
from django.http import HttpResponseBadRequest, JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from dotenv import load_dotenv
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Booking, Payment

load_dotenv()
logger = logging.getLogger(__name__)

CONSUMER_KEY = os.getenv("CONSUMER_KEY")
CONSUMER_SECRET = os.getenv("CONSUMER_SECRET")
MPESA_SHORTCODE = os.getenv("MPESA_SHORTCODE")
MPESA_PASSKEY = os.getenv("MPESA_PASSKEY")
CALLBACK_URL = os.getenv("CALLBACK_URL")
MPESA_BASE_URL = os.getenv("MPESA_BASE_URL", "https://sandbox.safaricom.co.ke")

REQUEST_TIMEOUT = 15  # seconds, so a slow Daraja never hangs a worker
RETRY_COOLDOWN = timedelta(minutes=2)
S = Payment.StatusChoices


# --------------------------------------------------------------------------
# Daraja helpers
# --------------------------------------------------------------------------
def _check_config():
    missing = [
        name
        for name, value in {
            "CONSUMER_KEY": CONSUMER_KEY,
            "CONSUMER_SECRET": CONSUMER_SECRET,
            "MPESA_SHORTCODE": MPESA_SHORTCODE,
            "MPESA_PASSKEY": MPESA_PASSKEY,
            "CALLBACK_URL": CALLBACK_URL,
        }.items()
        if not value
    ]
    if missing:
        raise RuntimeError(f"Missing M-Pesa env variables: {', '.join(missing)}")


def format_phone_number(phone):
    phone = str(phone).replace("+", "").replace(" ", "")
    if re.fullmatch(r"254[17]\d{8}", phone):
        return phone
    if re.fullmatch(r"0[17]\d{8}", phone):
        return "254" + phone[1:]
    raise ValueError("Enter a valid Safaricom number, e.g. 0712345678")


def generate_access_token():
    credentials = base64.b64encode(f"{CONSUMER_KEY}:{CONSUMER_SECRET}".encode()).decode()
    try:
        response = requests.get(
            f"{MPESA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials",
            headers={"Authorization": f"Basic {credentials}"},
            timeout=REQUEST_TIMEOUT,
        ).json()
    except (requests.RequestException, ValueError) as e:
        raise Exception(f"Failed to connect to M-Pesa: {e}")

    if "access_token" not in response:
        raise Exception("Access token missing in response.")
    return response["access_token"]


def _password_and_timestamp():
    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
    password = base64.b64encode(
        (MPESA_SHORTCODE + MPESA_PASSKEY + timestamp).encode()
    ).decode()
    return password, timestamp


def initiate_stk_push(phone, amount, reference):
    try:
        _check_config()
        token = generate_access_token()
        password, timestamp = _password_and_timestamp()

        body = {
            "BusinessShortCode": MPESA_SHORTCODE,
            "Password": password,
            "Timestamp": timestamp,
            "TransactionType": "CustomerPayBillOnline",
            "Amount": amount,
            "PartyA": phone,
            "PartyB": MPESA_SHORTCODE,
            "PhoneNumber": phone,
            "CallBackURL": CALLBACK_URL,
            "AccountReference": reference,
            "TransactionDesc": "Room booking payment",
        }
        return requests.post(
            f"{MPESA_BASE_URL}/mpesa/stkpush/v1/processrequest",
            json=body,
            headers={"Authorization": f"Bearer {token}"},
            timeout=REQUEST_TIMEOUT,
        ).json()
    except Exception as e:
        logger.exception("Failed to initiate STK Push")
        return {"ResponseCode": "1", "errorMessage": str(e)}



def query_stk_push(checkout_request_id):
    try:
        _check_config()
        token = generate_access_token()
        password, timestamp = _password_and_timestamp()

        body = {
            "BusinessShortCode": MPESA_SHORTCODE,
            "Password": password,
            "Timestamp": timestamp,
            "CheckoutRequestID": checkout_request_id,
        }
        return requests.post(
            f"{MPESA_BASE_URL}/mpesa/stkpushquery/v1/query",
            json=body,
            headers={"Authorization": f"Bearer {token}"},
            timeout=REQUEST_TIMEOUT,
        ).json()
    except Exception as e:
        logger.exception("Error querying STK status")
        return {"error": str(e)}


# --------------------------------------------------------------------------
# Shared logic
# --------------------------------------------------------------------------
def finalize_payment(checkout_request_id, result_code, items=None):
    """Move a pending payment to its final state. Safe to call repeatedly."""
    items = items or {}
    with transaction.atomic():
        payment = (
            Payment.objects.select_for_update(of=("self",))  # lock only the payment row
            .select_related("booking")
            .filter(checkout_request_id=checkout_request_id)
            .first()
        )
        if payment is None:
            return None

        # Already finalized: just backfill the receipt if the callback arrives late
        if payment.status != S.PENDING:
            receipt = items.get("MpesaReceiptNumber")
            if receipt and not payment.mpesa_receipt_number:
                payment.mpesa_receipt_number = receipt
                payment.save(update_fields=["mpesa_receipt_number", "updated_at"])
            return payment

        new_booking_status = None

        if result_code == 0:
            paid = items.get("Amount")
            if paid is not None and int(paid) != int(payment.amount):
                logger.error(
                    "Amount mismatch for %s: paid %s, expected %s",
                    checkout_request_id, paid, payment.amount,
                )
                return payment  # leave pending for manual review

            payment.mpesa_receipt_number = items.get("MpesaReceiptNumber")
            payment.status = S.COMPLETED
            new_booking_status = Booking.PaymentStatus.PAID
        elif result_code == 1032:  # customer cancelled the prompt
            payment.status = S.CANCELED
        else:
            payment.status = S.FAILED

        payment.save()

        # Only a successful payment changes the booking, so retries stay possible
        if payment.booking and new_booking_status:
            payment.booking.payment_status = new_booking_status
            payment.booking.save(update_fields=["payment_status"])
        return payment


def _payment_status_response(checkout_request_id, user):
    payment = (
        Payment.objects.filter(
            checkout_request_id=checkout_request_id, booking__user=user
        )
        .values("status")
        .first()
    )
    if payment is None:
        return Response({"error": "Payment not found"}, status=404)
    return Response(payment)


# --------------------------------------------------------------------------
# Endpoints
# --------------------------------------------------------------------------
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def stk_push_view(request):
    """POST {booking_id, phone} -> triggers the M-Pesa prompt on the phone."""
    try:
        booking = Booking.objects.get(id=request.data["booking_id"], user=request.user)
        phone = format_phone_number(request.data["phone"])
    except (KeyError, TypeError):
        return Response({"error": "booking_id and phone are required"}, status=400)
    except (Booking.DoesNotExist, ValueError) as e:
        if isinstance(e, Booking.DoesNotExist):
            return Response({"error": "Booking not found"}, status=404)
        return Response({"error": str(e)}, status=400)

    if booking.payment_status == Booking.PaymentStatus.PAID:
        return Response({"error": "Booking already paid"}, status=409)

    recent = timezone.now() - RETRY_COOLDOWN
    if booking.payments.filter(status=S.PENDING, created_at__gte=recent).exists():
        return Response(
            {"error": "A prompt was just sent. Check your phone."}, status=409
        )

    amount = int(booking.total_price)  # server-side amount, never from the client

    response = initiate_stk_push(phone, amount, f"BOOKING{booking.id}")
    if response.get("ResponseCode") != "0":
        message = response.get("errorMessage") or response.get(
            "ResponseDescription", "STK push failed"
        )
        return Response({"error": message}, status=502)

    Payment.objects.create(
        booking=booking,
        phone_number=phone,
        amount=amount,
        checkout_request_id=response["CheckoutRequestID"],
        merchant_request_id=response.get("MerchantRequestID"),
        status=S.PENDING,
    )
    return Response({"checkout_request_id": response["CheckoutRequestID"]})



@csrf_exempt  # To allow POST requests from external sources like M-Pesa
def payment_callback(request):
    if request.method != "POST":
        return HttpResponseBadRequest("Only POST requests are allowed")

    try:
        callback_data = json.loads(request.body)  # Parse the request body
        result_code = callback_data["Body"]["stkCallback"]["ResultCode"]

        if result_code == 0:
            # Successful transaction
            checkout_id = callback_data["Body"]["stkCallback"]["CheckoutRequestID"]
            metadata = callback_data["Body"]["stkCallback"]["CallbackMetadata"]["Item"]

            amount = next(item["Value"] for item in metadata if item["Name"] == "Amount")
            mpesa_code = next(item["Value"] for item in metadata if item["Name"] == "MpesaReceiptNumber")
            phone = next(item["Value"] for item in metadata if item["Name"] == "PhoneNumber")

            # Save transaction to the database
            Transaction.objects.create(
                amount=amount, 
                checkout_id=checkout_id, 
                mpesa_code=mpesa_code, 
                phone_number=phone, 
                status="Success"
            )
            return JsonResponse({"ResultCode": 0, "ResultDesc": "Payment successful"})

        # Payment failed
        return JsonResponse({"ResultCode": result_code, "ResultDesc": "Payment failed"})

    except (json.JSONDecodeError, KeyError) as e:
        return HttpResponseBadRequest(f"Invalid request data: {str(e)}")
    
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def stk_status_view(request):
    """POST {checkout_request_id} -> asks Daraja directly (fallback if callback is lost)."""
    checkout_id = request.data.get("checkout_request_id")
    if not checkout_id:
        return Response({"error": "checkout_request_id is required"}, status=400)

    owns_payment = Payment.objects.filter(
        checkout_request_id=checkout_id, booking__user=request.user
    ).exists()
    if not owns_payment:
        return Response({"error": "Payment not found"}, status=404)

    result = query_stk_push(checkout_id)
    if "ResultCode" in result:  # absent while Daraja is still processing
        finalize_payment(checkout_id, int(result["ResultCode"]))

    return _payment_status_response(checkout_id, request.user)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def payment_status(request, checkout_id):
    """GET -> frontend polls this; reads only from your database."""
    return _payment_status_response(checkout_id, request.user)