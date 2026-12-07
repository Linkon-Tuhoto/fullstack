# Zara Homes booking flow notes

## Frontend behaviour added
- A visitor's selected property, check-in date, check-out date and guest count are saved before redirecting to sign in or register.
- After successful authentication, the pending selection becomes a saved booking request and the visitor is sent to My bookings.
- Booking requests are stored per signed-in user in browser local storage.
- My bookings lets the user edit the selected property, dates and guest count. The displayed total is recalculated from the sample property price.
- Unpaid requests show a Continue payment panel with an M-Pesa phone-number field.

## Backend work still required
This ZIP is frontend-only. The current Django API does not provide a complete booking model/API or a payment initiation endpoint. Therefore:
- Local requests are not confirmed reservations and are not synced across devices.
- Property/date edits are local draft changes until Django validates availability and saves them.
- The payment panel does not initiate an STK Push or charge a customer. The button explicitly reports that the payment endpoint is not connected.
- A future backend integration should provide authenticated booking create/list/update endpoints and an M-Pesa STK Push initiation plus callback/status verification.

Do not treat a local "Request saved" status as a confirmed booking or a successful payment.
