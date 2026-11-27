// Small helpers shared by authApi.js and uploadApi.js (owner: Person 2).
// They work whether Person 1's http.js hands back the raw Axios response or already
// unwraps it, so we never double-unwrap.
import * as httpModule from "./http.js";

// Finds the Axios instance whether http.js exports it as default or by name.
export const http =
  httpModule.default ?? Object.values(httpModule).find((v) => v && typeof v.get === "function");

// Server format is { success: true, data } (SHARED.md section 5). Return just the data.
export function unwrap(response) {
  const body = response && response.status !== undefined && response.headers ? response.data : response;
  if (body && typeof body === "object" && "success" in body) return body.data;
  return body;
}

// Turn any failure into a plain Error carrying the server's message.
export function toError(err) {
  const message = err?.response?.data?.message || err?.message || "Something went wrong";
  return new Error(message);
}
