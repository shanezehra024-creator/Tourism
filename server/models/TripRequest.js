import mongoose from "mongoose";

const tripRequestSchema = new mongoose.Schema(
  {
    businessId: { type: String, default: "main", index: true },
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: "Trip" }, // optional: general contact form has no trip
    departureId: { type: mongoose.Schema.Types.ObjectId, ref: "Departure" },
    customerName: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    groupSize: { type: Number, required: true, min: 1, max: 12 },
    budgetPerPerson: { type: Number, min: 0 },
    notes: { type: String, maxlength: 1000 },
    estimatedPricePerPerson: { type: Number, default: 0 },
    status: { type: String, enum: ["pending", "approved", "declined", "contacted"], default: "pending", index: true },
  },
  { timestamps: true }
);

export default mongoose.model("TripRequest", tripRequestSchema);
