import { describe, expect, it } from 'vitest';
import { query } from '../src/db';
import { api, registerAndLogin } from './helpers';

describe('FAQ & kontak (publik)', () => {
  it('GET /api/help/faqs mengembalikan FAQ bernomor tanpa login', async () => {
    const res = await api().get('/api/help/faqs');
    expect(res.status).toBe(200);
    expect(res.body.data.map((f: { number: string }) => f.number)).toEqual(['01', '02', '03']);
    expect(res.body.data[0]).toEqual({
      id: expect.any(String), number: '01',
      question: 'Bagaimana cara mengatur jadwal belajar?', answer: expect.stringContaining('menu Jadwal'),
    });
  });

  it('pencarian menyaring pertanyaan & jawaban tanpa mengubah nomor', async () => {
    const res = await api().get('/api/help/faqs').query({ q: 'NOTIFIKASI' });
    expect(res.body.data.map((f: { number: string }) => f.number)).toEqual(['02']);
    expect((await api().get('/api/help/faqs').query({ q: 'disinkronkan' })).body.data[0].number).toBe('03');
    expect((await api().get('/api/help/faqs').query({ q: 'tidak ada yang cocok' })).body.data).toEqual([]);
  });

  it('FAQ yang tidak dipublikasikan disembunyikan', async () => {
    await query("insert into faqs (position, question, answer, is_published) values (9, 'Draf?', 'Belum.', false)");
    expect((await api().get('/api/help/faqs')).body.data).toHaveLength(3);
  });

  it('GET /api/help/support', async () => {
    const res = await api().get('/api/help/support');
    expect(res.body.data).toEqual({
      email: 'support@stidy.id', hours: 'Senin–Jumat, 08.00–17.00 WIB', responseEstimate: 'Tim kami biasanya merespons dalam 1×24 jam.',
    });
  });
});

describe('POST /api/help/reports', () => {
  it('wajib login dan memvalidasi isi laporan', async () => {
    expect((await api().post('/api/help/reports').send({ category: 'Notifikasi', description: 'Tidak muncul' })).status).toBe(401);
    const u = await registerAndLogin();
    expect((await api().post('/api/help/reports').set(u.auth).send({ category: 'Notifikasi', description: 'abc' })).status).toBe(422);
    expect((await api().post('/api/help/reports').set(u.auth).send({ category: '', description: 'Notifikasi tidak muncul' })).status).toBe(422);
    expect((await api().post('/api/help/reports').set(u.auth).send({ category: 'X', description: 'a'.repeat(2001) })).status).toBe(422);
  });

  it('menyimpan laporan dan membuat notifikasi admin "report"', async () => {
    const u = await registerAndLogin({ name: 'Dewi Anggraini' });
    const res = await api().post('/api/help/reports').set(u.auth)
      .send({ category: 'Notifikasi', description: 'Pengingat jadwal tidak muncul di HP saya sejak kemarin.' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ category: 'Notifikasi', status: 'open' });

    const n = await query("select title, description from admin_notifications where kind = 'report' and target_user_id = $1", [u.id]);
    expect(n.rows).toEqual([{ title: 'Laporan kendala: Notifikasi', description: expect.stringMatching(/^Dewi Anggraini: Pengingat/) }]);
  });
});
