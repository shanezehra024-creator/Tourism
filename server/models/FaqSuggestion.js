import mongoose from "mongoose";

// NEW model (automation phase): questions the chatbot could not answer.
// The owner approves one -> it becomes a KnowledgeEntry (FAQ). Same question asked again -> timesAsked goes up.
const faqSuggestionSchema = new mongoose.Schema(
  {
    businessId: { type: String, default: "main", index: true },
    question: { type: String, required: true, trim: true, maxlength: 300 },
    normalized: { type: String, required: true }, // lowercase, no punctuation: used to spot repeats
    timesAsked: { type: Number, default: 1 },
    lastAskedAt: { type: Date, default: Date.now },
    channel: { type: String, default: "web" },
    language: { type: String, default: "" },
    status: { type: String, enum: ["new", "approved", "dismissed"], default: "new", index: true },
    knowledgeEntryId: { type: mongoose.Schema.Types.ObjectId, ref: "KnowledgeEntry" },
  },
  { timestamps: true }
);

faqSuggestionSchema.index({ businessId: 1, normalized: 1, status: 1 });

export default mongoose.model("FaqSuggestion", faqSuggestionSchema);
