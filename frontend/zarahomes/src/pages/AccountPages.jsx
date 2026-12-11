
import { useEffect, useState } from "react";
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
  Pencil,
  CreditCard,
  Phone,
} from "lucide-react";

import { toast } from "sonner";
import { login as loginUser, register as registerUser, logout as logoutUser, getBookings, initiatePayment, refreshPaymentStatus, updateProfile } from "../service";


const PENDING_BOOKING_KEY = "zara-homes-pending-booking";

function getPendingBooking() {
  try {
    return JSON.parse(localStorage.getItem(PENDING_BOOKING_KEY) || "null");
  } catch {
    return null;
  }
}

function getPostAuthDestination(location) {
  const pending = getPendingBooking();
  return {
    path:
      location.state?.next ||
      (pending?.propertyId ? `/properties/${pending.propertyId}` : "/dashboard"),
    booking:
      location.state?.booking ||
      (pending
        ? {
            checkIn: pending.checkIn,
            checkOut: pending.checkOut,
            guests: pending.guests,
          }
        : undefined),
  };
}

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
            await loginUser(d.get("email"), d.get("password"));
            toast.success("You are signed in.");
            const destination = getPostAuthDestination(location);
            navigate(destination.path, {
              replace: true,
              state: { booking: destination.booking },
            });
          } catch (error) {
            const message = error.response?.data?.detail
              || error.response?.data?.non_field_errors?.[0]
              || "Could not sign in. Check your email and password.";
            toast.error(message);
          }
        }}
        className="mt-8 space-y-5"
      >

        <label className="block text-sm font-semibold dark:text-white">
          Email address

          <input
            required
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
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
              email: d.get("email"),
              password: d.get("password"),
              full_name: d.get("name"),
            });
            toast.success("Your account has been created.");
            const destination = getPostAuthDestination(location);
            navigate(destination.path, {
              replace: true,
              state: { booking: destination.booking },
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
          toast.error("Password reset is not yet available from the connected backend. Please contact Zara Homes for assistance.");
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


// Booking requests saved in this browser are shown until the backend
// provides the user's verified booking history.
function getUserKey() {
  try {
    const user = JSON.parse(localStorage.getItem("zara-homes-user") || "null");
    return String(user?.id || user?.username || user?.email || "guest");
  } catch {
    return "guest";
  }
}

function getAccountUser() {
  try {
    const user = JSON.parse(localStorage.getItem("zara-homes-user") || "null");
    return user && typeof user === "object" && !Array.isArray(user) ? user : {};
  } catch {
    return {};
  }
}

function mapBooking(booking) {
  const room = booking.room_details || (booking.room && typeof booking.room === "object" ? booking.room : {});
  const paid = String(booking.payment_status || "pending").toLowerCase() === "paid";
  return {
    ...booking,
    ref: `ZH-${booking.id}`,
    propertyId: typeof booking.room === "number" ? booking.room : room.id,
    property: room.name || `Room ${typeof booking.room === "number" ? booking.room : room.id || ""}`,
    currency: room.currency === "KSH" ? "KES" : (room.currency || "KES"),
    image: room.images?.[0]?.image || room.image || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80",
    checkIn: booking.check_in,
    checkOut: booking.check_out,
    amount: Number(booking.total_price || 0),
    paymentStatus: paid ? "Paid" : booking.payment_status || "Pending",
    status: booking.check_out < new Date().toISOString().slice(0, 10) ? "Completed" : "Confirmed",
    createdAt: booking.created_at,
    guests: booking.guests || 1,
  };
}

function BookingEmptyState({ history }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center dark:border-slate-700 dark:bg-[#14283b]">
      <CalendarDays className="mx-auto text-slate-400" size={30} />
      <h3 className="mt-4 font-heading text-lg font-bold text-ink dark:text-white">
        {history ? "No completed stays yet" : "No bookings yet"}
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {history
          ? "Completed reservations will appear here after they are confirmed by Zara Homes."
          : "When you save a booking request, you will find it here."}
      </p>
      <Link
        to="/properties"
        className="mt-5 inline-flex rounded-full bg-brand px-5 py-3 text-sm font-bold text-white"
      >
        Explore houses
      </Link>
    </div>
  );
}

function SideLayout({ children }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const user = getAccountUser();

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
        className={`fixed inset-y-0 left-0 z-40 w-[min(86vw,18rem)] overflow-y-auto bg-white p-5 pb-24 transition-transform dark:bg-[#101e2c] lg:hidden ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close dashboard menu"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </div>
        {side}
      </aside>

      <main className="min-h-screen min-w-0 lg:pl-64">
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

        <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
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


function formatBookingDate(value) {
  if (!value) return "Not provided";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-KE", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

function BookingCard({ b }) {
  const [showPayment, setShowPayment] = useState(false);
  const [phone, setPhone] = useState("0743651359");
  const [paying, setPaying] = useState(false);
  const [checkoutId, setCheckoutId] = useState("");
  const [paymentState, setPaymentState] = useState(String(b.paymentStatus || "pending").toLowerCase());
  const paid = paymentState === "paid" || paymentState === "completed";

  async function startPayment(event) {
    event.preventDefault();
    if (!/^0[17]\d{8}$/.test(phone) && !/^254[17]\d{8}$/.test(phone)) {
      toast.error("Enter a valid Kenyan M-Pesa number.");
      return;
    }
    setPaying(true);
    try {
      const result = await initiatePayment(b.id, phone);
      setCheckoutId(result.checkout_request_id);
      setPaymentState("pending");
      toast.info("M-Pesa prompt sent. Enter your PIN on your phone.");
      setShowPayment(false);
    } catch (error) {
      toast.error(error.response?.data?.error || "Could not start M-Pesa payment.");
    } finally {
      setPaying(false);
    }
  }

  useEffect(() => {
    if (!checkoutId || paid) return undefined;
    let attempts = 0;
    const timer = window.setInterval(async () => {
      attempts += 1;
      try {
        const status = await refreshPaymentStatus(checkoutId);
        const value = String(status.status || "pending").toLowerCase();
        setPaymentState(value);
        if (["completed", "paid"].includes(value)) {
          toast.success("Payment confirmed by Zara Homes.");
          window.clearInterval(timer);
        } else if (["failed", "canceled"].includes(value)) {
          toast.error(`Payment ${value}. You can try again.`);
          window.clearInterval(timer);
        }
      } catch { /* Keep waiting while the server processes the callback. */ }
      if (attempts >= 24) window.clearInterval(timer);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [checkoutId, paid]);

  const paymentLabel = paid ? "Paid" : paymentState === "failed" ? "Failed" : paymentState === "canceled" ? "Cancelled" : "Pending";

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#14283b]">
      <div className="flex flex-col gap-4 sm:flex-row">
        <img src={b.image} alt={b.property} className="h-44 w-full rounded-xl object-cover sm:h-36 sm:w-44" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-slate-500">{b.ref}</span><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">{b.status}</span></div>
          <h3 className="mt-2 font-heading text-lg font-bold text-ink dark:text-white">{b.property}</h3>
          <p className="mt-2 flex items-center gap-2 text-sm text-slate-500"><CalendarDays size={15} />{formatBookingDate(b.checkIn)} – {formatBookingDate(b.checkOut)}</p>
          <p className="mt-2 text-sm font-bold text-brand dark:text-blue-300">{b.currency || "KES"} {Number(b.amount || 0).toLocaleString("en-KE")}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${paid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>Payment: {paymentLabel}</span>{checkoutId && <span className="text-xs text-slate-500">Checking payment confirmation…</span>}</div>
          {!paid && <button type="button" onClick={() => setShowPayment((value) => !value)} className="mt-4 rounded-full bg-brand px-4 py-2.5 text-xs font-bold text-white"><CreditCard size={14} className="mr-1 inline" /> Pay with M-Pesa</button>}
          {showPayment && <form onSubmit={startPayment} className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4 dark:border-slate-700 dark:bg-slate-900"><label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">M-Pesa phone number<input value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 dark:border-slate-700" placeholder="0743651359" required /></label><div className="mt-3 flex gap-2"><button disabled={paying} className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-white disabled:opacity-60">{paying ? "Sending prompt…" : "Send STK prompt"}</button><button type="button" onClick={() => setShowPayment(false)} className="rounded-full border px-4 py-2 text-xs dark:border-slate-600 dark:text-white">Cancel</button></div></form>}
          <p className="mt-3 text-xs text-slate-500">Booked on: {b.createdAt ? new Date(b.createdAt).toLocaleDateString("en-KE") : "Date unavailable"}</p>
        </div>
      </div>
    </article>
  );
}

export function Dashboard() {
  const user = getAccountUser();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    getBookings().then((items) => setBookings(items.map(mapBooking))).catch(() => setError("Your bookings could not be loaded. Please try again." )).finally(() => setLoading(false));
  }, []);
  const upcoming = bookings.filter((booking) => booking.checkOut >= new Date().toISOString().slice(0, 10));
  const history = bookings.filter((booking) => booking.checkOut < new Date().toISOString().slice(0, 10));
  return <SideLayout>
    <Title title={`Welcome back, ${(user.full_name || user.email || "Guest").split(" ")[0]}`} copy="Your reservations and payment activity, straight from your Zara Homes account." />
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">{[["Total bookings", bookings.length, CalendarDays],["Upcoming stays", upcoming.length, Clock3],["Past stays", history.length, History]].map(([label, count, Icon]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#14283b]"><Icon className="text-brand dark:text-blue-300" /><p className="mt-4 font-heading text-3xl font-extrabold text-ink dark:text-white">{String(count).padStart(2,"0")}</p><p className="mt-1 text-sm text-slate-500">{label}</p></div>)}</div>
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3"><h2 className="font-heading text-lg font-bold text-ink dark:text-white">Recent bookings</h2><Link to="/dashboard/bookings" className="text-sm font-bold text-brand dark:text-blue-300">View all</Link></div>
    {loading && <p className="py-10 text-sm text-slate-500">Loading your bookings…</p>}{error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
    {!loading && !error && <div className="mt-4 space-y-4">{bookings.slice(0,3).map((booking) => <BookingCard key={booking.id} b={booking} />)}{!bookings.length && <BookingEmptyState history={false} />}</div>}
    <div className="mt-8 rounded-2xl bg-brand p-5 text-white sm:p-6"><p className="text-xs font-bold uppercase tracking-widest text-blue-200">READY FOR ANOTHER GETAWAY?</p><h2 className="mt-2 font-heading text-xl font-bold sm:text-2xl">Find your next favourite place.</h2><Link to="/properties" className="mt-4 inline-flex rounded-full bg-white px-5 py-3 text-sm font-bold text-brand">Explore houses →</Link></div>
  </SideLayout>;
}

export function BookingList({ history = false }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => { getBookings().then((items) => setBookings(items.map(mapBooking))).catch(() => setError("Booking history could not be loaded from the server.")).finally(() => setLoading(false)); }, []);
  const today = new Date().toISOString().slice(0,10);
  const list = bookings.filter((booking) => history ? booking.checkOut < today : booking.checkOut >= today);
  return <SideLayout><Title title={history ? "Booking history" : "My bookings"} copy={history ? "Your previous stays and their payment records." : "Your upcoming reservations and payment status."} />{loading && <p className="py-10 text-sm text-slate-500">Loading bookings…</p>}{error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}{!loading && !error && (list.length ? <div className="space-y-4">{list.map((booking) => <BookingCard key={booking.id} b={booking} />)}</div> : <BookingEmptyState history={history} />)}</SideLayout>;
}

export function Saved() {
  return <SideLayout><Title title="Saved properties" copy="Your saved stays will appear here when the favourites feature is enabled." /><div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center dark:border-slate-700 dark:bg-[#14283b]"><Heart className="mx-auto text-slate-400" size={30} /><h3 className="mt-4 font-heading text-lg font-bold text-ink dark:text-white">No saved stays yet</h3><p className="mt-2 text-sm text-slate-500">Browse the property catalogue to discover your next stay.</p><Link to="/properties" className="mt-5 inline-flex rounded-full bg-brand px-5 py-3 text-sm font-bold text-white">Explore houses</Link></div></SideLayout>;
}

export function Profile() {
  const user = getAccountUser();
  const [saving, setSaving] = useState(false);
  return <SideLayout><Title title="My profile" copy="Update the personal details linked to your Zara Homes account." /><form onSubmit={async (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); setSaving(true); try { const updated = await updateProfile({ full_name: form.get("name"), email: form.get("email") }); toast.success("Profile updated."); window.location.reload(); } catch (error) { toast.error(error.response?.data?.email?.[0] || error.response?.data?.email || "Could not update your profile."); } finally { setSaving(false); } }} className="max-w-2xl space-y-5 rounded-2xl bg-white p-6 dark:bg-[#14283b]"><label className="block text-sm font-semibold dark:text-white">Full name<input name="name" defaultValue={user.full_name || ""} required className="mt-2 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 font-normal dark:border-slate-700" /></label><label className="block text-sm font-semibold dark:text-white">Email address<input name="email" type="email" defaultValue={user.email || ""} required className="mt-2 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 font-normal dark:border-slate-700" /></label><button disabled={saving} className="rounded-full bg-brand px-6 py-3 text-sm font-bold text-white disabled:opacity-60">{saving ? "Saving…" : "Save changes"}</button></form></SideLayout>;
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

        <div className="flex items-center justify-between rounded-2xl bg-white p-6 dark:bg-[#14283b]">
          <div><h3 className="font-bold dark:text-white">Appearance</h3><p className="text-sm text-slate-500">Switch between light and dark mode.</p></div>
          <button type="button" onClick={() => { const dark = !document.documentElement.classList.contains("dark"); document.documentElement.classList.toggle("dark", dark); localStorage.setItem("zara-homes-theme", dark ? "dark" : "light"); window.dispatchEvent(new Event("zara-theme-change")); }} className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-slate-600 dark:text-white">Toggle theme</button>
        </div>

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
