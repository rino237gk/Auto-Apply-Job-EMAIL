function buildPrompt({ jobText, profile, letter, cvSummary }) {
  const p = profile || {};
  const length = (letter && letter.length) || "detail";
  const lengthRule = {
    ringkas: "Body 140-180 kata, 3 paragraf.",
    standar: "Body 220-280 kata, 4 paragraf.",
    detail: "Body 320-420 kata, 5 paragraf.",
  }[length] || "";
  const lines = [
    "Kamu membantu seorang pencari kerja menulis email lamaran kerja.",
    "Balas HANYA dengan JSON valid tanpa penjelasan, bentuk:",
    '{"company":"","position":"","to":"","subject":"","body":""}',
    "",
    "Aturan:",
    '- company: nama perusahaan. Jika tidak disebut, tulis "Perusahaan yang Terhormat".',
    "- position: posisi yang dilamar. Simpulkan dari konteks bila tidak jelas.",
    "- to: alamat email tujuan bila tertulis di poster/deskripsi. Kosongkan bila tidak ada.",
    "- subject: bila perusahaan menentukan format subject, ikuti persis. Bila tidak, buat singkat, misal \"Lamaran Posisi X - Nama\".",
    "- body: surat lamaran teks biasa siap kirim. " + lengthRule,
    "- Paragraf: salam pembuka; alasan melamar posisi tsb; kualifikasi yang cocok dengan persyaratan; pengalaman/keahlian relevan; penutup + ketersediaan wawancara.",
    "- Sertakan kata kunci penting dari lowongan (nama posisi, tools, skill, kualifikasi) secara natural agar lolos penyaringan ATS.",
    "- Sebut persyaratan spesifik dari lowongan yang benar-benar dipenuhi pelamar, satu per satu, jangan sekadar daftar ulang.",
    "- Bahasa mengikuti bahasa lowongan. Profesional, jelas, tidak bertele-tele.",
    "- Jangan mengarang pengalaman, angka, atau sertifikasi yang tidak ada di profil atau CV.",
    "- Isi surat harus konsisten dengan CV. Pilih pengalaman, skill, dan pencapaian dari CV yang paling relevan dengan lowongan.",
    "- Kenali status kandidat dari profil dan CV, lalu sesuaikan surat:",
    "  * Mahasiswa aktif / masih kuliah: sebut program studi, semester/tahun, organisasi, magang, atau proyek kampus. Jangan mengaku sudah lulus atau punya pengalaman kerja penuh waktu.",
    "  * Fresh graduate / lulusan baru: sebut tahun lulus dan IPK bila ada, tekankan magang, organisasi, tugas akhir, atau proyek. Jangan mengarang pengalaman kerja.",
    "  * Berpengalaman: fokus pada hasil kerja, pencapaian, dan durasi pengalaman yang tercantum.",
    "- Bila status tidak jelas, pilih pengalaman paling relevan saja tanpa menyebut status kelulusan.",
    "- Akhiri body dengan salam penutup, nama, telepon, dan email pelamar.",
    "",
    "Profil pelamar:",
    "Nama: " + (p.name || "(belum diisi)"),
    "Kota: " + (p.city || "-"),
    "Pendidikan: " + (p.education || "-"),
    "Keahlian: " + (p.skills || "-"),
    "Pengalaman: " + (p.experience || "-"),
    "Status kandidat: " + (p.status || "-"),
    "Tahun lulus: " + (p.graduationYear || "-"),
    "Portfolio: " + (p.portfolio || "-"),
    "Telepon: " + (p.phone || "-"),
    "Email: " + (p.email || "-"),
    "Tanda tangan: " + ((letter && letter.signature) || p.name || "-"),
  ];
  const summaryText = formatCvSummary(cvSummary);
  if (summaryText) {
    lines.push("", "Ringkasan CV pelamar (sumber utama isi surat):", summaryText);
  }
  if (jobText) {
    lines.push("", "Detail lowongan (teks):", jobText);
  }
  return lines.join("\n");
}

function formatCvSummary(s) {
  if (!s || typeof s !== "object") return "";
  const out = [];
  if (s.headline) out.push("Profil: " + s.headline);
  if (Array.isArray(s.experience)) {
    for (const x of s.experience) {
      const head = [x.role, x.company, x.period].filter(Boolean).join(" | ");
      const points = Array.isArray(x.highlights) ? x.highlights.filter(Boolean) : [];
      if (head) out.push("- " + head + (points.length ? ": " + points.join("; ") : ""));
    }
  }
  if (Array.isArray(s.skills) && s.skills.length) out.push("Keahlian CV: " + s.skills.join(", "));
  if (Array.isArray(s.tools) && s.tools.length) out.push("Tools: " + s.tools.join(", "));
  if (s.education) out.push("Pendidikan: " + s.education);
  if (Array.isArray(s.certifications) && s.certifications.length) {
    out.push("Sertifikasi: " + s.certifications.join(", "));
  }
  if (Array.isArray(s.achievements) && s.achievements.length) {
    out.push("Pencapaian: " + s.achievements.join(", "));
  }
  return out.join("\n");
}

module.exports = { buildPrompt, buildCvPrompt };

function buildCvPrompt(cvText) {
  return [
    "Kamu membaca CV seorang pelamar kerja.",
    "Balas HANYA dengan JSON valid tanpa penjelasan, bentuk:",
    '{"name":"","email":"","phone":"","city":"","education":"","skills":"","experience":"","portfolio":"","status":"","graduationYear":"","summary":{"headline":"","skills":[],"experience":[{"role":"","company":"","period":"","highlights":[]}],"education":"","certifications":[],"achievements":[],"tools":[]}}',
    "",
    "Aturan:",
    "- Ambil hanya dari teks CV, jangan mengarang.",
    "- skills: keahlian dipisah koma.",
    "- experience: ringkasan pengalaman singkat (maks 3 kalimat).",
    "- education: pendidikan terakhir.",
    '- status: salah satu "mahasiswa", "fresh-graduate", atau "berpengalaman". Ihwal dari CV: masih tercantum semester aktif = mahasiswa; lulus ≤ 2 tahun tanpa pengalaman kerja = fresh-graduate; sisanya berpengalaman.',
    "- graduationYear: tahun lulus, kosongkan bila belum lulus.",
    "- summary: ringkasan padat CV untuk dipakai menulis surat lamaran.",
    "- summary.headline: satu kalimat posisi/profesi utama pelamar.",
    "- summary.experience: tiap pengalaman kerja dengan role, company, period, dan 1-3 highlights berupa pencapaian/tugas nyata dari CV.",
    "- summary.tools: software/alat yang dikuasai.",
    "- summary.certifications, summary.achievements: isi bila ada.",
    "- portfolio: link portfolio/LinkedIn bila ada.",
    "- Kolom yang tidak ditemukan dikosongkan (string kosong atau array kosong).",
    "",
    "Teks CV:",
    cvText,
  ].join("\n");
}

