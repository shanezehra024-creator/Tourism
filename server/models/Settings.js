import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema(
  {
    businessId: { type: String, default: "main", unique: true },
    businessName: { type: String, default: "Northern Trails", trim: true },
    tagline: { type: String, default: "" },
    phone: { type: String, default: "" },
    whatsapp: { type: String, default: "" }, // digits only, e.g. 923001234567
    email: { type: String, default: "" },
    address: { type: String, default: "" },
    socials: {
      instagram: { type: String, default: "" },
      facebook: { type: String, default: "" },
      tiktok: { type: String, default: "" },
    },
    stats: {
      happyTravelers: { type: Number, default: 0 },
      toursDone: { type: Number, default: 0 },
      positivePercent: { type: Number, default: 0 },
      yearsExperience: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

export default mongoose.model("Settings", settingsSchema);
