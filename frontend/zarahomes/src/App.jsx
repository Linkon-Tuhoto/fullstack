import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { WHATSAPP_NUMBER } from "./config";
import { api } from "./api";
import { motion, useScroll, useSpring } from "framer-motion";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Hero from "./components/Hero";
import { AboutSection, CTA, Experiences, FAQ, Featured, Reviews, TrustSection } from "./components/Sections";
import { ContactPage, PropertiesPage, PropertyDetails, ContactSection } from "./pages/PublicPages";
import { BookingList, Dashboard, ForgotPassword, Login, Profile, Register, Saved, Settings } from "./pages/AccountPages";


function BackButton() {
  const location = useLocation();

  if (location.pathname === "/") return null;

  function goBack() {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.assign("/");
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pt-5 md:px-8">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-brand hover:text-brand dark:border-slate-700 dark:bg-[#14283b] dark:text-slate-200 dark:hover:text-blue-300"
      >
        <ArrowLeft size={17} />
        Back
      </button>
    </div>
  );
}

function WhatsAppButton() {
  const location = useLocation();
  const [show, setShow] = useState(location.pathname !== "/");

  useEffect(() => {
    if (location.pathname !== "/") {
      setShow(true);
      return;
    }

    const hero = document.querySelector("#home-hero");
    if (!hero) {
      setShow(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setShow(!entry.isIntersecting),
      { threshold: 0.08 }
    );

    observer.observe(hero);
    return () => observer.disconnect();
  }, [location.pathname]);

  if (!show) return null;

  const message = encodeURIComponent(
    "Hello Zara Homes, I have an enquiry about your properties."
  );

  return (
    <a
      href={`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with Zara Homes on WhatsApp"
      className="fixed bottom-6 right-5 z-50 flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-bold text-white shadow-xl transition hover:-translate-y-1 hover:bg-[#1ebe5d] sm:bottom-8 sm:right-8"
    >
      <MessageCircle size={21} />
      <span>WhatsApp us</span>
    </a>
  );
}

function ProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });

  return (
    <motion.div
      className="fixed left-0 right-0 top-0 z-[60] h-[3px] origin-left bg-blue-400"
      style={{ scaleX }}
    />
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}

function PublicLayout({ theme, toggleTheme, children }) {
  return (
    <>
      <Navbar theme={theme} toggleTheme={toggleTheme} />
      <main>{children}</main>
      <Footer />
    </>
  );
}

function HomePage() {
  return (
    <>
      <Hero />
      <TrustSection />
      <Featured />
      <Experiences />
      <AboutSection />
      <Reviews />
      <FAQ />
      <CTA />
      <ContactSection />
    </>
  );
}

function ProtectedRoute({ children }) {
  const [verified, setVerified] = useState(false);
  const [valid, setValid] = useState(false);
  const location = useLocation();

  useEffect(() => {
    let active = true;
    if (!localStorage.getItem("access")) {
      setVerified(true);
      setValid(false);
      return undefined;
    }
    api.get("/me/")
      .then(() => { if (active) setValid(true); })
      .catch(() => {
        localStorage.removeItem("access");
        localStorage.removeItem("zara-homes-user");
        if (active) setValid(false);
      })
      .finally(() => { if (active) setVerified(true); });
    return () => { active = false; };
  }, []);

  if (!verified) return <div className="grid min-h-screen place-items-center bg-[#f7f9fc] text-sm text-slate-500 dark:bg-[#0d1926] dark:text-slate-300">Checking your session…</div>;
  return valid ? children : <Navigate to="/login" replace state={{ next: location.pathname }} />;
}

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem("zara-homes-theme") || "light");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("zara-homes-theme", theme);
  }, [theme]);

  useEffect(() => {
    const syncTheme = () => setTheme(localStorage.getItem("zara-homes-theme") || "light");
    window.addEventListener("zara-theme-change", syncTheme);
    return () => window.removeEventListener("zara-theme-change", syncTheme);
  }, []);

  const toggleTheme = () => setTheme((current) => current === "light" ? "dark" : "light");
  const publicPage = (page) => <PublicLayout theme={theme} toggleTheme={toggleTheme}>{page}</PublicLayout>;

  return (
    <>
      <ScrollToTop />
      <ProgressBar />
      <BackButton />
      <WhatsAppButton />
      <Toaster position="top-right" richColors theme={theme} />
      <Routes>
        <Route path="/" element={publicPage(<HomePage />)} />
        <Route path="/properties" element={publicPage(<PropertiesPage />)} />
        <Route path="/properties/:id" element={publicPage(<PropertyDetails />)} />
        <Route path="/experiences" element={publicPage(<><Experiences /><CTA /></>)} />
        <Route path="/about" element={publicPage(<><AboutSection /><Reviews /></>)} />
        <Route path="/contact" element={publicPage(<ContactPage />)} />
        <Route path="/faq" element={publicPage(<FAQ />)} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/dashboard/bookings" element={<ProtectedRoute><BookingList /></ProtectedRoute>} />
        <Route path="/dashboard/history" element={<ProtectedRoute><BookingList history /></ProtectedRoute>} />
        <Route path="/dashboard/saved" element={<ProtectedRoute><Saved /></ProtectedRoute>} />
        <Route path="/dashboard/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/dashboard/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="*" element={<div className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="font-heading text-4xl font-extrabold">Page not found</h1><Link to="/" className="mt-5 inline-block text-brand">Return home</Link></div></div>} />
      </Routes>
    </>
  );
}
