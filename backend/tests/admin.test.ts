import { beforeAll, describe, expect, it } from 'vitest';
import { query } from '../src/db';
import { toPercentages } from '../src/modules/admin/admin.routes';
import { api, registerAdmin, registerAndLogin, TestUser } from './helpers';

// Database per file test masih kosong, jadi angka statistik bisa dihitung pasti.
let admin: TestUser;
let admin2: TestUser;
let budi: TestUser;   // 1 jadwal, 2 sesi selesai
let citra: TestUser;  // 1 selesai, 1 berjalan, 1 dilewati
let dodi: TestUser;   // nonaktif

const today = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10); // tanggal hari ini di WIB
const at = (hhmm: string) => `${today()}T${hhmm}:00+07:00`;

beforeAll(async () => {
  admin = await registerAdmin({ name: 'Admin Satu' });
  admin2 = await registerAdmin({ name: 'Admin Dua' });
  budi = await registerAndLogin({ name: 'Budi Santoso' });
  citra = await registerAndLogin({ name: 'Citra Lestari' });
  dodi = await registerAndLogin({ name: 'Dodi Pratama' });
  await query("update users set status = 'inactive' where id = $1", [dodi.id]);

  await api().post('/api/schedules').set(budi.auth)
    .send({ name: 'Matematika', examDate: '2026-12-30', hoursPerDay: 2, materials: [{ title: 'Limit' }] });
  const post = (u: TestUser, body: object) => api().post('/api/sessions').set(u.auth).send(body);
  await post(budi, { focusMinutes: 25, startedAt: at('08:00'), endedAt: at('08:25') });   // pagi
  await post(budi, { focusMinutes: 25, startedAt: at('20:00'), endedAt: at('20:25') });   // malam
  await post(citra, { focusMinutes: 25, startedAt: at('13:00'), endedAt: at('13:25') });  // siang
  await post(citra, { status: 'in_progress' });
  await post(citra, { status: 'skipped', focusMinutes: 5 });
});

describe('akses', () => {
  it('wajib login dan role admin', async () => {
    expect((await api().get('/api/admin/stats')).status).toBe(401);
    const res = await api().get('/api/admin/stats').set(budi.auth);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});

describe('GET /api/admin/stats', () => {
  it('menghitung pengguna, jadwal, sesi, pertumbuhan, dan waktu belajar', async () => {
    const res = await api().get('/api/admin/stats').set(admin.auth);
    expect(res.status).toBe(200);
    const s = res.body.data;
    expect(s).toMatchObject({
      totalUsers: 3, activeUsers: 2, inactiveUsers: 1, newUsersThisWeek: 3, totalSchedules: 1,
      sessions: { completed: 3, inProgress: 1, planned: 0, skipped: 1, total: 5 },
      studyTime: { pagi: 34, siang: 33, sore: 0, malam: 33 },
      summary: { total: 0, deactivated: 0, activated: 0 },
    });
    expect(s.weeklyGrowth).toHaveLength(7);
    expect(s.weeklyGrowth.reduce((a: number, b: number) => a + b, 0)).toBe(3);
  });
});

describe('pengguna', () => {
  const names = (res: { body: { data: { name: string }[] } }) => res.body.data.map((u) => u.name);

  it('daftar tanpa admin, dengan pencarian, filter status, dan urutan', async () => {
    const all = await api().get('/api/admin/users').set(admin.auth);
    expect(names(all).sort()).toEqual(['Budi Santoso', 'Citra Lestari', 'Dodi Pratama']);
    expect(all.body.data[0]).toEqual({
      id: expect.any(String), name: expect.any(String), email: expect.any(String), status: expect.any(String),
      createdAt: expect.any(String), lastLoginAt: expect.any(String), isOnline: expect.any(Boolean), lastActiveAt: expect.any(String),
    });
    expect(all.body.data.find((u: { name: string }) => u.name === 'Budi Santoso').isOnline).toBe(true);

    expect(names(await api().get('/api/admin/users').query({ search: 'CITRA' }).set(admin.auth))).toEqual(['Citra Lestari']);
    expect(names(await api().get('/api/admin/users').query({ search: budi.email }).set(admin.auth))).toEqual(['Budi Santoso']);
    expect(names(await api().get('/api/admin/users').query({ search: '%' }).set(admin.auth))).toEqual([]); // wildcard di-escape
    expect(names(await api().get('/api/admin/users').query({ status: 'inactive' }).set(admin.auth))).toEqual(['Dodi Pratama']);
    expect(names(await api().get('/api/admin/users').query({ sort: 'name' }).set(admin.auth)))
      .toEqual(['Budi Santoso', 'Citra Lestari', 'Dodi Pratama']);
    expect((await api().get('/api/admin/users').query({ sort: 'acak' }).set(admin.auth)).status).toBe(422);
  });

  it('detail pengguna berisi role dan statistik belajar', async () => {
    const b = await api().get(`/api/admin/users/${budi.id}`).set(admin.auth);
    expect(b.body.data).toMatchObject({ role: 'user', status: 'active', stats: { schedules: 1, completedSessions: 2, completionRate: 100 } });
    expect(b.body.data.deactivation).toBeUndefined();

    const c = await api().get(`/api/admin/users/${citra.id}`).set(admin.auth);
    expect(c.body.data.stats).toEqual({ schedules: 0, completedSessions: 1, completionRate: 33 });

    expect((await api().get('/api/admin/users/00000000-0000-0000-0000-000000000000').set(admin.auth)).status).toBe(404);
  });

  it('menerima ID non-RFC yang tersimpan di Postgres (data dummy), menolak yang bukan UUID', async () => {
    const legacyId = 'a1000000-0000-0000-0000-000000000099'; // digit versi 0: ditolak z.uuid(), diterima kolom uuid
    await query(
      `insert into users (id, name, email, password_hash) values ($1, 'Data Lama', 'lama.${Date.now()}@test.id', 'x')`,
      [legacyId]);
    const r = await api().get(`/api/admin/users/${legacyId}`).set(admin.auth);
    expect(r.status).toBe(200);
    expect(r.body.data).toMatchObject({ id: legacyId, name: 'Data Lama' });
    await query('delete from users where id = $1', [legacyId]);

    expect((await api().get('/api/admin/users/bukan-id').set(admin.auth)).status).toBe(422);
  });
});

describe('PATCH /api/admin/users/:id/status', () => {
  it('menonaktifkan: sesi dicabut, log & notifikasi dibuat; mengaktifkan kembali menambah log', async () => {
    const off = await api().patch(`/api/admin/users/${budi.id}/status`).set(admin.auth)
      .send({ status: 'inactive', reason: 'Spam di forum' });
    expect(off.status).toBe(200);
    expect(off.body.data).toMatchObject({ id: budi.id, status: 'inactive', isOnline: false });

    expect((await api().get('/api/profile').set(budi.auth)).status).toBe(403);
    expect((await api().post('/api/auth/refresh').set('Cookie', budi.cookies)).status).toBe(401);
    expect((await api().post('/api/auth/login').send({ identifier: budi.email, password: budi.password })).status).toBe(403);

    const detail = await api().get(`/api/admin/users/${budi.id}`).set(admin.auth);
    expect(detail.body.data.deactivation).toEqual({ at: expect.any(String), reason: 'Spam di forum' });

    // status sama -> tidak ada log baru
    await api().patch(`/api/admin/users/${budi.id}/status`).set(admin.auth).send({ status: 'inactive' });

    const on = await api().patch(`/api/admin/users/${budi.id}/status`).set(admin.auth).send({ status: 'active' });
    expect(on.body.data.status).toBe('active');

    const logs = await api().get('/api/admin/audit-logs').set(admin.auth);
    expect(logs.body.data).toEqual([
      expect.objectContaining({ code: 'LOG-0002', action: 'activate', reason: null }),
      expect.objectContaining({
        code: 'LOG-0001', action: 'deactivate', reason: 'Spam di forum',
        target: { id: budi.id, name: 'Budi Santoso', email: budi.email },
        actor: { id: admin.id, name: 'Admin Satu' },
      }),
    ]);
    const onlyOff = await api().get('/api/admin/audit-logs').query({ action: 'deactivate' }).set(admin.auth);
    expect(onlyOff.body.data.map((l: { code: string }) => l.code)).toEqual(['LOG-0001']);

    const stats = await api().get('/api/admin/stats').set(admin.auth);
    expect(stats.body.data.summary).toEqual({ total: 2, deactivated: 1, activated: 1 });

    const n = await query("select description from admin_notifications where kind = 'deactivated' and target_user_id = $1", [budi.id]);
    expect(n.rows[0].description).toContain('Spam di forum');
  });

  it('aturan: tidak bisa mengubah diri sendiri atau admin lain', async () => {
    const self = await api().patch(`/api/admin/users/${admin.id}/status`).set(admin.auth).send({ status: 'inactive' });
    expect(self.status).toBe(400);
    expect(self.body.error.code).toBe('SELF_DEACTIVATE');

    const other = await api().patch(`/api/admin/users/${admin2.id}/status`).set(admin.auth).send({ status: 'inactive' });
    expect(other.status).toBe(403);
    expect(other.body.error.code).toBe('CANNOT_MODIFY_ADMIN');

    expect((await api().patch('/api/admin/users/00000000-0000-0000-0000-000000000000/status').set(admin.auth)
      .send({ status: 'inactive' })).status).toBe(404);
    expect((await api().patch(`/api/admin/users/${citra.id}/status`).set(admin.auth).send({ status: 'banned' })).status).toBe(422);
    expect((await api().patch(`/api/admin/users/${citra.id}/status`).set(citra.auth).send({ status: 'inactive' })).status).toBe(403);
  });
});

describe('notifikasi admin', () => {
  it('status dibaca disimpan per admin', async () => {
    const list = await api().get('/api/admin/notifications').set(admin.auth);
    expect(list.status).toBe(200);
    const newUsers = list.body.data.filter((n: { kind: string }) => n.kind === 'new_users');
    expect(newUsers.length).toBeGreaterThanOrEqual(3);
    expect(newUsers[0]).toEqual({
      id: expect.any(String), kind: 'new_users', title: 'Pengguna baru mendaftar', description: expect.any(String),
      createdAt: expect.any(String), read: false, targetUserId: expect.any(String),
    });
    const total = list.body.data.length;
    expect(list.body.meta.unread).toBe(total);

    const first = list.body.data[0].id;
    expect((await api().patch(`/api/admin/notifications/${first}/read`).set(admin.auth)).status).toBe(200);
    expect((await api().patch(`/api/admin/notifications/${first}/read`).set(admin.auth)).status).toBe(200); // idempotent
    expect((await api().get('/api/admin/notifications').set(admin.auth)).body.meta.unread).toBe(total - 1);
    expect((await api().get('/api/admin/notifications').set(admin2.auth)).body.meta.unread).toBe(total);

    await api().patch('/api/admin/notifications/read-all').set(admin.auth);
    expect((await api().get('/api/admin/notifications').set(admin.auth)).body.meta.unread).toBe(0);
    expect((await api().get('/api/admin/notifications').set(admin2.auth)).body.meta.unread).toBe(total);

    expect((await api().patch('/api/admin/notifications/00000000-0000-0000-0000-000000000000/read').set(admin.auth)).status).toBe(404);
  });
});

describe('toPercentages', () => {
  it('membulatkan dengan total tepat 100', () => {
    expect(toPercentages({ a: 1, b: 1, c: 1 })).toEqual({ a: 34, b: 33, c: 33 });
    expect(toPercentages({ a: 2, b: 1 })).toEqual({ a: 67, b: 33 });
    expect(toPercentages({ a: 0, b: 0 })).toEqual({ a: 0, b: 0 });
    const r = toPercentages({ pagi: 7, siang: 3, sore: 3, malam: 1 });
    expect(Object.values(r).reduce((s, v) => s + v, 0)).toBe(100);
  });
});
