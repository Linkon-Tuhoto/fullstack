import { api } from "./api";
import { properties } from "./data";

function saveSession(data) {
  if (data.token) localStorage.setItem("access", data.token);
  if (data.user) localStorage.setItem("zara-homes-user", JSON.stringify(data.user));
  return data;
}

export async function login(email, password) {
  const { data } = await api.post("/login/", { username: email.trim().toLowerCase(), password });
  return saveSession(data);
}

export async function register({ email, password, full_name }) {
  const normalizedEmail = email.trim().toLowerCase();
  const { data } = await api.post("/register/", {
    username: normalizedEmail,
    email: normalizedEmail,
    password,
    full_name: full_name.trim(),
  });
  return saveSession(data);
}

export function logout() {
  localStorage.removeItem("access");
  localStorage.removeItem("zara-homes-user");
}

export function getCurrentUser() {
  try { return JSON.parse(localStorage.getItem("zara-homes-user") || "null"); }
  catch { return null; }
}

function absoluteImage(value) {
  if (!value) return "";
  return typeof value === "string" ? value : value.image || value.url || "";
}

export function normalizeRoom(room) {
  const images = (room.images || []).map((item) => absoluteImage(item.image || item)).filter(Boolean);
  const currency = room.currency === "KSH" ? "KES" : room.currency;
  return {
    ...room,
    name: room.name || room.type || `Stay ${room.id}`,
    location: room.location || room.address || "Kenya",
    price: Number(room.pricePerNight || 0),
    currency,
    guests: Number(room.maxOccupancy || 1),
    image: images[0] || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
    images,
    tag: room.type || "Available stay",
  };
}

// Property listings are intentionally hardcoded for the launch phase.
// Booking and payment actions still go to Django; the backend must contain
// matching Room records with these IDs (1-20).
export async function getProperties() {
  return properties.map((property) => ({ ...property, images: [...property.images], image: property.images[0] }));
}

export async function getProperty(id) {
  const property = properties.find((item) => String(item.id) === String(id));
  if (!property) {
    throw new Error("Property not found in the launch catalogue.");
  }
  return { ...property, images: [...property.images], image: property.images[0] };
}

export async function getBookings() {
  const { data } = await api.get("/bookings/");
  return Array.isArray(data) ? data : data.results || [];
}

export async function createBooking({ room, check_in, check_out }) {
  const { data } = await api.post("/bookings/", { room, check_in, check_out });
  return data;
}

export async function initiatePayment(booking_id, phone) {
  const { data } = await api.post("/api/payments/stk-push/", { booking_id, phone });
  return data;
}

export async function getPaymentStatus(checkoutId) {
  const { data } = await api.get(`/api/payments/status/${encodeURIComponent(checkoutId)}/`);
  return data;
}

export async function refreshPaymentStatus(checkoutId) {
  const { data } = await api.post("/api/payments/stk-status/", { checkout_request_id: checkoutId });
  return data;
}

export async function updateProfile(profile) {
  const { data } = await api.patch("/me/", profile);
  const current = getCurrentUser() || {};
  localStorage.setItem("zara-homes-user", JSON.stringify({ ...current, ...data, username: data.email }));
  return data;
}
