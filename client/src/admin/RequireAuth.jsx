import { Navigate, useLocation } from "react-router-dom";
import { LoadingState } from "../components/common";
import { useAuth } from "./AuthContext.jsx";

// Route guard. Usage:  <RequireAuth><SomePage /></RequireAuth>
// Optional:            <RequireAuth roles={["admin"]}>...</RequireAuth>
export default function RequireAuth({ children, roles }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <LoadingState message="Checking your login..." />;
  if (!user) return <Navigate to="/admin/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/admin" replace />;
  return children;
}
