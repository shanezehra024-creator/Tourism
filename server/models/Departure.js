import mongoose from "mongoose";

const departureSchema = new mongoose.Schema(
  {
    businessId: { type: String, default: "main", index: true },
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: "Trip", required: true, index: true },
    startDate: { type: Date, required: true },
    totalSeats: { type: Number, required: true, min: 1 },
    seatsLeft: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["open", "full", "closed"], default: "open" },
  },
  { timestamps: true }
);

export default mongoose.model("Departure", departureSchema);
