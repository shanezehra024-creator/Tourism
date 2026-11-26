// One Axios instance for the whole client (SHARED.md section 7).
// The response interceptor already unwraps { success, data }, so every *Api.js function
// can simply `return http.get(...)` and gets the `data` part, or an Error(message) is thrown.
import axios from "axios";

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 15000,
});

// Admin requests carry the login token. Person 2's login code must store it under the key "token".
http.interceptors.request.use((config) => {
  let token = null;
  try { token = localStorage.getItem("token"); } catch { /* storage blocked */ }
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (body && body.success === false) return Promise.reject(new Error(body.message || "Request failed"));
    return body && "data" in body ? body.data : body;
  },
  (error) => {
    let message = error.response?.data?.message;
    if (!message) {
      if (error.code === "ECONNABORTED") message = "The server took too long to answer. Please try again.";
      else if (error.request && !error.response) message = "Cannot reach the server. Check your connection.";
      else message = error.message || "Something went wrong.";
    }
    return Promise.reject(new Error(message));
  }
);

export default http;
