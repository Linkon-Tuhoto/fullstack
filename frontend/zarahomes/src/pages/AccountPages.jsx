
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";

import {
  Eye,
  EyeOff,
  House,
  ArrowLeft,
  ShieldCheck,
  CalendarDays,
  Clock3,
  CheckCircle2,
  MapPin,
  LogOut,
  UserRound,
  Heart,
  History,
  Compass,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  X,
  Settings as SettingsIcon,
  CreditCard,
  Pencil,
  Save,
} from "lucide-react";

import { toast } from "sonner";
import { properties } from "../data";
import { login as loginUser, register as registerUser, logout as logoutUser } from "../service";
import {
  getSavedBookings,
  completePendingBooking,
  updateSavedBooking,
} from "../bookingStorage";


function AuthShell({ title, copy, children }) {
  return (
    <div className="grid min-h-screen bg-[#f7f9fc] dark:bg-[#0d1926] lg:grid-cols-2">

      <div className="relative hidden min-h-screen overflow-hidden lg:block">
        <img
          src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85"
          alt="Holiday home"
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-[#071827]/85 to-[#071827]/15" />

        <Link
          to="/"
          className="absolute left-10 top-10 flex items-center gap-2 text-xl font-extrabold text-white"
        >
          <House />
            Zara Homes
        </Link>

        <div className="absolute bottom-14 left-10 right-10 text-white">
          <p className="text-xs font-bold uppercase tracking-[.25em] text-blue-200">
            YOUR NEXT GETAWAY
          </p>

          <h2 className="mt-4 max-w-lg font-heading text-4xl font-extrabold">
            A little space to pause, explore and feel at home.
          </h2>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">

          <Link
            to="/"
            className="mb-10 inline-flex items-center gap-2 text-sm font-semibold text-slate-500"
          >
            <ArrowLeft size={16} />
            Back to home
          </Link>

          <div className="mb-8 lg:hidden">
            <span className="flex size-11 items-center justify-center rounded-xl bg-brand text-white">
              <House />
            </span>
          </div>

          <h1 className="font-heading text-3xl font-extrabold text-ink dark:text-white">
            {title}
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
            {copy}
          </p>

          {children}

          <p className="mt-8 text-center text-xs text-slate-400">
            <ShieldCheck className="mr-1 inline" size={14} />
            Account security will be handled by the booking backend.
          </p>

        </div>
      </div>

    </div>
  );
}


export function Login() {
  const [show, setShow] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <AuthShell
      title="Welcome back"
      copy="Sign in to manage your bookings and plan your next stay."
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);

          try {
            await loginUser(d.get("username"), d.get("password"));
            const pending = completePendingBooking();
            toast.success("You are signed in.");
            navigate(pending ? "/dashboard/bookings" : (location.state?.next || "/dashboard"), {
              replace: true,
            });
          } catch (error) {
            const message = error.response?.data?.detail
              || error.response?.data?.non_field_errors?.[0]
              || "Could not sign in. Check your username and password.";
            toast.error(message);
          }
        }}
        className="mt-8 space-y-5"
      >

        <label className="block text-sm font-semibold dark:text-white">
          Username

          <input
            required
            name="username"
            autoComplete="username"
            placeholder="Enter your username"
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 font-normal dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </label>

        <label className="block text-sm font-semibold dark:text-white">
          Password

          <span className="relative mt-2 block">
            <input
              required
              minLength="6"
              name="password"
              type={show ? "text" : "password"}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 pr-12 font-normal dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />

            <button
              type="button"
              onClick={() => setShow(!show)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
              aria-label={show ? "Hide password" : "Show password"}
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </span>
        </label>

        <div className="text-right">
          <Link
            to="/forgot-password"
            className="text-sm font-semibold text-brand dark:text-blue-300"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          className="w-full rounded-full bg-brand py-3.5 text-sm font-bold text-white"
        >
          Sign in
        </button>

      </form>

      <p className="mt-7 text-center text-sm text-slate-500">
        Don't have an account?{" "}
        <Link
          to="/register"
          state={location.state}
          className="font-bold text-brand dark:text-blue-300"
        >
          Create one
        </Link>
      </p>
    </AuthShell>
  );
}


export function Register() {
  const [show, setShow] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <AuthShell
      title="Create your account"
      copy="Join Zara Homes to book stays and keep reservations in one place."
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);

          try {
            await registerUser({
              username: d.get("username"),
              email: d.get("email"),
              password: d.get("password"),
              full_name: d.get("name"),
            });
            const pending = completePendingBooking();
            toast.success("Your account has been created.");
            navigate(pending ? "/dashboard/bookings" : (location.state?.next || "/dashboard"), {
              replace: true,
            });
          } catch (error) {
            const details = error.response?.data;
            const message = details
              ? Object.values(details).flat().join(" ")
              : "Could not create your account. Please try again.";
            toast.error(message);
          }
        }}
        className="mt-7 grid gap-4"
      >

        <label className="text-sm font-semibold dark:text-white">
          Full name

          <input
            required
            name="name"
            placeholder="Your full name"
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </label>

        <label className="text-sm font-semibold dark:text-white">
          Username

          <input
            required
            name="username"
            autoComplete="username"
            placeholder="Choose a username"
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </label>

        <label className="text-sm font-semibold dark:text-white">
          Email address

          <input
            required
            name="email"
            type="email"
            placeholder="you@example.com"
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </label>

        <label className="text-sm font-semibold dark:text-white">
          Password

          <span className="relative mt-2 block">
            <input
              required
              name="password"
              minLength="8"
              type={show ? "text" : "password"}
              placeholder="At least 8 characters"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-12 font-normal dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />

            <button
              type="button"
              onClick={() => setShow(!show)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
              aria-label={show ? "Hide password" : "Show password"}
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </span>
        </label>

        <label className="flex items-start gap-2 text-xs text-slate-500">
          <input
            required
            type="checkbox"
            className="mt-0.5"
          />
          I agree to the terms of service and privacy policy.
        </label>

        <button
          type="submit"
          className="rounded-full bg-brand py-3.5 text-sm font-bold text-white"
        >
          Create account
        </button>

      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already registered?{" "}
        <Link
          to="/login"
          state={location.state}
          className="font-bold text-brand dark:text-blue-300"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}


export function ForgotPassword() {
  return (
    <AuthShell
      title="Reset your password"
      copy="Enter the email address associated with your account."
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          toast.success("Reset request shown in demo. Email delivery will be connected to Django.");
        }}
        className="mt-8 space-y-5"
      >

        <label className="block text-sm font-semibold dark:text-white">
          Email address

          <input
            required
            type="email"
            placeholder="you@example.com"
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 font-normal dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </label>

        <button
          type="submit"
          className="w-full rounded-full bg-brand py-3.5 text-sm font-bold text-white"
        >
          Send reset instructions
        </button>

      </form>

      <p className="mt-7 text-center text-sm">
        <Link
          to="/login"
          className="font-bold text-brand dark:text-blue-300"
        >
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}


// Reservation requests are stored locally until the Django booking API is available.
function formatBookingDates(booking) {
  if (booking.checkIn && booking.checkOut) {
    const options = { day: "2-digit", month: "short", year: "numeric" };
    const start = new Date(`${booking.checkIn}T00:00:00`).toLocaleDateString("en-GB", options);
    const end = new Date(`${booking.checkOut}T00:00:00`).toLocaleDateString("en-GB", options);
    return `${start} – ${end}`;
  }
  return booking.dates || "Dates not set";
}

function getBookingStatus(booking) {
  if (booking.status === "Completed") return "Completed";
  if (booking.status === "Cancelled") return "Cancelled";
  return booking.status || "Request saved";
}

function BookingEditor({ booking, onClose, onSave }) {
  const [propertyId, setPropertyId] = useState(String(booking.propertyId || properties[0].id));
  const [checkIn, setCheckIn] = useState(booking.checkIn || "");
  const [checkOut, setCheckOut] = useState(booking.checkOut || "");
  const [guests, setGuests] = useState(Number(booking.guests || 1));
  const property = properties.find((item) => item.id === Number(propertyId)) || properties[0];
  const nights = checkIn && checkOut && checkOut > checkIn
    ? Math.round((new Date(`${checkOut}T00:00:00`) - new Date(`${checkIn}T00:00:00`)) / 86400000)
    : 0;

  function submit(event) {
    event.preventDefault();
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      toast.error("Choose valid check-in and check-out dates.");
      return;
    }
    if (guests > property.guests) {
      toast.error(`This property accommodates up to ${property.guests} guests.`);
      return;
    }
    onSave({
      propertyId: property.id,
      checkIn,
      checkOut,
      guests,
    });
  }

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-slate-950/50 p-4">
      <form onSubmit={submit} className="my-8 w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl dark:bg-[#14283b]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-ink dark:text-white">Edit your booking</h2>
            <p className="mt-1 text-sm text-slate-500">Change the property, dates or number of guests.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close editor" className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X size={19} />
          </button>
        </div>

        <label className="block text-sm font-semibold dark:text-white">
          Property
          <select value={propertyId} onChange={(event) => { setPropertyId(event.target.value); setGuests(1); }} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm dark:border-slate-700 dark:bg-slate-900">
            {properties.map((item) => <option key={item.id} value={item.id}>{item.name} — KES {item.price.toLocaleString()}/night</option>)}
          </select>
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold dark:text-white">
            Check-in
            <input required type="date" min={new Date().toISOString().slice(0, 10)} value={checkIn} onChange={(event) => setCheckIn(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-3 text-sm dark:border-slate-700" />
          </label>
          <label className="block text-sm font-semibold dark:text-white">
            Check-out
            <input required type="date" min={checkIn || new Date().toISOString().slice(0, 10)} value={checkOut} onChange={(event) => setCheckOut(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-3 text-sm dark:border-slate-700" />
          </label>
        </div>

        <label className="block text-sm font-semibold dark:text-white">
          Guests
          <select value={guests} onChange={(event) => setGuests(Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm dark:border-slate-700 dark:bg-slate-900">
            {Array.from({ length: property.guests }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count} {count === 1 ? "guest" : "guests"}</option>)}
          </select>
        </label>

        <div className="rounded-xl bg-brand-soft p-4 text-sm dark:bg-slate-800">
          <div className="flex justify-between text-slate-600 dark:text-slate-300"><span>{nights || 0} nights × KES {property.price.toLocaleString()}</span><strong>KES {(nights * property.price).toLocaleString()}</strong></div>
          <p className="mt-2 text-xs text-slate-500">This is an updated estimate. Availability and final price must be confirmed by Zara Homes.</p>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold dark:border-slate-700">Cancel</button>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-bold text-white"><Save size={16} /> Save changes</button>
        </div>
      </form>
    </div>
  );
}

function PaymentPanel({ booking, onClose }) {
  const [phone, setPhone] = useState("");
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-slate-950/50 p-4">
      <div className="my-8 w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-[#14283b]">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold dark:text-white">Continue payment</h2>
            <p className="mt-1 text-sm text-slate-500">{booking.property} · KES {booking.amount.toLocaleString()}</p>
          </div>
          <button onClick={onClose} aria-label="Close payment panel" className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={19} /></button>
        </div>
        <label className="mt-5 block text-sm font-semibold dark:text-white">
          M-Pesa phone number
          <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="07XXXXXXXX or 2547XXXXXXXX" inputMode="tel" className="mt-2 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 font-normal dark:border-slate-700" />
        </label>
        <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-800">
          Payment initiation is not connected yet. Your booking is still unpaid. This screen will send an STK Push once the Django payment endpoint is available.
        </div>
        <button type="button" onClick={() => toast.info("M-Pesa payments are not connected yet. No money has been requested or charged.")} className="mt-5 w-full rounded-full bg-brand px-5 py-3 text-sm font-bold text-white">Request M-Pesa payment</button>
      </div>
    </div>
  );
}


function SideLayout({ children }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const user = JSON.parse(
    localStorage.getItem("zara-homes-user") ||
    '{"name":"Guest","email":""}'
  );

  const items = [
    ["Overview", "/dashboard", LayoutDashboard],
    ["My bookings", "/dashboard/bookings", CalendarDays],
    ["Booking history", "/dashboard/history", History],
    ["Explore houses", "/properties", Compass],
    ["Saved properties", "/dashboard/saved", Heart],
    ["My profile", "/dashboard/profile", UserRound],
    ["Settings", "/dashboard/settings", SettingsIcon],
  ];

  const side = (
    <>
      <Link
        to="/"
        className="flex items-center gap-2 px-2 py-3 font-heading text-xl font-extrabold text-ink dark:text-white"
      >
        <span className="flex size-9 items-center justify-center rounded-xl bg-brand text-white">
          <House size={19} />
        </span>

        Zara Homes
      </Link>

      <div className="my-7 rounded-2xl bg-brand-soft p-4 dark:bg-slate-800">
        <p className="text-xs text-slate-500">
          SIGNED IN AS
        </p>

        <p className="mt-1 truncate text-sm font-bold text-ink dark:text-white">
          {user.full_name || user.name || user.username || "Guest"}
        </p>

        <p className="truncate text-xs text-slate-500">
          {user.email}
        </p>
      </div>

      <nav className="space-y-1">
        {items.map(([t, to, Icon]) => (
          <Link
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Icon size={18} />
            {t}
          </Link>
        ))}
      </nav>

      <button
        onClick={() => {
          logoutUser();
          toast.success("Signed out");
          navigate("/");
        }}
        className="absolute bottom-6 left-5 flex w-[calc(100%-2.5rem)] items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-rose-600"
      >
        <LogOut size={18} />
        Sign out
      </button>
    </>
  );

  return (
    <div className="min-h-screen bg-[#f5f7fa] dark:bg-[#0d1926]">

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#101e2c] lg:block">
        {side}
      </aside>

      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white p-5 transition-transform dark:bg-[#101e2c] lg:hidden ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {side}
      </aside>

      <main className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur dark:border-slate-800 dark:bg-[#101e2c]/90">

          <button
            onClick={() => setOpen(!open)}
            aria-label="Open dashboard menu"
            className="text-ink dark:text-white lg:hidden"
          >
            {open ? <X /> : <Menu />}
          </button>

          <p className="font-heading text-sm font-bold text-ink dark:text-white">
            Your account
          </p>

          <span className="flex size-9 items-center justify-center rounded-full bg-brand-soft font-bold text-brand">
            {(user.full_name || user.name || user.username || "G")?.[0] || "G"}
          </span>

        </header>

        <div className="mx-auto max-w-7xl p-5 sm:p-8">
          {children}
        </div>
      </main>

    </div>
  );
}


function Title({ title, copy }) {
  return (
    <div className="mb-8">
      <h1 className="font-heading text-2xl font-extrabold text-ink dark:text-white sm:text-3xl">
        {title}
      </h1>

      <p className="mt-2 text-sm text-slate-500">
        {copy}
      </p>
    </div>
  );
}


function BookingCard({ b, onEdit, onPay }) {
  const status = getBookingStatus(b);
  const paymentStatus = b.paymentStatus || "Not started";

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#14283b] sm:flex-row">
      <img src={b.image} alt={b.property} className="h-44 w-full rounded-xl object-cover sm:h-36 sm:w-44" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap justify-between gap-2">
          <span className="text-xs text-slate-500">{b.ref}</span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">{status}</span>
        </div>
        <h3 className="mt-2 font-heading text-lg font-bold text-ink dark:text-white">{b.property}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={13} />{b.location}</p>
        <p className="mt-3 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><CalendarDays size={15} />{formatBookingDates(b)}</p>
        <p className="mt-2 text-sm font-bold text-brand dark:text-blue-300">KES {Number(b.amount || 0).toLocaleString()}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${paymentStatus === "Paid" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>Payment: {paymentStatus}</span>
          {status !== "Completed" && status !== "Cancelled" && (
            <>
              <button type="button" onClick={() => onEdit(b)} className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-brand hover:text-brand dark:border-slate-700 dark:text-slate-200"><Pencil size={13} /> Edit stay</button>
              {paymentStatus !== "Paid" && <button type="button" onClick={() => onPay(b)} className="inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-xs font-bold text-white"><CreditCard size={13} /> Continue payment</button>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}


export function Dashboard() {
  const navigate = useNavigate();
  const u = JSON.parse(localStorage.getItem("zara-homes-user") || '{"name":"Guest"}');
  const [items, setItems] = useState(() => getSavedBookings());
  const upcoming = items.filter((booking) => !["Completed", "Cancelled"].includes(getBookingStatus(booking)));
  const completed = items.filter((booking) => getBookingStatus(booking) === "Completed");

  return (
    <SideLayout>
      <Title title={`Welcome back, ${(u.full_name || u.name || u.username || "Guest").split(" ")[0]}`} copy="Here's an overview of your stays and account activity." />
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Total bookings", items.length, CalendarDays],
          ["Upcoming stays", upcoming.length, Clock3],
          ["Completed stays", completed.length, CheckCircle2],
        ].map(([title, count, Icon]) => (
          <div key={title} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#14283b]">
            <Icon className="text-brand dark:text-blue-300" />
            <p className="mt-4 font-heading text-3xl font-extrabold dark:text-white">{String(count).padStart(2, "0")}</p>
            <p className="mt-1 text-sm text-slate-500">{title}</p>
          </div>
        ))}
      </div>
      <div className="mt-9 flex justify-between">
        <h2 className="font-heading text-lg font-bold dark:text-white">Recent bookings</h2>
        <Link to="/dashboard/bookings" className="text-sm font-bold text-brand dark:text-blue-300">View all</Link>
      </div>
      <div className="mt-4 space-y-4">
        {items.slice(0, 3).map((booking) => <BookingCard key={booking.ref} b={booking} onEdit={() => navigate("/dashboard/bookings")} onPay={() => navigate("/dashboard/bookings")} />)}
        {!items.length && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-[#14283b]"><p className="font-semibold dark:text-white">No bookings yet</p><p className="mt-2 text-sm text-slate-500">Your reservation requests will appear here.</p></div>}
      </div>
      <div className="mt-8 rounded-2xl bg-brand p-6 text-white">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-200">READY FOR ANOTHER GETAWAY?</p>
        <h2 className="mt-2 font-heading text-2xl font-bold">Find your next favourite place.</h2>
        <Link to="/properties" className="mt-4 inline-block rounded-full bg-white px-5 py-3 text-sm font-bold text-brand">Explore houses →</Link>
      </div>
    </SideLayout>
  );
}


export function BookingList({ history = false }) {
  const [items, setItems] = useState(() => getSavedBookings());
  const [editing, setEditing] = useState(null);
  const [paying, setPaying] = useState(null);

  function saveChanges(changes) {
    const updated = updateSavedBooking(editing.ref, changes);
    if (!updated) {
      toast.error("Could not update this booking request.");
      return;
    }
    setItems(getSavedBookings());
    setEditing(null);
    toast.success("Booking request updated in this browser. Final availability and price still need confirmation.");
  }

  const list = history
    ? items.filter((booking) => getBookingStatus(booking) === "Completed")
    : items.filter((booking) => !["Completed", "Cancelled"].includes(getBookingStatus(booking)));

  return (
    <SideLayout>
      <Title title={history ? "Booking history" : "My bookings"} copy={history ? "Look back at completed stays associated with your account." : "Review your requests, edit your stay or continue payment."} />
      <div className="space-y-4">
        {list.map((booking) => (
          <BookingCard key={booking.ref} b={booking} onEdit={setEditing} onPay={setPaying} />
        ))}
        {!list.length && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#14283b]">
            <CalendarDays size={30} className="mx-auto text-slate-400" />
            <h2 className="mt-4 font-bold text-ink dark:text-white">{history ? "No completed stays yet" : "No bookings yet"}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{history ? "Completed reservations will appear here after Zara Homes confirms and completes your stay." : "When you start a booking request, it will appear here so you can review and update it."}</p>
            <Link to="/properties" className="mt-5 inline-flex rounded-full bg-brand px-5 py-3 text-sm font-bold text-white">Explore houses</Link>
          </div>
        )}
      </div>
      {!history && <p className="mt-5 text-xs leading-5 text-slate-500">These are locally saved booking requests, not confirmed reservations. The Django booking service must validate availability and save changes before they become official.</p>}
      {editing && <BookingEditor booking={editing} onClose={() => setEditing(null)} onSave={saveChanges} />}
      {paying && <PaymentPanel booking={paying} onClose={() => setPaying(null)} />}
    </SideLayout>
  );
}


export function Saved() {
  return (
    <SideLayout>

      <Title
        title="Saved properties"
        copy="Keep your favourite stays together while you plan."
      />

      <div className="grid gap-5 sm:grid-cols-2">
        {properties.slice(0, 2).map((p) => (
          <div
            key={p.id}
            className="overflow-hidden rounded-2xl bg-white dark:bg-[#14283b]"
          >
            <img
              src={p.image}
              alt={p.name}
              className="h-48 w-full object-cover"
            />

            <div className="p-4">
              <h3 className="font-bold dark:text-white">
                {p.name}
              </h3>

              <Link
                to={`/properties/${p.id}`}
                className="mt-3 inline-block text-sm font-bold text-brand dark:text-blue-300"
              >
                View property
              </Link>
            </div>
          </div>
        ))}
      </div>

    </SideLayout>
  );
}


export function Profile() {
  const u = JSON.parse(
    localStorage.getItem("zara-homes-user") ||
    '{"name":"Guest","email":"","phone":""}'
  );

  return (
    <SideLayout>

      <Title
        title="My profile"
        copy="Review and update your personal account details."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();

          const d = new FormData(e.currentTarget);

          localStorage.setItem(
            "zara-homes-user",
            JSON.stringify({
              name: d.get("name"),
              email: d.get("email"),
              phone: d.get("phone"),
            })
          );

          toast.success("Profile updated in demo mode.");
        }}
        className="max-w-2xl space-y-5 rounded-2xl bg-white p-6 dark:bg-[#14283b]"
      >

        {[
          ["Full name", "name", u.full_name || u.name],
          ["Email address", "email", u.email],
          ["Phone number", "phone", u.phone || ""],
        ].map(([t, n, v]) => (
          <label
            key={n}
            className="block text-sm font-semibold dark:text-white"
          >
            {t}

            <input
              name={n}
              defaultValue={v}
              required={n !== "phone"}
              type={n === "email" ? "email" : "text"}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 font-normal dark:border-slate-700"
            />
          </label>
        ))}

        <button
          type="submit"
          className="rounded-full bg-brand px-6 py-3 text-sm font-bold text-white"
        >
          Save changes
        </button>

      </form>

    </SideLayout>
  );
}


export function Settings() {
  const [notice, setNotice] = useState(true);

  return (
    <SideLayout>

      <Title
        title="Settings"
        copy="Manage your security and communication preferences."
      />

      <div className="max-w-2xl space-y-4">

        <div className="rounded-2xl bg-white p-6 dark:bg-[#14283b]">
          <LockKeyhole className="text-brand" />

          <h3 className="mt-3 font-bold dark:text-white">
            Password & security
          </h3>

          <Link
            to="/forgot-password"
            className="mt-4 inline-block text-sm font-bold text-brand dark:text-blue-300"
          >
            Reset your password →
          </Link>
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-white p-6 dark:bg-[#14283b]">
          <div>
            <h3 className="font-bold dark:text-white">
              Booking notifications
            </h3>

            <p className="text-sm text-slate-500">
              Receive reservation updates.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={notice}
            aria-label="Toggle booking notifications"
            onClick={() => setNotice((v) => !v)}
            className={`h-7 w-12 rounded-full p-1 transition-colors ${
              notice ? "bg-brand" : "bg-slate-300"
            }`}
          >
            <span
              className={`block size-5 rounded-full bg-white transition-transform ${
                notice ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

      </div>

    </SideLayout>
  );
}
