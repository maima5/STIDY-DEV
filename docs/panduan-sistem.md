# Panduan Sistem S-Tidy

Panduan singkat untuk tim: apa itu S-Tidy, teknologi yang dipakai, cara kerja komunikasinya, cara memakai aplikasi, dan cara menjalankannya.
Rincian algoritma dan aturan bisnis ada di [`alur-sistem.md`](./alur-sistem.md).

---

## 1. Tentang Aplikasi

**S-Tidy** adalah aplikasi pendamping belajar untuk mahasiswa dan pelajar. Fitur utamanya:
- Menyusun **jadwal belajar**: mata kuliah, materi, dan lampiran.
- Menjalankan **sesi fokus** (pomodoro).
- Menghitung mundur **ujian**.
- Meringkas materi dengan **Ringkasan AI**.

Pengguna gratis mendapat kuota ringkasan AI harian. Pengguna **Premium** (berlangganan lewat GoPay atau Virtual Account) tidak dibatasi.
**Admin** punya panel sendiri untuk memantau pengguna, menonaktifkan akun, dan melihat log aktivitas.

---

## 2. Arsitektur Sistem & Teknologi

### 01 Frontend (Mobile + Web)
- **React Native + Expo** (SDK 58) dengan **Expo Router** (routing berbasis file)
- Satu kode untuk **Android, iOS, dan Web**
- Paket Expo: `expo-secure-store` (token), `expo-document-picker` dan `expo-image-picker` (unggah file/foto), `expo-clipboard` (salin nomor VA), `expo-linear-gradient`, `expo-print`/`expo-sharing`

### 02 Web Service (Backend)
- **Node.js + Express 5 + TypeScript**, menyediakan **REST API** JSON di `/api`
- Validasi input dengan **zod**; keamanan dengan helmet, CORS, dan rate limit
- Autentikasi **JWT** (access token 15 menit) + refresh token di cookie httpOnly
- Membaca dokumen untuk ringkasan: `unpdf` (PDF), `mammoth` (DOCX); upload lewat `multer`
- Dilengkapi **109 test** otomatis (`npm test`, memakai PGlite sebagai Postgres di memori)

### 03 Data
- **PostgreSQL di Supabase** (region ap-southeast-1)
- Skema lengkap di `backend/schema.sql`; perubahan bertahap di `backend/migrations/001–006`, dijalankan dengan `npm run migrate` (tercatat di tabel `schema_migrations`)
- Data tersimpan **permanen**, termasuk file lampiran (kolom `bytea`) dan foto profil

### 04 Layanan Pihak Ketiga
| Layanan | Dipakai untuk | Jika tidak dikonfigurasi |
|---|---|---|
| **Google Gemini** (`GEMINI_API_KEY`) | Ringkasan AI | Memakai peringkas bawaan (ekstraktif) |
| **Midtrans** (`MIDTRANS_SERVER_KEY`) | Pembayaran Premium: GoPay, VA BCA/BRI/BNI/Mandiri | **Mode simulasi** (di luar production) |
| Email (`utils/mailer.ts`) | Reset kata sandi, ganti email | |

```mermaid
flowchart TB
    subgraph Client ["Aplikasi Expo (Android / iOS / Web)"]
      APP["React Native + Expo Router"]
    end
    subgraph Server ["Backend Node.js (port 4000)"]
      API["Express 5 REST API /api"]
    end
    subgraph Supabase ["Supabase"]
      PG[("PostgreSQL")]
    end
    APP -- "HTTPS + JSON<br/>Bearer token" --> API
    API --> PG
    API --> GEM["Google Gemini"]
    API <--> MID["Midtrans"]
```

---

## 3. Alur Komunikasi

```mermaid
flowchart LR
    U["Pengguna<br/>HP / Browser"]
    FE["Aplikasi S-Tidy<br/>React Native (Expo)"]
    BE["Web Service<br/>Node.js + Express"]
    D[("PostgreSQL<br/>Supabase")]
    X["Gemini / Midtrans"]

    U -- "1. Buka aplikasi" --> FE
    FE -- "2. REST API (JSON + Bearer token)" --> BE
    BE -- "3. Baca / Tulis" --> D
    BE -- "4. Panggil layanan luar (bila perlu)" --> X
    BE -- "5. Response JSON" --> FE
```

Langkahnya:
1. Pengguna membuka aplikasi. Jika access token tersimpan, aplikasi langsung masuk ke Beranda (user) atau Panel Admin (admin).
2. Aplikasi memanggil backend dengan header `Authorization: Bearer <token>`. Token kedaluwarsa diperbarui lewat `POST /api/auth/refresh`.
3. Backend memvalidasi request, mengecek bahwa akun masih aktif, lalu membaca atau menulis ke PostgreSQL.
4. Untuk ringkasan, backend memanggil Gemini. Untuk pembayaran, backend memanggil Midtrans, dan Midtrans mengirim webhook kembali ke backend.
5. Backend membalas `{ success, data, meta }` atau `{ success: false, error: { code, message } }`.

Contoh: **membeli Premium dengan VA BCA**
```
App      → POST /api/payments/checkout { planCode: "premium_monthly", method: "va", bank: "bca" }
Backend  → buat transaksi pending + invoice INV/ST/1226/0001
         → Midtrans /v2/charge → dapat nomor VA
Backend  → 201 { orderId, invoiceNumber, vaNumber, expiresAt, status: "pending" }
App      → tampilkan nomor VA + hitung mundur, cek status tiap 10 detik
Midtrans → POST /api/payments/midtrans/notification (setelah user transfer)
Backend  → cek ulang status ke Midtrans → transaksi "paid" → langganan aktif 30 hari
App      → "Selamat, kamu Premium!"
```

---

## 4. Cara Memakai Aplikasi

### Akun
- **Daftar**: isi nama lengkap, email, kata sandi (ikuti aturan yang tampil), dan konfirmasi kata sandi. Setelah mendaftar, kamu langsung masuk.
- **Login admin / Daftar admin**: tautan kecil di bagian bawah layar login. Daftar admin membutuhkan **Kode admin**, yaitu isi `ADMIN_REGISTER_CODE` di `backend/.env`.
- **Lupa kata sandi**: tautan reset dikirim ke email dan berlaku 15 menit.

### Menu Pengguna
| Menu | Fungsi | Aksi |
|---|---|---|
| **Beranda** | Sapaan, sesi fokus, ujian terdekat, statistik belajar | Mulai sesi fokus, atur durasi fokus |
| **Jadwal** | Mata kuliah, jadwal, dan materi | Tambah, edit, hapus mata kuliah/materi; unggah lampiran (maks 10 MB) dan buka file |
| **Ringkasan AI** | Ringkas teks atau file PDF/DOCX | Tempel teks atau unggah file, lihat hasil (paragraf + poin penting), simpan ke riwayat |
| **Hitung Mundur** | Hitung mundur ujian | Tambah, edit, hapus ujian |
| **Profil** | Data diri, foto, statistik, pengaturan | Ganti nama/foto, ganti email, ganti kata sandi, Pusat Bantuan, Upgrade |
| **Upgrade Premium** | Pilih paket → Konfirmasi → Detail transaksi | Bayar dengan GoPay/VA, salin nomor VA, periksa status, coba pembayaran baru |
| **Pusat Bantuan** | FAQ dan kontak dukungan | Kirim laporan kendala |

### Menu Admin
| Menu | Fungsi |
|---|---|
| **Dashboard** | Total pengguna, aktif/nonaktif, pendaftar baru minggu ini, total jadwal |
| **Pengguna** | Daftar dan detail pengguna; aktifkan atau nonaktifkan akun beserta alasannya |
| **Aktivitas** | Log audit aktivasi/nonaktivasi (`LOG-0001`, …) |
| **Profil** | Data admin, foto profil, keamanan akun |
| 🔔 **Notifikasi** | Pengguna baru, akun dinonaktifkan, laporan kendala |

### Aturan penting
- Pengguna gratis mendapat **`AI_FREE_DAILY_LIMIT` ringkasan per hari** (default 1), direset pukul **00.00 WIB**. Ringkasan yang gagal tidak memakai kuota.
- Premium aktif **otomatis** setelah pembayaran terkonfirmasi. Membeli lagi saat masih Premium akan **menambah** masa aktif, tidak menimpanya.
- Batas waktu pembayaran adalah `PAYMENT_EXPIRY_MINUTES` (default 60 menit). Setelah itu transaksi kedaluwarsa dan kamu perlu membuat pembayaran baru.
- Akun yang dinonaktifkan admin **langsung keluar** dari semua perangkat dan tidak bisa login.
- Admin tidak bisa menonaktifkan dirinya sendiri atau admin lain.

---

## 5. Struktur Repository

```
STIDY-DEV/
├── backend/
│   ├── src/
│   │   ├── server.ts, app.ts, db.ts
│   │   ├── config/env.ts          # validasi variabel .env (zod)
│   │   ├── middleware/            # auth, validate, errorHandler
│   │   ├── modules/               # auth, schedules, profile, sessions, exams,
│   │   │                          # summaries, help, admin, payments
│   │   ├── routes/index.ts        # peta endpoint /api
│   │   ├── scripts/               # migrate, seed, make-admin
│   │   └── utils/                 # errors, response, security, mailer, schemas
│   ├── migrations/                # 001_courses … 006_premium_checkout
│   ├── schema.sql                 # skema lengkap (selalu disinkronkan)
│   └── tests/                     # vitest + PGlite
├── frontend/
│   └── src/
│       ├── app/
│       │   ├── (auth)/            # login, register, forgot/reset-password, email-sent
│       │   ├── (app)/(tabs)/      # home, schedule, ai-summary, profile
│       │   ├── (app)/upgrade/     # index, checkout, transaction/[orderId]
│       │   ├── (app)/…            # course, countdown, help-center, personal-info, account-security
│       │   └── admin/(tabs)/      # index, users, activity, profile
│       ├── components/            # komponen UI per fitur
│       ├── context/               # state global (profile, schedule, focus, ai-summary, admin)
│       ├── services/              # pemanggil API (api.ts, auth.ts, payments.ts, …)
│       └── constants/             # tema warna
└── docs/                          # dokumen ini
```

---

## 6. Menjalankan di Komputer Sendiri

```bash
# Terminal 1 — backend (http://localhost:4000)
cd backend
npm install
cp .env.example .env      # isi DATABASE_URL (password Supabase), dll.
npm run migrate           # jalankan migrasi yang belum ada
npm run seed -- <email>   # opsional: contoh jadwal untuk akun tsb
npm run dev

# Terminal 2 — frontend
cd frontend
npm install
npx expo start            # tekan w (web), a (emulator Android), atau scan QR dengan Expo Go
```

- **HP fisik (Expo Go)**: buat `frontend/.env` berisi `EXPO_PUBLIC_API_URL=http://<IP-laptop>:4000/api`. HP dan laptop harus berada di Wi-Fi yang sama.
- **Menjadikan akun admin**: `cd backend && npm run make-admin -- email@contoh.com` (tambahkan `--revoke` untuk mengembalikan ke user).
- **Mencoba pembayaran tanpa Midtrans**: biarkan `MIDTRANS_SERVER_KEY` kosong. Di layar Detail transaksi akan muncul tautan **"Mode simulasi: Bayar berhasil · Bayar gagal"**.
- **Test**: `cd backend && npm test`. Typecheck: `npm run typecheck` (backend) dan `npx tsc --noEmit` (frontend).

### Variabel `.env` backend

| Variabel | Fungsi |
|---|---|
| `DATABASE_URL`, `DATABASE_SSL` | Koneksi PostgreSQL Supabase |
| `JWT_ACCESS_SECRET`, `ACCESS_TOKEN_SECONDS`, `REFRESH_TOKEN_DAYS` | Token login (secret juga dipakai untuk menandatangani URL lampiran) |
| `CLIENT_URL`, `API_URL` | Origin frontend (CORS di production) dan alamat backend |
| `APP_TIMEZONE` | Zona waktu reset kuota (default `Asia/Jakarta`) |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `AI_FREE_DAILY_LIMIT` | Ringkasan AI dan kuota gratis |
| `MIDTRANS_SERVER_KEY`, `MIDTRANS_SIGNATURE_KEY`, `MIDTRANS_IS_PRODUCTION`, `PAYMENT_EXPIRY_MINUTES` | Pembayaran |
| `ADMIN_REGISTER_CODE` | Kode untuk daftar admin (kosong = pendaftaran admin dimatikan) |
| `SUPPORT_EMAIL`, `REQUIRE_EMAIL_VERIFICATION` | Bantuan dan email |

---

## 7. Deploy

Belum ada konfigurasi deploy di repository. Panduan yang disarankan:

1. **Database**: Supabase sudah di cloud. Jalankan `npm run migrate` ke database production.
2. **Backend**: Railway, Render, atau layanan Node lain (`app.ts` sudah memakai `trust proxy`).
   - Build: `npm run build`. Start: `npm start`.
   - Set `NODE_ENV=production`, `CLIENT_URL` (domain web), semua secret, dan `ADMIN_REGISTER_CODE` (kosongkan jika tidak perlu).
3. **Midtrans**: di dashboard, atur *Payment Notification URL* ke `https://<backend>/api/payments/midtrans/notification`, lalu aktifkan GoPay dan VA BCA/BNI/BRI/Mandiri.
4. **Frontend**:
   - Web: `npx expo export -p web`, lalu unggah folder `dist/` ke hosting statis.
   - Android/iOS: build dengan **EAS Build**.
   - Set `EXPO_PUBLIC_API_URL` ke alamat backend production.

> Di production, mode simulasi pembayaran **otomatis mati** dan cookie refresh token memakai `secure` + `sameSite=none` (wajib HTTPS).

---

## 8. Batasan Saat Ini

- Pembayaran di lingkungan lokal masih **mode simulasi** sampai Server Key Midtrans diisi.
- Paket mingguan, 3 bulanan, dan semester belum punya harga coret dan daftar keunggulan.
- File lampiran disimpan di database. Untuk pemakaian besar sebaiknya dipindah ke object storage.
- Ringkasan hanya membaca teks. PDF hasil scan (gambar) belum didukung.
- Layar upgrade tidak menampilkan tab bar bawah.
- Pendaftaran admin memakai satu kode bersama.
