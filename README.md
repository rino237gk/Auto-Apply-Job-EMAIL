# Auto Lamar — Website Bantu Kirim Email Lamaran Kerja

Website lokal sederhana untuk menyusun dan mengirim email lamaran kerja dengan bantuan AI. Tempel deskripsi lowongan, unggah foto poster, atau keduanya — AI membaca lowongan, mencocokkannya dengan CV, lalu menulis subject dan isi email siap kirim. Semua lamaran tercatat otomatis dan direkap per bulan.

Dibuat untuk dipakai di komputer sendiri. Tanpa database, tanpa Docker, tanpa `.env`. Jalankan `npm start`, buka browser.

## Fitur

- **Tulis lamaran dari teks dan/atau foto poster.** Minimal salah satu; kalau keduanya diisi hasilnya lebih akurat.
- **AI menulis subject + isi email.** Kalau perusahaan menentukan format subject, format itu diikuti. Isi surat menyesuaikan posisi dan persyaratan.
- **Surat mengikuti isi CV.** CV dibaca sekali, diringkas terstruktur, lalu dipakai di setiap surat agar pengalaman dan skill yang disebut benar-benar ada di CV. Hemat token dibanding membaca PDF berulang.
- **Mode panjang surat untuk ATS.** Pilihan Ringkas, Standar, atau Detail (default 320–420 kata) yang memuat kata kunci lowongan.
- **Kirim langsung via Gmail SMTP** dengan App Password.
- **CV PDF terlampir otomatis** di setiap email.
- **Isi profil otomatis dari CV.** AI mengekstrak nama, kontak, pendidikan, skill, pengalaman, dan portfolio dari PDF.
- **Laporan bulanan.** Rekap jumlah lamaran, perusahaan yang sudah dilamar, posisi, tanggal, subject, dan isi surat; bisa dihapus.
- **Pilih model AI dan simpan favorit** dari katalog penyedia.
- **Data lokal.** Semua konfigurasi dan riwayat tersimpan di file JSON di folder proyek.

## Kebutuhan

- Node.js 18 atau lebih baru (disarankan 20+)
- Akun penyedia AI yang kompatibel dengan OpenAI API (contoh: Clario Cloud)
- Akun Gmail + App Password untuk mengirim email

## Instalasi

```bash
git clone <url-repo-ini>
cd website-auto-lamar
npm install
```

## Menjalankan

```bash
npm start
```

atau saat mengembangkan (auto-reload):

```bash
npm run dev
```

Buka **http://127.0.0.1:3000**

## Konfigurasi pertama kali

Semua pengaturan diisi lewat halaman **Pengaturan** di aplikasi, tidak perlu mengedit file atau `.env`.

1. **AI**
   - Base URL penyedia, contoh `https://api.clariohub.id/v1`
   - API key penyedia
   - Klik **Muat ulang daftar model**, pilih model aktif, tandai favorit bila perlu

2. **Email pengirim (Gmail)**
   - Isi alamat Gmail dan **App Password 16 digit** (bukan password akun)
   - Aktifkan verifikasi 2 langkah, lalu buat App Password di `myaccount.google.com/apppasswords`
   - Klik **Tes koneksi SMTP**

3. **Profil pelamar**
   - Isi nama, email, telepon, kota, pendidikan, keahlian, pengalaman, portfolio
   - Atau unggah CV PDF di bagian **CV terlampir** — AI akan mengisi profil dan membuat ringkasan CV otomatis

4. **CV PDF**
   - Satu file PDF, maksimal 5 MB
   - Otomatis dilampirkan ke setiap email lamaran
   - PDF harus berbasis teks. PDF hasil scan (isi berupa gambar) tidak bisa dibaca; isi profil manual atau unggah ulang sebagai PDF teks.

## Cara pakai

1. Buka **Tulis Lamaran**.
2. Isi deskripsi pekerjaan, unggah foto poster, atau keduanya (minimal salah satu).
3. Pilih model AI, klik **Susun surat dengan AI**.
4. Periksa email tujuan, subject, dan isi surat. Semua bisa diedit.
5. Klik **Kirim email**. Lamaran otomatis tercatat di **Laporan**.

## Laporan

Halaman **Laporan** menampilkan rekap per bulan:

- Jumlah lamaran terkirim bulan ini
- Jumlah perusahaan
- Total lamaran sepanjang waktu
- Daftar perusahaan, diklik untuk melihat posisi, tanggal, subject, dan isi surat
- Tombol hapus untuk membersihkan catatan

## Struktur proyek

```
server.js              Server Express + API
lib/
  ai.js                Panggilan chat/vision & ekstraksi CV
  prompt.js            Prompt surat lamaran & CV
  mail.js              Pengiriman SMTP + HTML email
  store.js             Baca/tulis config.json & data
public/
  index.html           Halaman Tulis Lamaran
  laporan.html         Halaman Laporan
  pengaturan.html      Halaman Pengaturan
  *.js, style.css
config.json            Dibuat otomatis, berisi kredensial (JANGAN di-commit)
config.json.example    Contoh struktur konfigurasi (kosong)
data/
  applications.json    Riwayat lamaran
  cv.pdf               CV terlampir
```

## config.json

File `config.json` dibuat otomatis saat pengaturan disimpan dan sudah masuk `.gitignore`. Gunakan `config.json.example` hanya sebagai referensi struktur — jangan disalin langsung, karena nilai kosong akan menimpa default aplikasi. Isi konfigurasi lewat halaman Pengaturan.

## Keamanan

- **Jangan pernah commit `config.json` atau folder `data/`.** Keduanya berisi API key, App Password, CV, dan riwayat lamaran.
- Aplikasi hanya mendengarkan di `127.0.0.1`, tidak terbuka ke jaringan.
- API key disimpan lokal dan hanya ditampilkan sebagian di antarmuka.

## Catatan teknis

- API penyedia harus kompatibel OpenAI (`/chat/completions`, `/models`) dan model yang dipakai harus mendukung vision untuk membaca foto poster.
- PDF CV diekstrak teksnya secara lokal (`pdf-parse`), lalu diringkas AI sekali. Surat berikutnya memakai ringkasan, bukan PDF penuh, agar hemat token.
- Model tanpa dukungan vision tidak bisa dipakai untuk fitur poster.

## Lisensi

Bebas dipakai dan dimodifikasi untuk keperluan pribadi.

