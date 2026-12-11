import { describe, expect, it } from 'vitest';
import { api, registerAndLogin } from './helpers';

const future = (days: number, hhmm = '08:30') => {
  const d = new Date(Date.now() + days * 86_400_000);
  return `${d.toISOString().slice(0, 10)}T${hhmm}:00+07:00`;
};

describe('exams CRUD', () => {
  it('wajib login', async () => {
    expect((await api().get('/api/exams')).status).toBe(401);
  });

  it('membuat ujian; tanggal & jam lokal mengikuti WIB walau tanggal UTC berbeda', async () => {
    const u = await registerAndLogin();
    const res = await api().post('/api/exams').set(u.auth)
      .send({ subject: 'Kimia Dasar', examAt: '2026-12-18T06:00:00+07:00', room: 'Lab Kimia', notes: 'Bawa jas lab' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      subject: 'Kimia Dasar', localDate: '2026-12-18', time: '06.00', room: 'Lab Kimia', notes: 'Bawa jas lab',
    });
    expect(new Date(res.body.data.examAt).toISOString()).toBe('2026-12-17T23:00:00.000Z');
  });

  it('daftar urut tanggal; /next memberi ujian terdekat yang belum lewat', async () => {
    const u = await registerAndLogin();
    expect((await api().get('/api/exams/next').set(u.auth)).body.data).toBeNull();

    await api().post('/api/exams').set(u.auth).send({ subject: 'Sistem Informasi', examAt: future(30) });
    await api().post('/api/exams').set(u.auth).send({ subject: 'Bahasa Indonesia', examAt: future(-3) }); // sudah lewat
    await api().post('/api/exams').set(u.auth).send({ subject: 'Matematika Diskrit', examAt: future(5) });

    const list = await api().get('/api/exams').set(u.auth);
    expect(list.body.data.map((e: { subject: string }) => e.subject))
      .toEqual(['Bahasa Indonesia', 'Matematika Diskrit', 'Sistem Informasi']);
    expect(list.body.meta.total).toBe(3);

    expect((await api().get('/api/exams/next').set(u.auth)).body.data.subject).toBe('Matematika Diskrit');
  });

  it('PATCH sebagian, mengosongkan ruangan dengan null, lalu DELETE', async () => {
    const u = await registerAndLogin();
    const e = (await api().post('/api/exams').set(u.auth)
      .send({ subject: 'Fisika', examAt: '2026-12-20T10:00:00+07:00', room: 'A-101', notes: 'Kalkulator' })).body.data;

    const p1 = await api().patch(`/api/exams/${e.id}`).set(u.auth).send({ examAt: '2026-12-20T13:15:00+07:00' });
    expect(p1.body.data).toMatchObject({ subject: 'Fisika', time: '13.15', room: 'A-101', notes: 'Kalkulator' });

    const p2 = await api().patch(`/api/exams/${e.id}`).set(u.auth).send({ room: null, notes: '' });
    expect(p2.body.data).toMatchObject({ room: null, notes: null, time: '13.15' });

    expect((await api().get(`/api/exams/${e.id}`).set(u.auth)).body.data.subject).toBe('Fisika');
    expect((await api().delete(`/api/exams/${e.id}`).set(u.auth)).status).toBe(200);
    expect((await api().delete(`/api/exams/${e.id}`).set(u.auth)).status).toBe(404);
  });

  it('memvalidasi input dan mengisolasi data antar user', async () => {
    const a = await registerAndLogin();
    const b = await registerAndLogin();
    expect((await api().post('/api/exams').set(a.auth).send({ subject: '', examAt: future(1) })).status).toBe(422);
    expect((await api().post('/api/exams').set(a.auth).send({ subject: 'X', examAt: '10/12/2026' })).status).toBe(422);
    expect((await api().post('/api/exams').set(a.auth).send({ subject: 'X', examAt: '2026-12-10T08:00:00' })).status).toBe(422); // tanpa offset

    const e = (await api().post('/api/exams').set(a.auth).send({ subject: 'Rahasia', examAt: future(2) })).body.data;
    expect((await api().get(`/api/exams/${e.id}`).set(b.auth)).status).toBe(404);
    expect((await api().patch(`/api/exams/${e.id}`).set(b.auth).send({ subject: 'Diubah' })).status).toBe(404);
    expect((await api().delete(`/api/exams/${e.id}`).set(b.auth)).status).toBe(404);
    expect((await api().get('/api/exams').set(b.auth)).body.data).toHaveLength(0);
  });
});
