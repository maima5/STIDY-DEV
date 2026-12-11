# S-Tidy API

Base URL: `http://localhost:4000/api`. Semua response berbentuk
`{ success: true, message?, data, meta? }` atau `{ success: false, error: { code, message, details? } }`.
🔒 = wajib header `Authorization: Bearer <accessToken>`. 🛡️ = wajib role admin.

## Setup

```bash
npm install
cp .env.example .env          # isi DATABASE_URL, opsional GEMINI_API_KEY
npm run migrate               # jalankan migrations/ (002 fitur, 003 pembayaran, 004 kuota AI)
npm run make-admin -- email@akun.id   # jadikan akun terdaftar sebagai admin
npm run dev
npm test                      # 103 test, database Postgres di memori (tanpa Docker / Supabase)
```

## Auth — `/auth`
| Method | Path | Keterangan |
|---|---|---|
| POST | `/register` | `{ email, name, password }` |
| POST | `/login` | `{ identifier, password }` → `{ accessToken, user }` + cookie refresh |
| POST | `/refresh`, `/logout` | rotasi / cabut refresh token (cookie) |
| GET 🔒 | `/me` | profil akun + role |
| PATCH 🔒 | `/me` | `{ name }` |
| POST 🔒 | `/change-password` | `{ currentPassword, newPassword }` → `{ accessToken }` baru; sesi lain dicabut |
| POST | `/forgot-password` | `{ email }` — selalu 200; tautan berlaku 15 menit |
| POST | `/reset-password` | `{ token, password }` |
| POST 🔒 | `/email-change` | `{ email }` → kirim tautan konfirmasi ke email baru |
| POST / GET | `/email-change/confirm` | `{ token }` / `?token=` (halaman HTML dari email) |

## Profil — `/profile`
| Method | Path | Keterangan |
|---|---|---|
| GET 🔒 | `/` | `{ profile, stats: { focusHours, completedSessions, activeDays }, settings }` |
| PATCH 🔒 | `/` | `{ name?, headline? }` |
| PUT 🔒 | `/avatar` | multipart field `avatar` (JPG/PNG/WebP ≤ 5 MB) |
| DELETE 🔒 | `/avatar` | hapus foto |
| GET | `/avatar/:userId` | gambar (publik, untuk `<Image>`) |
| GET / PATCH 🔒 | `/settings` | `{ notifications?, isPrivateProfile? }` |

## Sesi fokus — `/sessions` 🔒
`GET /?limit=` · `GET /stats` · `POST /` `{ status?, focusMinutes, startedAt?, endedAt?, courseId?, materialId? }` · `PATCH /:id` `{ status?, focusMinutes? }`

## Hitung mundur ujian — `/exams` 🔒
`GET /` · `GET /next` · `GET /:id` · `POST /` `{ subject, examAt (ISO + offset), room?, notes? }` · `PATCH /:id` · `DELETE /:id`
Response berisi `examAt` (UTC) serta `localDate` & `time` ("HH.MM") di zona `APP_TIMEZONE`.

## Ringkasan AI — `/summaries` 🔒
| Method | Path | Keterangan |
|---|---|---|
| POST | `/` | JSON `{ mode: "text", text }` atau multipart `mode=file` + `file` (PDF/DOCX/TXT ≤ 10 MB) |
| PATCH | `/:id` | `{ saved: true }` masukkan ke riwayat |
| GET | `/`, `/:id`, `/quota` | riwayat tersimpan, detail, sisa kuota harian |
| DELETE | `/:id` | hapus |

Memakai Gemini (`GEMINI_API_KEY`, `GEMINI_MODEL`); tanpa key atau saat Gemini gagal memakai peringkas bawaan.
Akun gratis: **1 ringkasan per hari** (`AI_FREE_DAILY_LIMIT`), direset pukul **00.00 WIB** (`APP_TIMEZONE`).
Lebih dari itu → 429 `AI_QUOTA_EXCEEDED` (`details: { limit, used, resetAt }`) dan aplikasi menawarkan upgrade.
Pemakaian dicatat di tabel `ai_daily_usage` dan diklaim secara atomik: menghapus ringkasan tidak mengembalikan kuota,
dua request bersamaan tidak bisa sama-sama lolos, input yang ditolak (teks pendek, file rusak) tidak memakai kuota.
S-Tidy Plus (premium) tanpa batas. `GET /quota` → `{ premium, used, limit, remaining, resetAt }`.

## Pusat bantuan — `/help`
`GET /faqs?q=` · `GET /support` · `POST /reports` 🔒 `{ category, description }` (membuat notifikasi admin)

## Admin — `/admin` 🔒🛡️
`GET /stats` · `GET /users?search=&status=&sort=` · `GET /users/:id` · `PATCH /users/:id/status` `{ status, reason? }` ·
`GET /audit-logs?action=` · `GET /notifications` · `PATCH /notifications/read-all` · `PATCH /notifications/:id/read`

## Pembayaran S-Tidy Plus (Midtrans) — `/payments`
| Method | Path | Keterangan |
|---|---|---|
| GET | `/plans` | paket aktif (publik) |
| GET 🔒 | `/subscription` | `{ premium, plan, endAt, daysLeft }` |
| POST 🔒 | `/checkout` | `{ planCode, finishUrl? }` → `{ orderId, token, redirectUrl, ... }`; transaksi pending paket yang sama dipakai ulang |
| GET 🔒 | `/transactions`, `/transactions/:orderId` | riwayat; detail transaksi pending dicek ulang ke Midtrans |
| POST | `/midtrans/notification` | webhook Midtrans |

Setup Midtrans (sandbox dulu):
1. Dashboard Midtrans > **Settings > Access Keys**: salin **Server Key** ke `MIDTRANS_SERVER_KEY` dan
   **Signature Secret Key** ke `MIDTRANS_SIGNATURE_KEY` (key sandbox dan production berbeda).
2. **Settings > Configuration > Payment Notification URL**: `https://<domain-backend>/api/payments/midtrans/notification`
   (harus bisa diakses dari internet; untuk lokal pakai tunnel seperti ngrok, atau andalkan cek status dari aplikasi).
3. Production: `MIDTRANS_IS_PRODUCTION=true` + key production.

Keamanan: signature notifikasi diverifikasi, lalu status **selalu** diambil ulang dari Get Status API
dengan Server Key, jadi notifikasi palsu tidak bisa mengaktifkan premium. Nominal dibandingkan dengan transaksi;
yang tidak cocok, `capture` + `challenge`, refund sebagian, dan order tidak dikenal ditandai
`payment_notifications.needs_review = true` untuk dicek manual. Harga paket ada di tabel `subscription_plans`
(nilai awal di `migrations/003_payments.sql` hanya contoh).

