import mongoose from "mongoose";

const tripSchema = new mongoose.Schema(
  {
    businessId: { type: String, default: "main", index: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    region: {
      type: String,
      required: true,
      enum: ["hunza", "skardu", "ghizer", "astore", "diamer", "swat", "neelum", "naran", "chitral"],
    },
    tripType: { type: String, required: true, enum: ["adventure", "trekking", "cultural", "wildlife"] },
    category: { type: String, required: true, enum: ["family", "honeymoon", "corporate", "university", "friends"] },
    seasons: { type: [String], default: [] },
    durationDays: { type: Number, required: true, min: 1 },
    basePricePerPerson: { type: Number, required: true, min: 0 },
    sharedCost: { type: Number, default: 0, min: 0 },
    isByAir: { type: Boolean, default: false },
    summary: { type: String, default: "", maxlength: 500 },
    overview: { type: String, default: "" },
    itinerary: [{ day: Number, title: String, description: String, _id: false }],
    inclusions: { type: [String], default: [] },
    exclusions: { type: [String], default: [] },
    activities: { type: [String], default: [] },
    faqs: [{ question: String, answer: String, _id: false }],
    images: { type: [String], default: [] },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

tripSchema.index({ businessId: 1, slug: 1 }, { unique: true });

export default mongoose.model("Trip", tripSchema);
