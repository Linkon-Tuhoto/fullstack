
from django.urls import path

from . import views

urlpatterns = [
    path(
        "initiate/",
        views.initiate_payment,
        name="initiate_payment"
    ),

    path(
        "callback/",
        views.payment_callback,
        name="payment_callback"
    ),

    path(
        "stk-status/",
        views.stk_status_view,
        name="stk_status"
    ),

    path(
        "status/<str:checkout_id>/",
        views.payment_status,
        name="payment_status"
    ),
]



