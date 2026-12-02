const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const DATA_DIR = path.join(ROOT, "data");
const CONFIG_PATH = path.join(ROOT, "config.json");
const APPS_PATH = path.join(DATA_DIR, "applications.json");
const CV_PATH = path.join(DATA_DIR, "cv.pdf");

fs.mkdirSync(DATA_DIR, { recursive: true });

const DEFAULT_CONFIG = {
  ai: {
    provider: "openai",
    baseUrl: "https://clariohub.id/v1",
    apiKey: "",
    model: "clario/glm-5.3-flash",
    favorites: ["clario/glm-5.3-flash", "clario/gemini-3.7-flash"],
  },
  smtp: { host: "smtp.gmail.com", port: 465, secure: true, user: "", pass: "" },
  profile: {
    name: "",
    phone: "",
    email: "",
    city: "",
    education: "",
    skills: "",
    experience: "",
    portfolio: "",
    status: "",
    graduationYear: "",
  },
  letter: { tone: "formal", language: "auto", length: "detail", signature: "" },
  cvSummary: null,
  cvName: "",
};

function deepMerge(base, patch) {
  if (Array.isArray(base)) return Array.isArray(patch) ? patch : base;
  if (base && typeof base === "object") {
    const out = { ...base };
    if (patch && typeof patch === "object") {
      for (const key of Object.keys(patch)) {
        out[key] = key in base ? deepMerge(base[key], patch[key]) : patch[key];
      }
    }
    return out;
  }
  return patch === undefined ? base : patch;
}

function readJSON(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

async function writeJSON(file, value) {
  await fsp.writeFile(file, JSON.stringify(value, null, 2), "utf8");
}

function getConfig() {
  return deepMerge(DEFAULT_CONFIG, readJSON(CONFIG_PATH, {}));
}

async function saveConfig(patch) {
  const next = deepMerge(getConfig(), patch || {});
  await writeJSON(CONFIG_PATH, next);
  return next;
}

function maskSecret(value) {
  if (!value) return "";
  if (value.length <= 8) return "••••";
  return value.slice(0, 5) + "…" + value.slice(-4);
}

function publicConfig() {
  return {
    ai: {
      provider: getConfig().ai.provider || "openai",
      baseUrl: getConfig().ai.baseUrl,
      model: getConfig().ai.model,
      favorites: getConfig().ai.favorites,
      apiKeyHint: maskSecret(getConfig().ai.apiKey),
      hasApiKey: Boolean(getConfig().ai.apiKey),
    },
    smtp: {
      host: getConfig().smtp.host,
      port: getConfig().smtp.port,
      secure: getConfig().smtp.secure,
      user: getConfig().smtp.user,
      hasPass: Boolean(getConfig().smtp.pass),
    },
    profile: getConfig().profile,
    letter: getConfig().letter,
    cvName: getConfig().cvName,
    hasCv: fs.existsSync(CV_PATH),
    hasCvSummary: Boolean(getConfig().cvSummary),
  };
}

async function getApplications() {
  return readJSON(APPS_PATH, []);
}

async function saveApplications(list) {
  await writeJSON(APPS_PATH, list);
}

module.exports = {
  DATA_DIR,
  CV_PATH,
  DEFAULT_CONFIG,
  getConfig,
  saveConfig,
  publicConfig,
  getApplications,
  saveApplications,
};

