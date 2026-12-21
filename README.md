# Internship Sharing Board

Platform terpusat dan terpercaya untuk informasi dan verifikasi lowongan magang mahasiswa, dilengkapi penutupan lowongan otomatis berbasis tenggat waktu dan notifikasi email terintegrasi AI.

Proyek ini dikembangkan berdasarkan **Laporan Hasil Analisis Kebutuhan dan Pemodelan** (Rekayasa Perangkat Lunak, UIN Syarif Hidayatullah Jakarta).

---

## Ringkasan untuk Pengembangan Selanjutnya

> Versi ringkas; baca [Catatan Detail Implementasi](#catatan-detail-implementasi) untuk alur, data, dan API.

- **FR-01/FR-02 - Perusahaan:** perusahaan login mengirim lowongan dari dashboard. Data disimpan ke PostgreSQL dengan status awal `PENDING`; perusahaan dapat memantau status, detail, dan riwayat pengajuan.
- **FR-03 - Verifikasi admin:** admin menerima atau menolak pengajuan perusahaan. Penolakan wajib memiliki catatan. Keputusan disimpan ke `job_verifications`; keputusan dapat dibatalkan sebelum lowongan diterbitkan, lalu kembali menjadi `PENDING`.
- **FR-04 - Publikasi:** pengajuan perusahaan yang `APPROVED` dan lowongan sumber publik buatan admin yang `PENDING` tidak tampil otomatis. Admin harus menekan **Terbitkan untuk Mahasiswa** agar status menjadi `POSTED`.
- **Katalog:** mahasiswa dan pratinjau read-only admin hanya memuat lowongan `POSTED` dengan tenggat `>=` tanggal saat ini. Pencarian `q`, kategori, dan tipe kerja difilter server memakai parameter PostgreSQL; mahasiswa juga dapat menyimpan lowongan aktif.
- **Autentikasi:** login/register menghasilkan JWT. Frontend tidak memulihkan `user`/`token` lama dari `localStorage`, sehingga refresh/pemuatan aplikasi kembali ke login. Sesi admin/perusahaan/mahasiswa logout otomatis setelah satu menit tanpa aktivitas.
- **Database:** PostgreSQL dengan akun terpisah `admins`, `companies`, `users`, serta `categories`, `locations`, `jobs`, `job_verifications`, dan `bookmarks`.
- **UI login:** tab peran hanya memilih role untuk permintaan login; berpindah tab tidak mengubah email atau kata sandi yang dimasukkan.

## Catatan Detail Implementasi

### Arsitektur dan Peran

```text
Browser React/Vite
  -> AuthContext menyimpan state sesi aktif di memori
  -> frontend/src/services/api.js memanggil REST API
  -> Express middleware memvalidasi JWT dan role
  -> controller membaca/menulis PostgreSQL
```

Role yang dikenali: `admin`, `company`, dan `student`. JWT berisi `id`, `name`, `email`, dan `role`, serta berlaku tujuh hari pada backend. Otorisasi endpoint dilakukan oleh `authenticateToken` dan `authorizeRoles`.
`JWT_SECRET` wajib diisi di environment backend: pembuatan token dan validasi token menolak konfigurasi yang kosong.

### FR-01/FR-02 - Pengajuan dan Pemantauan Perusahaan

Perusahaan mengisi:

- kategori dan lokasi
- posisi/judul
- tipe kerja: `WFO`, `WFH`, atau `Hybrid`
- durasi dan tenggat pendaftaran
- deskripsi dan persyaratan
- tautan pendaftaran HTTP/HTTPS

Kategori dan lokasi bebas disimpan pada `jobs.category_custom` dan `jobs.location_custom`; identitas perusahaan diambil dari `req.user.id`, bukan dikirim sebagai `company_id` dari form. Pada pengiriman, status awal adalah `PENDING`.

Tabel `jobs` menyimpan relasi ke `companies`, nama perusahaan, judul/deskripsi/persyaratan, tipe kerja, durasi, tenggat, tautan, status, dan timestamp. Perusahaan menerima hanya lowongan miliknya melalui `GET /api/jobs/mine`.

| Status | Makna |
|---|---|
| `PENDING` | Menunggu verifikasi/publikasi |
| `APPROVED` | Pengajuan diterima admin dan menunggu publikasi |
| `REJECTED` | Pengajuan ditolak |
| `POSTED` | Sudah diterbitkan dan tampil di katalog |
| `CLOSED` | Status skema untuk lowongan yang ditutup/tenggat tercapai |

Katalog memeriksa `deadline >= CURRENT_DATE`. Scheduler backend menjalankan pemeriksaan saat startup dan berkala (default tiap jam); hanya lowongan `POSTED` dengan `deadline < CURRENT_DATE` yang diubah menjadi `CLOSED`. Kartu lowongan menampilkan indikator deadline hijau, oranye (kurang dari tiga hari), atau merah untuk lowongan tertutup/kedaluwarsa.

### FR-03 - Keputusan dan Riwayat Verifikasi Admin

Antrean admin berasal dari lowongan `PENDING` milik perusahaan atau lowongan sumber publik milik admin.

Untuk pengajuan perusahaan:

- `APPROVED` dapat disimpan tanpa catatan.
- `REJECTED` mewajibkan catatan, maksimum 2000 karakter.
- Setiap keputusan dicatat ke `job_verifications` bersama `job_id`, `admin_id`, `status`, `note`, dan waktu.
- Riwayat dipakai untuk menampilkan keputusan saat ini dan keputusan sebelumnya beserta catatan/admin.
- Keputusan hanya boleh dibatalkan saat status `APPROVED` atau `REJECTED` dan belum `POSTED`.
- Pembatalan mengubah lowongan kembali menjadi `PENDING` dan menambah entri riwayat `PENDING` yang menandai keputusan sebelumnya dibatalkan. Riwayat lama tidak dihapus.

Setelah `POSTED`, pembatalan keputusan ditolak oleh backend.

### FR-04 - Masukan Publik dan Gate Publikasi

Admin dapat membuat lowongan sumber publik melalui form editor. Lowongan tersebut disimpan dengan:

- `company_id = NULL`
- `admin_id = admin yang login`
- kategori/lokasi bebas
- status awal `PENDING`

Lowongan masuk ke antrean admin dan tidak tampil di katalog sampai admin menekan tombol publikasi. Pengajuan perusahaan yang sudah `APPROVED` juga dipisahkan ke daftar siap terbit dan baru menjadi `POSTED` setelah tombol diterbitkan ditekan.
Lowongan sumber publik hanya dapat dihapus dari antrean selama masih `PENDING`; endpoint menolak penghapusan setelah status berubah.

Mahasiswa memanggil katalog melalui endpoint yang mengizinkan role `student` dan `admin`; admin dapat membuka **Dashboard Mahasiswa (Pratinjau)**. Tampilan pratinjau ini read-only dan memakai data katalog yang sama.

### Relasi dan Skema PostgreSQL

| Tabel | Isi/Relasi penting |
|---|---|
| `admins` | Akun admin, unik berdasarkan email |
| `companies` | Akun perusahaan, unik berdasarkan email perusahaan |
| `users` | Akun mahasiswa, unik berdasarkan email |
| `categories` | Master kategori |
| `locations` | Master kota/provinsi |
| `jobs` | Lowongan; mengacu ke perusahaan, admin, kategori/lokasi; juga menyimpan kategori/lokasi teks |
| `job_verifications` | Riwayat keputusan; mengacu ke `jobs` dan `admins` |
| `bookmarks` | Bookmark mahasiswa; unik per pasangan `user_id` dan `job_id` |

- Penghapusan perusahaan mengubah `jobs.company_id` menjadi `NULL`.
- Penghapusan admin mengubah `jobs.admin_id` menjadi `NULL`.
- Penghapusan lowongan menghapus bookmark dan riwayat verifikasinya.
- Penghapusan mahasiswa menghapus bookmark miliknya.
- Skema dan seed yang tersedia sudah membuat tabel bookmark beserta satu contoh bookmark mahasiswa; Stage 3 tidak memerlukan perubahan skema atau seed.

### Migrasi dan Endpoint Inti

Untuk database lama yang dibuat sebelum field kategori/lokasi bebas ditambahkan, jalankan sekali:

```bash
psql -d internship_board -f database/migrations/2026-11-22-custom-job-fields.sql
```

Migrasi membuat `category_id/location_id` boleh `NULL` dan menambahkan `category_custom/location_custom` beserta constraint sumber nilai.

| Metode/Path | Akses | Fungsi |
|---|---|---|
| `POST /api/auth/login` | Publik | Login multi-role |
| `POST /api/auth/register-student` | Publik | Registrasi mahasiswa |
| `POST /api/auth/register-company` | Publik | Registrasi perusahaan |
| `GET /api/auth/me` | Login | Profil dari JWT |
| `GET /api/jobs/mine` | `company` | Daftar pengajuan milik perusahaan |
| `POST /api/jobs` | `company` | Membuat pengajuan `PENDING` |
| `GET /api/jobs/published?q=&category=&work_type=` | `student`, `admin` | Katalog aktif dengan filter pencarian teks, kategori, dan tipe kerja |
| `GET /api/bookmarks` | `student` | Daftar lowongan bookmark aktif milik mahasiswa |
| `POST /api/bookmarks/:jobId` | `student` | Simpan lowongan yang `POSTED` dan belum melewati tenggat |
| `DELETE /api/bookmarks/:jobId` | `student` | Hapus bookmark milik mahasiswa yang login |
| `GET /api/admin/jobs/pending` | `admin` | Antrean verifikasi/publikasi |
| `GET /api/admin/jobs/approved` | `admin` | Pengajuan perusahaan siap terbit |
| `GET /api/admin/jobs/decided` | `admin` | Keputusan yang sudah dibuat |
| `GET /api/admin/jobs/closed` | `admin` | Daftar lowongan berstatus `CLOSED` karena tenggat tercapai (FR-07) |
| `POST /api/admin/jobs/:jobId/verification` | `admin` | Setuju/tolak + catatan |
| `POST /api/admin/jobs/:jobId/verification/cancel` | `admin` | Batalkan keputusan sebelum diposting |
| `POST /api/admin/jobs/:jobId/publish` | `admin` | Terbitkan pengajuan perusahaan yang `APPROVED` |
| `POST /api/admin/jobs/public` | `admin` | Simpan lowongan sumber publik sebagai `PENDING` |
| `DELETE /api/admin/jobs/public/:jobId` | `admin` | Hapus lowongan sumber publik yang masih `PENDING` |
| `POST /api/admin/jobs/:jobId/publish-public` | `admin` | Terbitkan lowongan sumber publik milik admin |

Header autentikasi: `Authorization: Bearer <JWT>`.

### Perilaku Sesi dan Logout Idle

Implementasi berada pada `frontend/src/context/AuthContext.jsx`.

- Setiap bootstrap/provider mount, `user` dan `token` lama pada `localStorage` dibersihkan.
- Refresh atau buka aplikasi pertama kali selalu menuju halaman login, bukan role/dashboard terakhir.
- Setelah login, satu timer 60 detik dijalankan.
- Timer di-reset oleh `pointerdown`, `pointermove`, `keydown`, `touchstart`, dan `scroll`.
- Logout timer memakai jalur logout yang sama dengan tombol Keluar: timer dibersihkan, listener dilepas, state dan `localStorage` dikosongkan, lalu UI kembali ke login.
- Aktivitas API/background tidak dihitung sebagai aktivitas pengguna.

### FR-07 - Penutupan Otomatis dan Indikator Tenggat

`backend/src/services/jobExpiryService.js` menjalankan pemeriksaan saat backend mulai dan sesuai jadwal cron (default `0 * * * *`, zona waktu `Asia/Jakarta`). Lowongan `POSTED` yang tenggatnya sudah lewat (`deadline < CURRENT_DATE`) diubah menjadi `CLOSED`; katalog tetap menyaring hanya lowongan `POSTED` dengan tenggat hari ini atau setelahnya. Kartu dan detail lowongan menampilkan indikator warna: merah untuk ditutup/kedaluwarsa, oranye bila tenggat kurang dari tiga hari, dan hijau bila masih aktif.

### FR-10 - Email Hasil Verifikasi

Email hasil verifikasi disusun melalui Gemini bila `GEMINI_API_KEY` tersedia; bila kunci belum diisi atau pemanggilan/format Gemini gagal, backend membuat email template fallback. `Nodemailer` mengirim email melalui SMTP berdasarkan konfigurasi `SMTP_*`. Kegagalan SMTP dilaporkan sebagai status notifikasi dan tidak membatalkan keputusan verifikasi yang telah tersimpan.

### Catatan Implementasi

- Kotak **Tips Pengujian Cepat** beserta teks password demo sudah dihapus dari halaman login.
- Pemilih peran login hanya mengatur role yang dikirim ke endpoint login; tidak mengisi atau mengubah kredensial.
- JWT backend berumur tujuh hari; timer idle frontend mengendalikan sesi di browser tetapi tidak mencabut token di server.
- Filter katalog diterapkan di backend dan memakai parameter query PostgreSQL; state kosong yang berhasil dimuat dibedakan dari kegagalan request.
- Detail lowongan dibuka sebagai panel modal yang dapat dibaca mahasiswa dan admin pada pratinjau. Aksi bookmark hanya tersedia pada tampilan mahasiswa.
- Bookmark hanya ditampilkan/dibuat untuk lowongan yang `POSTED` dan tenggatnya belum lewat; endpoint dilindungi agar hanya mahasiswa yang dapat mengakses bookmark mereka.
- Tidak ada suite test frontend khusus pada package saat README ini ditulis. Validasi UI tersedia melalui build Vite.
- Konfigurasi database, JWT, SMTP, dan Gemini API dibaca dari environment backend (`backend/.env`).
- `database/seed.sql` telah diperbaiki sehingga hash bcrypt seluruh akun demo benar-benar cocok dengan password default `password123`.
- Berkas lama/prototipe (`README_1.0.md`, `database_khan_1.0.sql`, `internship_board.backup`, dan `prototypes/FR01-FR02/`) dipindahkan ke folder `_archive/` agar root proyek tetap bersih.
- Verifikasi end-to-end terbaru (FR-01 sampai FR-10), pemeriksaan skema/seed PostgreSQL, dan build produksi frontend (`npm run build`) telah dijalankan dan lulus.

## 📁 Struktur Proyek (Model Terpisah)

```text
Internship Sharing Board 4.0/
├── _archive/                # Arsip dokumen, dump SQL, backup & prototipe lama
├── database/
│   ├── schema.sql           # Skema lengkap 8 tabel PostgreSQL sesuai ERD
│   ├── seed.sql             # Data awal testing (hash bcrypt valid untuk password123)
│   └── migrations/
│       └── 2026-11-22-custom-job-fields.sql # Tambah field kategori/lokasi bebas untuk FR-01/FR-04
├── backend/                 # Node.js + Express API
│   ├── src/
│   │   ├── config/db.js     # Koneksi PostgreSQL Pool
│   │   ├── controllers/
│   │   │   ├── authController.js     # Login Multi-Role & Register (FR-08)
│   │   │   ├── jobController.js      # Pengajuan, verifikasi, publikasi & katalog (FR-01 s.d. FR-07, FR-10)
│   │   │   └── bookmarkController.js # Simpan/hapus lowongan favorit mahasiswa
│   │   ├── middleware/
│   │   │   └── authMiddleware.js     # JWT & Role-Based Access Control (FR-08/FR-09)
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── jobRoutes.js
│   │   │   ├── adminJobRoutes.js
│   │   │   ├── publishedJobRoutes.js
│   │   │   └── bookmarkRoutes.js
│   │   ├── services/
│   │   │   ├── aiEmailService.js     # Generator draft email verifikasi Gemini AI + fallback (FR-10)
│   │   │   ├── emailService.js       # Pengiriman email SMTP via Nodemailer (FR-10)
│   │   │   └── jobExpiryService.js   # Scheduler penutupan lowongan otomatis (FR-07)
│   │   └── server.js        # Entry point server Express (Port 5000)
│   ├── .env.example         # Template konfigurasi variabel lingkungan
│   └── package.json
└── frontend/                # React (JavaScript) + Vite + Tailwind CSS
    ├── public/
    │   └── favicon.svg      # Ikon aplikasi
    ├── src/
    │   ├── context/
    │   │   └── AuthContext.jsx # Manajemen sesi in-memory, reset refresh & idle logout 60 detik
    │   ├── pages/
    │   │   ├── Login.jsx       # Antarmuka Login Multi-Role (Mahasiswa, Perusahaan, Admin)
    │   │   └── Register.jsx    # Antarmuka Pendaftaran Akun Mahasiswa / Perusahaan
    │   ├── services/
    │   │   └── api.js          # API Client penghubung ke backend Node.js
    │   ├── App.jsx             # Shell aplikasi & dashboard per role (FR-01 s.d. FR-09)
    │   └── main.jsx
    └── package.json
```

---

## ✅ Matriks Verifikasi End-to-End (FR-01 – FR-10)

| ID | Kebutuhan Fungsional (Sesuai Laporan PDF) | Status | Ringkasan Verifikasi |
| :--- | :--- | :---: | :--- |
| **FR-01** | Simpan informasi lowongan yang dikirim perusahaan | Lulus | Validasi input, `work_type`, tanggal, URL HTTP(S), status awal `PENDING`, `company_id` dari JWT |
| **FR-02** | Tampilkan status lowongan (menunggu, diterima, ditolak) | Lulus | `GET /api/jobs/mine` menampilkan status, detail, dan `verification_history` |
| **FR-03** | Catat hasil verifikasi beserta catatannya | Lulus | Catatan wajib saat tolak (maks 2000 char), tersimpan di `job_verifications`, bisa dibatalkan sebelum `POSTED` |
| **FR-04** | Posting lowongan terverifikasi & sumber publik oleh admin | Lulus | Gate publikasi terpisah untuk pengajuan `APPROVED` dan sumber publik `PENDING`, opsi hapus sebelum terbit |
| **FR-05** | Tampilkan lowongan terposting berdasarkan kata kunci & filter | Lulus | Filter server-side `q`, `category`, `work_type`, serta pesan "Lowongan tidak ditemukan" saat hasil kosong |
| **FR-06** | Tampilkan detail lowongan lengkap | Lulus | Modal detail menampilkan posisi, perusahaan, kategori, lokasi, tipe kerja, durasi, syarat, tenggat, tautan lamar + fitur bookmark |
| **FR-07** | Tutup lowongan otomatis saat tenggat tercapai | Lulus | `jobExpiryService.js` (startup + `node-cron`) mengubah `POSTED` lewat tenggat menjadi `CLOSED`, indikator hijau/oranye/merah |
| **FR-08** | Autentikasi pengguna & penentuan peran saat login | Lulus | Multi-role login/register, validasi kredensial, bcrypt, JWT, `/api/auth/me`, auto-logout idle 60 detik |
| **FR-09** | Pembatasan akses sesuai peran & pemilik | Lulus | RBAC 403 lintas role, isolasi lowongan per perusahaan, katalog mahasiswa hanya `POSTED` aktif |
| **FR-10** | Sistem AI mengirim notifikasi hasil verifikasi via email | Lulus | Integrasi Gemini AI (`aiEmailService.js`) + fallback template aman (HTML escaped) + SMTP Nodemailer non-blocking |

> Catatan: `npm run build` di folder `frontend/` berhasil tanpa error setelah perbaikan pesan kosong pencarian FR-05 dan penambahan `public/favicon.svg`.

---

## 🛠️ Langkah Menjalankan Proyek

### 1. Inisialisasi Database PostgreSQL
1. Buka aplikasi database PostgreSQL Anda (misalnya **pgAdmin**, **psql**, atau penyedia cloud seperti **Supabase** / **Neon**).
2. Buat database baru bernama: `internship_board`.
3. Jalankan script SQL berurutan:
   - Eksekusi file `database/schema.sql` (membuat 8 tabel beserta relasi & index).
   - Eksekusi file `database/seed.sql` (memasukkan akun demo, kategori, lokasi, dan contoh lowongan).

### 2. Menjalankan Backend (Node.js)
```bash
cd backend
npm install
npm run dev
# Server aktif di http://localhost:5000
```
*Catatan: Sesuaikan kredensial PostgreSQL pada file `backend/.env` jika password database Anda berbeda.*

### 3. Menjalankan Frontend (JavaScript + Tailwind)
```bash
cd frontend
npm install
npm run dev
# Aplikasi terbuka di http://localhost:5173
```

---

## 🔑 Akun Demo Pengujian (Seed Data)
Semua akun demo menggunakan password default: `password123`

| Peran (Role) | Email Akun Demo | Password | Fitur Utama |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@internshipboard.id` | `password123` | Verifikasi lowongan, Catatan verifikasi, Posting publik |
| **Perusahaan** | `hr@teknus.co.id` | `password123` | Ajukan lowongan magang baru, Pantau status persetujuan |
| **Mahasiswa** | `aisyah@mhs.uinjkt.ac.id` | `password123` | Eksplorasi katalog, Filter bidang/tipe kerja, Bookmark |

## Pengajuan Lowongan Perusahaan (FR-01 & FR-02)

Perusahaan yang sudah login dapat mengajukan lowongan dari dashboard React, mengisi kategori dan lokasi bebas, lalu memantau status dan detail lengkap (termasuk tautan pendaftaran) pada daftar riwayat dari PostgreSQL, bahkan sebelum verifikasi admin. API pengajuan dan daftar hanya dapat diakses role perusahaan; identitas perusahaan ditentukan dari token autentikasi.

Untuk instalasi baru, jalankan `database/schema.sql` lalu `database/seed.sql`. Untuk database lama yang sudah menggunakan skema sebelumnya, jalankan `database/migrations/2026-11-22-custom-job-fields.sql` satu kali sebelum menggunakan form yang diperbarui.

## Verifikasi dan Publikasi Admin (FR-03 & FR-04)

Login sebagai admin untuk melihat satu antrean berisi pengajuan perusahaan dan lowongan sumber publik yang dimasukkan admin. Sumber setiap item diberi label. Pengajuan perusahaan dapat diterima (status `APPROVED`) atau ditolak (status `REJECTED`, catatan wajib); setiap keputusan tercatat pada `job_verifications`. Keputusan selesai ditampilkan terpisah sebagai **Disetujui** atau **Ditolak** beserta catatan dan riwayat. Sebelum diterbitkan, admin dapat membatalkan keputusan; pengajuan kembali ke `PENDING` dan catatan audit sebelumnya tetap tersimpan. Pembatalan tidak berlaku setelah status `POSTED`. Lowongan sumber publik juga disimpan sebagai `PENDING`; admin harus menekan **Terbitkan untuk Mahasiswa** pada item antrean sebelum lowongan tampil. Katalog mahasiswa hanya memuat lowongan berstatus `POSTED` yang tenggatnya belum lewat. API admin memerlukan token dengan role `admin`; API katalog mengizinkan role `student` dan `admin`. Skema yang ada sudah mencakup status yang diperlukan, jadi tidak diperlukan migrasi tambahan FR-03/FR-04.

Admin juga dapat berpindah dari **Editor Admin (FR-03/FR-04)** ke **Dashboard Mahasiswa (Pratinjau)** untuk melihat katalog hasil publikasi yang sama seperti mahasiswa. Tampilan pratinjau hanya-baca, memakai data lowongan terbit yang sama, dan tidak menampilkan aksi khusus mahasiswa. API katalog mengizinkan role `student` dan `admin`; API bookmark hanya mengizinkan role `student`.
