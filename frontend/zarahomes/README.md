# Zara Homes frontend

React + Vite frontend for the Zara Homes Django booking platform.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_URL` in `.env` to the base URL of the Django backend (for example `https://your-backend.onrender.com`). Do not add Daraja credentials or other backend secrets to this file.

## Connected API

The frontend uses the Django endpoints for room listings, room details, registration, email login, the signed-in customer's profile, booking creation/history, M-Pesa STK push and payment-status checks. The browser sends the DRF token using `Authorization: Token <token>`.

## Notes

- Properties shown in the catalogue and featured section are loaded from Django, not the old sample property array.
- Bookings and history are loaded from the authenticated booking endpoint.
- M-Pesa status is displayed as pending until the backend confirms completion.
- Frontend route guards improve the user experience but are not a replacement for Django permissions.
- Password-reset email delivery requires a backend endpoint and is not represented as completed in this frontend.
