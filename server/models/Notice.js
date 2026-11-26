import mongoose from "mongoose";

const noticeSchema = new mongoose.Schema(
  {
    businessId: { type: String, default: "main", index: true },
    message: { type: String, default: "", maxlength: 300 },
    isActive: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("Notice", noticeSchema);
