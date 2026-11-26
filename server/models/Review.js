import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    businessId: { type: String, default: "main", index: true },
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: "Trip" }, // optional
    authorName: { type: String, required: true, trim: true, maxlength: 100 },
    authorRole: { type: String, default: "", maxlength: 100 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, maxlength: 1000 },
    isApproved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("Review", reviewSchema);
