// Login functions + token storage (owner: Person 2). Signatures are fixed by SHARED.md section 7.
import { http, unwrap, toError } from "./apiUtils.js";

const TOKEN_KEY = "adminToken";

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY);
export const storeToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearStoredToken = () => localStorage.removeItem(TOKEN_KEY);

// From now on every request carries the login token (if there is one).
// Added here so Person 1's http.js does not need to change.
http.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// login(email, password) -> { token, user }
export async function login(email, password) {
  try {
    return unwrap(await http.post("/auth/login", { email, password }));
  } catch (err) {
    throw toError(err);
  }
}

// getMe() -> the logged-in user
export async function getMe() {
  try {
    return unwrap(await http.get("/auth/me"));
  } catch (err) {
    throw toError(err);
  }
}
