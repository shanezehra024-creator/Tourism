import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./AuthContext.jsx";
import RequireAuth from "./RequireAuth.jsx";
import AdminLayout from "./AdminLayout.jsx";
import LoginPage from "./LoginPage.jsx";
import OverviewPage from "../features/bookings/admin/OverviewPage.jsx";
import RequestsManagerPage from "../features/bookings/admin/RequestsManagerPage.jsx";
import NoticeEditorPage from "../features/content/admin/NoticeEditorPage.jsx";
import KnowledgeEditorPage from "../features/content/admin/KnowledgeEditorPage.jsx";
import SettingsEditorPage from "../features/content/admin/SettingsEditorPage.jsx";
import TeamEditorPage from "../features/content/admin/TeamEditorPage.jsx";
import TripsManagerPage from "../features/trips/admin/TripsManagerPage.jsx";
import DeparturesManagerPage from "../features/trips/admin/DeparturesManagerPage.jsx";
import ReviewsManagerPage from "../features/trips/admin/ReviewsManagerPage.jsx";
import ContentManagerPage from "../features/trips/admin/ContentManagerPage.jsx";

// Mounted in App.jsx with ONE line:   <Route path="/admin/*" element={<AdminRoutes />} />
// Person 1's pages live in features/trips/admin/. Person 2's pages live in
// features/bookings/admin/ and features/content/admin/.
export default function AdminRoutes() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<LoginPage />} />

        <Route element={<RequireAuth><AdminLayout /></RequireAuth>}>
          <Route index element={<OverviewPage />} />
          <Route path="requests" element={<RequestsManagerPage />} />
          <Route path="trips" element={<TripsManagerPage />} />
          <Route path="departures" element={<DeparturesManagerPage />} />
          <Route path="reviews" element={<ReviewsManagerPage />} />
          <Route path="content" element={<ContentManagerPage />} />
          <Route path="notice" element={<NoticeEditorPage />} />
          <Route path="knowledge" element={<KnowledgeEditorPage />} />
          <Route path="team" element={<TeamEditorPage />} />
          <Route path="settings" element={<SettingsEditorPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AuthProvider>
  );
}