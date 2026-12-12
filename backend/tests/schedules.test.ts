// Regresi fitur Jadwal Belajar yang sudah ada (requireAuth sekarang mengecek status akun ke database).
import { describe, expect, it } from 'vitest';
import { query } from '../src/db';
import { api, registerAndLogin } from './helpers';

const course = {
  name: 'Matematika Diskrit',
  examDate: '2026-12-20',
  hoursPerDay: 2,
  materials: [{ title: 'Logika Proposisi' }, { title: 'Himpunan' }],
};

describe('health', () => {
  it('GET /api/health -> up', async () => {
    const res = await api().get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: { status: 'up' } });
  });

  it('route yang tidak ada -> 404 NOT_FOUND', async () => {
    const res = await api().get('/api/tidak-ada');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('schedules', () => {
  it('wajib login', async () => {
    expect((await api().get('/api/schedules')).status).toBe(401);
    const bad = await api().get('/api/schedules').set('Authorization', 'Bearer bukan-token');
    expect(bad.status).toBe(401);
    expect(bad.body.error.code).toBe('TOKEN_INVALID');
  });

  it('membuat, menandai materi selesai, dan mengisolasi data antar user', async () => {
    const a = await registerAndLogin();
    const b = await registerAndLogin();

    const createdRes = await api().post('/api/schedules').set(a.auth).send(course);
    expect(createdRes.status).toBe(201);
    const c = createdRes.body.data;
    expect(c.materials.map((m: { title: string }) => m.title)).toEqual(['Logika Proposisi', 'Himpunan']);

    const done = await api().patch(`/api/schedules/${c.id}/materials/${c.materials[0].id}`).set(a.auth)
      .send({ done: true, completedAt: '2026-12-01' });
    expect(done.status).toBe(200);
    expect(done.body.data.materials[0]).toMatchObject({ done: true, completedAt: '2026-12-01' });

    expect((await api().get('/api/schedules').set(a.auth)).body.data).toHaveLength(1);
    expect((await api().get('/api/schedules').set(b.auth)).body.data).toHaveLength(0);
    expect((await api().get(`/api/schedules/${c.id}`).set(b.auth)).status).toBe(404);
  });

  it('akun yang dinonaktifkan langsung ditolak walau access token masih berlaku', async () => {
    const u = await registerAndLogin();
    await query("update users set status = 'inactive' where id = $1", [u.id]);
    const res = await api().get('/api/schedules').set(u.auth);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_INACTIVE');
  });
});

describe('ujian dari Jadwal Belajar', () => {
  it('membuat mata kuliah ikut membuat ujian di Daftar Ujian, edit menyinkronkan', async () => {
    const u = await registerAndLogin();
    const res = await api().post('/api/schedules').set(u.auth)
      .send({ ...course, exam: { time: '10.30', room: 'B-204', notes: 'Bawa kalkulator' } });
    expect(res.status).toBe(201);
    expect(res.body.data.exam).toMatchObject({ time: '10.30', room: 'B-204', notes: 'Bawa kalkulator' });

    const exams = (await api().get('/api/exams').set(u.auth)).body.data;
    expect(exams).toHaveLength(1);
    expect(exams[0]).toMatchObject({ subject: 'Matematika Diskrit', localDate: '2026-12-20', time: '10.30', room: 'B-204' });

    // ganti nama + tanggal tanpa kirim jam -> jam lama dipertahankan
    const id = res.body.data.id;
    const materials = res.body.data.materials.map((m: { id: string; title: string }) => ({ id: m.id, title: m.title }));
    await api().put(`/api/schedules/${id}`).set(u.auth).send({ ...course, name: 'Statistika', examDate: '2026-12-22', materials });
    const after = (await api().get('/api/exams').set(u.auth)).body.data;
    expect(after).toHaveLength(1);
    expect(after[0]).toMatchObject({ subject: 'Statistika', localDate: '2026-12-22', time: '10.30', room: 'B-204' });

    // ubah tanggal dari Daftar Ujian -> tanggal mata kuliah ikut berubah
    await api().patch(`/api/exams/${after[0].id}`).set(u.auth).send({ examAt: '2026-12-24T09:00:00+07:00' });
    expect((await api().get(`/api/schedules/${id}`).set(u.auth)).body.data.examDate).toBe('2026-12-24');

    // hapus mata kuliah -> ujiannya ikut terhapus
    await api().delete(`/api/schedules/${id}`).set(u.auth);
    expect((await api().get('/api/exams').set(u.auth)).body.data).toHaveLength(0);
  });

  it('format waktu salah -> 422', async () => {
    const u = await registerAndLogin();
    const res = await api().post('/api/schedules').set(u.auth).send({ ...course, exam: { time: '25.00' } });
    expect(res.status).toBe(422);
  });
});
