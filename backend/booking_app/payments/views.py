
import os
import re
import json
import base64
import logging
import requests

from datetime import datetime
from decimal import Decimal, InvalidOperation

from dotenv import load_dotenv

from django.conf import settings
from django.db import transaction
from django.http import JsonResponse, HttpResponseBadRequest
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST
from django.utils import timezone

from .models import Payment


load_dotenv()

logger = logging.getLogger(__name__)


# =====================================================
# M-PESA CONFIGURATION
# =====================================================

CONSUMER_KEY = os.getenv("CONSUMER_KEY")
CONSUMER_SECRET = os.getenv("CONSUMER_SECRET")

MPESA_SHORTCODE = os.getenv("MPESA_SHORTCODE")
MPESA_PASSKEY = os.getenv("MPESA_PASSKEY")

SHORTCODE = os.getenv("SHORTCODE")

CALLBACK_URL = os.getenv("CALLBACK_URL")

MPESA_BASE_URL = os.getenv(
    "MPESA_BASE_URL",
    "https://sandbox.safaricom.co.ke"
).rstrip("/")


# =====================================================
# COMMON RESPONSE HELPER
# =====================================================

def error_response(message, status=400):
    return JsonResponse(
        {
            "success": False,
            "message": message
        },
        status=status
    )


# =====================================================
# PHONE NUMBER FORMATTING
# =====================================================

def format_phone_number(phone):
    """
    Convert Kenyan phone numbers into 254XXXXXXXXX format.
    """

    if not phone:
        raise ValueError("Phone number is required")

    phone = re.sub(r"[\s\-()]", "", str(phone))

    if phone.startswith("+"):
        phone = phone[1:]

    if re.fullmatch(r"254\d{9}", phone):
        return phone

    if re.fullmatch(r"0\d{9}", phone):
        return "254" + phone[1:]

    if re.fullmatch(r"7\d{8}", phone):
        return "254" + phone

    if re.fullmatch(r"1\d{8}", phone):
        return "254" + phone

    raise ValueError("Invalid Kenyan phone number")


# =====================================================
# VALIDATE M-PESA CONFIGURATION
# =====================================================

def validate_mpesa_config():

    required_values = {
        "CONSUMER_KEY": CONSUMER_KEY,
        "CONSUMER_SECRET": CONSUMER_SECRET,
        "MPESA_SHORTCODE": MPESA_SHORTCODE,
        "MPESA_PASSKEY": MPESA_PASSKEY,
        "CALLBACK_URL": CALLBACK_URL,
        "MPESA_BASE_URL": MPESA_BASE_URL,
    }

    missing = [
        name for name, value in required_values.items()
        if not value
    ]

    if missing:
        raise ValueError(
            "Missing M-Pesa configuration: " + ", ".join(missing)
        )


# =====================================================
# GENERATE DARAJA ACCESS TOKEN
# =====================================================

def generate_access_token():

    validate_mpesa_config()

    credentials = f"{CONSUMER_KEY}:{CONSUMER_SECRET}"

    encoded_credentials = base64.b64encode(
        credentials.encode("utf-8")
    ).decode("utf-8")

    headers = {
        "Authorization": f"Basic {encoded_credentials}",
        "Content-Type": "application/json",
    }

    url = (
        f"{MPESA_BASE_URL}"
        "/oauth/v1/generate?grant_type=client_credentials"
    )

    try:
        response = requests.get(
            url,
            headers=headers,
            timeout=30
        )

        response.raise_for_status()

        data = response.json()

        access_token = data.get("access_token")

        if not access_token:
            raise ValueError("Access token missing from Daraja response")

        return access_token

    except requests.RequestException:
        logger.exception("M-Pesa access token request failed")
        raise


# =====================================================
# GENERATE STK PASSWORD
# =====================================================

def generate_stk_password():

    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")

    password_string = (
        f"{MPESA_SHORTCODE}"
        f"{MPESA_PASSKEY}"
        f"{timestamp}"
    )

    password = base64.b64encode(
        password_string.encode("utf-8")
    ).decode("utf-8")

    return timestamp, password


# =====================================================
# INITIATE STK PUSH
# =====================================================

def initiate_stk_push(phone, amount, account_reference="Booking"):

    validate_mpesa_config()

    token = generate_access_token()

    phone = format_phone_number(phone)

    try:
        amount = Decimal(str(amount))

        if not amount.is_finite() or amount <= 0:
            raise ValueError("Amount must be greater than zero")

        amount = int(amount)

        if amount <= 0:
            raise ValueError("Amount must be at least KES 1")

    except (InvalidOperation, TypeError):
        raise ValueError("Invalid payment amount")

    timestamp, password = generate_stk_password()

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }

    request_body = {
        "BusinessShortCode": MPESA_SHORTCODE,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": "CustomerPayBillOnline",
        "Amount": amount,
        "PartyA": phone,
        "PartyB": MPESA_SHORTCODE,
        "PhoneNumber": phone,
        "CallBackURL": CALLBACK_URL,
        "AccountReference": str(account_reference)[:12],
        "TransactionDesc": "Property booking payment",
    }

    url = (
        f"{MPESA_BASE_URL}"
        "/mpesa/stkpush/v1/processrequest"
    )

    try:
        response = requests.post(
            url,
            json=request_body,
            headers=headers,
            timeout=30
        )

        response.raise_for_status()

        data = response.json()

        logger.info(
            "STK Push response received: %s",
            data.get("ResponseCode")
        )

        return data

    except requests.RequestException:
        logger.exception("STK Push request failed")
        raise


# =====================================================
# QUERY STK PUSH STATUS
# =====================================================

def query_stk_push(checkout_request_id):

    if not checkout_request_id:
        raise ValueError("Checkout request ID is required")

    token = generate_access_token()

    timestamp, password = generate_stk_password()

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }

    request_body = {
        "BusinessShortCode": MPESA_SHORTCODE,
        "Password": password,
        "Timestamp": timestamp,
        "CheckoutRequestID": checkout_request_id,
    }

    url = (
        f"{MPESA_BASE_URL}"
        "/mpesa/stkpushquery/v1/query"
    )

    try:
        response = requests.post(
            url,
            json=request_body,
            headers=headers,
            timeout=30
        )

        response.raise_for_status()

        return response.json()

    except requests.RequestException:
        logger.exception("STK status query failed")
        raise


# =====================================================
# CREATE PAYMENT AND INITIATE STK PUSH
# =====================================================

@csrf_exempt
@require_POST
def initiate_payment(request):

    try:
        data = json.loads(request.body)

        phone = data.get("phone_number") or data.get("phone")
        amount = data.get("amount")
        booking_id = data.get("booking_id")

        if not phone or amount is None or not booking_id:
            return error_response(
                "phone_number, amount and booking_id are required"
            )

        # Import here to avoid circular imports.
        from Room_booking.models import Booking

        try:
            booking = Booking.objects.get(id=booking_id)
        except Booking.DoesNotExist:
            return error_response("Booking not found", 404)

        # Validate amount against the booking amount.
        # Change 'total_amount' if your Booking model uses another field.
        booking_amount = Decimal(str(booking.total_amount))
        requested_amount = Decimal(str(amount))

        if requested_amount != booking_amount:
            return error_response(
                "Payment amount does not match booking amount"
            )

        if requested_amount <= 0:
            return error_response("Invalid payment amount")

        # Create a pending payment record before sending STK Push.
        payment = Payment.objects.create(
            booking=booking,
            amount=requested_amount,
            phone_number=format_phone_number(phone),
            status="Pending"
        )

        response = initiate_stk_push(
            phone=phone,
            amount=requested_amount,
            account_reference=f"Booking{booking.id}"
        )

        checkout_id = response.get("CheckoutRequestID")

        if response.get("ResponseCode") == "0" and checkout_id:

            payment.checkout_id = checkout_id
            payment.save(update_fields=["checkout_id"])

            return JsonResponse({
                "success": True,
                "message": response.get(
                    "CustomerMessage",
                    "STK Push sent successfully"
                ),
                "checkout_request_id": checkout_id,
                "merchant_request_id": response.get(
                    "MerchantRequestID"
                ),
                "payment_id": payment.id,
            })

        payment.status = "Failed"
        payment.save(update_fields=["status"])

        return JsonResponse({
            "success": False,
            "message": response.get(
                "ResponseDescription",
                "STK Push request was not accepted"
            ),
            "response": response,
        }, status=400)

    except (json.JSONDecodeError, InvalidOperation, ValueError) as e:
        return error_response(str(e))

    except requests.RequestException:
        logger.exception("Payment initiation failed")
        return error_response(
            "Unable to connect to M-Pesa. Please try again.",
            502
        )

    except Exception:
        logger.exception("Unexpected payment initiation error")
        return error_response(
            "Payment could not be initiated",
            500
        )


# =====================================================
# STK STATUS VIEW
# =====================================================

@csrf_exempt
@require_POST
def stk_status_view(request):

    try:
        data = json.loads(request.body)

        checkout_request_id = data.get("checkout_request_id")

        if not checkout_request_id:
            return error_response(
                "checkout_request_id is required"
            )

        status = query_stk_push(checkout_request_id)

        return JsonResponse({
            "success": True,
            "status": status
        })

    except json.JSONDecodeError:
        return error_response("Invalid JSON body")

    except Exception:
        logger.exception("Unable to query STK status")

        return error_response(
            "Unable to check payment status",
            500
        )


# =====================================================
# M-PESA CALLBACK
# =====================================================

@csrf_exempt
@require_POST
def payment_callback(request):

    try:
        callback_data = json.loads(request.body)

        callback = callback_data["Body"]["stkCallback"]

        checkout_id = callback["CheckoutRequestID"]
        result_code = callback["ResultCode"]

    except (json.JSONDecodeError, KeyError, TypeError):
        logger.exception("Invalid M-Pesa callback received")
        return HttpResponseBadRequest("Invalid callback data")

    logger.info(
        "M-Pesa callback received for checkout ID: %s",
        checkout_id
    )

    with transaction.atomic():

        payment = (
            Payment.objects
            .select_for_update()
            .filter(checkout_id=checkout_id)
            .first()
        )

        if payment is None:

            logger.warning(
                "No payment found for checkout ID: %s",
                checkout_id
            )

            return JsonResponse({
                "ResultCode": 0,
                "ResultDesc": "Accepted"
            })

        # Prevent duplicate successful callbacks.
        if payment.status == "Success":

            return JsonResponse({
                "ResultCode": 0,
                "ResultDesc": "Already processed"
            })

        if result_code == 0:

            metadata = callback.get(
                "CallbackMetadata", {}
            ).get("Item", [])

            items = {
                item["Name"]: item.get("Value")
                for item in metadata
            }

            payment.amount = items.get(
                "Amount",
                payment.amount
            )

            payment.mpesa_code = items.get(
                "MpesaReceiptNumber"
            )

            phone = items.get("PhoneNumber")

            if phone:
                payment.phone_number = str(phone)

            payment.status = "Success"

            payment.booking.payment_status = "paid"
            payment.booking.save(
                update_fields=["payment_status"]
            )

            payment.save()

            logger.info(
                "Payment successful: %s",
                checkout_id
            )

        else:

            payment.status = "Failed"

            payment.booking.payment_status = "failed"
            payment.booking.save(
                update_fields=["payment_status"]
            )

            payment.save()

            logger.warning(
                "Payment failed: %s, ResultCode: %s",
                checkout_id,
                result_code
            )

    return JsonResponse({
        "ResultCode": 0,
        "ResultDesc": "Accepted"
    })


# =====================================================
# CHECK PAYMENT STATUS
# =====================================================

@require_GET
def payment_status(request, checkout_id):

    payment = Payment.objects.filter(
        checkout_id=checkout_id
    ).first()

    if payment is None:
        return error_response(
            "Payment not found",
            404
        )

    return JsonResponse({
        "success": True,
        "checkout_request_id": payment.checkout_id,
        "payment_status": payment.status,
        "amount": str(payment.amount),
        "mpesa_code": payment.mpesa_code,
    })
