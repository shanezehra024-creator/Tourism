// Image upload (owner: Person 2). Server route: POST /api/admin/upload (needs login).
import { http, unwrap, toError } from "./apiUtils.js";

// uploadImage(file) -> { url }   e.g. { url: "/uploads/3f2a....jpg" }
// Save that url text in the trip (trip.images). It stays valid wherever the site is hosted.
export async function uploadImage(file) {
  try {
    const form = new FormData();
    form.append("image", file);
    return unwrap(await http.post("/admin/upload", form, { headers: { "Content-Type": "multipart/form-data" } }));
  } catch (err) {
    throw toError(err);
  }
}

// resolveImageUrl(path) -> something an <img src="..."> can load.
// Uploaded images live on the API server, so "/uploads/x.jpg" needs the server's address in front.
// Photos that ship with the website, like "/images/hunza-1.jpg", are returned unchanged.
//   <img src={resolveImageUrl(trip.images[0])} />
export function resolveImageUrl(path) {
  if (!path || !path.startsWith("/uploads/")) return path;
  const apiOrigin = String(http.defaults?.baseURL || "").replace(/\/api\/?$/, "");
  return apiOrigin + path;
}
