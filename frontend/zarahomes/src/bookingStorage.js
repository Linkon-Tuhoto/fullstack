import { properties } from "./data";

const PENDING_KEY = "zara-homes-pending-booking";

function getStorageKey() {
  let user = {};
  try {
    user = JSON.parse(localStorage.getItem("zara-homes-user") || "{}");
  } catch {
    user = {};
  }
  const identity = user.id || user.username || user.email || "guest";
  return `zara-homes-bookings:${String(identity).toLowerCase()}`;
}

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
  } catch {
    return fallback;
  }
}

export function getSavedBookings() {
  return readJson(getStorageKey(), []);
}

export function saveBookingDraft(booking) {
  const bookings = getSavedBookings();
  const updated = { ...booking, updatedAt: new Date().toISOString() };
  const index = bookings.findIndex((item) => item.ref === updated.ref);

  if (index >= 0) bookings[index] = updated;
  else bookings.unshift(updated);

  localStorage.setItem(getStorageKey(), JSON.stringify(bookings));
  return updated;
}

export function savePendingBooking(booking) {
  localStorage.setItem(PENDING_KEY, JSON.stringify(booking));
}

export function getPendingBooking() {
  return readJson(PENDING_KEY, null);
}

export function clearPendingBooking() {
  localStorage.removeItem(PENDING_KEY);
}

export function completePendingBooking() {
  const pending = getPendingBooking();
  if (!pending) return null;

  const property = properties.find((item) => item.id === Number(pending.propertyId));
  if (!property) return null;

  const nights = Math.max(
    1,
    Math.round((new Date(`${pending.checkOut}T00:00:00`) - new Date(`${pending.checkIn}T00:00:00`)) / 86400000)
  );

  const booking = saveBookingDraft({
    ref: `ZH-${Date.now()}`,
    propertyId: property.id,
    property: property.name,
    location: property.location,
    image: property.image,
    checkIn: pending.checkIn,
    checkOut: pending.checkOut,
    guests: Number(pending.guests || 1),
    nights,
    amount: property.price * nights,
    status: "Request saved",
    paymentStatus: "Not started",
    createdAt: new Date().toISOString(),
  });

  clearPendingBooking();
  return booking;
}

export function updateSavedBooking(ref, changes) {
  const bookings = getSavedBookings();
  const existing = bookings.find((item) => item.ref === ref);
  if (!existing) return null;

  const property = properties.find((item) => item.id === Number(changes.propertyId ?? existing.propertyId));
  if (!property) return null;

  const checkIn = changes.checkIn ?? existing.checkIn;
  const checkOut = changes.checkOut ?? existing.checkOut;
  const nights = Math.max(
    1,
    Math.round((new Date(`${checkOut}T00:00:00`) - new Date(`${checkIn}T00:00:00`)) / 86400000)
  );

  return saveBookingDraft({
    ...existing,
    ...changes,
    propertyId: property.id,
    property: property.name,
    location: property.location,
    image: property.image,
    checkIn,
    checkOut,
    nights,
    amount: property.price * nights,
  });
}
