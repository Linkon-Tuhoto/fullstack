
import { useEffect, useState } from "react";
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
import { getProperties, getProperty, createBooking } from "../service";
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
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getProperties().then(setList).finally(() => setLoading(false));
  }, []);

  const filtered = list.filter((property) =>
    `${property.name} ${property.location} ${property.type || ""}`.toLowerCase().includes(q.toLowerCase())
  );
  if (sort === "low") filtered.sort((a, b) => a.price - b.price);
  if (sort === "high") filtered.sort((a, b) => b.price - a.price);

  return (
    <div className="min-h-[60vh] bg-[#f7f9fc] px-5 py-16 dark:bg-[#0d1926]">
      <div className="mx-auto max-w-7xl">
        <Heading eyebrow="EXPLORE ZARA HOMES" title="Find your kind of getaway" copy="Explore available homes and lodges directly from our property catalogue." />
        <div className="mb-8 flex flex-col gap-3 rounded-2xl bg-white p-4 dark:bg-[#14283b] sm:flex-row">
          <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search by property or location..." className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-transparent px-4 py-3 text-sm dark:border-slate-700 dark:text-white" />
          <select value={sort} onChange={(event) => setSort(event.target.value)} className="rounded-xl border border-slate-200 bg-transparent px-4 py-3 text-sm dark:border-slate-700 dark:text-white">
            <option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option>
          </select>
        </div>
        {loading && <p className="py-16 text-center text-slate-500">Loading available stays…</p>}
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
        {!loading && !error && <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((property) => <PropertyCard key={property.id} p={{ ...property, tag: property.tag || property.type || "Available stay" }} />)}
        </div>}
        {!loading && !error && !filtered.length && <p className="py-20 text-center text-slate-500">No stays match that search.</p>}
      </div>
    </div>
  );
}

export function PropertyDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const savedDraft = readPendingBooking();
  const matchingDraft = savedDraft?.propertyId === Number(id) ? savedDraft : null;
  const [property, setProperty] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [checkIn, setCheckIn] = useState(location.state?.booking?.checkIn || matchingDraft?.checkIn || "");
  const [checkOut, setCheckOut] = useState(location.state?.booking?.checkOut || matchingDraft?.checkOut || "");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const signedIn = Boolean(localStorage.getItem("access"));

  useEffect(() => {
    getProperty(id)
      .then(setProperty)
      .catch(() => setError("This property is not in the current Zara Homes catalogue."))
      .finally(() => setLoading(false));
  }, [id]);

  const images = property?.images?.length ? property.images : [property?.image].filter(Boolean);
  const nights = checkIn && checkOut && checkOut > checkIn
    ? Math.round((new Date(`${checkOut}T00:00:00`) - new Date(`${checkIn}T00:00:00`)) / 86400000) : 0;

  async function continueBooking(event) {
    event.preventDefault();
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      toast.error("Choose a valid check-in and check-out date.");
      return;
    }
    const draft = { propertyId: property.id, checkIn, checkOut };
    localStorage.setItem(PENDING_BOOKING_KEY, JSON.stringify(draft));
    if (!signedIn) {
      navigate("/login", { state: { next: `/properties/${property.id}`, booking: { checkIn, checkOut } } });
      return;
    }
    setSubmitting(true);
    try {
      await createBooking({ room: property.id, check_in: checkIn, check_out: checkOut });
      localStorage.removeItem(PENDING_BOOKING_KEY);
      toast.success("Booking created. Continue to your account to complete payment.");
      navigate("/dashboard/bookings", { replace: true });
    } catch (requestError) {
      const detail = requestError.response?.data;
      toast.error(detail ? Object.values(detail).flat().join(" ") : "We could not create this booking. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="grid min-h-[60vh] place-items-center dark:bg-[#0d1926] dark:text-white">Loading property…</div>;
  if (error || !property) return <div className="p-24 text-center dark:bg-[#0d1926] dark:text-white">{error || "Property not found"} <Link to="/properties" className="text-brand">Browse stays</Link></div>;

  return (
    <div className="bg-[#f7f9fc] px-5 py-12 dark:bg-[#0d1926]">
      <div className="mx-auto max-w-6xl">
        <Link to="/properties" className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-brand dark:text-blue-300"><ArrowLeft size={16} /> All stays</Link>
        <section className="overflow-hidden rounded-2xl" aria-label={`${property.name} photo gallery`}>
          <div className="relative h-[260px] overflow-hidden bg-slate-200 sm:h-[420px] lg:h-[520px]">
            <img src={images[activeImage]} alt={`${property.name} photo ${activeImage + 1}`} className="h-full w-full object-cover" />
            <span className="absolute bottom-4 left-4 rounded-full bg-black/65 px-3 py-2 text-xs font-semibold text-white">Photo {activeImage + 1} of {images.length}</span>
          </div>
          <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
            {images.map((image, index) => (
              <button key={`${property.id}-${index}`} onClick={() => setActiveImage(index)} aria-label={`View photo ${index + 1}`} aria-pressed={activeImage === index} className={`h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-24 sm:w-36 ${activeImage === index ? "border-brand" : "border-transparent opacity-80 hover:opacity-100"}`}>
                <img src={image} alt={`${property.name} gallery thumbnail ${index + 1}`} loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </section>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand">{property.type || "Zara Homes stay"}</p>
            <h1 className="mt-2 font-heading text-3xl font-extrabold text-ink dark:text-white sm:text-4xl">{property.name}</h1>
            <p className="mt-3 flex items-center gap-2 text-sm text-slate-500"><MapPin size={16} />{property.location || "Kenya"}</p>
            <div className="mt-5 flex flex-wrap gap-4 text-sm text-slate-600 dark:text-slate-300"><span className="flex items-center gap-2"><Users size={17} /> Up to {property.guests} guests</span></div>
            <h2 className="mt-8 text-xl font-bold text-ink dark:text-white">About this stay</h2>
            <p className="mt-3 leading-7 text-slate-600 dark:text-slate-400">{property.description}</p>
          </div>
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#14283b]">
            <p className="text-sm text-slate-500">Price per night</p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-brand dark:text-blue-300">{property.currency || "KES"} {property.price.toLocaleString("en-KE")}</p>
            <form onSubmit={continueBooking} className="mt-5 space-y-4">
              <label className="block text-sm font-semibold dark:text-white">Check-in<input required type="date" min={new Date().toISOString().slice(0, 10)} value={checkIn} onChange={(event) => setCheckIn(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-3 text-sm dark:border-slate-700" /></label>
              <label className="block text-sm font-semibold dark:text-white">Check-out<input required type="date" min={checkIn || new Date().toISOString().slice(0, 10)} value={checkOut} onChange={(event) => setCheckOut(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-3 text-sm dark:border-slate-700" /></label>
              {nights > 0 && <div className="rounded-xl bg-brand-soft p-3 text-sm text-brand dark:bg-slate-800 dark:text-blue-200"><div className="flex justify-between"><span>{nights} nights</span><span>{property.currency || "KES"} {(property.price * nights).toLocaleString("en-KE")}</span></div><p className="mt-1 text-xs">Estimate based on the published nightly rate. The backend confirms the final booking amount.</p></div>}
              <div className="rounded-xl bg-brand-soft p-4 text-sm text-brand dark:bg-slate-800 dark:text-blue-200"><ShieldCheck size={18} className="mb-2" />{signedIn ? "Your booking will be saved to your Zara Homes account." : "Sign in or create an account before booking."}</div>
              <button disabled={submitting} type="submit" className="w-full rounded-full bg-brand py-3 text-sm font-bold text-white disabled:opacity-60">{submitting ? "Creating booking…" : signedIn ? "Book this stay" : "Sign in to book"}</button>
            </form>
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
