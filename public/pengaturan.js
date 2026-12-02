let cfg = null;
let favorites = [];
let models = [];

function fillProfile() {
  const p = cfg.profile || {};
  $("#pName").value = p.name || "";
  $("#pEmail").value = p.email || "";
  $("#pPhone").value = p.phone || "";
  $("#pCity").value = p.city || "";
  $("#pEducation").value = p.education || "";
  $("#pSkills").value = p.skills || "";
  $("#pExperience").value = p.experience || "";
  $("#pPortfolio").value = p.portfolio || "";
  $("#pStatus").value = p.status || "fresh-graduate";
  $("#pGraduationYear").value = p.graduationYear || "";
  $("#pSignature").value = (cfg.letter && cfg.letter.signature) || "";
  $("#pLength").value = (cfg.letter && cfg.letter.length) || "detail";
}

function applyProfile(p) {
  if (!p) return;
  const map = {
    pName: "name",
    pEmail: "email",
    pPhone: "phone",
    pCity: "city",
    pEducation: "education",
    pSkills: "skills",
    pExperience: "experience",
    pPortfolio: "portfolio",
    pStatus: "status",
    pGraduationYear: "graduationYear",
  };
  for (const [id, key] of Object.entries(map)) {
    if (p[key]) $("#" + id).value = p[key];
  }
}

function fillSmtp() {
  $("#sUser").value = cfg.smtp.user || "";
  $("#sHost").value = cfg.smtp.host || "smtp.gmail.com";
  $("#sPort").value = cfg.smtp.port || 465;
  $("#sPass").value = "";
  $("#sPass").placeholder = cfg.smtp.hasPass
    ? "Sudah tersimpan — isi hanya bila ingin mengganti"
    : "xxxx xxxx xxxx xxxx";
  $("#smtpNote").textContent = cfg.smtp.hasPass ? "Password tersimpan." : "Belum ada App Password.";
}

function fillAi() {
  $("#aProvider").value = cfg.ai.provider || "openai";
  $("#aBaseUrl").value = cfg.ai.baseUrl || "";
  syncProviderUi();
  $("#aApiKey").value = "";
  $("#apiKeyHint").textContent = cfg.ai.hasApiKey ? "(tersimpan: " + cfg.ai.apiKeyHint + ")" : "(belum diisi)";
}

function syncProviderUi() {
  const gemini = $("#aProvider").value === "gemini";
  show($("#baseUrlField"), !gemini);
  $("#aApiKey").placeholder = gemini
    ? "Tempel API key dari Google AI Studio"
    : "Biarkan kosong bila tidak ingin mengubah";
}

$("#aProvider").addEventListener("change", async () => {
  syncProviderUi();
  const btn = $("#reloadModelsBtn");
  btn.disabled = true;
  try {
    await saveSettings();
    await loadModels();
  } catch (err) {
    flash(err.message, false);
  } finally {
    btn.disabled = false;
  }
});

function fillCv() {
  const status = $("#cvStatus");
  status.innerHTML = "";
  if (cfg.hasCv) {
    status.appendChild(el("span", "file-chip", "📄 " + (cfg.cvName || "CV.pdf")));
    if (cfg.hasCvSummary) {
      const note = el("div", "help", "CV sudah dibaca AI. Setiap surat lamaran disusun berdasarkan isi CV ini.");
      status.appendChild(note);
    }
    show($("#viewCvLink"));
    show($("#removeCvBtn"));
    show($("#extractCvBtn"));
  } else {
    status.appendChild(el("span", "small muted", "Belum ada CV terlampir."));
    show($("#viewCvLink"), false);
    show($("#removeCvBtn"), false);
    show($("#extractCvBtn"), false);
  }
}

function renderModels() {
  const select = $("#aModel");
  const available = models.map((m) => m.id);
  const favs = favorites.filter((id) => !available.length || available.includes(id));
  const ids = [...new Set([...favs, ...available])].filter(Boolean);
  const current = ids.includes(cfg.ai.model) ? cfg.ai.model : ids[0] || cfg.ai.model || "";
  if (current && current !== cfg.ai.model) cfg.ai.model = current;
  select.innerHTML = "";
  for (const id of ids) {
    const opt = el("option", "", favs.includes(id) ? "★ " + id : id);
    opt.value = id;
    select.appendChild(opt);
  }
  select.value = current;

  const list = $("#favoriteList");
  list.innerHTML = "";
  if (!favorites.length) {
    list.appendChild(el("span", "small muted", "Belum ada model favorit."));
  }
  for (const id of favorites) {
    const pill = el("span", "model-pill fav", "★ " + id);
    const remove = el("button", "", "×");
    remove.title = "Hapus dari favorit";
    remove.addEventListener("click", () => {
      favorites = favorites.filter((x) => x !== id);
      renderModels();
    });
    pill.appendChild(remove);
    list.appendChild(pill);
  }
  const addBtn = el("button", "btn btn-ghost btn-sm", "+ Favoritkan model aktif");
  addBtn.type = "button";
  addBtn.addEventListener("click", () => {
    const id = select.value;
    if (id && !favorites.includes(id)) {
      favorites.push(id);
      renderModels();
    }
  });
  list.appendChild(addBtn);
}

async function loadModels() {
  try {
    models = (await api("/api/models")).models;
    renderModels();
  } catch (err) {
    $("#pageAlert").textContent = "Gagal memuat daftar model: " + err.message;
    show($("#pageAlert"));
  }
}

async function load() {
  cfg = await api("/api/config");
  favorites = [...(cfg.ai.favorites || [])];
  fillProfile();
  fillSmtp();
  fillAi();
  fillCv();
  renderModels();
  await loadModels();
}

function flash(message, ok) {
  const box = ok ? $("#pageOk") : $("#pageAlert");
  const other = ok ? $("#pageAlert") : $("#pageOk");
  show(other, false);
  box.textContent = message;
  show(box);
  if (ok) setTimeout(() => show(box, false), 4000);
}

async function saveSettings() {
  const apiKey = $("#aApiKey").value.trim();
  const pass = $("#sPass").value.trim();
  const patch = {
    profile: {
      name: $("#pName").value.trim(),
      email: $("#pEmail").value.trim(),
      phone: $("#pPhone").value.trim(),
      city: $("#pCity").value.trim(),
      education: $("#pEducation").value.trim(),
      skills: $("#pSkills").value.trim(),
      experience: $("#pExperience").value.trim(),
      portfolio: $("#pPortfolio").value.trim(),
      status: $("#pStatus").value,
      graduationYear: $("#pGraduationYear").value.trim(),
    },
    letter: { signature: $("#pSignature").value.trim(), length: $("#pLength").value },
    smtp: {
      user: $("#sUser").value.trim(),
      host: $("#sHost").value.trim() || "smtp.gmail.com",
      port: Number($("#sPort").value) || 465,
      secure: Number($("#sPort").value) === 465,
    },
    ai: {
      provider: $("#aProvider").value,
      baseUrl: $("#aBaseUrl").value.trim() || "https://clariohub.id/v1",
      model: $("#aModel").value,
      favorites,
    },
  };
  if (pass) patch.smtp.pass = pass;
  if (apiKey) patch.ai.apiKey = apiKey;

  cfg = await api("/api/config", { method: "PUT", body: JSON.stringify(patch) });
  fillSmtp();
  fillAi();
  return cfg;
}

$("#saveBtn").addEventListener("click", async () => {
  const btn = $("#saveBtn");
  btn.disabled = true;
  try {
    await saveSettings();
    flash("Pengaturan tersimpan.", true);
  } catch (err) {
    flash(err.message, false);
  } finally {
    btn.disabled = false;
  }
});

$("#testSmtpBtn").addEventListener("click", async () => {
  const btn = $("#testSmtpBtn");
  btn.disabled = true;
  $("#smtpNote").textContent = "Menyimpan dan menguji…";
  try {
    await saveSettings();
    await api("/api/smtp-test", { method: "POST" });
    $("#smtpNote").textContent = "Koneksi SMTP berhasil.";
    flash("SMTP berhasil terhubung. Email siap dikirim.", true);
  } catch (err) {
    $("#smtpNote").textContent = "Koneksi gagal.";
    flash("SMTP gagal: " + err.message, false);
  } finally {
    btn.disabled = false;
  }
});

$("#reloadModelsBtn").addEventListener("click", async () => {
  const btn = $("#reloadModelsBtn");
  btn.disabled = true;
  try {
    await saveSettings();
    await loadModels();
    flash("Daftar model diperbarui.", true);
  } catch (err) {
    flash(err.message, false);
  } finally {
    btn.disabled = false;
  }
});

$("#aModel").addEventListener("change", () => {
  cfg.ai.model = $("#aModel").value;
});

$("#uploadCvBtn").addEventListener("click", () => $("#cvInput").click());

$("#cvInput").addEventListener("change", async () => {
  const file = $("#cvInput").files[0];
  if (!file) return;
  if (file.type !== "application/pdf") {
    flash("CV harus berupa file PDF.", false);
    return;
  }
  const form = new FormData();
  form.append("cv", file);
  const btn = $("#uploadCvBtn");
  const note = $("#extractNote");
  btn.disabled = true;
  show(note);
  note.textContent = "Mengunggah CV dan membaca isinya dengan AI…";
  try {
    const data = await api("/api/cv/extract", { method: "POST", body: form });
    cfg = data.config;
    applyProfile(data.profile);
    fillCv();
    note.textContent = "Profil sudah diisi dari CV. Periksa dan lengkapi, lalu klik Simpan pengaturan.";
    flash("CV terunggah dan profil diisi otomatis oleh AI.", true);
  } catch (err) {
    note.textContent = "CV terunggah, tetapi profil gagal diisi: " + err.message;
    fillCv();
    flash(err.message, false);
  } finally {
    btn.disabled = false;
    $("#cvInput").value = "";
  }
});

$("#extractCvBtn").addEventListener("click", async () => {
  const btn = $("#extractCvBtn");
  const note = $("#extractNote");
  btn.disabled = true;
  show(note);
  note.textContent = "Membaca CV dengan AI…";
  try {
    const data = await api("/api/cv/extract", { method: "POST" });
    cfg = data.config;
    applyProfile(data.profile);
    note.textContent = "Profil sudah diisi ulang dari CV. Periksa lalu simpan.";
    flash("Profil diisi otomatis oleh AI.", true);
  } catch (err) {
    note.textContent = "Gagal mengisi profil: " + err.message;
    flash(err.message, false);
  } finally {
    btn.disabled = false;
  }
});


$("#removeCvBtn").addEventListener("click", async () => {
  if (!confirm("Hapus CV terlampir?")) return;
  try {
    cfg = await api("/api/cv", { method: "DELETE" });
    fillCv();
    flash("CV dihapus.", true);
  } catch (err) {
    flash(err.message, false);
  }
});

load().catch((err) => flash("Gagal memuat pengaturan: " + err.message, false));




