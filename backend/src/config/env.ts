import 'dotenv/config';
import { z } from 'zod';

const bool = (def: 'true' | 'false') => z.enum(['true', 'false']).default(def).transform((v) => v === 'true');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  DATABASE_SSL: bool('true'),                 // Supabase butuh SSL; false untuk Postgres lokal / test
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).default(10),
  JWT_ACCESS_SECRET: z.string().min(32, 'minimal 32 karakter'),
  ACCESS_TOKEN_SECONDS: z.coerce.number().default(900),
  REFRESH_TOKEN_DAYS: z.coerce.number().default(7),
  CLIENT_URL: z.string().default('http://localhost:3000'),
  API_URL: z.string().default('http://localhost:4000'),   // URL publik backend (dipakai di tautan email)
  APP_TIMEZONE: z.string().default('Asia/Jakarta'),        // zona waktu statistik harian/mingguan

  // Kode rahasia untuk daftar sebagai admin. Kosong = pendaftaran admin dinonaktifkan.
  ADMIN_REGISTER_CODE: z.string().default(''),

  // Ringkasan AI (Gemini). Kosong = pakai peringkas bawaan (tanpa API key).
  GEMINI_API_KEY: z.string().default(''),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),
  AI_FREE_DAILY_LIMIT: z.coerce.number().int().min(0).default(1), // kuota harian akun non-premium, reset 00.00

  // Pembayaran Midtrans (Dashboard > Settings > Access Keys). Server Key kosong = checkout dinonaktifkan.
  MIDTRANS_SERVER_KEY: z.string().default(''),
  MIDTRANS_SIGNATURE_KEY: z.string().default(''),          // "Signature Secret Key"; kosong = pakai Server Key
  MIDTRANS_IS_PRODUCTION: bool('false'),
  PAYMENT_EXPIRY_MINUTES: z.coerce.number().int().min(1).max(10_080).default(60), // batas Midtrans 7 hari

  // Pusat bantuan
  SUPPORT_EMAIL: z.string().default('support@stidy.id'),
  SUPPORT_HOURS: z.string().default('Senin–Jumat, 08.00–17.00 WIB'),
  SUPPORT_RESPONSE: z.string().default('Tim kami biasanya merespons dalam 1×24 jam.'),
});

export const env = schema.parse(process.env);
export const isProd = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';
