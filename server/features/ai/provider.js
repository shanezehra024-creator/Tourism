// Optional AI model. Only used when AI_API_KEY is set in server/.env. One function: callModel().
//   AI_PROVIDER=gemini            (the only one wired so far; free tier at aistudio.google.com)
//   AI_API_KEY=...                (never commit it)
//   AI_MODEL=gemini-3.5-flash-lite
//   AI_TIMEOUT_MS=8000
export const aiEnabled = () => Boolean(process.env.AI_API_KEY);

export async function callModel({ system, prompt, maxTokens = 400 }) {
  const provider = process.env.AI_PROVIDER || "gemini";
  if (provider !== "gemini") throw new Error(`AI_PROVIDER "${provider}" is not supported yet`);
  const model = process.env.AI_MODEL || "gemini-3.5-flash-lite";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.AI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: maxTokens },
    }),
    signal: AbortSignal.timeout(Number(process.env.AI_TIMEOUT_MS) || 8000),
  });
  if (!res.ok) throw new Error(`model answered ${res.status}`);
  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
  if (!text) throw new Error("empty model reply");
  return { text, usage: data.usageMetadata || null, model };
}
