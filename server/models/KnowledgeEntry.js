import mongoose from "mongoose";

// Also serves as the public FAQ.
const knowledgeEntrySchema = new mongoose.Schema(
  {
    businessId: { type: String, default: "main", index: true },
    question: { type: String, required: true, trim: true, maxlength: 300 },
    answer: { type: String, required: true, maxlength: 2000 },
    category: { type: String, default: "general" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("KnowledgeEntry", knowledgeEntrySchema);
