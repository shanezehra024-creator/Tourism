// answer(message) -> { reply, handedOff }
// The route, the chat widget and the response shape stay the same; the brain now lives in features/ai/.
// No AI key: multilingual search (English, Urdu, Roman Urdu). AI_API_KEY in .env: a model writes the reply from the same facts.
import { DEFAULT_BUSINESS_ID } from "../../utils/business.js";
import { answerMessage } from "../ai/chatbot.js";

export async function answer(message, { businessId = DEFAULT_BUSINESS_ID } = {}) {
  const { reply, handedOff, language } = await answerMessage(message, { businessId });
  return { reply, handedOff, language };
}
