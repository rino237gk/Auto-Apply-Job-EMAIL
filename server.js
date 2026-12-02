const express = require("express");
const multer = require("multer");
const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");
const crypto = require("crypto");

const store = require("./lib/store");
const ai = require("./lib/ai");
const mail = require("./lib/mail");
const pdfParse = require("pdf-parse/lib/pdf-parse.js");

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: "20mb" }));
app.use(express.static(path.join(__dirname, "public")));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      return cb(new Error("CV harus berupa file PDF."));
    }
    cb(null, true);
  },
});

function wrap(handler) {
  return (req, res) => {
    Promise.resolve(handler(req, res)).catch((err) => {
      console.error(err);
      res.status(400).json({ error: err.message || "Terjadi kesalahan." });
    });
  };
}

function monthOf(iso) {
  return String(iso || "").slice(0, 7);
}

app.get("/api/config", (req, res) => {
  res.json(store.publicConfig());
});

app.put("/api/config", wrap(async (req, res) => {
  const body = req.body || {};
  const patch = {};
  for (const section of ["ai", "smtp", "profile", "letter"]) {
    if (body[section] && typeof body[section] === "object") {
      patch[section] = { ...body[section] };
    }
  }
  if (patch.ai) {
    delete patch.ai.apiKeyHint;
    delete patch.ai.hasApiKey;
    if (!patch.ai.apiKey) delete patch.ai.apiKey;
  }
  if (patch.smtp) {
    delete patch.smtp.hasPass;
    if (!patch.smtp.pass) delete patch.smtp.pass;
    if (patch.smtp.port) patch.smtp.port = Number(patch.smtp.port);
    patch.smtp.secure = Boolean(patch.smtp.secure);
  }
  await store.saveConfig(patch);
  res.json(store.publicConfig());
}));

app.get("/api/models", wrap(async (req, res) => {
  res.json({ models: await ai.listModels() });
}));

app.post("/api/generate", wrap(async (req, res) => {
  const { jobText, image, model } = req.body || {};
  const hasText = typeof jobText === "string" && jobText.trim().length > 0;
  const hasImage = typeof image === "string" && image.startsWith("data:image/");
  if (!hasText && !hasImage) {
    return res.status(400).json({ error: "Isi deskripsi pekerjaan atau unggah foto poster. Minimal salah satu." });
  }
  if (fs.existsSync(store.CV_PATH) && !store.getConfig().cvSummary) {
    try {
      const cv = await readCvProfile();
      await store.saveConfig({ profile: cv.profile, cvSummary: cv.summary });
    } catch (err) {
      console.warn("CV tidak bisa dibaca otomatis:", err.message);
    }
  }
  const letter = await ai.generateLetter({
    jobText: hasText ? jobText.trim() : "",
    imageDataUrl: hasImage ? image : null,
    model: model || undefined,
  });
  res.json(letter);
}));

app.post("/api/send", wrap(async (req, res) => {
  const { to, cc, bcc, subject, body, company, position, model } = req.body || {};
  if (!to || !String(to).trim() || !subject || !body) {
    return res.status(400).json({ error: "Email tujuan, subject, dan isi wajib ada." });
  }
  const result = await mail.sendLetter({ to, cc, bcc, subject, body });
  const apps = await store.getApplications();
  const entry = {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    company: (company || "").trim() || "(tanpa nama)",
    position: (position || "").trim() || "-",
    to: String(to).trim(),
    cc: String(cc || "").trim(),
    bcc: String(bcc || "").trim(),
    recipients: result.recipients,
    subject,
    body,
    model: model || store.getConfig().ai.model,
    attachments: result.attachments,
  };
  apps.push(entry);
  await store.saveApplications(apps);
  res.json({ ok: true, entry, invalid: result.invalid });
}));

app.post("/api/smtp-test", wrap(async (req, res) => {
  await mail.verifySmtp();
  res.json({ ok: true });
}));

app.get("/api/applications", wrap(async (req, res) => {
  const apps = await store.getApplications();
  apps.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  res.json({ applications: apps });
}));

app.delete("/api/applications/:id", wrap(async (req, res) => {
  const apps = await store.getApplications();
  await store.saveApplications(apps.filter((a) => a.id !== req.params.id));
  res.json({ ok: true });
}));

app.get("/api/report", wrap(async (req, res) => {
  const apps = await store.getApplications();
  const months = [...new Set(apps.map((a) => monthOf(a.date)))].sort().reverse();
  const month = req.query.month || months[0] || new Date().toISOString().slice(0, 7);
  const filtered = apps
    .filter((a) => monthOf(a.date) === month)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const grouped = new Map();
  for (const entry of filtered) {
    const key = entry.company || "(tanpa nama)";
    if (!grouped.has(key)) {
      grouped.set(key, { company: key, count: 0, positions: [], lastDate: entry.date, entries: [] });
    }
    const group = grouped.get(key);
    group.count += 1;
    if (entry.position && !group.positions.includes(entry.position)) {
      group.positions.push(entry.position);
    }
    group.entries.push(entry);
  }

  res.json({
    month,
    months,
    total: filtered.length,
    companyCount: grouped.size,
    companies: [...grouped.values()].sort((a, b) => String(b.lastDate).localeCompare(String(a.lastDate))),
  });
}));

app.post("/api/cv", upload.single("cv"), wrap(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "File CV tidak ditemukan." });
  await fsp.writeFile(store.CV_PATH, req.file.buffer);
  await store.saveConfig({ cvName: req.file.originalname || "CV.pdf" });
  res.json(store.publicConfig());
}));

app.delete("/api/cv", wrap(async (req, res) => {
  try { await fsp.unlink(store.CV_PATH); } catch {}
  await store.saveConfig({ cvName: "", cvSummary: null });
  res.json(store.publicConfig());
}));

app.get("/api/cv", (req, res) => {
  if (!fs.existsSync(store.CV_PATH)) return res.status(404).send("CV belum diunggah.");
  res.sendFile(store.CV_PATH);
});

async function readCvProfile() {
  if (!fs.existsSync(store.CV_PATH)) {
    throw new Error("CV belum diunggah.");
  }
  const buf = await fsp.readFile(store.CV_PATH);
  const parsed = await pdfParse(buf);
  return ai.extractProfile(parsed.text || "");
}

async function extractProfileFromSaved(res) {
  const result = await readCvProfile();
  await store.saveConfig({ profile: result.profile, cvSummary: result.summary });
  return res.json({ profile: result.profile, config: store.publicConfig() });
}

app.post("/api/cv/extract", upload.single("cv"), wrap(async (req, res) => {
  if (req.file) {
    await fsp.writeFile(store.CV_PATH, req.file.buffer);
    await store.saveConfig({ cvName: req.file.originalname || "CV.pdf" });
  }
  return extractProfileFromSaved(res);
}));


app.listen(PORT, "127.0.0.1", () => {
  console.log("Website Auto Lamar berjalan di http://127.0.0.1:" + PORT);
});



