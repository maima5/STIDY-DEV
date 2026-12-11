// Dijalankan sebelum setiap file test (lihat vitest.config.mts).
// Setiap file test mendapat database Postgres sendiri di memori (PGlite = Postgres asli yang dikompilasi ke WASM),
// diisi schema.sql + semua migrasi, lalu dibuka lewat socket supaya kode aplikasi tetap memakai driver `pg` biasa.
// Tidak butuh Docker / Postgres lokal, dan tidak pernah menyentuh database Supabase.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { afterAll } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const db = await PGlite.create();
await db.exec(fs.readFileSync(path.join(root, 'schema.sql'), 'utf8'));
for (const file of fs.readdirSync(path.join(root, 'migrations')).filter((f) => f.endsWith('.sql')).sort()) {
  // migrasi harus idempotent: dijalankan ulang di atas schema.sql yang sudah lengkap
  await db.exec(fs.readFileSync(path.join(root, 'migrations', file), 'utf8'));
}

const server = new PGLiteSocketServer({ db, host: '127.0.0.1', port: 0 });
await server.start();

Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: `postgres://postgres:postgres@${server.getServerConn()}/postgres`,
  DATABASE_SSL: 'false',
  DATABASE_POOL_MAX: '1',          // PGlite = satu sesi; satu koneksi menjaga transaksi tetap terisolasi
  JWT_ACCESS_SECRET: 'test-secret-'.padEnd(48, 'x'),
  GEMINI_API_KEY: '',              // jangan pakai key dari .env saat test
  APP_TIMEZONE: 'Asia/Jakarta',
});

afterAll(async () => {
  const { pool } = await import('../src/db');
  await pool.end();
  await server.stop();
  await db.close();
});
