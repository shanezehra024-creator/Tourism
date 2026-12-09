// Chatwoot bot tests, no database, no Chatwoot account needed.  npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { handleEvent } from "../features/chatwoot/bot.js";
import { widgetEnabled, botEnabled } from "../features/chatwoot/config.js";

const event = (over = {}) => ({
  event: "message_created", message_type: "incoming", private: false, content: "How much is Hunza?",
  id: Math.random(), account: { id: 7 }, conversation: { id: 42, status: "pending" }, ...over,
});

function fakes(answer = { reply: "Hunza is from 50,000 per person.", handedOff: false, language: "en" }) {
  const calls = { replies: [], handoffs: [], hooks: [] };
  return {
    calls,
    deps: {
      answerFn: async () => answer,
      reply: async (a, c, text) => calls.replies.push({ a, c, text }),
      handoff: async (a, c) => calls.handoffs.push({ a, c }),
      hook: (x) => calls.hooks.push(x),
    },
  };
}

test("off unless configured", () => {
  assert.equal(widgetEnabled({ baseUrl: "", websiteToken: "" }), false);
  assert.equal(widgetEnabled({ baseUrl: "https://app.chatwoot.com", websiteToken: "abc" }), true);
  assert.equal(botEnabled({ baseUrl: "https://app.chatwoot.com", botToken: "" }), false);
});

test("bot answers a visitor while the conversation is pending", async () => {
  const { calls, deps } = fakes();
  const r = await handleEvent(event(), deps);
  assert.equal(r.action, "answered");
  assert.deepEqual(calls.replies[0], { a: 7, c: 42, text: "Hunza is from 50,000 per person." });
  assert.equal(calls.handoffs.length, 0);
  assert.equal(calls.hooks[0].channel, "chatwoot");
});

test("no answer -> reply and hand over to the team", async () => {
  const { calls, deps } = fakes({ reply: "I've passed your question to our team.", handedOff: true, language: "en" });
  const r = await handleEvent(event({ content: "Can I bring my parrot?" }), deps);
  assert.equal(r.action, "handoff");
  assert.equal(calls.replies.length, 1);
  assert.deepEqual(calls.handoffs, [{ a: 7, c: 42 }]);
  assert.equal(calls.hooks[0].answered, false);
});

test("asking for a person hands over right away (English and Roman Urdu)", async () => {
  for (const content of ["I want to talk to a human", "kisi insaan se baat karni hai"]) {
    const { calls, deps } = fakes();
    const r = await handleEvent(event({ content }), deps);
    assert.equal(r.action, "handoff", content);
    assert.equal(calls.handoffs.length, 1);
  }
});

test("bot stays quiet once the team has the conversation", async () => {
  const { calls, deps } = fakes();
  for (const e of [
    event({ conversation: { id: 42, status: "open" } }),
    event({ message_type: "outgoing" }),
    event({ private: true }),
    event({ event: "conversation_created" }),
  ]) assert.equal((await handleEvent(e, deps)).action, "ignored");
  assert.equal(calls.replies.length, 0);
});

test("same message twice is answered once", async () => {
  const { calls, deps } = fakes();
  const e = event({ id: "dup-1" });
  await handleEvent(e, deps);
  await handleEvent(e, deps);
  assert.equal(calls.replies.length, 1);
});

test("if the bot breaks, the team still gets the conversation", async () => {
  const { calls, deps } = fakes();
  deps.answerFn = async () => { throw new Error("db down"); };
  const r = await handleEvent(event(), deps);
  assert.equal(r.action, "error");
  assert.equal(calls.handoffs.length, 1);
});
