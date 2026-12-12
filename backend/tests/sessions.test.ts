import { describe, expect, it } from 'vitest';
import { api, registerAndLogin } from './helpers';

describe('POST /api/sessions', () => {
  it('sesi selesai: waktu mulai dihitung dari waktu selesai dikurangi durasi', async () => {
    const u = await registerAndLogin();
    const res = await api().post('/api/sessions').set(u.auth).send({ focusMinutes: 25, endedAt: '2026-12-05T09:25:00+07:00' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ status: 'completed', focusMinutes: 25, courseId: null, materialId: null });
    expect(new Date(res.body.data.startedAt).toISOString()).toBe('2026-12-05T02:00:00.000Z');
    expect(new Date(res.body.data.completedAt).toISOString()).toBe('2026-12-05T02:25:00.000Z');
  });

  it('sesi berjalan lalu diselesaikan lewat PATCH', async () => {
    const u = await registerAndLogin();
    const started = await api().post('/api/sessions').set(u.auth).send({ status: 'in_progress' });
    expect(started.body.data).toMatchObject({ status: 'in_progress', completedAt: null });
    expect(started.body.data.startedAt).not.toBeNull();

    const done = await api().patch(`/api/sessions/${started.body.data.id}`).set(u.auth).send({ status: 'completed', focusMinutes: 30 });
    expect(done.status).toBe(200);
    expect(done.body.data).toMatchObject({ status: 'completed', focusMinutes: 30 });
    expect(done.body.data.completedAt).not.toBeNull();
  });

  it('memvalidasi input', async () => {
    const u = await registerAndLogin();
    expect((await api().post('/api/sessions').set(u.auth).send({ focusMinutes: 2000 })).status).toBe(422);
    expect((await api().post('/api/sessions').set(u.auth).send({ status: 'selesai' })).status).toBe(422);
    const order = await api().post('/api/sessions').set(u.auth)
      .send({ startedAt: '2026-12-05T10:00:00+07:00', endedAt: '2026-12-05T09:00:00+07:00' });
    expect(order.status).toBe(422);
    expect((await api().post('/api/sessions').set(u.auth).send({ startedAt: 'kemarin' })).status).toBe(422);
  });

  it('course/materi harus milik user sendiri dan saling cocok', async () => {
    const a = await registerAndLogin();
    const b = await registerAndLogin();
    const mk = async (name: string) => (await api().post('/api/schedules').set(a.auth)
      .send({ name, examDate: '2026-12-30', hoursPerDay: 1, materials: [{ title: 'Bab 1' }] })).body.data;
    const c1 = await mk('Fisika');
    const c2 = await mk('Kimia');

    const linked = await api().post('/api/sessions').set(a.auth).send({ focusMinutes: 25, materialId: c1.materials[0].id });
    expect(linked.status).toBe(201);
    expect(linked.body.data).toMatchObject({ courseId: c1.id, materialId: c1.materials[0].id }); // courseId diisi otomatis

    const mismatch = await api().post('/api/sessions').set(a.auth).send({ courseId: c2.id, materialId: c1.materials[0].id });
    expect(mismatch.status).toBe(400);
    expect(mismatch.body.error.code).toBe('MATERIAL_COURSE_MISMATCH');

    expect((await api().post('/api/sessions').set(b.auth).send({ courseId: c1.id })).status).toBe(404);
    expect((await api().post('/api/sessions').set(b.auth).send({ materialId: c1.materials[0].id })).status).toBe(404);
  });
});

describe('GET /api/sessions & /stats', () => {
  it('daftar terbaru dan statistik hanya milik user sendiri', async () => {
    const a = await registerAndLogin();
    const b = await registerAndLogin();
    await api().post('/api/sessions').set(a.auth).send({ focusMinutes: 25, endedAt: '2026-12-01T09:00:00+07:00' });
    await api().post('/api/sessions').set(a.auth).send({ focusMinutes: 35, endedAt: '2026-12-02T09:00:00+07:00' });
    await api().post('/api/sessions').set(b.auth).send({ focusMinutes: 50 });

    const list = await api().get('/api/sessions?limit=1').set(a.auth);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].focusMinutes).toBe(35); // terbaru dulu

    const stats = await api().get('/api/sessions/stats').set(a.auth);
    expect(stats.body.data).toEqual({ focusHours: 1, completedSessions: 2, activeDays: 2 });
  });

  it('hari aktif memakai zona waktu aplikasi (WIB), bukan UTC', async () => {
    const u = await registerAndLogin();
    // 06:00 dan 23:00 WIB di tanggal yang sama = tanggal UTC berbeda
    await api().post('/api/sessions').set(u.auth).send({ focusMinutes: 25, endedAt: '2026-12-01T06:00:00+07:00' });
    await api().post('/api/sessions').set(u.auth).send({ focusMinutes: 25, endedAt: '2026-12-01T23:00:00+07:00' });
    expect((await api().get('/api/sessions/stats').set(u.auth)).body.data.activeDays).toBe(1);
  });

  it('GET /weekly: rekap minggu berjalan + perbandingan minggu lalu', async () => {
    const u = await registerAndLogin();
    const lastWeek = new Date(Date.now() - 7 * 86_400_000).toISOString();
    await api().post('/api/sessions').set(u.auth).send({ focusMinutes: 60 });
    await api().post('/api/sessions').set(u.auth).send({ focusMinutes: 30 });
    await api().post('/api/sessions').set(u.auth).send({ focusMinutes: 60, endedAt: lastWeek });
    const res = await api().get('/api/sessions/weekly').set(u.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ focusHours: 1.5, completedSessions: 2, prevFocusHours: 1, changePercent: 50 });
    expect(res.body.data.weekStart).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(['pagi', 'siang', 'sore', 'malam']).toContain(res.body.data.bestPeriod);
  });

  it('PATCH sesi milik user lain -> 404', async () => {
    const a = await registerAndLogin();
    const b = await registerAndLogin();
    const s = await api().post('/api/sessions').set(a.auth).send({ status: 'in_progress' });
    expect((await api().patch(`/api/sessions/${s.body.data.id}`).set(b.auth).send({ status: 'completed' })).status).toBe(404);
    expect((await api().patch(`/api/sessions/${s.body.data.id}`).set(a.auth).send({})).status).toBe(422);
  });
});
