// Profil pengguna: data profil + statistik belajar, foto profil, dan pengaturan akun
// (notifikasi & profil privat). Ganti email lewat POST /api/auth/email-change, kata sandi lewat
// POST /api/auth/change-password.
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { query } from '../../db';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AppError } from '../../utils/errors';
import { ok } from '../../utils/response';
import { nameRule, uuidParam } from '../../utils/schemas';
import { getUserStudyStats } from '../sessions/sessions.service';

const router = Router();

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: AVATAR_MAX_BYTES, files: 1 } });

const profileSchema = z.object({
  name: nameRule.optional(),
  headline: z.string().trim().min(1, 'Wajib diisi').max(60).optional(),
}).refine((v) => Object.keys(v).length > 0, 'Minimal satu field');

const settingsSchema = z.object({
  notifications: z.boolean().optional(),
  isPrivateProfile: z.boolean().optional(),
}).refine((v) => Object.keys(v).length > 0, 'Minimal satu field');

// avatarPath relatif terhadap /api (client menambahkan base URL-nya sendiri);
// ?v= berubah setiap foto diganti supaya cache gambar di perangkat ikut diperbarui.
const PROFILE_SQL = `
  select u.id, u.name, u.email, u.headline, u.role as "accountRole",
    case when a.user_id is null then null
         else '/profile/avatar/' || u.id || '?v=' || floor(extract(epoch from a.updated_at) * 1000)::bigint end as "avatarPath",
    (select e.new_email from email_change_requests e
      where e.user_id = u.id and e.used_at is null and e.expires_at > now()
      order by e.created_at desc limit 1) as "pendingEmail"
  from users u left join user_avatars a on a.user_id = u.id
  where u.id = $1`;

const SETTINGS_SQL = `select notifications_enabled as notifications, is_private as "isPrivateProfile" from users where id = $1`;

const getProfile = async (userId: string) => (await query(PROFILE_SQL, [userId])).rows[0];
const getSettings = async (userId: string) => (await query(SETTINGS_SQL, [userId])).rows[0];

/** Kenali format dari isi file (bukan dari nama/mimetype kiriman client). */
function sniffImage(buf: Buffer): string | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

// ---------- publik: GET /avatar/:userId (dipakai komponen <Image>, tanpa header Authorization) ----------
router.get('/avatar/:userId', async (req, res) => {
  const r = await query<{ mime_type: string; data: Buffer }>(
    'select mime_type, data from user_avatars where user_id = $1', [uuidParam(req.params.userId)]);
  if (!r.rowCount) throw new AppError(404, 'AVATAR_NOT_FOUND', 'Foto profil tidak ditemukan');
  res.set('Cache-Control', 'public, max-age=86400');
  res.set('Cross-Origin-Resource-Policy', 'cross-origin'); // boleh ditampilkan dari origin web app
  res.type(r.rows[0].mime_type).send(r.rows[0].data);
});

router.use(requireAuth);

// ---------- GET / : profil + statistik + pengaturan ----------
router.get('/', async (req, res) => {
  const userId = req.user!.id;
  const [profile, stats, settings] = await Promise.all([getProfile(userId), getUserStudyStats(userId), getSettings(userId)]);
  ok(res, { profile, stats, settings });
});

// ---------- PATCH / : nama dan/atau headline ("Pelajar", "Mahasiswa Informatika", ...) ----------
router.patch('/', validate(profileSchema), async (req, res) => {
  const { name, headline } = req.body as z.infer<typeof profileSchema>;
  await query('update users set name = coalesce($2, name), headline = coalesce($3, headline) where id = $1',
    [req.user!.id, name ?? null, headline ?? null]);
  ok(res, await getProfile(req.user!.id), 'Profil diperbarui');
});

// ---------- PUT /avatar : multipart/form-data, field "avatar" (JPEG/PNG/WebP, maks 5 MB) ----------
router.put('/avatar', upload.single('avatar'), async (req, res) => {
  if (!req.file) throw new AppError(400, 'AVATAR_REQUIRED', 'Pilih foto profil terlebih dahulu');
  const mime = sniffImage(req.file.buffer);
  if (!mime || !AVATAR_TYPES.includes(mime)) {
    throw new AppError(415, 'UNSUPPORTED_IMAGE', 'Format foto harus JPG, PNG, atau WebP');
  }
  // clock_timestamp(): selalu maju walau dua unggahan terjadi dalam transaksi/detik yang sama
  await query(
    `insert into user_avatars (user_id, mime_type, data, updated_at) values ($1, $2, $3, clock_timestamp())
     on conflict (user_id) do update set mime_type = excluded.mime_type, data = excluded.data, updated_at = clock_timestamp()`,
    [req.user!.id, mime, req.file.buffer]);
  ok(res, await getProfile(req.user!.id), 'Foto profil diperbarui');
});

router.delete('/avatar', async (req, res) => {
  await query('delete from user_avatars where user_id = $1', [req.user!.id]);
  ok(res, await getProfile(req.user!.id), 'Foto profil dihapus');
});

// ---------- pengaturan: notifikasi & profil privat ----------
router.get('/settings', async (req, res) => {
  ok(res, await getSettings(req.user!.id));
});

router.patch('/settings', validate(settingsSchema), async (req, res) => {
  const { notifications, isPrivateProfile } = req.body as z.infer<typeof settingsSchema>;
  const r = await query(
    `update users set notifications_enabled = coalesce($2, notifications_enabled), is_private = coalesce($3, is_private)
     where id = $1 returning notifications_enabled as notifications, is_private as "isPrivateProfile"`,
    [req.user!.id, notifications ?? null, isPrivateProfile ?? null]);
  ok(res, r.rows[0], 'Pengaturan disimpan');
});

export default router;
