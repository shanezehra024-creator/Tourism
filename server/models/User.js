import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    businessId: { type: String, default: "main", index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: { type: String, enum: ["admin", "owner"], default: "owner" },
    // bcrypt hash. Hidden from queries by default (select: false) and from JSON output.
    password: { type: String, required: true, select: false },
  },
  { timestamps: true }
);

// Password hash must NEVER be sent to the client.
userSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.password;
    return ret;
  },
});

export default mongoose.model("User", userSchema);
