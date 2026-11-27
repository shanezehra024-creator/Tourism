import ContactPage from "./features/bookings/pages/ContactPage.jsx";
import AdminRoutes from "./admin/AdminRoutes.jsx";
import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import "./styles/common.css";
import { LangProvider } from "./i18n/LangContext";
import { Footer, Navbar } from "./components/common";
import StyleGuidePage from "./features/trips/pages/StyleGuidePage";
import NotFoundPage from "./features/trips/pages/NotFoundPage";

function ScrollManager() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash, key]);

  return null;
}

function Layout() {
  const isAdmin = useLocation().pathname.startsWith("/admin");

  return (
    <>
      <ScrollManager />
      {!isAdmin && <Navbar />}

      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/style-guide" replace />} />
          <Route path="/style-guide" element={<StyleGuidePage />} />
                  <Route path="*" element={<NotFoundPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/admin/*" element={<AdminRoutes />} />
        </Routes>
      </main>

      {!isAdmin && <Footer />}
    </>
  );
}

export default function App() {
  return (
    <LangProvider>
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    </LangProvider>
  );
}