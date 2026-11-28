import { useId, useState } from "react";
import { uploadImage, resolveImageUrl } from "../services/uploadApi.js";
import "./imageUploader.css";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

// Photo picker for the admin forms (owner: Person 2, free for Person 1 to use in the trip form).
//   <ImageUploader images={form.images} onChange={(images) => setForm({ ...form, images })} />
// images: array of image paths ("/uploads/..." or "/images/..."). onChange gets the NEW array.
// Removing a photo only takes it off this list; the file stays on the server.
export default function ImageUploader({ images = [], onChange, max = 6, label = "Photos" }) {
  const uid = useId();
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleChange(e) {
    const picked = Array.from(e.target.files || []);
    e.target.value = ""; // lets the same file be chosen again later
    if (picked.length === 0) return;

    setError("");
    const room = max - images.length;
    if (picked.length > room) {
      setError(`You can add ${room} more photo${room === 1 ? "" : "s"} (maximum ${max}).`);
      return;
    }
    for (const file of picked) {
      if (!ALLOWED.includes(file.type)) return setError(`"${file.name}" is not a JPG, PNG or WebP image.`);
      if (file.size > MAX_BYTES) return setError(`"${file.name}" is too large. The limit is 5 MB.`);
    }

    setIsUploading(true);
    const added = [];
    try {
      for (const file of picked) added.push((await uploadImage(file)).url); // one at a time
    } catch (err) {
      setError(err.message);
    } finally {
      setIsUploading(false);
      if (added.length) onChange([...images, ...added]); // keep the ones that did upload
    }
  }

  const remove = (index) => onChange(images.filter((_, i) => i !== index));

  return (
    <div>
      <div className="form-label">{label}</div>

      {images.length > 0 && (
        <div className="image-uploader-grid">
          {images.map((path, i) => (
            <div className="image-uploader-tile" key={`${path}-${i}`}>
              <img src={resolveImageUrl(path)} alt={`Photo ${i + 1}`} />
              <button type="button" className="image-uploader-remove" onClick={() => remove(i)} aria-label={`Remove photo ${i + 1}`}>×</button>
            </div>
          ))}
        </div>
      )}

      {images.length < max && (
        <>
          <label htmlFor={`${uid}-file`} className={`btn btn-outline-secondary btn-sm${isUploading ? " disabled" : ""}`}>
            {isUploading ? "Uploading..." : "Add photos"}
          </label>
          <input id={`${uid}-file`} type="file" accept="image/jpeg,image/png,image/webp" multiple className="visually-hidden"
            onChange={handleChange} disabled={isUploading} />
        </>
      )}

      <div className="image-uploader-hint mt-2">JPG, PNG or WebP, up to 5 MB each. {images.length} of {max} added.</div>
      {error && <div className="admin-alert-error mt-2" role="alert">{error}</div>}
    </div>
  );
}
