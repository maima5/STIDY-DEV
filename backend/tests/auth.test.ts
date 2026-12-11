import { afterEach, describe, expect, it, vi } from 'vitest';
import { query } from '../src/db';
import { mailer } from '../src/utils/mailer';
import { api, login, PASSWORD, registerAndLogin, uniqueEmail } from './helpers';

/** Tangkap email yang dikirim dan ambil token dari tautan di dalamnya. */
function captureMail() {
  const spy = vi.spyOn(mailer, 'send').mockResolvedValue(undefined);
  return {
    spy,
    token: () => {
      const text = spy.mock.calls.at(-1)?.[0].text ?? '';
      return text.match(/token=([\w-]+)/)?.[1] ?? '';
    },
  };
}

afterEach(() => vi.restoreAllMocks());

describe('register & login', () => {
  it('menolak password lemah dan email duplikat', async () => {
    const weak = await api().post('/api/auth/register').send({ email: uniqueEmail(), name: 'Budi', password: 'abcdefgh' });
    expect(weak.status).toBe(422);
    expect(weak.body.error.code).toBe('VALIDATION_ERROR');

    const u = await registerAndLogin();
    const dup = await api().post('/api/auth/register').send({ email: u.email.toUpperCase(), name: 'Budi', password: PASSWORD });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('registrasi membuat notifikasi admin "new_users"', async () => {
    const u = await registerAndLogin({ name: 'Citra Lestari' });
    const n = await query('select kind, title, description from admin_notifications where target_user_id = $1', [u.id]);
    expect(n.rows).toEqual([expect.objectContaining({ kind: 'new_users', description: expect.stringContaining('Citra Lestari') })]);
  });

  it('login salah -> 401, GET /me tanpa token -> 401', async () => {
    const u = await registerAndLogin();
    const bad = await api().post('/api/auth/login').send({ identifier: u.email, password: 'SalahSekali1' });
    expect(bad.status).toBe(401);
    expect((await api().get('/api/auth/me')).status).toBe(401);
  });
});

describe('PATCH /api/auth/me', () => {
  it('mengubah nama dan memvalidasi input', async () => {
    const u = await registerAndLogin();
    const res = await api().patch('/api/auth/me').set(u.auth).send({ name: 'Budi Pratama' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: u.id, name: 'Budi Pratama', role: 'user' });

    const invalid = await api().patch('/api/auth/me').set(u.auth).send({ name: '123' });
    expect(invalid.status).toBe(422);
  });
});

describe('POST /api/auth/change-password', () => {
  it('menolak kata sandi saat ini yang salah (400, bukan 401), sandi lemah, dan sandi yang sama', async () => {
    const u = await registerAndLogin();
    const wrong = await api().post('/api/auth/change-password').set(u.auth).send({ currentPassword: 'Salah12345', newPassword: 'BaruSekali9' });
    expect(wrong.status).toBe(400);
    expect(wrong.body.error.code).toBe('WRONG_PASSWORD');

    const weak = await api().post('/api/auth/change-password').set(u.auth).send({ currentPassword: PASSWORD, newPassword: 'pendek' });
    expect(weak.status).toBe(422);

    const same = await api().post('/api/auth/change-password').set(u.auth).send({ currentPassword: PASSWORD, newPassword: PASSWORD });
    expect(same.status).toBe(400);
    expect(same.body.error.code).toBe('SAME_PASSWORD');
  });

  it('mengganti sandi, mencabut sesi lama, dan memberi access token baru', async () => {
    const u = await registerAndLogin();
    const res = await api().post('/api/auth/change-password').set(u.auth).send({ currentPassword: PASSWORD, newPassword: 'BaruSekali9' });
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toEqual(expect.any(String));

    // refresh token lama tidak berlaku lagi
    const refresh = await api().post('/api/auth/refresh').set('Cookie', u.cookies);
    expect(refresh.status).toBe(401);

    // token baru bisa dipakai, login dengan sandi lama gagal, sandi baru berhasil
    expect((await api().get('/api/auth/me').set('Authorization', `Bearer ${res.body.data.accessToken}`)).status).toBe(200);
    expect((await api().post('/api/auth/login').send({ identifier: u.email, password: PASSWORD })).status).toBe(401);
    await login(u.id, u.email, u.name, 'BaruSekali9');
  });
});

describe('lupa kata sandi', () => {
  it('respons sama untuk email yang tidak terdaftar dan tidak mengirim email', async () => {
    const mail = captureMail();
    const res = await api().post('/api/auth/forgot-password').send({ email: uniqueEmail('tidakada') });
    expect(res.status).toBe(200);
    expect(mail.spy).not.toHaveBeenCalled();
  });

  it('alur lengkap: kirim tautan -> atur ulang -> token tidak bisa dipakai ulang', async () => {
    const u = await registerAndLogin();
    const mail = captureMail();

    const res = await api().post('/api/auth/forgot-password').send({ email: u.email });
    expect(res.status).toBe(200);
    expect(mail.spy).toHaveBeenCalledWith(expect.objectContaining({ to: u.email, text: expect.stringContaining('/reset-password?token=') }));
    const token = mail.token();

    const reset = await api().post('/api/auth/reset-password').send({ token, password: 'SandiBaru77' });
    expect(reset.status).toBe(200);
    expect((await api().post('/api/auth/refresh').set('Cookie', u.cookies)).status).toBe(401); // sesi lama dicabut
    await login(u.id, u.email, u.name, 'SandiBaru77');

    const again = await api().post('/api/auth/reset-password').send({ token, password: 'SandiLain88' });
    expect(again.status).toBe(400);
    expect(again.body.error.code).toBe('RESET_TOKEN_INVALID');
  });

  it('hanya tautan terbaru yang berlaku, dan tautan kedaluwarsa ditolak', async () => {
    const u = await registerAndLogin();
    const mail = captureMail();
    await api().post('/api/auth/forgot-password').send({ email: u.email });
    const first = mail.token();
    await api().post('/api/auth/forgot-password').send({ email: u.email });
    const second = mail.token();
    expect(second).not.toBe(first);

    expect((await api().post('/api/auth/reset-password').send({ token: first, password: 'SandiBaru77' })).status).toBe(400);

    await query("update password_reset_tokens set expires_at = now() - interval '1 minute' where user_id = $1", [u.id]);
    expect((await api().post('/api/auth/reset-password').send({ token: second, password: 'SandiBaru77' })).status).toBe(400);
  });

  it('akun nonaktif tidak menerima email reset', async () => {
    const u = await registerAndLogin();
    await query("update users set status = 'inactive' where id = $1", [u.id]);
    const mail = captureMail();
    expect((await api().post('/api/auth/forgot-password').send({ email: u.email })).status).toBe(200);
    expect(mail.spy).not.toHaveBeenCalled();
  });
});

describe('ganti email', () => {
  it('menolak email yang sama atau sudah dipakai akun lain', async () => {
    const a = await registerAndLogin();
    const b = await registerAndLogin();
    const same = await api().post('/api/auth/email-change').set(a.auth).send({ email: a.email });
    expect(same.status).toBe(400);
    expect(same.body.error.code).toBe('SAME_EMAIL');
    const taken = await api().post('/api/auth/email-change').set(a.auth).send({ email: b.email });
    expect(taken.status).toBe(409);
  });

  it('email baru berlaku setelah tautan konfirmasi dibuka', async () => {
    const u = await registerAndLogin();
    const newEmail = uniqueEmail('baru');
    const mail = captureMail();

    const res = await api().post('/api/auth/email-change').set(u.auth).send({ email: newEmail });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ pendingEmail: newEmail });
    expect(mail.spy).toHaveBeenCalledWith(expect.objectContaining({ to: newEmail }));

    // belum berubah sebelum dikonfirmasi; profil menampilkan email yang menunggu konfirmasi
    expect((await api().get('/api/auth/me').set(u.auth)).body.data.email).toBe(u.email);
    expect((await api().get('/api/profile').set(u.auth)).body.data.profile.pendingEmail).toBe(newEmail);

    const confirm = await api().post('/api/auth/email-change/confirm').send({ token: mail.token() });
    expect(confirm.status).toBe(200);
    expect((await api().get('/api/auth/me').set(u.auth)).body.data.email).toBe(newEmail);
    expect((await api().get('/api/profile').set(u.auth)).body.data.profile.pendingEmail).toBeNull();
    await login(u.id, newEmail, u.name, PASSWORD);

    const reuse = await api().post('/api/auth/email-change/confirm').send({ token: mail.token() });
    expect(reuse.status).toBe(400);
  });

  it('tautan GET dari email menampilkan halaman HTML', async () => {
    const u = await registerAndLogin();
    const mail = captureMail();
    await api().post('/api/auth/email-change').set(u.auth).send({ email: uniqueEmail('html') });

    const okPage = await api().get(`/api/auth/email-change/confirm?token=${mail.token()}`);
    expect(okPage.status).toBe(200);
    expect(okPage.type).toBe('text/html');
    expect(okPage.text).toContain('Email diperbarui');

    const badPage = await api().get('/api/auth/email-change/confirm?token=palsu');
    expect(badPage.status).toBe(400);
    expect(badPage.text).toContain('Gagal mengganti email');
  });
});

describe('akun nonaktif', () => {
  it('tidak bisa refresh sesi', async () => {
    const u = await registerAndLogin();
    await query("update users set status = 'inactive' where id = $1", [u.id]);
    expect((await api().post('/api/auth/refresh').set('Cookie', u.cookies)).status).toBe(401);
  });
});
