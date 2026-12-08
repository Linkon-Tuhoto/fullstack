
import { useState } from "react";
import { Link, useParams, useNavigate, useLocation } from "react-router-dom";

import {
  ArrowLeft,
  MapPin,
  Users,
  BedDouble,
  Bath,
  Check,
  ShieldCheck,
  Phone,
  Mail,
  Send,
} from "lucide-react";

import { toast } from "sonner";
import { properties } from "../data";
import { CONTACT_PHONE, WHATSAPP_NUMBER } from "../config";

import {
  Heading,
  PropertyCard,
} from "../components/Sections";


const PENDING_BOOKING_KEY = "zara-homes-pending-booking";

function readPendingBooking() {
  try {
    return JSON.parse(localStorage.getItem(PENDING_BOOKING_KEY) || "null");
  } catch {
    return null;
  }
}

export function PropertiesPage() {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("featured");

  let list = properties.filter((p) =>
    (p.name + " " + p.location)
      .toLowerCase()
      .includes(q.toLowerCase())
  );

  if (sort === "low") {
    list.sort((a, b) => a.price - b.price);
  }

  if (sort === "high") {
    list.sort((a, b) => b.price - a.price);
  }

  return (
    <div className="bg-[#f7f9fc] px-5 py-16 dark:bg-[#0d1926]">
      <div className="mx-auto max-w-7xl">

        <Heading
          eyebrow="EXPLORE ZARA HOMES"
          title="Find your kind of getaway"
          copy="Explore houses and lodges for different budgets, with selected stays starting from KES 3,500 per night."
        />

        <div className="mb-8 flex flex-col gap-3 rounded-2xl bg-white p-4 dark:bg-[#14283b] sm:flex-row">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by property or location..."
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-transparent px-4 py-3 text-sm dark:border-slate-700"
          />

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-xl border border-slate-200 bg-transparent px-4 py-3 text-sm dark:border-slate-700"
          >
            <option value="featured">Featured</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </div>
<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <PropertyCard
              key={p.id}
              p={p}
            />
          ))}
        </div>

        {!list.length && (
          <p className="py-20 text-center text-slate-500">
            No stays match that search.
          </p>
        )}

      </div>
    </div>
  );
}


export function PropertyDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeImage, setActiveImage] = useState(0);
  const savedBooking = readPendingBooking();
  const editBookingRef = new URLSearchParams(location.search).get("editBooking");
  const savedRequests = JSON.parse(localStorage.getItem("zara-homes-booking-requests") || "[]");
  const bookingBeingEdited = editBookingRef
    ? savedRequests.find((booking) => booking.ref === editBookingRef)
    : null;
  const initialBooking =
    location.state?.booking ||
    bookingBeingEdited ||
    (savedBooking?.propertyId === Number(id) ? savedBooking : null);

  const [checkIn, setCheckIn] = useState(initialBooking?.checkIn || "");
  const [checkOut, setCheckOut] = useState(initialBooking?.checkOut || "");
  const [guests, setGuests] = useState(initialBooking?.guests || 1);

  const p = properties.find((property) => property.id === Number(id));
  const images = p?.images?.length
    ? p.images
        .map((image) =>
          typeof image === "string" ? image : image?.image || image?.url
        )
        .filter(Boolean)
    : [p?.image].filter(Boolean);
  const isSignedIn = Boolean(localStorage.getItem("access"));

  if (!p) {
    return (
      <div className="p-24 text-center dark:bg-[#0d1926] dark:text-white">
        Property not found{" "}
        <Link to="/properties" className="text-brand">Browse stays</Link>
      </div>
    );
  }

  function continueBooking(event) {
    event.preventDefault();

    if (!checkIn || !checkOut || checkOut <= checkIn) {
      toast.error("Choose a valid check-in and check-out date.");
      return;
    }

    const bookingDraft = {
      propertyId: p.id,
      propertyName: p.name,
      location: p.location,
      image: p.image,
      checkIn,
      checkOut,
      guests,
      savedAt: new Date().toISOString(),
    };

    // Keep the selected dates and guests if the visitor must authenticate.
    localStorage.setItem(PENDING_BOOKING_KEY, JSON.stringify(bookingDraft));

    if (!isSignedIn) {
      navigate("/login", {
        state: {
          next: `/properties/${p.id}`,
          booking: { checkIn, checkOut, guests },
        },
      });
      return;
    }

    const nights = Math.max(
      1,
      Math.round(
        (new Date(`${checkOut}T00:00:00`) - new Date(`${checkIn}T00:00:00`)) /
          (1000 * 60 * 60 * 24)
      )
    );

    const currentUser = JSON.parse(
      localStorage.getItem("zara-homes-user") || "null"
    );
    const userKey = String(
      currentUser?.id || currentUser?.username || currentUser?.email || "guest"
    );

    const existingRequests = JSON.parse(
      localStorage.getItem("zara-homes-booking-requests") || "[]"
    );
    const previousRequest = editBookingRef
      ? existingRequests.find((item) => item.ref === editBookingRef)
      : null;
    const request = {
      ...(previousRequest || {}),
      ref: previousRequest?.ref || `ZH-${Date.now()}`,
      userKey,
      propertyId: p.id,
      property: p.name,
      location: p.location,
      image: p.image,
      checkIn,
      checkOut,
      dates: `${new Date(`${checkIn}T00:00:00`).toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" })} – ${new Date(`${checkOut}T00:00:00`).toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" })}`,
      guests,
      status: previousRequest?.status || "Request saved",
      paymentStatus: previousRequest?.paymentStatus || "Not started",
      amount: p.price * nights,
      createdAt: previousRequest?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const nextRequests = previousRequest
      ? existingRequests.map((item) => item.ref === editBookingRef ? request : item)
      : [request, ...existingRequests];

    localStorage.setItem(
      "zara-homes-booking-requests",
      JSON.stringify(nextRequests)
    );
    localStorage.removeItem(PENDING_BOOKING_KEY);

    toast.success(previousRequest ? "Your booking has been updated." : "Your booking request has been saved on this device.");
    navigate("/dashboard/bookings", { replace: true });
  }

  return (
    <div className="bg-[#f7f9fc] px-5 py-12 dark:bg-[#0d1926]">
      <div className="mx-auto max-w-6xl">
        <Link
          to="/properties"
          className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-brand dark:text-blue-300"
        >
          <ArrowLeft size={16} />
          All stays
        </Link>

        <section aria-label={`${p.name} photo gallery`} className="w-full">
          <div className="grid grid-cols-2 gap-2 overflow-hidden rounded-2xl md:grid-cols-4 md:gap-3">
            <div
              className="group relative col-span-2 row-span-2 h-[260px] overflow-hidden bg-slate-200 sm:h-[340px] md:h-[440px]"
              aria-label="Selected property photo"
            >
              <img
                src={images[activeImage]}
                alt={`${p.name} main view`}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              />
              <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold text-white">
                Photo {activeImage + 1} of {images.length}
              </span>
            </div>

            {images
              .map((image, index) => ({ image, index }))
              .filter(({ index }) => index !== activeImage)
              .slice(0, 3)
              .map(({ image, index }, tileIndex) => (
                <button
                  key={`${p.id}-gallery-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={`group relative h-[126px] overflow-hidden bg-slate-200 text-left sm:h-[165px] md:h-[214px]`}
                  aria-label={`View property photo ${index + 1}`}
                >
                  <img
                    src={image}
                    alt={`${p.name} view ${index + 1}`}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                  />
                  {tileIndex === 2 && images.length > 4 && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-sm font-semibold text-white">
                      +{images.length - 4} more photos
                    </span>
                  )}
                </button>
              ))}
          </div>

          {images.length > 1 && (
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Select a photo to view it in the main gallery.
              </p>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveImage((current) => (current - 1 + images.length) % images.length)}
                  className="rounded-full border border-slate-200 bg-white p-2 text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#14283b] dark:text-white"
                  aria-label="Previous property photo"
                >
                  <ArrowLeft size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImage((current) => (current + 1) % images.length)}
                  className="rounded-full border border-slate-200 bg-white p-2 text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#14283b] dark:text-white"
                  aria-label="Next property photo"
                >
                  <ArrowLeft size={17} className="rotate-180" />
                </button>
              </div>
            </div>
          )}
        </section>

        <div className="mt-8 grid gap-10 md:grid-cols-[1fr_340px]">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand-mid">
              {p.tag}
            </p>

            <h1 className="mt-2 font-heading text-3xl font-extrabold text-ink dark:text-white">
              {p.name}
            </h1>

            <p className="mt-3 flex items-center gap-2 text-sm text-slate-500">
              <MapPin size={16} />
              {p.location}
            </p>

            <div className="mt-6 flex flex-wrap gap-5 text-sm text-slate-600 dark:text-slate-300">
              <span className="flex gap-2"><Users size={17} />{p.guests} guests</span>
              <span className="flex gap-2"><BedDouble size={17} />{p.beds} bedrooms</span>
              <span className="flex gap-2"><Bath size={17} />{p.baths} bathrooms</span>
            </div>

            <h2 className="mt-9 text-xl font-bold dark:text-white">About this stay</h2>
            <p className="mt-3 leading-7 text-slate-600 dark:text-slate-400">{p.description}</p>

            <h2 className="mt-8 text-xl font-bold dark:text-white">What this place offers</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(p.amenities || []).map((amenity) => (
                <p key={amenity} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <Check size={17} className="text-brand" />
                  {amenity}
                </p>
              ))}
            </div>
          </div>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#14283b]">
            <p className="text-sm text-slate-500">Starting from</p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-brand dark:text-blue-300">
              KES {p.price.toLocaleString()}
              <span className="text-sm font-normal text-slate-500"> / night</span>
            </p>

            <form onSubmit={continueBooking} className="mt-5 space-y-4">
              <label className="block text-sm font-semibold dark:text-white">
                Check-in
                <input
                  required
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  value={checkIn}
                  onChange={(event) => setCheckIn(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-3 text-sm dark:border-slate-700"
                />
              </label>

              <label className="block text-sm font-semibold dark:text-white">
                Check-out
                <input
                  required
                  type="date"
                  min={checkIn || new Date().toISOString().split("T")[0]}
                  value={checkOut}
                  onChange={(event) => setCheckOut(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-3 text-sm dark:border-slate-700"
                />
              </label>

              <label className="block text-sm font-semibold dark:text-white">
                Guests
                <select
                  value={guests}
                  onChange={(event) => setGuests(Number(event.target.value))}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-3 text-sm dark:border-slate-700"
                >
                  {Array.from({ length: p.guests }, (_, index) => index + 1).map((count) => (
                    <option key={count} value={count}>{count} {count === 1 ? "guest" : "guests"}</option>
                  ))}
                </select>
              </label>

              <div className="rounded-xl bg-brand-soft p-4 text-sm text-brand dark:bg-slate-800 dark:text-blue-200">
                <ShieldCheck size={18} className="mb-2" />
                {isSignedIn
                  ? "You are signed in. Continue to prepare your reservation."
                  : "Sign in or create an account before continuing with your booking."}
              </div>

              <button
                type="submit"
                className="w-full rounded-full bg-brand py-3 text-center text-sm font-bold text-white transition hover:bg-brand-mid"
              >
                {isSignedIn ? "Continue booking" : "Sign in to book"}
              </button>
            </form>

            <p className="mt-3 text-xs leading-5 text-slate-500">
              Payment status will appear in your account after the booking and payment services are connected to the backend.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const contactDetails = [
    {
      icon: MapPin,
      title: "Find us",
      content: "Kenya",
    },
    {
      icon: Phone,
      title: "Call us",
      content: CONTACT_PHONE,
    },
    {
      icon: Mail,
      title: "Email us",
      content: "hello@zarahomes.co.ke",
    },
  ];

  return (
    <div className="bg-[#f7f9fc] px-5 py-20 dark:bg-[#0d1926]">
      <div className="mx-auto max-w-7xl">

        <Heading
          eyebrow="SAY HELLO"
          title="We'd love to hear from you"
          copy="Questions about a property or your next getaway? Send us a message."
        />

        <div className="grid gap-8 md:grid-cols-2">

          <div className="space-y-4">
            {contactDetails.map(({ icon: Icon, title, content }) => (
              <div
                key={title}
                className="rounded-2xl bg-white p-6 dark:bg-[#14283b]"
              >
                <Icon className="text-brand" />

                <h3 className="mt-3 font-bold dark:text-white">
                  {title}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {content}
                </p>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              toast.success("Message saved in this demo.");
            }}
            className="space-y-4 rounded-2xl bg-white p-6 shadow-sm dark:bg-[#14283b]"
          >
            <h2 className="text-xl font-bold dark:text-white">
              Send a message
            </h2>

            <input
              required
              placeholder="Your name"
              className="w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 text-sm dark:border-slate-700"
            />

            <input
              required
              type="email"
              placeholder="Email address"
              className="w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 text-sm dark:border-slate-700"
            />

            <textarea
              required
              rows="5"
              placeholder="How can we help?"
              className="w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 text-sm dark:border-slate-700"
            />

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3 text-sm font-bold text-white"
            >
              <Send size={16} />
              Send message
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}


export function BasicPage({ title, eyebrow, copy }) {
  return (
    <div className="min-h-[60vh] bg-[#f7f9fc] px-5 py-24 dark:bg-[#0d1926]">
      <div className="mx-auto max-w-7xl">
        <Heading
          eyebrow={eyebrow}
          title={title}
          copy={copy}
        />
      </div>
    </div>
  );
}


import {
  ArrowRight,
} from 'lucide-react';

export function ContactSection() {
  return (
    <section
      id="contact"
      className="bg-[#edf3f8] py-24 dark:bg-[#14283b]"
    >
      <div className="mx-auto grid max-w-7xl gap-12 px-5 md:grid-cols-2 md:px-8">
        <div>
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[.24em] text-brand-mid dark:text-blue-300">
            GET IN TOUCH
          </p>

          <h2 className="font-heading text-3xl font-extrabold text-ink dark:text-white sm:text-4xl">
            We'd love to hear from you.
          </h2>

          <p className="mt-4 max-w-lg text-base leading-7 text-slate-600 dark:text-slate-400">
            Have a question about a property, booking or your next getaway?
            Reach out to our team and we'll be happy to help.
          </p>

          <div className="mt-8 space-y-5">
            <a
              href={`tel:+${WHATSAPP_NUMBER}`}
              className="flex items-center gap-4"
            >
              <span className="flex size-12 items-center justify-center rounded-xl bg-white text-brand shadow-sm dark:bg-slate-800 dark:text-blue-300">
                <Phone size={20} />
              </span>

              <div>
                <p className="text-xs text-slate-500">
                  Call us
                </p>

                <p className="mt-1 font-semibold text-ink dark:text-white">
                  +254 743 651 359
                </p>
              </div>
            </a>

            <a
              href="mailto:hello@zarahomes.co.ke"
              className="flex items-center gap-4"
            >
              <span className="flex size-12 items-center justify-center rounded-xl bg-white text-brand shadow-sm dark:bg-slate-800 dark:text-blue-300">
                <Mail size={20} />
              </span>

              <div>
                <p className="text-xs text-slate-500">
                  Email us
                </p>

                <p className="mt-1 font-semibold text-ink dark:text-white">
                  hello@zarahomes.co.ke
                </p>
              </div>
            </a>

            <div className="flex items-center gap-4">
              <span className="flex size-12 items-center justify-center rounded-xl bg-white text-brand shadow-sm dark:bg-slate-800 dark:text-blue-300">
                <MapPin size={20} />
              </span>

              <div>
                <p className="text-xs text-slate-500">
                  Location
                </p>

                <p className="mt-1 font-semibold text-ink dark:text-white">
                  Kenya
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Message */}
        <div className="rounded-3xl bg-white p-7 shadow-sm dark:bg-[#101e2c] sm:p-9">
          <h3 className="font-heading text-2xl font-bold text-ink dark:text-white">
            Send us a message
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Tell us how we can help.
          </p>

          <form
            onSubmit={(event) => {
              event.preventDefault();
            }}
            className="mt-7 space-y-5"
          >
            <div>
              <label
                htmlFor="contact-name"
                className="mb-2 block text-sm font-semibold text-ink dark:text-white"
              >
                Your name
              </label>

              <input
                id="contact-name"
                type="text"
                placeholder="Enter your name"
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-brand dark:border-slate-700 dark:bg-[#14283b] dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="mb-2 block text-sm font-semibold text-ink dark:text-white"
              >
                Email address
              </label>

              <input
                id="contact-email"
                type="email"
                placeholder="Enter your email"
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-brand dark:border-slate-700 dark:bg-[#14283b] dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="mb-2 block text-sm font-semibold text-ink dark:text-white"
              >
                Your message
              </label>

              <textarea
                id="contact-message"
                rows="4"
                placeholder="How can we help?"
                required
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-brand dark:border-slate-700 dark:bg-[#14283b] dark:text-white"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-4 text-sm font-bold text-white transition hover:bg-brand-mid"
            >
              Send message
              <ArrowRight size={17} />
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
