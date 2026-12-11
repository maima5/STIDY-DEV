import { describe, expect, it } from 'vitest';
import { query } from '../src/db';
import { api, PNG_1PX, registerAndLogin } from './helpers';

describe('GET /api/profile', () => {
  it('wajib login', async () => {
    expect((await api().get('/api/profile')).status).toBe(401);
  });

  it('mengembalikan profil, statistik, dan pengaturan default', async () => {
    const u = await registerAndLogin({ name: 'Budi Santoso' });
    const res = await api().get('/api/profile').set(u.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      profile: {
        id: u.id, name: 'Budi Santoso', email: u.email, headline: 'Pelajar',
        accountRole: 'user', avatarPath: null, pendingEmail: null,
      },
      stats: { focusHours: 0, completedSessions: 0, activeDays: 0 },
      settings: { notifications: false, isPrivateProfile: false },
    });
  });

  it('statistik menghitung sesi fokus selesai dan hari aktif (sesi + materi selesai)', async () => {
    const u = await registerAndLogin();
    const s1 = await api().post('/api/sessions').set(u.auth).send({ focusMinutes: 50, endedAt: '2026-12-01T10:00:00+07:00' });
    expect(s1.status).toBe(201);
    await api().post('/api/sessions').set(u.auth).send({ focusMinutes: 40, endedAt: '2026-12-01T20:00:00+07:00' });
    await api().post('/api/sessions').set(u.auth).send({ status: 'skipped', focusMinutes: 5 }); // tidak dihitung

    const course = await api().post('/api/schedules').set(u.auth)
      .send({ name: 'Biologi', examDate: '2026-12-30', hoursPerDay: 1, materials: [{ title: 'Sel' }] });
    const c = course.body.data;
    await api().patch(`/api/schedules/${c.id}/materials/${c.materials[0].id}`).set(u.auth).send({ done: true, completedAt: '2026-12-03' });

    const res = await api().get('/api/profile').set(u.auth);
    expect(res.body.data.stats).toEqual({ focusHours: 1.5, completedSessions: 2, activeDays: 2 });
  });
});

describe('PATCH /api/profile', () => {
  it('mengubah nama dan headline', async () => {
    const u = await registerAndLogin();
    const res = await api().patch('/api/profile').set(u.auth).send({ name: 'Budi Pratama', headline: 'Mahasiswa Informatika' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name: 'Budi Pratama', headline: 'Mahasiswa Informatika' });
  });

  it('menolak body kosong dan nama tidak valid', async () => {
    const u = await registerAndLogin();
    expect((await api().patch('/api/profile').set(u.auth).send({})).status).toBe(422);
    expect((await api().patch('/api/profile').set(u.auth).send({ name: '!!' })).status).toBe(422);
  });
});

describe('foto profil', () => {
  it('unggah, tampilkan (publik), ganti, lalu hapus', async () => {
    const u = await registerAndLogin();
    const up = await api().put('/api/profile/avatar').set(u.auth).attach('avatar', PNG_1PX, { filename: 'foto.png', contentType: 'image/png' });
    expect(up.status).toBe(200);
    expect(up.body.data.avatarPath).toMatch(new RegExp(`^/profile/avatar/${u.id}\\?v=\\d+$`));

    const img = await api().get(`/api${up.body.data.avatarPath}`);
    expect(img.status).toBe(200);
    expect(img.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(img.body as Buffer, PNG_1PX)).toBe(0);

    const again = await api().put('/api/profile/avatar').set(u.auth).attach('avatar', PNG_1PX, { filename: 'foto2.png' });
    expect(again.body.data.avatarPath).not.toBe(up.body.data.avatarPath); // ?v= berubah -> cache diperbarui

    const del = await api().delete('/api/profile/avatar').set(u.auth);
    expect(del.status).toBe(200);
    expect(del.body.data.avatarPath).toBeNull();
    expect((await api().get(`/api/profile/avatar/${u.id}`)).status).toBe(404);
  });

  it('menolak file bukan gambar walau mengaku image/png', async () => {
    const u = await registerAndLogin();
    const res = await api().put('/api/profile/avatar').set(u.auth)
      .attach('avatar', Buffer.from('bukan gambar'), { filename: 'foto.png', contentType: 'image/png' });
    expect(res.status).toBe(415);
    expect(res.body.error.code).toBe('UNSUPPORTED_IMAGE');
  });

  it('tanpa file -> 400, lebih dari 5 MB -> 413', async () => {
    const u = await registerAndLogin();
    expect((await api().put('/api/profile/avatar').set(u.auth)).status).toBe(400);
    const big = Buffer.concat([PNG_1PX, Buffer.alloc(5 * 1024 * 1024)]);
    const res = await api().put('/api/profile/avatar').set(u.auth).attach('avatar', big, { filename: 'besar.png' });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('FILE_TOO_LARGE');
  });

  it('unggah foto wajib login; id foto tidak valid -> 422', async () => {
    expect((await api().put('/api/profile/avatar').attach('avatar', PNG_1PX, { filename: 'a.png' })).status).toBe(401);
    expect((await api().get('/api/profile/avatar/bukan-uuid')).status).toBe(422);
  });
});

describe('pengaturan', () => {
  it('menyimpan notifikasi dan profil privat secara terpisah', async () => {
    const u = await registerAndLogin();
    const a = await api().patch('/api/profile/settings').set(u.auth).send({ notifications: true });
    expect(a.body.data).toEqual({ notifications: true, isPrivateProfile: false });
    const b = await api().patch('/api/profile/settings').set(u.auth).send({ isPrivateProfile: true });
    expect(b.body.data).toEqual({ notifications: true, isPrivateProfile: true });
    expect((await api().get('/api/profile/settings').set(u.auth)).body.data).toEqual({ notifications: true, isPrivateProfile: true });

    const row = await query('select notifications_enabled, is_private from users where id = $1', [u.id]);
    expect(row.rows[0]).toEqual({ notifications_enabled: true, is_private: true });
  });

  it('menolak body kosong dan tipe salah', async () => {
    const u = await registerAndLogin();
    expect((await api().patch('/api/profile/settings').set(u.auth).send({})).status).toBe(422);
    expect((await api().patch('/api/profile/settings').set(u.auth).send({ notifications: 'ya' })).status).toBe(422);
  });
});
