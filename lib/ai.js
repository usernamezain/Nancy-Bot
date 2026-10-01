// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Unified AI Engine
//  Multi-provider conversational AI client supporting Gemini, Groq, OpenRouter, and Gifted.
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

const DEFAULT_SYSTEM_PROMPT = 
  "You are Nancy, an intelligent, helpful, and charming WhatsApp AI assistant developed by Mughal Dev. " +
  "You provide friendly, accurate, and concise responses. " +
  "Format your output nicely using WhatsApp markdown (*bold* for emphasis, _italic_ for notes, `code` for technical terms or numbers).";

/**
 * Ask AI with multi-provider cascading fallback
 * @param {string} prompt 
 * @param {object} [options]
 * @returns {Promise<{ text: string, provider: string }>}
 */
async function askAI(prompt, options = {}) {
  const systemPrompt = options.systemPrompt || DEFAULT_SYSTEM_PROMPT;
  const config = require("../config");

  const geminiKey = process.env.GEMINI_API_KEY || config.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY || config.GROQ_API_KEY;
  const openRouterKey = process.env.OPENROUTER_API_KEY || config.OPENROUTER_API_KEY;
  const giftedKey = process.env.GIFTED_API_KEY || config.GIFTED_API_KEY;

  // ── 1. Provider: Google Gemini API (Free tier from aistudio.google.com) ───────
  if (geminiKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`;
      const payload = {
        contents: [
          {
            parts: [
              { text: `${systemPrompt}\n\nUser Question: ${prompt}` }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1200
        }
      };

      const res = await axios.post(url, payload, {
        headers: { "Content-Type": "application/json" },
        timeout: 25000
      });

      const reply = res.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (reply) {
        return { text: reply, provider: "Gemini 1.5 Flash" };
      }
    } catch (err) {
      console.warn("[askAI] Gemini API failed, trying next provider:", err.message);
    }
  }

  // ── 2. Provider: Groq (Ultra-fast free inference from console.groq.com) ──────
  if (groqKey) {
    try {
      const res = await axios.post("https://api.groq.com/openai/v1/chat/completions", {
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 1200
      }, {
        headers: {
          Authorization: `Bearer ${groqKey}`,
          "Content-Type": "application/json"
        },
        timeout: 20000
      });

      const reply = res.data?.choices?.[0]?.message?.content?.trim();
      if (reply) {
        return { text: reply, provider: "Groq Llama 3.3" };
      }
    } catch (err) {
      console.warn("[askAI] Groq API failed, trying next provider:", err.message);
    }
  }

  // ── 3. Provider: OpenRouter (openrouter.ai) ─────────────────────────────────
  if (openRouterKey) {
    try {
      const res = await axios.post("https://openrouter.ai/api/v1/chat/completions", {
        model: "google/gemini-2.0-flash-exp:free",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt }
        ],
        max_tokens: 1200
      }, {
        headers: {
          Authorization: `Bearer ${openRouterKey}`,
          "Content-Type": "application/json"
        },
        timeout: 25000
      });

      const reply = res.data?.choices?.[0]?.message?.content?.trim();
      if (reply) {
        return { text: reply, provider: "OpenRouter" };
      }
    } catch (err) {
      console.warn("[askAI] OpenRouter failed, trying next provider:", err.message);
    }
  }

  // ── 4. Provider: Gifted API (api.gifted.co.ke) ───────────────────────────
  if (giftedKey) {
    const apiBase = config.GIFTED_API_BASE || "https://api.gifted.co.ke";
    const endpoints = ["letmegpt", "ai", "gpt4o", "custom"];
    for (const ep of endpoints) {
      try {
        const res = await axios.get(`${apiBase}/api/ai/${ep}?apikey=${giftedKey}&q=${encodeURIComponent(prompt)}`, {
          timeout: 10000
        });
        const result = res.data?.result;
        if (res.status === 200 && result && typeof result === "string" && !result.includes("status code 429")) {
          return { text: result.trim(), provider: `Gifted AI (${ep})` };
        }
      } catch (e) {
        // Silently continue to next endpoint
      }
    }
  }

  // ── 5. No Working Provider Available ────────────────────────────────────────
  const helpText = [
    "🤖 *Nancy AI Assistant Setup*",
    "",
    "To activate AI conversations and automatic replies when tagged, add a *free* API key to `.env`:",
    "",
    "1️⃣ *Google Gemini (Recommended - 100% Free)*",
    "   • Get key at: https://aistudio.google.com",
    "   • Add to `.env`: `GEMINI_API_KEY=your_key_here`",
    "",
    "2️⃣ *Groq (Ultra-Fast - 100% Free)*",
    "   • Get key at: https://console.groq.com",
    "   • Add to `.env`: `GROQ_API_KEY=your_key_here`",
    "",
    "3️⃣ *OpenRouter*",
    "   • Add to `.env`: `OPENROUTER_API_KEY=your_key_here`",
    "",
    "_No credit card required. Free tier includes thousands of requests daily._"
  ].join("\n");

  return { text: helpText, provider: "SetupGuide", isSetupHelp: true };
}

module.exports = {
  askAI,
  DEFAULT_SYSTEM_PROMPT
};
