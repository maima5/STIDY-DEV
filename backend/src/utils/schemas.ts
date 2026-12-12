// Aturan validasi yang dipakai lebih dari satu modul (harus sama dengan frontend utils/validators.ts).
import { z } from 'zod';

export const emailRule = z.string().trim().toLowerCase().email('Email tidak valid').max(255);

export const nameRule = z.string().trim().min(1, 'Nama wajib diisi').max(100)
  .regex(/^\p{L}[\p{L}\s'.-]*$/u, 'Nama hanya boleh huruf, spasi, titik, apostrof, atau strip');

export const passwordRule = z.string().min(8, 'Minimal 8 karakter').max(72, 'Maksimal 72 karakter')
  .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)\S+$/, 'Harus memuat huruf kecil, huruf besar, angka, tanpa spasi');

// z.guid(), bukan z.uuid(): Postgres menerima semua UUID berformat 8-4-4-4-12 heksadesimal (termasuk ID data dummy
// seperti a1000000-0000-0000-0000-000000000001), sedangkan z.uuid() di Zod 4 hanya menerima UUID RFC 9562.
export const idRule = z.guid('ID tidak valid');

export const uuidParam = (v: unknown) => idRule.parse(v);

/** Escape karakter wildcard LIKE (% _ \) agar input pencarian dicocokkan apa adanya. */
export const likeEscape = (v: string) => v.replace(/[\\%_]/g, (c) => `\\${c}`);
