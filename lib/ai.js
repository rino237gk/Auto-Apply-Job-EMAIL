const { getConfig } = require("./store");
const { buildPrompt, buildCvPrompt } = require("./prompt");

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

function providerOf(cfg) {
  return cfg.provider === "gemini" ? "gemini" : "openai";
}

function toGeminiParts(content) {
  if (typeof content === "string") return [{ text: content }];
  return (content || []).map((part) => {
    if (part.type === "text") return { text: part.text };
    const url = (part.image_url && part.image_url.url) || "";
    const m = /^data:([^;]+);base64,(.*)$/.exec(url);
    if (m) return { inlineData: { mimeType: m[1], data: m[2] } };
    return { text: "" };
  });
}

async function chat(messages, model) {
  const cfg = getConfig().ai;
  const useGemini = providerOf(cfg) === "gemini";
  const url = (useGemini ? GEMINI_BASE : cfg.baseUrl).replace(/\/$/, "") +
    (useGemini ? "/models/" + encodeURIComponent(model || cfg.model) + ":generateContent"
               : "/chat/completions");
  const headers = { "Content-Type": "application/json" };
  if (useGemini) headers["x-goog-api-key"] = cfg.apiKey;
  else headers.Authorization = "Bearer " + cfg.apiKey;
  const body = useGemini
    ? {
        contents: messages.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: toGeminiParts(m.content),
        })),
        generationConfig: { temperature: 0.3, maxOutputTokens: 4000 },
      }
    : { model: model || cfg.model, temperature: 0.3, max_tokens: 4000, messages };

  const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error("AI error " + res.status + ": " + errText.slice(0, 300));
  }
  const data = await res.json();
  if (useGemini) {
    const parts = (data.candidates && data.candidates[0] && data.candidates[0].content
      && data.candidates[0].content.parts) || [];
    return parts.map((p) => p.text || "").join("");
  }
  const msg = data.choices && data.choices[0] && data.choices[0].message;
  return msg ? msg.content : "";
}


async function listModels() {
  const cfg = getConfig().ai;
  const useGemini = providerOf(cfg) === "gemini";
  const url = (useGemini ? GEMINI_BASE : cfg.baseUrl).replace(/\/$/, "") +
    "/models" + (useGemini ? "?pageSize=1000" : "");
  const headers = useGemini
    ? { "x-goog-api-key": cfg.apiKey }
    : { Authorization: "Bearer " + cfg.apiKey };
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error("Gagal memuat model: " + res.status);
  const data = await res.json();
  if (useGemini) {
    return (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map((m) => ({
        id: String(m.name || "").replace(/^models\//, ""),
        name: m.displayName || m.name,
        vision: true,
        context: m.inputTokenLimit || null,
      }));
  }
  return (data.data || []).map((m) => ({
    id: m.id,
    name: m.name || m.id,
    vision: (m.capabilities || []).includes("vision"),
    context: m.context_length || null,
  }));
}

function extractJSON(text) {
  const cleaned = String(text || "")
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {}
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start !== -1 && end > start) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {}
  }
  throw new Error("AI tidak mengembalikan format yang bisa dibaca. Coba lagi.");
}

function normalize(result) {
  return {
    company: String(result.company || "").trim() || "Perusahaan yang Terhormat",
    position: String(result.position || "").trim(),
    to: String(result.to || "").trim(),
    subject: String(result.subject || "").trim(),
    body: String(result.body || "").trim(),
  };
}

async function generateLetter({ jobText, imageDataUrl, model }) {
  const config = getConfig();
  const cfg = config.ai;
  const prompt = buildPrompt({
    jobText,
    profile: config.profile,
    letter: config.letter,
    cvSummary: config.cvSummary,
  });

  const userContent = [{ type: "text", text: prompt }];
  if (imageDataUrl) {
    userContent.push({ type: "image_url", image_url: { url: imageDataUrl } });
  }

  const text = await chat([{ role: "user", content: userContent }], model);
  return { ...normalize(extractJSON(text)), model: model || getConfig().ai.model };
}

function normalizeProfile(result) {
  const pick = (key) => String(result[key] || "").trim();
  return {
    name: pick("name"),
    email: pick("email"),
    phone: pick("phone"),
    city: pick("city"),
    education: pick("education"),
    skills: pick("skills"),
    experience: pick("experience"),
    portfolio: pick("portfolio"),
    status: pick("status"),
    graduationYear: pick("graduationYear"),
  };
}

async function extractProfile(cvText, model) {
  if (!cvText || cvText.trim().length < 40) {
    throw new Error("Teks CV terlalu pendek atau PDF berupa hasil scan. Unggah PDF berbasis teks atau isi profil manual.");
  }
  const text = await chat(
    [{ role: "user", content: buildCvPrompt(cvText.slice(0, 30000)) }],
    model
  );
  const result = extractJSON(text);
  return { profile: normalizeProfile(result), summary: result.summary || null };
}

module.exports = { listModels, generateLetter, extractProfile };

