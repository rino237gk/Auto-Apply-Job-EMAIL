const { getConfig } = require("./store");
const { buildPrompt, buildCvPrompt } = require("./prompt");

async function chat(messages, model) {
  const cfg = getConfig().ai;
  const res = await fetch(cfg.baseUrl.replace(/\/$/, "") + "/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + cfg.apiKey,
    },
    body: JSON.stringify({
      model: model || cfg.model,
      temperature: 0.3,
      max_tokens: 4000,
      messages,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error("AI error " + res.status + ": " + errText.slice(0, 300));
  }
  const data = await res.json();
  const msg = data.choices && data.choices[0] && data.choices[0].message;
  return msg ? msg.content : "";
}

async function listModels() {
  const cfg = getConfig().ai;
  const res = await fetch(cfg.baseUrl.replace(/\/$/, "") + "/models", {
    headers: { Authorization: "Bearer " + cfg.apiKey },
  });
  if (!res.ok) throw new Error("Gagal memuat model: " + res.status);
  const data = await res.json();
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

