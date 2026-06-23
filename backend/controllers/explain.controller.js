"use strict";

const { GoogleGenerativeAI } = require("@google/generative-ai");

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const AI_ENABLED = Boolean(GEMINI_API_KEY);

let genAI = null;
let model = null;

if (AI_ENABLED) {
  genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
}

/**
 * POST /api/explain
 * Body: { title, severity, category, file, line, evidence, why, fix }
 * Returns: { explanation, codeFix, isAiGenerated }
 */
async function explainFinding(req, res, next) {
  // If no API key configured, return the static fix with a flag
  if (!AI_ENABLED) {
    return res.json({
      explanation: req.body.why || "No explanation available.",
      codeFix: req.body.fix || "No fix available.",
      isAiGenerated: false,
      reason: "GEMINI_API_KEY not configured on the server."
    });
  }

  const { title, severity, category, file, line, evidence, why, fix } = req.body;

  if (!title || !evidence) {
    return res.status(400).json({ message: "title and evidence are required." });
  }

  try {
    const prompt = `You are a senior security engineer reviewing an automated scan finding. 
Provide a clear, actionable explanation for a junior developer.

## Finding
- **Title**: ${title}
- **Severity**: ${severity}
- **Category**: ${category}
- **File**: ${file}${line ? `:${line}` : ""}
- **Detected pattern**: \`${evidence}\`
- **Why it matters**: ${why}
- **Standard fix**: ${fix}

## Your task
Respond with a JSON object (no markdown, no code fences) with exactly these fields:
{
  "explanation": "2-3 sentence plain-English explanation of WHY this is dangerous in this specific context, written for a developer who built this with AI assistance",
  "codeFix": "A concrete, copy-paste ready code snippet or step-by-step fix specific to the detected pattern above. Include the before/after code if possible.",
  "riskSummary": "One sentence — the worst-case real-world impact if this is exploited"
}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();

    // Parse JSON from Gemini response
    let parsed;
    try {
      // Strip any accidental markdown fences
      const clean = text.replace(/^```(?:json)?\n?/i, "").replace(/\n?```$/i, "").trim();
      parsed = JSON.parse(clean);
    } catch {
      // Fallback — return raw text as explanation
      parsed = {
        explanation: text,
        codeFix: fix,
        riskSummary: why
      };
    }

    return res.json({
      explanation: parsed.explanation || why,
      codeFix: parsed.codeFix || fix,
      riskSummary: parsed.riskSummary || "",
      isAiGenerated: true
    });

  } catch (error) {
    // Don't crash — return static fix on AI error
    console.error("[AI] Gemini error:", error.message);
    return res.json({
      explanation: why,
      codeFix: fix,
      riskSummary: "",
      isAiGenerated: false,
      reason: "AI explanation unavailable. Showing standard fix."
    });
  }
}

/**
 * GET /api/explain/status
 * Reports whether AI explanations are enabled on this server.
 */
function aiStatus(_req, res) {
  res.json({ enabled: AI_ENABLED });
}

module.exports = { explainFinding, aiStatus };
