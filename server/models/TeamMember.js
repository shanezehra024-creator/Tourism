import mongoose from "mongoose";

const teamMemberSchema = new mongoose.Schema(
  {
    businessId: { type: String, default: "main", index: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, default: "" },
    bio: { type: String, default: "", maxlength: 500 },
    photo: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("TeamMember", teamMemberSchema);
