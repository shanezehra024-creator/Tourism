import { createContext, useContext, useEffect, useState } from "react";
import { login, getMe, getStoredToken, storeToken, clearStoredToken } from "../services/authApi.js";

const AuthContext = createContext(null);

// Wraps the admin area. Keeps "who is logged in" in one place.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // If a token is saved we must check it with the server before deciding "logged in or not"
  const [isLoading, setIsLoading] = useState(Boolean(getStoredToken()));

  useEffect(() => {
    if (!getStoredToken()) return;
    getMe()
      .then(setUser)
      .catch(() => clearStoredToken()) // expired or invalid token
      .finally(() => setIsLoading(false));
  }, []);

  async function loginUser(email, password) {
    const data = await login(email, password);
    storeToken(data.token);
    setUser(data.user);
    return data.user;
  }

  function logoutUser() {
    clearStoredToken();
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, isLoading, loginUser, logoutUser }}>{children}</AuthContext.Provider>;
}

// useAuth() -> { user, isLoading, loginUser, logoutUser }
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider> (it is inside AdminRoutes)");
  return ctx;
}
