import multer from "multer";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ok, fail, asyncHandler } from "../../utils/respond.js";

// Images are saved in server/uploads and served by index.js at /uploads/<name>.
const UPLOAD_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "uploads");
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];

// The file is held in memory first, checked, and only then written to disk. A bad file never touches the disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (req, file, cb) =>
    ALLOWED_MIME.includes(file.mimetype)
      ? cb(null, true)
      : cb(Object.assign(new Error("Only JPG, PNG or WebP images are allowed."), { status: 400 })),
}).single("image");

// Turns multer's errors into our normal { success:false, message } replies
export function receiveImage(req, res, next) {
  upload(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      return fail(
        res,
        err.code === "LIMIT_FILE_SIZE" ? "That image is too large. The limit is 5 MB." : "Upload failed. Send one image in the 'image' field.",
        400
      );
    }
    return fail(res, err.message || "Upload failed.", err.status || 400);
  });
}

// What the file REALLY is, judged by its first bytes. The name and the browser's "type" can be faked.
function detectType(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  return null;
}

// POST /api/admin/upload   (multipart form, field "image")   ->  { url: "/uploads/<random>.jpg" }
export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) return fail(res, "Choose an image to upload.", 400);

  const extension = detectType(req.file.buffer);
  if (!extension) return fail(res, "That file is not a valid JPG, PNG or WebP image.", 400);

  // We choose the file name (random), so nobody can overwrite files or sneak in a path like ../../index.js
  const fileName = `${randomUUID()}.${extension}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, fileName), req.file.buffer);

  return ok(res, { url: `/uploads/${fileName}` }, 201);
});
