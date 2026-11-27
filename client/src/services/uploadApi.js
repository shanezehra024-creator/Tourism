// Image upload (owner: Person 2). The server route POST /api/admin/upload is built in a later step.
import { http, unwrap, toError } from "./apiUtils.js";

// uploadImage(file) -> { url }   (file comes from an <input type="file">)
export async function uploadImage(file) {
  try {
    const form = new FormData();
    form.append("image", file);
    return unwrap(await http.post("/admin/upload", form, { headers: { "Content-Type": "multipart/form-data" } }));
  } catch (err) {
    throw toError(err);
  }
}
