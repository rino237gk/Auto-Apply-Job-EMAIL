let posterDataUrl = null;
let posterName = "";
let config = null;

const jobText = $("#jobText");
const dropzone = $("#dropzone");
const posterInput = $("#posterInput");
const previewWrap = $("#previewWrap");
const previewImg = $("#previewImg");
const previewName = $("#previewName");
const modelSelect = $("#modelSelect");
const generateBtn = $("#generateBtn");
const generateAlert = $("#generateAlert");

async function loadConfig() {
  config = await api("/api/config");
  const favs = config.ai.favorites || [];
  const current = config.ai.model;
  const models = (await api("/api/models")).models;
  const ids = [...new Set([...favs, current, ...models.map((m) => m.id)])].filter(Boolean);
  modelSelect.innerHTML = "";
  for (const id of ids) {
    const opt = el("option", "", id);
    opt.value = id;
    if (favs.includes(id)) opt.textContent = id + " (favorit)";
    opt.selected = id === current;
    modelSelect.appendChild(opt);
  }
  const note = $("#attachmentNote");
  note.textContent = config.hasCv
    ? "CV terlampir otomatis: " + config.cvName +
      (config.hasCvSummary ? " — isinya sudah dibaca AI, surat menyesuaikan CV." : " — ringkasan CV dibuat otomatis saat surat pertama disusun.")
    : "Belum ada CV terlampir. Unggah di halaman Pengaturan agar surat menyesuaikan isi CV.";
  if (!config.smtp.user || !config.hasPass) {
    generateAlert.textContent = "SMTP belum diatur. Surat tetap bisa dibuat, tapi pengiriman perlu email Gmail + App Password di Pengaturan.";
    show(generateAlert);
  }
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
  });
}

async function shrink(dataUrl) {
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = dataUrl;
  });
  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  if (scale === 1 && dataUrl.length < 900000) return dataUrl;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

async function handleFile(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    alert("File harus berupa gambar (PNG/JPG).");
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    alert("Ukuran gambar maksimal 10 MB.");
    return;
  }
  const raw = await readImage(file);
  try {
    posterDataUrl = await shrink(raw);
  } catch {
    posterDataUrl = raw;
  }
  posterName = file.name;
  previewImg.src = posterDataUrl;
  previewName.textContent = file.name;
  show(previewWrap);
  show(generateAlert, false);
}

dropzone.addEventListener("click", () => posterInput.click());
dropzone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropzone.classList.add("dragover");
});
dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
dropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropzone.classList.remove("dragover");
  handleFile(e.dataTransfer.files[0]);
});
posterInput.addEventListener("change", () => handleFile(posterInput.files[0]));
$("#removePoster").addEventListener("click", () => {
  posterDataUrl = null;
  posterName = "";
  posterInput.value = "";
  show(previewWrap, false);
});

modelSelect.addEventListener("change", async () => {
  await api("/api/config", {
    method: "PUT",
    body: JSON.stringify({ ai: { model: modelSelect.value } }),
  });
});

generateBtn.addEventListener("click", async () => {
  const text = jobText.value.trim();
  if (!text && !posterDataUrl) {
    generateAlert.textContent = "Isi deskripsi pekerjaan atau unggah foto poster. Minimal salah satu.";
    show(generateAlert);
    return;
  }
  show(generateAlert, false);
  const label = $("#generateLabel");
  setBusy(generateBtn, $("#generateSpinner"), label, true, "Menyusun surat…", "Susun surat dengan AI");
  try {
    const letter = await api("/api/generate", {
      method: "POST",
      body: JSON.stringify({ jobText: text, image: posterDataUrl, model: modelSelect.value }),
    });
    $("#toInput").value = letter.to || "";
    $("#companyInput").value = letter.company || "";
    $("#positionInput").value = letter.position || "";
    $("#subjectInput").value = letter.subject || "";
    $("#bodyInput").value = letter.body || "";
    show($("#resultCard"));
    show($("#sendOk"), false);
    show($("#sendAlert"), false);
    show($("#reportLink"), false);
    $("#resultCard").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (err) {
    generateAlert.textContent = err.message;
    show(generateAlert);
  } finally {
    setBusy(generateBtn, $("#generateSpinner"), label, false, "", "Susun surat dengan AI");
  }
});

$("#copyBtn").addEventListener("click", async () => {
  const text = "Subject: " + $("#subjectInput").value + "\n\n" + $("#bodyInput").value;
  try {
    await navigator.clipboard.writeText(text);
    $("#copyBtn").textContent = "Tersalin";
    setTimeout(() => ($("#copyBtn").textContent = "Salin isi"), 1600);
  } catch {
    alert("Gagal menyalin. Salin manual dari kolom isi email.");
  }
});

$("#sendBtn").addEventListener("click", async () => {
  const to = $("#toInput").value.trim();
  const subject = $("#subjectInput").value.trim();
  const body = $("#bodyInput").value.trim();
  const sendAlert = $("#sendAlert");
  const sendOk = $("#sendOk");
  show(sendAlert, false);
  show(sendOk, false);
  if (!to || !subject || !body) {
    sendAlert.textContent = "Email tujuan, subject, dan isi email wajib terisi.";
    show(sendAlert);
    return;
  }
  const btn = $("#sendBtn");
  const label = $("#sendLabel");
  setBusy(btn, $("#sendSpinner"), label, true, "Mengirim…", "Kirim email");
  try {
    await api("/api/send", {
      method: "POST",
      body: JSON.stringify({
        to,
        cc: $("#ccInput").value.trim(),
        subject,
        body,
        company: $("#companyInput").value.trim(),
        position: $("#positionInput").value.trim(),
        model: modelSelect.value,
      }),
    });
    sendOk.textContent = "Email terkirim ke " + to + ". Lamaran tercatat di laporan bulan ini.";
    show(sendOk);
    show($("#reportLink"));
    btn.disabled = true;
  } catch (err) {
    sendAlert.textContent = err.message;
    show(sendAlert);
  } finally {
    setBusy(btn, $("#sendSpinner"), label, false, "", "Kirim email");
  }
});

loadConfig().catch((err) => {
  generateAlert.textContent = "Gagal memuat pengaturan: " + err.message;
  show(generateAlert);
});



