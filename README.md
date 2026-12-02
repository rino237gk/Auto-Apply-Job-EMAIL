# Auto Apply Job Email

Website lokal untuk menulis dan mengirim email lamaran kerja dengan bantuan AI. Tempel deskripsi lowongan, unggah foto poster lowongan, atau keduanya. AI membaca lowongan, mencocokkan dengan CV Anda, lalu menulis subject dan isi email yang siap dikirim. Semua lamaran tercatat dan direkap per bulan.

Repo: https://github.com/rino237gk/Auto-Apply-Job-EMAIL.git

Tidak perlu database, Docker, atau file `.env`. Cukup Node.js, jalankan `npm start`, buka browser.

## Fitur

- **Tulis lamaran dari teks dan/atau foto poster.** Minimal salah satu; kalau keduanya diisi hasilnya lebih akurat.
- **AI menulis subject + isi email.** Format subject dari perusahaan diikuti bila ada; kalau tidak, AI membuat sendiri.
- **Isi surat mengikuti CV.** CV dibaca sekali, diringkas, lalu dipakai di setiap surat agar pengalaman yang disebut benar-benar ada di CV.
- **Bedakan mahasiswa, fresh graduate, dan berpengalaman.** Surat tidak akan mengaku pengalaman yang tidak sesuai status Anda.
- **Mode panjang untuk ATS.** Ringkas, Standar, atau Detail (default 320–420 kata) dengan kata kunci dari lowongan.
- **Kirim ke beberapa penerima.** Email tujuan dan CC bisa lebih dari satu, dipisah koma.
- **Kirim via Gmail SMTP** dengan App Password.
- **CV PDF terlampir otomatis** di setiap email.
- **Profil terisi otomatis dari CV.** AI mengekstrak nama, kontak, pendidikan, skill, pengalaman, dan portfolio.
- **Laporan bulanan.** Perusahaan yang sudah dilamar, posisi, tanggal, subject, dan isi surat.
- **Pilih penyedia AI.** Google Gemini (ada kuota gratis) atau penyedia OpenAI-compatible seperti Clario/OpenAI.
- **Data lokal.** Konfigurasi dan riwayat tersimpan sebagai file JSON di folder proyek.

## Cara tercepat

1. Install [Node.js](https://nodejs.org) versi 20 atau lebih baru.
2. Buka terminal di folder proyek, jalankan `npm install` lalu `npm start`.
3. Buka http://127.0.0.1:3000, isi **Pengaturan** sekali saja.

## Instalasi

### Windows

Buka **PowerShell** (tekan tombol Windows, ketik `powershell`, Enter), lalu jalankan perintah berikut satu per satu.

```powershell
git clone https://github.com/rino237gk/Auto-Apply-Job-EMAIL.git
cd Auto-Apply-Job-EMAIL
npm install
npm start
```

Kalau `git` belum terpasang, unduh repo sebagai ZIP dari halaman GitHub, ekstrak, buka folder hasil ekstrak, lalu jalankan:

```powershell
npm install
npm start
```

### macOS / Linux

```bash
git clone https://github.com/rino237gk/Auto-Apply-Job-EMAIL.git
cd Auto-Apply-Job-EMAIL
npm install
npm start
```

Setelah muncul tulisan `Website Auto Lamar berjalan di http://127.0.0.1:3000`, buka alamat itu di browser. Untuk menghentikan server, tekan `Ctrl + C` di terminal.

Saat mengembangkan dan ingin server reload otomatis setelah file diubah:

```bash
npm run dev
```

## Mengaktifkan AI dengan Gemini (gratis)

Gemini cocok untuk pemula karena ada kuota gratis, tanpa kartu kredit. Ikuti langkah ini sekali saja.

1. Buka https://aistudio.google.com/apikey, login dengan akun Google.
2. Klik **Create API key**, pilih project yang disarankan Google, lalu salin kunci yang muncul (diawali `AIza...`).
3. Di aplikasi, buka menu **Pengaturan**.
4. Pada bagian **AI & model**, pilih **Penyedia AI: Google Gemini (punya kuota gratis)**.
5. Tempel kunci tadi di kolom **API key**.
6. Klik **Muat ulang daftar model**.
7. Pilih model di dropdown **Model aktif**. Rekomendasi: `gemini-3.5-flash-lite` bila tersedia (cepat dan hemat kuota), atau `gemini-4-hydrogen`.
8. Klik tombol bintang / **+ Favoritkan model aktif** agar model itu tersimpan sebagai favorit.
9. Klik **Simpan pengaturan**, lalu coba susun satu surat di menu **Tulis Lamaran**.

Catatan penting:

- Kunci API bersifat rahasia. Jangan dibagikan atau diunggah ke GitHub.
- Kuota gratis punya batas harian. Kalau muncul pesan error 429, tunggu beberapa saat atau ganti model lain.
- Model harus mendukung gambar agar foto poster bisa dibaca. Hampir semua model Gemini mendukung.
- Kalau suatu saat ingin memakai Clario atau OpenAI, tinggal ganti penyedia di Pengaturan dan tempel API key yang sesuai.

## Mengaktifkan pengiriman email (Gmail)

Pengiriman memakai Gmail SMTP dengan **App Password**, bukan password akun biasa.

1. Pastikan verifikasi 2 langkah aktif: https://myaccount.google.com/security
2. Buka https://myaccount.google.com/apppasswords
3. Buat App Password baru, salin 16 karakter yang muncul.
4. Di aplikasi, menu **Pengaturan → Email pengirim (Gmail)**:
   - Isi alamat Gmail Anda.
   - Tempel App Password di kolom **App Password**.
   - Klik **Tes koneksi SMTP**. Sukses berarti siap kirim.

## Profil dan CV

- Isi **Profil pelamar** secara manual, atau lebih mudah: unggah **CV PDF** di bagian **CV terlampir**. AI otomatis mengisi profil dan membuat ringkasan CV.
- CV PDF maksimal 5 MB dan harus berbasis teks (PDF dari Word, Canva, atau Google Docs aman). PDF hasil scan tidak bisa dibaca.
- Setiap email lamaran otomatis melampirkan CV tersebut.
- Tentukan **Status saat ini** (masih kuliah / fresh graduate / berpengalaman) agar isi surat sesuai.

## Cara pakai

1. Buka menu **Tulis Lamaran**.
2. Isi deskripsi pekerjaan, unggah foto poster, atau keduanya (minimal salah satu).
3. Pilih model AI, klik **Susun surat dengan AI**.
4. Periksa email tujuan, CC, subject, dan isi surat. Semua bisa diedit.
5. Klik **Kirim email**. Lamaran otomatis tercatat di **Laporan**.

## Laporan bulanan

Menu **Laporan** menampilkan:

- Jumlah lamaran terkirim bulan ini
- Jumlah perusahaan
- Total lamaran sepanjang waktu
- Daftar perusahaan; klik untuk melihat posisi, tanggal, subject, CC, dan isi surat
- Tombol hapus untuk membersihkan catatan

Gunakan pemilih bulan untuk melihat rekap bulan lain.

## Memakai penyedia lain (opsional)

Selain Gemini, aplikasi mendukung penyedia apa pun yang kompatibel dengan OpenAI API, misalnya Clario Cloud atau OpenAI.

1. **Pengaturan → Penyedia AI** pilih **OpenAI-compatible**.
2. Isi **Base URL** sesuai penyedia. Contoh Clario: `https://api.clariohub.id/v1`.
3. Tempel API key penyedia.
4. Muat ulang daftar model, pilih model, simpan.

## Struktur proyek

```
server.js              Server Express + API
lib/
  ai.js                Panggilan AI (OpenAI-compatible & Gemini) + ekstraksi CV
  prompt.js            Prompt surat lamaran & CV
  mail.js              Pengiriman SMTP + validasi penerima
  store.js             Baca/tulis config.json & data
public/
  index.html           Halaman Tulis Lamaran
  laporan.html         Halaman Laporan
  pengaturan.html      Halaman Pengaturan
  common.js, tulis.js, laporan.js, pengaturan.js, style.css
config.json            Dibuat otomatis, berisi kredensial (JANGAN di-commit)
config.json.example    Contoh struktur konfigurasi kosong
data/
  applications.json    Riwayat lamaran
  cv.pdf               CV terlampir
```

## Keamanan

- **Jangan pernah commit `config.json` atau folder `data/`.** Isinya API key, App Password, CV, dan riwayat lamaran. Keduanya sudah masuk `.gitignore`.
- Aplikasi hanya mendengarkan di `127.0.0.1`, jadi tidak terbuka ke jaringan lain.
- API key disimpan lokal dan hanya ditampilkan sebagian di antarmuka.

## Troubleshooting

| Masalah | Penyebab | Solusi |
| --- | --- | --- |
| `npm` tidak dikenali | Node.js belum terpasang | Install dari https://nodejs.org lalu buka terminal baru |
| Port 3000 dipakai | Aplikasi lain memakai port yang sama | Jalankan `set PORT=3001 && npm start` (Windows) atau `PORT=3001 npm start` |
| AI error 401 / 403 | API key salah atau tidak aktif | Salin ulang API key, pastikan tidak ada spasi |
| AI error 429 | Kuota gratis habis / terlalu cepat | Tunggu beberapa menit, ganti model, atau isi saldo |
| SMTP gagal | Bukan App Password, atau 2FA belum aktif | Buat App Password baru di myaccount.google.com/apppasswords |
| Profil tidak terisi dari CV | PDF hasil scan (gambar) | Pakai PDF berbasis teks atau isi profil manual |
| Foto poster tidak terbaca | Model tanpa dukungan gambar | Pilih model Gemini atau model vision lain |

## Catatan teknis

- CV diekstrak teksnya secara lokal (`pdf-parse`), lalu diringkas AI sekali. Surat berikutnya memakai ringkasan, bukan PDF penuh, agar hemat token.
- Gemini dipanggil lewat `generateContent` dengan gambar inline base64.
- Semua pengaturan disimpan di `config.json`; riwayat lamaran di `data/applications.json`.

## Lisensi

Bebas dipakai dan dimodifikasi untuk keperluan pribadi.

