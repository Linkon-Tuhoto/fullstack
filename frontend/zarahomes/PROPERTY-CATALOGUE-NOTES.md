# Zara Homes launch property catalogue

The first 20 launch listings are intentionally hardcoded in `src/data.js`. The homepage featured section and `/properties` page both read from this catalogue. Each listing has a numeric ID, KES nightly rate, occupancy details, description and a gallery of 4–6 images.

## Editing prices and listing details

Before launch, edit the relevant property's `price` value in `src/data.js`. Prices are in KES per night. Replace sample names, locations, descriptions and Unsplash image URLs with verified property information and approved photographs before publishing.

## Backend booking integration requirement

The frontend submits the selected catalogue property's numeric `id` as the Django `room` foreign key. Therefore the backend database must contain matching `Room` records with IDs 1–20, and their `pricePerNight`, `currency`, `maxOccupancy`, `type`, `name` and `description` values must match the frontend catalogue. The backend must calculate and verify the booking total from its own Room record; it must never trust a price sent by the browser.

The frontend does not currently provide an admin listing editor. Admin-managed room creation can be added later, when the product is ready to move away from the hardcoded launch catalogue.
