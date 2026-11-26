import mongoose from "mongoose";

const destinationSchema = new mongoose.Schema(
  {
    businessId: { type: String, default: "main", index: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    tagline: { type: String, default: "" },
    image: { type: String, default: "" },
    highlights: { type: [String], default: [] },
    region: {
      type: String,
      required: true,
      enum: ["hunza", "skardu", "ghizer", "astore", "diamer", "swat", "neelum", "naran", "chitral"],
    },
  },
  { timestamps: true }
);

destinationSchema.index({ businessId: 1, slug: 1 }, { unique: true });

export default mongoose.model("Destination", destinationSchema);
