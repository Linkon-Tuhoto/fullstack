import base64
import json
import logging
import os
import re
from datetime import datetime

import requests
from django.db import transaction
from django.http import HttpResponseBadRequest, JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST
from dotenv import load_dotenv

from Room_booking.models import Booking  # adjust app/model name to yours
from .models import Payment

load_dotenv()
logger = logging.getLogger(__name__)

CONSUMER_KEY = os.getenv("CONSUMER_KEY")
CONSUMER_SECRET = os.getenv("CONSUMER_SECRET")
MPESA_SHORTCODE = os.getenv("MPESA_SHORTCODE")
MPESA_PASSKEY = os.getenv("MPESA_PASSKEY")
CALLBACK_URL = os.getenv("CALLBACK_URL")
MPESA_BASE_URL = os.getenv("MPESA_BASE_URL")  # sandbox: https://sandbox.safaricom.co.ke

REQUEST_TIMEOUT = 15  # seconds, so a slow Daraja never hangs a worker
S = Payment.StatusChoices


# --------------------------------------------------------------------------
# Daraja helpers
# --------------------------------------------------------------------------
def format_phone_number(phone):
    phone = str(phone).replace("+", "").replace(" ", "")
    if re.match(r"^254\d{9}$", phone):
        return phone
    if phone.startswith("0") and len(phone) == 10:
        return "254" + phone[1:]
    raise ValueError("Invalid phone number format")


def generate_access_token():
    credentials = base64.b64encode(f"{CONSUMER_KEY}:{CONSUMER_SECRET}".encode()).decode()
    try:
        response = requests.get(
            f"{MPESA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials",
            headers={"Authorization": f"Basic {credentials}"},
            timeout=REQUEST_TIMEOUT,
        ).json()
    except requests.RequestException as e:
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


def initiate_stk_push(phone, amount):
    try:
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
            "AccountReference": "RoomBooking",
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
def _error(message, status=400):
    return JsonResponse({"error": message}, status=status)


def finalize_payment(checkout_request_id, result_code, items=None):
    """Move a pending payment to its final state. Safe to call repeatedly."""
    with transaction.atomic():
        payment = (
            Payment.objects.select_for_update()
            .select_related("booking")
            .filter(checkout_request_id=checkout_request_id)
            .first()
        )
        if payment is None or payment.status != S.PENDING:
            return payment  # unknown or already finalized: do nothing

        if result_code == 0:
            items = items or {}
            payment.mpesa_receipt_number = items.get("MpesaReceiptNumber")
            payment.status = S.COMPLETED
            booking_status = "paid"
        elif result_code == 1032:  # customer cancelled the prompt
            payment.status = S.CANCELED
            booking_status = "failed"
        else:
            payment.status = S.FAILED
            booking_status = "failed"

        payment.save()
        if payment.booking:
            payment.booking.payment_status = booking_status  # adjust to your choices
            payment.booking.save(update_fields=["payment_status"])
        return payment


def _payment_status_response(checkout_request_id):
    payment = (
        Payment.objects.filter(checkout_request_id=checkout_request_id)
        .values("status")
        .first()
    )
    if payment is None:
        return _error("Payment not found", 404)
    return JsonResponse(payment)


# --------------------------------------------------------------------------
# Endpoints
# --------------------------------------------------------------------------
@csrf_exempt
@require_POST
def stk_push_view(request):
    """POST {booking_id, phone} -> triggers the M-Pesa prompt on the phone."""
    try:
        data = json.loads(request.body)
        booking = Booking.objects.get(id=data["booking_id"])
        phone = format_phone_number(data["phone"])
    except (json.JSONDecodeError, KeyError):
        return _error("booking_id and phone are required")
    except Booking.DoesNotExist:
        return _error("Booking not found", 404)
    except ValueError as e:
        return _error(str(e))

    amount = int(booking.total_price)  # server-side amount; adjust field name

    response = initiate_stk_push(phone, amount)
    if response.get("ResponseCode") != "0":
        message = response.get("errorMessage") or response.get(
            "ResponseDescription", "STK push failed"
        )
        return _error(message, 502)

    Payment.objects.create(
        booking=booking,
        phone_number=phone,
        amount=amount,
        checkout_request_id=response["CheckoutRequestID"],
        merchant_request_id=response.get("MerchantRequestID"),
        status=S.PENDING,
    )
    return JsonResponse({"checkout_request_id": response["CheckoutRequestID"]})


@csrf_exempt
def payment_callback(request):
    """Webhook called by Safaricom with the final result."""
    if request.method != "POST":
        return HttpResponseBadRequest("Only POST requests are allowed")

    logger.info("MPESA CALLBACK: %s", request.body)

    try:
        cb = json.loads(request.body)["Body"]["stkCallback"]
        checkout_id = cb["CheckoutRequestID"]
        result_code = int(cb["ResultCode"])
        items = {
            i["Name"]: i.get("Value")
            for i in cb.get("CallbackMetadata", {}).get("Item", [])
        }
    except (json.JSONDecodeError, KeyError, ValueError, TypeError) as e:
        return HttpResponseBadRequest(f"Invalid request data: {e}")

    finalize_payment(checkout_id, result_code, items)
    return JsonResponse({"ResultCode": 0, "ResultDesc": "Accepted"})


@csrf_exempt
@require_POST
def stk_status_view(request):
    """POST {checkout_request_id} -> asks Daraja directly (fallback if callback is lost)."""
    try:
        checkout_id = json.loads(request.body)["checkout_request_id"]
    except (json.JSONDecodeError, KeyError):
        return _error("checkout_request_id is required")

    result = query_stk_push(checkout_id)
    if "ResultCode" in result:  # absent while Daraja is still processing
        finalize_payment(checkout_id, int(result["ResultCode"]))

    return _payment_status_response(checkout_id)


@require_GET
def payment_status(request, checkout_id):
    """GET -> frontend polls this; reads only from your database."""
    return _payment_status_response(checkout_id)
