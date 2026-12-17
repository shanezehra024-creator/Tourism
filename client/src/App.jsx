// OWNER: Person 1. Person 2 may add ONE line per route (admin routes, contact, faq) and must tell Person 1.
import AdminShortcut from "./features/content/components/AdminShortcut.jsx";
import FaqPage from "./features/content/pages/FaqPage.jsx";
import NoticeBanner from "./features/content/components/NoticeBanner.jsx";
import WhatsAppFloat from "./features/content/components/WhatsAppFloat.jsx";
import ChatWidget from "./features/content/components/ChatWidget.jsx";
import TripsPage from "./features/trips/pages/TripsPage";
import TripDetailPage from "./features/trips/pages/TripDetailPage";
import DestinationsPage from "./features/trips/pages/DestinationsPage";
import GalleryPage from "./features/trips/pages/GalleryPage";
import AboutPage from "./features/trips/pages/AboutPage";
import ErrorBoundary from "./components/common/ErrorBoundary";
import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import "./styles/common.css";
import { LangProvider } from "./i18n/LangContext";
import { Footer, Navbar } from "./components/common";
import HomePage from "./features/trips/pages/HomePage";
import StyleGuidePage from "./features/trips/pages/StyleGuidePage";
import NotFoundPage from "./features/trips/pages/NotFoundPage";
import AdminRoutes from "./admin/AdminRoutes.jsx";
import ContactPage from "./features/bookings/pages/ContactPage.jsx";
import { DeparturesProvider } from "./features/trips/DeparturesProvider";
import "./styles/summit.css"; // Summit Night look for the public site (loaded last so it wins)

// Scroll to the top on every page change, or to the #section when the link has one.
function ScrollManager() {
    const { pathname, hash, key } = useLocation();
    useEffect(() => {
        if (hash) {
            const el = document.getElementById(hash.slice(1));
            if (el) { el.scrollIntoView(); return; }
        }
        window.scrollTo(0, 0);
    }, [pathname, hash, key]);
    return null;
}

function Layout() {
    const location = useLocation();
    const isAdmin = location.pathname.startsWith("/admin"); // admin pages use P2's AdminLayout instead
    // Summit Night applies to the public site only; the admin dashboard keeps its own look.
    useEffect(() => {
        const html = document.documentElement;
        html.dataset.area = isAdmin ? "admin" : "site";
        if (isAdmin) html.removeAttribute("data-bs-theme"); else html.dataset.bsTheme = "dark";
    }, [isAdmin]);
    return (
        <>
            <ScrollManager />
            {!isAdmin && <Navbar />}
            <main key={location.pathname} className="page-enter">
                <ErrorBoundary resetKey={location.key}>
                    <Routes>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/trips" element={<TripsPage />} />
                        <Route path="/trips/:slug" element={<TripDetailPage />} />
                        <Route path="/style-guide" element={<StyleGuidePage />} />
                        <Route path="/destinations" element={<DestinationsPage />} />
                        <Route path="/gallery" element={<GalleryPage />} />
                        <Route path="/about" element={<AboutPage />} />

                        {/* P2 routes */}
                        <Route path="/contact" element={<ContactPage />} />
                        <Route path="/faq" element={<FaqPage />} />
                        <Route path="/admin/*" element={<AdminRoutes />} />

                        <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                </ErrorBoundary>
            </main>
            <NoticeBanner />
            <WhatsAppFloat />
            <ChatWidget />
            <AdminShortcut/>
            {!isAdmin && <Footer />}
        </>
    );
}

export default function App() {
    return (
        <LangProvider>
            <BrowserRouter>
                <DeparturesProvider>
                    <Layout />
                </DeparturesProvider>
            </BrowserRouter>
        </LangProvider>
    );
}