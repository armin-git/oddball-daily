import { MODELS } from "./config.js";

const API_URL = "https://gen.pollinations.ai/v1/chat/completions";

function estimateCost(model, usage) {
  const pricing = MODELS[model] || MODELS["openai/gpt-6-luna"];
  const p = Number(usage?.prompt_tokens || 0);
  const c = Number(usage?.completion_tokens || 0);
  return (p / 1_000_000) * pricing.inputPerMillion + (c / 1_000_000) * pricing.outputPerMillion;
}

function extractJsonObject(raw) {
  if (typeof raw !== "string") {
    throw new Error("The judge returned an empty response. Please try again.");
  }
  let cleaned = raw.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  }
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("Could not parse the judge's JSON verdict. Please try again.");
  }
}

function requireText(val, field, maxLen = 240) {
  if (typeof val !== "string" || val.trim().length < 2) {
    throw new Error(`Incomplete verdict (missing ${field}). Please try again.`);
  }
  return val.trim().slice(0, maxLen);
}

function requireRarity(val) {
  const ok = typeof val === "number" || (typeof val === "string" && val.trim() !== "");
  const num = ok ? Number(val) : NaN;
  if (!Number.isFinite(num)) {
    throw new Error("Incomplete verdict (missing rarity score). Please try again.");
  }
  return Math.max(0, Math.min(100, Math.round(num)));
}

export async function judgeRarityAnswer({ apiKey, model, prompt, answer, onUsage }) {
  if (!apiKey) {
    const err = new Error("Connect your Pollinations account first.");
    err.code = "NOT_CONNECTED";
    throw err;
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      max_completion_tokens: 1400,
      messages: [
        {
          role: "system",
          content: `You are the strict, fair host of ODDBALL DAILY — a trivia game where the RAREST CORRECT answer earns the highest score.
1. First verify factual accuracy strictly. If the answer is wrong, made up, too vague, or doesn't fit the prompt, set "valid": false and "rarity": 0.
2. Only if "valid": true, score "rarity" honestly from 1 (the single most obvious answer everyone says) to 100 (factually true but obscure — almost nobody would think of it).
Return STRICT JSON only.`,
        },
        {
          role: "user",
          content: `Prompt: "${prompt}"
Player's answer: "${answer}"

Return JSON:
{
  "valid": true,
  "rarity": 0-100,
  "tier": "OBVIOUS|UNCOMMON|RARE|ODDBALL|MISS",
  "verdict": "1 crisp factual sentence explaining why it is right or wrong",
  "commonExample": "the #1 most obvious answer most players give (short)",
  "rareExample": "one genuinely valid rare answer players might admire (short)"
}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    let message = `Judge API error (${response.status})`;
    if (response.status === 401 || response.status === 403) {
      message = "Session expired or lacks text access. Reconnect Pollinations.";
    } else if (response.status === 402) {
      message = "Quest credit or key budget exhausted. Adjust budget or reconnect.";
    } else {
      try {
        const body = await response.json();
        const detail = body?.error?.message || body?.message;
        if (typeof detail === "string" && detail.trim()) message = detail.trim();
      } catch {
        // Keep status message.
      }
    }
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  const payload = await response.json();
  const cost = estimateCost(model, payload?.usage);
  if (typeof onUsage === "function") onUsage({ calls: 1, cost });
  const content = payload?.choices?.[0]?.message?.content;
  const rawText = Array.isArray(content)
    ? content.map((part) => part?.text || "").join("")
    : content;
  const parsed = extractJsonObject(rawText);

  if (typeof parsed?.valid !== "boolean") {
    throw new Error("Incomplete verdict (missing valid flag). Please try again.");
  }

  const rarity = parsed.valid ? requireRarity(parsed.rarity) : 0;
  const tier = parsed.valid
    ? rarity >= 85
      ? "ODDBALL"
      : rarity >= 60
        ? "RARE"
        : rarity >= 30
          ? "UNCOMMON"
          : "OBVIOUS"
    : "MISS";

  return {
    valid: parsed.valid,
    rarity,
    tier,
    verdict: requireText(parsed?.verdict, "verdict", 240),
    commonExample: requireText(parsed?.commonExample, "common example", 80),
    rareExample: requireText(parsed?.rareExample, "rare example", 80),
  };
}
