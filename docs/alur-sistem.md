# S-Tidy: Alur Sistem, Logika Algoritma & Constraint

Dokumen review untuk tim. Semua isi diambil dari kode di `backend/src`, `backend/schema.sql`, `backend/migrations` dan `frontend/src` (bukan dari rencana).
Bagian terakhir, **Temuan untuk direview**, berisi hal-hal yang perlu diputuskan tim.

---

## 1. Gambaran Arsitektur

```mermaid
flowchart LR
    U[Mahasiswa / Pelajar] --> FE
    A[Admin] --> FE
    subgraph Client [Aplikasi Expo]
      FE[React Native + Expo Router<br/>Android / iOS / Web]
      SS[SecureStore / localStorage<br/>access token]
    end
    FE -- HTTP JSON + Bearer token<br/>EXPO_PUBLIC_API_URL --> BE
    subgraph Backend [Backend Node.js + Express 5 + TypeScript]
      R[routes/index.ts] --> M[modules/*/*.routes.ts]
      M --> V[middleware/validate.ts<br/>zod schema]
      M --> AU[middleware/auth.ts<br/>requireAuth / requireAdmin]
      M --> DB[db.ts<br/>query / withTx]
    end
    DB --> PG[(PostgreSQL<br/>Supabase)]
    M -- ringkasan --> GM[Google Gemini API]
    M -- pembayaran --> MT[Midtrans<br/>Snap + Core API]
    MT -- webhook --> M
    M -- email --> ML[utils/mailer.ts]
```

| Lapisan | File | Tugas |
|---|---|---|
| Entry point | `backend/src/server.ts` | `app.listen(PORT)` (default 4000) |
| App | `backend/src/app.ts` | helmet, CORS (dev: semua origin, prod: hanya `CLIENT_URL`), `express.json({limit:'1mb'})`, cookie-parser, rate limit `/api/auth` (50 req / 15 menit), 404, error handler |
| Routing | `backend/src/routes/index.ts` | Memasang 10 modul di bawah `/api` |
| Modul | `backend/src/modules/<fitur>/*.routes.ts` | Algoritma tiap fitur (auth, schedules, profile, sessions, exams, summaries, help, admin, payments) |
| Validasi | `backend/src/middleware/validate.ts`, `utils/schemas.ts` | Skema **zod**; input salah → 422 `VALIDATION_ERROR` |
| Auth | `backend/src/middleware/auth.ts` | Cek JWT + cek status akun ke DB di **setiap** request |
| Penyimpanan | `backend/src/db.ts`, `schema.sql`, `migrations/*.sql` | PostgreSQL (Supabase). Transaksi lewat `withTx` |
| Frontend | `frontend/src/app` (layar), `services/*` (panggilan API), `context/*` (state) | Expo Router berbasis file |

---

## 2. Entitas & Relasi

```mermaid
erDiagram
    USERS ||--o{ AUTH_SESSIONS : "refresh token"
    USERS ||--o| USER_AVATARS : "foto profil"
    USERS ||--o{ COURSES : "mata kuliah"
    COURSES ||--o{ COURSE_MATERIALS : "materi"
    COURSE_MATERIALS ||--o{ MATERIAL_ATTACHMENTS : "lampiran (file bytea / link)"
    USERS ||--o{ STUDY_SESSIONS : "sesi fokus"
    COURSES |o--o{ STUDY_SESSIONS : "course_id (opsional)"
    USERS ||--o{ EXAMS : "hitung mundur"
    USERS ||--o{ AI_SUMMARIES : "ringkasan"
    USERS ||--o{ AI_DAILY_USAGE : "kuota harian"
    SUBSCRIPTION_PLANS ||--o{ TRANSACTIONS : "plan_id"
    USERS ||--o{ TRANSACTIONS : "user_id"
    TRANSACTIONS ||--o{ PAYMENT_NOTIFICATIONS : "log webhook/status"
    TRANSACTIONS ||--o| SUBSCRIPTIONS : "transaction_id (unik)"
    USERS ||--o{ SUBSCRIPTIONS : "masa premium"
    USERS ||--o{ SUPPORT_REPORTS : "laporan kendala"
    USERS ||--o{ ADMIN_AUDIT_LOGS : "admin_id / target_user_id"
    ADMIN_NOTIFICATIONS ||--o{ ADMIN_NOTIFICATION_READS : "dibaca per admin"
```

| Entitas | Field penting | Catatan |
|---|---|---|
| `users` | id (uuid), email, name, password_hash, role, status, last_login_at | `role ∈ {user, admin}`, `status ∈ {active, inactive}`. Email unik (case-insensitive) |
| `auth_sessions` | user_id, token_hash, user_agent, ip_address, expires_at, revoked_at | Yang disimpan hanya **hash SHA-256** refresh token |
| `password_reset_tokens`, `email_change_requests` | token hash + kedaluwarsa | Reset 15 menit, ganti email 24 jam |
| `courses` / `course_materials` / `material_attachments` | nama MK, jadwal, jam/hari; materi + status; lampiran (`data bytea`, `mime_type`, `size_bytes`) | File maks 10 MB, diunduh lewat URL bertanda tangan HMAC |
| `study_sessions` | status, focus_minutes, started_at, completed_at, course_id?, material_id? | `status ∈ {planned, in_progress, completed, skipped}` |
| `exams` | subject, exam_at | Hitung mundur ujian |
| `ai_summaries` | title, source_content, summary_content, result (jsonb), word count, provider, saved | `provider ∈ {gemini, builtin}` |
| `ai_daily_usage` | user_id, usage_date, used | Kunci kuota gratis harian |
| `subscription_plans` | code, name, price, original_price, duration_days, features (jsonb) | `premium_monthly` = Rp24.900 (coret Rp31.000) |
| `transactions` | order_id, invoice_number, amount, status, payment_channel, va_number, biller_code, action_url, qr_url, snap_token, expires_at, is_simulated | `status ∈ {pending, paid, failed, expired, refunded}`. Invoice `INV/ST/MMYY/NNNN` |
| `payment_notifications` | gateway_event_id (unik), payload, needs_review | Mencegah notifikasi diproses dua kali |
| `subscriptions` | user_id, plan_id, transaction_id (unik), start_at, end_at, status | Fungsi SQL `is_premium(user)` = ada langganan `active` dan `end_at > now()` |
| `faqs`, `support_reports` | | Pusat bantuan |
| `admin_audit_logs`, `admin_notifications`, `admin_notification_reads` | | Jejak aksi admin dan notifikasi |

### Matriks endpoint (di bawah `/api`)

| Modul | Create | Read | Update | Delete |
|---|---|---|---|---|
| Auth `/auth` | `POST /register`, `/login`, `/refresh`, `/forgot-password`, `/email-change` | `GET /me`, `/email-change/confirm` | `PATCH /me`, `POST /change-password`, `/reset-password`, `/email-change/confirm` | `POST /logout` |
| Jadwal `/schedules` | `POST /`, `/:id/materials`, `/:id/materials/:mid/attachments` | `GET /`, `/:id` | `PUT /:id`, `PATCH /:id/materials/:mid` | `DELETE /:id`, materi, lampiran |
| File `/files` | | `GET /attachments/:id?sig=` (tanpa login, wajib tanda tangan) | | |
| Profil `/profile` | | `GET /`, `/settings`, `/avatar/:userId` | `PATCH /`, `PUT /avatar`, `PATCH /settings` | `DELETE /avatar` |
| Sesi fokus `/sessions` | `POST /` | `GET /`, `/stats`, `/weekly` | `PATCH /:id` | |
| Ujian `/exams` | `POST /` | `GET /`, `/next`, `/:id` | `PATCH /:id` | `DELETE /:id` |
| Ringkasan AI `/summaries` | `POST /` (teks atau file) | `GET /`, `/quota`, `/:id` | `PATCH /:id` (simpan/judul) | `DELETE /:id` |
| Bantuan `/help` | `POST /reports` | `GET /faqs`, `/support` | | |
| Pembayaran `/payments` | `POST /checkout`, `/transactions/:orderId/simulate` (dev) | `GET /plans`, `/subscription`, `/transactions`, `/transactions/:orderId` | `POST /midtrans/notification` (webhook) | |
| Admin `/admin` | | `GET /stats`, `/users`, `/users/:id`, `/audit-logs`, `/notifications` | `PATCH /users/:id/status`, `/notifications/read-all`, `/notifications/:id/read` | |

Endpoint umum: `GET /api/health` (sekaligus cek koneksi DB).

---

## 3. Pola Algoritma Umum

```mermaid
flowchart TD
    A[Request masuk] --> RL{/api/auth?}
    RL -- ya, > 50 req/15 mnt --> E429[429 TOO_MANY_REQUESTS]
    RL --> B[express.json / multer]
    B --> AU{Route terlindungi?}
    AU -- ya --> T[requireAuth: verifikasi JWT<br/>+ cek users.status di DB]
    T -- token salah/kedaluwarsa --> E401[401 TOKEN_INVALID]
    T -- akun nonaktif --> E403[403 ACCOUNT_INACTIVE]
    T --> AD{Route admin?}
    AD -- role != admin --> E403b[403 FORBIDDEN]
    AU -- tidak --> V
    AD --> V[validate zod]
    V -- gagal --> E422[422 VALIDATION_ERROR + detail per field]
    V --> O[Cek kepemilikan: WHERE user_id = req.user.id]
    O -- bukan miliknya --> E404[404 ..._NOT_FOUND]
    O --> BR[Cek aturan bisnis<br/>kuota, duplikat, status]
    BR -- gagal --> E4xx[AppError 403/409/422/429]
    BR --> W[Tulis ke DB<br/>withTx bila > 1 tabel]
    W --> OK[ok / created]
```

- Data milik user **selalu** difilter `user_id = req.user.id`. Mengakses data user lain menghasilkan 404, bukan 403, supaya keberadaan data tidak bocor.
- Semua error dilempar sebagai `AppError(status, code, message, details?)` dan dirapikan oleh `middleware/errorHandler.ts`.

### Format response

```json
// sukses
{ "success": true, "message": "Ringkasan berhasil dibuat", "data": { ... }, "meta": { "total": 3 } }
// gagal
{ "success": false, "error": { "code": "EMAIL_TAKEN", "message": "Email sudah terdaftar", "details": { ... } } }
```

Frontend (`services/api.ts`) mengubah respons gagal menjadi `ApiError` dengan `code` dan `message`, lalu layar memetakan `code` ke field form.

---

## 4. Algoritma per Fitur

### 4.1 Registrasi & Login (`modules/auth/auth.routes.ts`)

**Register** `POST /auth/register { email, name, password, adminCode? }`
1. Validasi: email valid, nama wajib, password sesuai aturan (`utils/schemas.ts`).
2. Jika `adminCode` dikirim (layar *Daftar Admin*):
   - `ADMIN_REGISTER_CODE` di `.env` kosong → 403 `ADMIN_REGISTER_DISABLED`.
   - Kode salah (dibandingkan lewat hash SHA-256) → 403 `INVALID_ADMIN_CODE`.
   - Kode benar → `role = 'admin'`.
3. Email sudah ada (case-insensitive) → 409 `EMAIL_TAKEN`.
4. Simpan user dengan password bcrypt, lalu kirim notifikasi admin "Pengguna/Admin baru mendaftar".
5. Frontend langsung login otomatis dan mengarahkan ke `/home` (user) atau `/admin` (admin).

**Login** `POST /auth/login { identifier, password }`
1. Cari user dari email. Jika tidak ada, tetap jalankan bcrypt dengan `DUMMY_HASH` supaya waktu respons sama (mencegah tebak email).
2. Salah → 401 `INVALID_CREDENTIALS`. Akun `inactive` → 403 `ACCOUNT_INACTIVE`.
3. Simpan `last_login_at`, buat `auth_sessions` baru, kirim refresh token sebagai cookie `httpOnly` (path `/api/auth`) dan **access token JWT** (umur `ACCESS_TOKEN_SECONDS`, default 900 detik) di body.
4. Di mode `?admin=1`, frontend memanggil `/auth/me`; jika role bukan admin, user di-logout dengan pesan "Akun ini bukan akun admin."

**Refresh** `POST /auth/refresh` (rotasi token): sesi lama dicabut (`revoked_at`) dan sesi baru dibuat dalam satu query. Token yang sudah pernah dipakai, kedaluwarsa, atau milik akun nonaktif → 401 `SESSION_EXPIRED`.

**Lupa kata sandi**: token acak dikirim via email, yang disimpan hanya hash-nya, berlaku 15 menit. **Ganti email**: tautan konfirmasi berlaku 24 jam.

### 4.2 Jadwal Belajar (`modules/schedules`)
- Mata kuliah (`courses`) punya materi (`course_materials`); materi punya lampiran.
- Edit mata kuliah (`PUT /:id`) memperbarui materi dalam satu transaksi. Materi yang bukan milik mata kuliah itu → 404 `MATERIAL_NOT_FOUND`.
- **Upload lampiran**: multipart field `file` (maks 10 MB, disimpan sebagai `bytea`) atau JSON (link). Response berisi `fileUrl = /files/attachments/:id?sig=<HMAC>`. Tanda tangan dibuat dengan `JWT_ACCESS_SECRET`, sehingga file bisa dibuka browser/HP tanpa header Authorization tetapi tidak bisa ditebak. Tanda tangan salah → 403 `INVALID_SIGNATURE`.

### 4.3 Sesi Fokus / Pomodoro (`modules/sessions`)
- `POST /sessions { status, focusMinutes, startedAt?, endedAt?, courseId?, materialId? }`
  - `materialId` harus milik user. `courseId` diisi otomatis dari materi; jika keduanya dikirim tetapi tidak cocok → 400 `MATERIAL_COURSE_MISMATCH`.
  - `completed`/`skipped`: `completed_at = endedAt ?? now()`, `started_at = completed_at − focusMinutes`.
  - `in_progress`: `started_at = startedAt ?? now()`. `planned`: belum punya waktu mulai.
- `PATCH /:id` memindah status: ke `in_progress` mengisi `started_at`, ke `completed/skipped` mengisi `completed_at`, kembali ke `planned/in_progress` mengosongkan `completed_at`.
- `GET /stats` menghitung total menit fokus dan statistik yang dipakai di Profil.
- `GET /weekly` merekap minggu berjalan (Senin–Minggu, WIB) untuk kartu **Rekap belajar** di Beranda: jam fokus, sesi selesai, persentase naik/turun dibanding minggu lalu, dan bagian hari paling fokus (pagi/siang/sore/malam).
- Timer berbunyi dan bergetar saat waktu habis, dan memberi peringatan saat sisa 1 menit. Di HP, notifikasi lokal dijadwalkan ke jam selesai sehingga tetap muncul walau aplikasi di latar belakang (`services/focus-alerts.ts`).

### 4.4 Hitung Mundur Ujian (`modules/exams`)
- `examAt` wajib ISO 8601 dengan offset, misalnya `2026-12-10T08:30:00+07:00`.
- `GET /next` mengembalikan ujian terdekat yang belum lewat (untuk kartu di Beranda).
- **Ujian dari Jadwal Belajar**: form Tambah/Edit Mata Kuliah punya Waktu, Ruangan, dan Catatan (sama dengan form Tambah Ujian). Backend membuat/memperbarui baris `exams` dengan `course_id` (migrasi 007). Mengubah tanggal di Daftar Ujian ikut mengubah tanggal mata kuliah; menghapus mata kuliah menghapus ujiannya.

### 4.5 Ringkasan AI (`modules/summaries`)

```mermaid
flowchart TD
    A[POST /summaries<br/>teks atau file PDF/DOCX] --> Q{Kuota cukup?<br/>cek cepat}
    Q -- tidak --> E429[429 AI_QUOTA_EXCEEDED]
    Q --> X[Ekstrak teks<br/>unpdf / mammoth]
    X --> VL{Teks valid &<br/>≥ MIN_WORDS?}
    VL -- tidak --> E422[422 NO_TEXT_FOUND /<br/>TEXT_TOO_SHORT / INVALID_TEXT]
    VL --> CL[claimQuota: INSERT ... ON CONFLICT<br/>atomik di ai_daily_usage]
    CL -- habis --> E429
    CL --> G{GEMINI_API_KEY ada?}
    G -- ya --> GM[Gemini JSON<br/>maxOutputTokens 8192]
    G -- tidak / error --> BI[Peringkas bawaan<br/>ekstraktif]
    GM --> S[Simpan ai_summaries]
    BI --> S
    S -- gagal --> RL[releaseQuota: used - 1]
```

- **Kuota**: user gratis mendapat `AI_FREE_DAILY_LIMIT` ringkasan per hari (default 1), direset pukul 00.00 di `APP_TIMEZONE` (WIB). User premium (`is_premium()`) tidak dibatasi tetapi tetap dicatat.
- Input yang ditolak validasi **tidak** memakai kuota. Jika pembuatan ringkasan gagal, kuota dikembalikan.
- **Panjang hasil**: prompt meminta paragraf sekitar 20–30% panjang materi (min 80, maks 1200 kata), bisa lebih dari satu paragraf, plus 5–10 poin penting. Peringkas bawaan mengambil ~30% kalimat (3–25 kalimat) dan maksimal 8 poin, dikelompokkan 4 kalimat per paragraf.
- `PATCH /:id` menandai ringkasan disimpan (`saved`). `GET /` hanya menampilkan ringkasan yang disimpan (maks 100).

### 4.6 Pembayaran Premium (`modules/payments`)

**Alur dalam aplikasi (desain "Pembayaran Premium")**

```mermaid
sequenceDiagram
    participant U as User
    participant FE as App (upgrade/*)
    participant BE as Backend
    participant MT as Midtrans Core API
    U->>FE: Pilih paket → "Pilih Premium"
    FE->>FE: /upgrade/checkout?plan=premium_monthly
    U->>FE: Pilih GoPay / VA (BCA·BRI·BNI·Mandiri) → "Bayar sekarang"
    FE->>BE: POST /payments/checkout { planCode, method, bank? }
    BE->>BE: Ada pending dgn channel sama? → pakai ulang
    BE->>MT: cancel pending channel lain
    BE->>MT: POST /v2/charge
    MT-->>BE: va_number / bill_key / deeplink GoPay
    BE-->>FE: transaksi + invoice INV/ST/MMYY/NNNN
    FE->>FE: /upgrade/transaction/:orderId (hitung mundur, salin VA)
    loop setiap 10 detik selama pending
      FE->>BE: GET /payments/transactions/:orderId
      BE->>MT: Get Status
    end
    MT->>BE: POST /payments/midtrans/notification
    BE->>MT: Get Status (ambil ulang status resmi)
    BE->>BE: applyMidtransStatus → paid → buat subscriptions
    FE-->>U: "Selamat, kamu Premium!" → Buka Ringkasan AI
```

**`applyMidtransStatus`** (`payment.service.ts`) berjalan dalam satu transaksi DB dengan `SELECT ... FOR UPDATE`:
1. Order tidak dikenal → dicatat di `payment_notifications` dengan `needs_review = true`.
2. Setiap status diberi `gateway_event_id` (hash dari order, status, nominal). Jika id yang sama sudah tercatat, status tidak diproses lagi (**idempoten**).
3. Aturan keputusan:
   - `paid`: diterima hanya jika **nominal dan mata uang cocok**. Transaksi yang tadinya gagal/kedaluwarsa tetap boleh jadi `paid`, karena uangnya sudah diterima Midtrans.
   - `refunded`: hanya dari `paid`, dan langganannya dibatalkan.
   - `pending/failed/expired`: hanya mengubah transaksi yang masih `pending`. Status final tidak bisa turun lagi, sehingga notifikasi yang datang tidak berurutan aman.
   - Refund sebagian atau status aneh → ditandai `needs_review`.
4. Aktivasi langganan **ditumpuk**: `start_at = max(now, end_at langganan aktif terakhir)`, `end_at = start_at + duration_days`. Satu transaksi hanya bisa membuat satu langganan (unik `transaction_id`).

**Keamanan webhook**: signature Midtrans hanya penyaring awal. Status yang dipakai **selalu** diambil ulang dari Get Status API, sehingga notifikasi palsu tidak bisa mengaktifkan premium.

**Mode simulasi**: aktif jika `NODE_ENV ≠ production` **dan** `MIDTRANS_SERVER_KEY` kosong.
- Backend membuat nomor VA tiruan (BCA `8808…`, BNI `9881…`, BRI `1234…`, Mandiri `8900…` dengan kode perusahaan `70012`).
- `POST /transactions/:orderId/simulate { result: 'paid'|'failed' }` menerapkan status *settlement/deny* lewat jalur yang sama dengan webhook. Endpoint ini hanya untuk transaksi simulasi.
- Transaksi simulasi yang melewati `expires_at` otomatis menjadi `expired` saat dibuka.

**Alur lama (Snap)**: `POST /checkout` tanpa `method` mengembalikan `redirectUrl` ke halaman Snap Midtrans. Alur ini masih didukung.

`finishUrl` hanya boleh origin `CLIENT_URL` atau skema aplikasi (deep link), untuk mencegah *open redirect*.

### 4.7 Profil & Pengaturan (`modules/profile`)
- Foto profil disimpan di tabel `user_avatars` dan diakses lewat `GET /profile/avatar/:userId?v=<versi>` (cache-busting).
- Admin memakai endpoint yang sama untuk foto profilnya (`PhotoSheet` di panel admin).

### 4.8 Pusat Bantuan (`modules/help`)
- `GET /faqs` dari tabel `faqs`, `GET /support` mengembalikan `SUPPORT_EMAIL`.
- `POST /reports` menyimpan laporan kendala user dan membuat notifikasi admin.

### 4.9 Panel Admin (`modules/admin`, wajib `requireAuth` + `requireAdmin`)
- `GET /stats`: total pengguna, aktif/nonaktif, pendaftar baru minggu ini (mulai Senin), total jadwal, dll.
- `GET /users`, `/users/:id`: daftar dan detail pengguna, termasuk status sesi dan alasan nonaktif terakhir.
- `PATCH /users/:id/status { status, reason? }`, dalam satu transaksi:
  - Tidak bisa menonaktifkan diri sendiri (400 `SELF_DEACTIVATE`) atau sesama admin (403 `CANNOT_MODIFY_ADMIN`).
  - Menonaktifkan akun **langsung mencabut semua sesinya**, dan request berikutnya ditolak oleh `requireAuth`.
  - Setiap perubahan dicatat di `admin_audit_logs` (kode `LOG-0001`, …) dan membuat notifikasi admin.
  - Data user tidak pernah dihapus.
- Notifikasi admin: status baca disimpan **per admin** (`admin_notification_reads`).

---

## 5. Invarian Penting

| Invarian | Dijaga oleh |
|---|---|
| User hanya melihat/mengubah datanya sendiri | `WHERE user_id = req.user.id` di semua query |
| Akun nonaktif tidak bisa memakai token lama | `requireAuth` cek `users.status` di setiap request + sesi dicabut |
| Kuota AI gratis tidak bisa dilampaui walau request paralel | `INSERT ... ON CONFLICT DO UPDATE WHERE used < limit` (atomik) |
| Premium hanya aktif jika pembayaran benar-benar lunas & nominal cocok | `applyMidtransStatus` + Get Status API |
| Satu transaksi → maksimal satu langganan | unique `subscriptions.transaction_id` |
| Notifikasi yang sama tidak diproses dua kali | unique `payment_notifications.gateway_event_id` |
| Tidak ada dua tagihan pending berbeda channel | checkout membatalkan pending channel lain |
| Nomor invoice unik | sequence `invoice_seq` + unique index `transactions_invoice_uq` |

---

## 6. Alur Frontend

```mermaid
flowchart TD
    S[app/index.tsx] -->|belum login| L["(auth)/login · register · forgot/reset-password"]
    S -->|role user| T["(app)/(tabs)"]
    S -->|role admin| AD["admin/(tabs)"]
    T --> H[home: Beranda + pengaturan fokus]
    T --> SC[schedule: jadwal, tambah/edit MK, materi + lampiran]
    T --> AI[ai-summary: input → processing → result]
    T --> P[profile]
    T -.-> UP["upgrade/ → checkout → transaction/[orderId]"]
    T -.-> O[countdown · help-center · personal-info · account-security]
    AD --> AD1[index: dashboard] & AD2[users] & AD3[activity: log audit] & AD4[profile]
```

- **Token**: access token di `expo-secure-store` (native) atau `localStorage` (web). Refresh token berupa cookie httpOnly.
- **State**: `context/*` (profile, schedule, focus, ai-summary, admin, drawer). `useCurrentUser()` menyediakan nama, inisial, role, dan avatar untuk semua layar.
- **Alamat API**: `EXPO_PUBLIC_API_URL`, atau default `http://10.0.2.2:4000/api` (emulator Android) / `http://localhost:4000/api`.

---

## 7. Fitur yang Melibatkan ≥ 2 Entitas

| Fitur | Entitas |
|---|---|
| Checkout & aktivasi premium | subscription_plans, transactions, payment_notifications, subscriptions, users |
| Ringkasan AI dengan kuota | ai_summaries, ai_daily_usage, subscriptions (`is_premium`) |
| Jadwal belajar | courses, course_materials, material_attachments |
| Sesi fokus per materi | study_sessions, courses, course_materials |
| Nonaktifkan pengguna | users, auth_sessions, admin_audit_logs, admin_notifications |
| Registrasi | users, admin_notifications |
| Laporan kendala | support_reports, admin_notifications |

---

## 8. Temuan untuk Direview

| # | Temuan | Dampak | Opsi |
|---|---|---|---|
| 1 | **Midtrans belum dikonfigurasi** (`MIDTRANS_SERVER_KEY` kosong) | Pembayaran berjalan dalam mode simulasi, belum ada uang sungguhan | Isi Server Key sandbox, aktifkan GoPay + VA, pasang Notification URL `/api/payments/midtrans/notification` |
| 2 | **Hanya paket bulanan & tahunan yang punya harga coret + fitur** | Paket mingguan/3 bulan/semester tampil tanpa daftar keunggulan | Isi `original_price` dan `features` lewat migrasi baru |
| 3 | **Kode admin berupa satu kode statis** (`ADMIN_REGISTER_CODE`) | Siapa pun yang tahu kode bisa menjadi admin | Ganti kode berkala, kosongkan di production, atau pakai `npm run make-admin` saja |
| 4 | **Admin tidak bisa mengubah status admin lain** | Admin yang bermasalah harus diturunkan lewat skrip | Sengaja; jelaskan di laporan |
| 5 | **Lampiran disimpan sebagai `bytea` di Postgres** | Database cepat membesar (batas Supabase free 500 MB) | Pindah ke Supabase Storage / S3 bila pemakaian besar |
| 6 | **Tab bar bawah tidak tampil di layar upgrade** | Berbeda dengan desain | Pindahkan `upgrade/` ke dalam `(tabs)` bila diperlukan |
| 7 | **VA tidak punya tombol "Buka aplikasi"** | Hanya GoPay yang punya deeplink | Batasan Midtrans; tampilkan instruksi per bank |
| 8 | **Kuota AI dihitung per hari kalender WIB** | User di zona lain mendapat reset di jam berbeda | Sengaja; atur lewat `APP_TIMEZONE` |
| 9 | **Gemini gagal → peringkas bawaan diam-diam dipakai** | Kualitas ringkasan turun tanpa pemberitahuan jelas | `provider` sudah tersimpan; tampilkan label di UI |

---

*Sumber: `backend/src/**`, `backend/schema.sql`, `backend/migrations/001–007`, `frontend/src/**`. Test otomatis: `cd backend && npm test` (112 test).*
