import mongoose from "mongoose";

const galleryImageSchema = new mongoose.Schema(
  {
    businessId: { type: String, default: "main", index: true },
    url: { type: String, required: true },
    caption: { type: String, default: "" },
    region: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("GalleryImage", galleryImageSchema);
