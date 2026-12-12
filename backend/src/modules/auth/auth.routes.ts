import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { query, withTx } from '../../db';
import { env, isProd } from '../../config/env';
import { validate } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { AppError } from '../../utils/errors';
import { ok, created } from '../../utils/response';
import { sendEmailChangeEmail, sendPasswordResetEmail } from '../../utils/mailer';
import { emailRule, nameRule, passwordRule } from '../../utils/schemas';
import {
  DUMMY_HASH, hashPassword, randomToken, sha256, signAccessToken, verifyPassword,
} from '../../utils/security';
import { notifyAdmins } from '../admin/notifications';

const router = Router();

const COOKIE = 'refresh_token';
const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
  path: '/api/auth',
};

const RESET_TOKEN_MINUTES = 15; // sama dengan teks di layar Lupa Kata Sandi
const EMAIL_CHANGE_HOURS = 24;

// ---------- schemas ----------
const registerSchema = z.object({
  email: emailRule, name: nameRule, password: passwordRule,
  adminCode: z.string().trim().max(200).optional(), // diisi hanya dari layar Daftar Admin
});
const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Wajib diisi'), // email
  password: z.string().min(1, 'Wajib diisi'),
});
const updateMeSchema = z.object({ name: nameRule });
const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Kata sandi saat ini wajib diisi'),
  newPassword: passwordRule,
});
const forgotSchema = z.object({ email: emailRule });
const resetSchema = z.object({ token: z.string().min(1, 'Token wajib diisi'), password: passwordRule });
const emailChangeSchema = z.object({ email: emailRule });
const tokenSchema = z.object({ token: z.string().min(1, 'Token wajib diisi') });

const ME_COLUMNS = 'id, email, name, role, status, created_at';

// ---------- helper: buat session + set cookie refresh token ----------
async function issueSession(req: Request, res: Response, userId: string) {
  const refresh = randomToken();
  await query(
    `insert into auth_sessions (user_id, token_hash, user_agent, ip_address, expires_at)
     values ($1, $2, $3, $4::inet, now() + ($5 || ' days')::interval)`,
    [userId, sha256(refresh), req.headers['user-agent'] ?? null, req.ip ?? null, env.REFRESH_TOKEN_DAYS],
  );
  res.cookie(COOKIE, refresh, { ...cookieOptions, maxAge: env.REFRESH_TOKEN_DAYS * 86_400_000 });
  return signAccessToken(userId);
}

// ---------- POST /register ----------
router.post('/register', validate(registerSchema), async (req, res) => {
  const { email, name, password, adminCode } = req.body;

  let role: 'user' | 'admin' = 'user';
  if (adminCode !== undefined) {
    const expected = env.ADMIN_REGISTER_CODE;
    if (!expected) throw new AppError(403, 'ADMIN_REGISTER_DISABLED', 'Pendaftaran admin tidak diaktifkan');
    if (sha256(adminCode) !== sha256(expected)) throw new AppError(403, 'INVALID_ADMIN_CODE', 'Kode admin salah');
    role = 'admin';
  }

  const dup = await query(
    'select email from users where lower(email) = $1', [email]);
  if (dup.rowCount) {
    throw new AppError(409, 'EMAIL_TAKEN', 'Email sudah terdaftar');
  }

  const passwordHash = await hashPassword(password);
  const u = await query(
    'insert into users (email, name, password_hash, role) values ($1, $2, $3, $4) returning id, email, name, role, created_at',
    [email, name, passwordHash, role]);

  await notifyAdmins({
    kind: 'new_users',
    title: role === 'admin' ? 'Admin baru mendaftar' : 'Pengguna baru mendaftar',
    description: `${name} (${email}) baru saja membuat akun${role === 'admin' ? ' admin' : ''}.`,
    targetUserId: u.rows[0].id,
  });

  created(res, { user: u.rows[0] }, 'Registrasi berhasil.');
});

// ---------- POST /login ----------
router.post('/login', validate(loginSchema), async (req, res) => {
  const identifier = req.body.identifier.toLowerCase();
  const r = await query(
    `select id, email, name, password_hash, status from users
     where lower(email) = $1 limit 1`, [identifier]);
  const user = r.rows[0];

  const valid = await verifyPassword(req.body.password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !valid) throw new AppError(401, 'INVALID_CREDENTIALS', 'Email atau password salah');
  if (user.status !== 'active') {
    throw new AppError(403, 'ACCOUNT_INACTIVE', 'Akun tidak aktif, hubungi admin');
  }

  // Update last_login_at
  await query('update users set last_login_at = now() where id = $1', [user.id]);

  const accessToken = await issueSession(req, res, user.id);
  ok(res, { accessToken, user: { id: user.id, email: user.email, name: user.name } }, 'Login berhasil');
});

// ---------- POST /refresh (rotasi refresh token) ----------
router.post('/refresh', async (req, res) => {
  const token = req.cookies?.[COOKIE];
  if (!token) throw new AppError(401, 'NO_REFRESH_TOKEN', 'Sesi tidak ditemukan, silakan login ulang');

  const r = await query(
    `update auth_sessions s set revoked_at = now()
     from users u
     where s.token_hash = $1 and s.revoked_at is null and s.expires_at > now()
       and u.id = s.user_id and u.status = 'active'
     returning s.user_id`,
    [sha256(token)]);
  if (!r.rowCount) {
    res.clearCookie(COOKIE, cookieOptions);
    throw new AppError(401, 'SESSION_EXPIRED', 'Sesi berakhir, silakan login ulang');
  }

  const accessToken = await issueSession(req, res, r.rows[0].user_id);
  ok(res, { accessToken });
});

// ---------- POST /logout ----------
router.post('/logout', async (req, res) => {
  const token = req.cookies?.[COOKIE];
  if (token) await query('update auth_sessions set revoked_at = now() where token_hash = $1 and revoked_at is null', [sha256(token)]);
  res.clearCookie(COOKIE, cookieOptions);
  ok(res, null, 'Logout berhasil');
});

// ---------- GET /me ----------
router.get('/me', requireAuth, async (req, res) => {
  const r = await query(`select ${ME_COLUMNS} from users where id = $1`, [req.user!.id]);
  if (!r.rowCount) throw new AppError(404, 'USER_NOT_FOUND', 'User tidak ditemukan');
  ok(res, r.rows[0]);
});

// ---------- PATCH /me (ubah nama) ----------
router.patch('/me', requireAuth, validate(updateMeSchema), async (req, res) => {
  const r = await query(`update users set name = $2 where id = $1 returning ${ME_COLUMNS}`, [req.user!.id, req.body.name]);
  ok(res, r.rows[0], 'Profil diperbarui');
});

// ---------- POST /change-password ----------
// Semua sesi lain dicabut; perangkat ini langsung mendapat sesi + access token baru.
router.post('/change-password', requireAuth, validate(changePasswordSchema), async (req, res) => {
  const userId = req.user!.id;
  const { currentPassword, newPassword } = req.body as z.infer<typeof changePasswordSchema>;

  const r = await query<{ password_hash: string }>('select password_hash from users where id = $1', [userId]);
  // 400 (bukan 401) agar client tidak menganggapnya token kedaluwarsa
  if (!(await verifyPassword(currentPassword, r.rows[0].password_hash))) {
    throw new AppError(400, 'WRONG_PASSWORD', 'Kata sandi saat ini salah');
  }
  if (currentPassword === newPassword) {
    throw new AppError(400, 'SAME_PASSWORD', 'Kata sandi baru harus berbeda dari kata sandi saat ini');
  }

  const passwordHash = await hashPassword(newPassword);
  await withTx(async (c) => {
    await c.query('update users set password_hash = $2 where id = $1', [userId, passwordHash]);
    await c.query('update auth_sessions set revoked_at = now() where user_id = $1 and revoked_at is null', [userId]);
  });
  const accessToken = await issueSession(req, res, userId);
  ok(res, { accessToken }, 'Kata sandi berhasil diperbarui.');
});

// ---------- POST /forgot-password ----------
// Respons selalu sama, supaya endpoint ini tidak bisa dipakai mengecek email mana yang terdaftar.
router.post('/forgot-password', validate(forgotSchema), async (req, res) => {
  const { email } = req.body as z.infer<typeof forgotSchema>;
  const r = await query<{ id: string; email: string }>(
    "select id, email from users where lower(email) = $1 and status = 'active'", [email]);
  const user = r.rows[0];

  if (user) {
    const token = randomToken();
    await withTx(async (c) => {
      // hanya tautan terbaru yang berlaku
      await c.query('update password_reset_tokens set used_at = now() where user_id = $1 and used_at is null', [user.id]);
      await c.query(
        `insert into password_reset_tokens (user_id, token_hash, expires_at)
         values ($1, $2, now() + ($3 || ' minutes')::interval)`,
        [user.id, sha256(token), RESET_TOKEN_MINUTES]);
    });
    await sendPasswordResetEmail(user.email, token);
  }
  ok(res, null, 'Jika email terdaftar, instruksi atur ulang kata sandi telah dikirim.');
});

// ---------- POST /reset-password ----------
router.post('/reset-password', validate(resetSchema), async (req, res) => {
  const { token, password } = req.body as z.infer<typeof resetSchema>;
  const passwordHash = await hashPassword(password);

  await withTx(async (c) => {
    const r = await c.query<{ user_id: string }>(
      `update password_reset_tokens set used_at = now()
       where token_hash = $1 and used_at is null and expires_at > now() returning user_id`,
      [sha256(token)]);
    if (!r.rowCount) {
      throw new AppError(400, 'RESET_TOKEN_INVALID', 'Tautan atur ulang kata sandi tidak valid atau sudah kedaluwarsa');
    }
    const userId = r.rows[0].user_id;
    await c.query('update users set password_hash = $2 where id = $1', [userId, passwordHash]);
    await c.query('update auth_sessions set revoked_at = now() where user_id = $1 and revoked_at is null', [userId]);
  });
  ok(res, null, 'Kata sandi berhasil diatur ulang. Silakan masuk dengan kata sandi baru.');
});

// ---------- POST /email-change (kirim tautan konfirmasi ke email baru) ----------
router.post('/email-change', requireAuth, validate(emailChangeSchema), async (req, res) => {
  const userId = req.user!.id;
  const { email } = req.body as z.infer<typeof emailChangeSchema>;

  const r = await query<{ id: string }>('select id from users where lower(email) = $1', [email]);
  if (r.rows[0]?.id === userId) throw new AppError(400, 'SAME_EMAIL', 'Email baru sama dengan email saat ini');
  if (r.rowCount) throw new AppError(409, 'EMAIL_TAKEN', 'Email sudah terdaftar');

  const token = randomToken();
  await withTx(async (c) => {
    await c.query('update email_change_requests set used_at = now() where user_id = $1 and used_at is null', [userId]);
    await c.query(
      `insert into email_change_requests (user_id, new_email, token_hash, expires_at)
       values ($1, $2, $3, now() + ($4 || ' hours')::interval)`,
      [userId, email, sha256(token), EMAIL_CHANGE_HOURS]);
  });
  await sendEmailChangeEmail(email, token);
  ok(res, { pendingEmail: email }, `Tautan konfirmasi telah dikirim ke ${email}.`);
});

async function confirmEmailChange(token: string) {
  return withTx(async (c) => {
    const r = await c.query<{ user_id: string; new_email: string }>(
      `update email_change_requests set used_at = now()
       where token_hash = $1 and used_at is null and expires_at > now() returning user_id, new_email`,
      [sha256(token)]);
    if (!r.rowCount) {
      throw new AppError(400, 'EMAIL_TOKEN_INVALID', 'Tautan konfirmasi email tidak valid atau sudah kedaluwarsa');
    }
    const { user_id, new_email } = r.rows[0];
    const taken = await c.query('select 1 from users where lower(email) = $1 and id <> $2', [new_email, user_id]);
    if (taken.rowCount) throw new AppError(409, 'EMAIL_TAKEN', 'Email sudah dipakai akun lain');
    await c.query('update users set email = $2 where id = $1', [user_id, new_email]);
    return new_email;
  });
}

// ---------- POST /email-change/confirm (untuk client API) ----------
router.post('/email-change/confirm', validate(tokenSchema), async (req, res) => {
  const email = await confirmEmailChange(req.body.token);
  ok(res, { email }, 'Email berhasil diperbarui');
});

// ---------- GET /email-change/confirm?token= (tautan yang dibuka dari email) ----------
const page = (title: string, body: string) => `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
<body style="font-family:system-ui,sans-serif;max-width:480px;margin:15vh auto;padding:0 16px;text-align:center">
<h1 style="color:#0E8A70">${title}</h1><p>${body}</p></body></html>`;

router.get('/email-change/confirm', async (req, res) => {
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  try {
    if (!token) throw new AppError(400, 'EMAIL_TOKEN_INVALID', 'Tautan konfirmasi tidak lengkap');
    await confirmEmailChange(token);
    res.type('html').send(page('Email diperbarui', 'Email akun S-Tidy kamu berhasil diganti. Silakan kembali ke aplikasi.'));
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
    res.status(err.status).type('html').send(page('Gagal mengganti email', err.message));
  }
});

export default router;
