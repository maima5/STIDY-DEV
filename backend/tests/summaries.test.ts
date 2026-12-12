import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env';
import { query } from '../src/db';
import * as summarizer from '../src/modules/summaries/summarizer';
import { builtinSummarize, compressionPercent, countWords } from '../src/modules/summaries/summarizer';
import { api, makeDocx, makePdf, registerAndLogin, SAMPLE_TEXT, TestUser } from './helpers';

const geminiReply = (text: string, status = 200) =>
  new Response(JSON.stringify(status === 200 ? { candidates: [{ content: { parts: [{ text }] } }] } : { error: { message: 'quota' } }),
    { status, headers: { 'Content-Type': 'application/json' } });

const MODEL_DRAFT = {
  title: 'Fotosintesis pada Tumbuhan',
  paragraph: 'Fotosintesis mengubah energi cahaya menjadi energi kimia di kloroplas. Prosesnya terdiri dari reaksi terang dan siklus Calvin.',
  keyPoints: [
    { keyword: 'Kloroplas', description: 'Tempat fotosintesis berlangsung' },
    { keyword: 'Reaksi terang', description: 'Menghasilkan ATP, NADPH, dan oksigen.' },
    { keyword: 'Siklus Calvin', description: 'Mengikat karbon dioksida menjadi glukosa.' },
  ],
  tags: ['Fotosintesis', 'Kloroplas', 'Siklus Calvin'],
  insight: 'Pahami hubungan reaksi terang dengan siklus Calvin.',
};

const original = { key: env.GEMINI_API_KEY, limit: env.AI_FREE_DAILY_LIMIT };
beforeEach(() => { env.AI_FREE_DAILY_LIMIT = 100; }); // tes di luar blok kuota membuat banyak ringkasan per user
afterEach(() => {
  env.GEMINI_API_KEY = original.key;
  env.AI_FREE_DAILY_LIMIT = original.limit;
  vi.restoreAllMocks();
});

const summarizeText = (u: TestUser, text = SAMPLE_TEXT) => api().post('/api/summaries').set(u.auth).send({ mode: 'text', text });

describe('peringkas bawaan (tanpa API key)', () => {
  it('memilih kalimat penting, kata kunci, dan judul', () => {
    const d = builtinSummarize(SAMPLE_TEXT);
    expect(d.keyPoints).toHaveLength(3);
    expect(d.keyPoints.every((k) => k.description.endsWith('.'))).toBe(true);
    expect(d.tags[0]).toBe('Fotosintesis');
    expect(d.title).toBe('Fotosintesis adalah proses tumbuhan hijau mengubah');
    expect(d.insight).toContain('Fotosintesis');
    expect(builtinSummarize(SAMPLE_TEXT, 'Bab 3 Biologi').title).toBe('Bab 3 Biologi');
  });

  it('menangani teks satu kalimat', () => {
    const d = builtinSummarize('Hukum Newton menjelaskan hubungan gaya dan gerak benda');
    expect(d.keyPoints).toHaveLength(1);
    expect(d.paragraph).toBe('Hukum Newton menjelaskan hubungan gaya dan gerak benda.');
    expect(d.tags.length).toBeGreaterThanOrEqual(2);
  });

  it('countWords & compressionPercent sama dengan frontend', () => {
    expect(countWords('  satu  dua\ntiga ')).toBe(3);
    expect(countWords('')).toBe(0);
    expect(compressionPercent(100, 30)).toBe(70);
    expect(compressionPercent(100, 99)).toBe(10); // batas bawah
    expect(compressionPercent(1000, 1)).toBe(95); // batas atas
    expect(compressionPercent(0, 5)).toBe(0);
  });
});

describe('POST /api/summaries (teks)', () => {
  it('membuat ringkasan yang belum masuk riwayat sampai disimpan', async () => {
    const u = await registerAndLogin();
    const res = await summarizeText(u);
    expect(res.status).toBe(201);
    const item = res.body.data;
    expect(item).toMatchObject({
      sourceType: 'text', sourceLabel: 'Teks Materi', provider: 'builtin', saved: false,
      originalWordCount: countWords(SAMPLE_TEXT),
    });
    expect(item.keyPoints).toHaveLength(3);
    expect(item.summaryPoints[0]).toBe(`${item.keyPoints[0].keyword}: ${item.keyPoints[0].description}`);
    expect(item.compressionPercent).toBe(compressionPercent(item.originalWordCount, item.summaryWordCount));
    expect(Date.parse(item.createdAt)).not.toBeNaN();

    expect((await api().get('/api/summaries').set(u.auth)).body.data).toHaveLength(0);
    const saved = await api().patch(`/api/summaries/${item.id}`).set(u.auth).send({ saved: true });
    expect(saved.body.data.saved).toBe(true);
    const history = await api().get('/api/summaries').set(u.auth);
    expect(history.body.data.map((s: { id: string }) => s.id)).toEqual([item.id]);

    expect((await api().get(`/api/summaries/${item.id}`).set(u.auth)).body.data.title).toBe(item.title);
    expect((await api().delete(`/api/summaries/${item.id}`).set(u.auth)).status).toBe(200);
    expect((await api().get(`/api/summaries/${item.id}`).set(u.auth)).status).toBe(404);
  });

  it('menolak teks kosong, tanpa huruf/angka, atau terlalu pendek', async () => {
    const u = await registerAndLogin();
    expect((await summarizeText(u, '   ')).body.error.code).toBe('TEXT_REQUIRED');
    expect((await summarizeText(u, '!!! ??? ...')).body.error.code).toBe('INVALID_TEXT');
    expect((await summarizeText(u, 'Terlalu pendek sekali')).body.error.code).toBe('TEXT_TOO_SHORT');
    expect((await summarizeText(u, 'a '.repeat(30_000))).status).toBe(422); // > 50.000 karakter
  });

  it('wajib login dan data terisolasi antar user', async () => {
    expect((await api().post('/api/summaries').send({ text: SAMPLE_TEXT })).status).toBe(401);
    const a = await registerAndLogin();
    const b = await registerAndLogin();
    const item = (await summarizeText(a)).body.data;
    expect((await api().get(`/api/summaries/${item.id}`).set(b.auth)).status).toBe(404);
    expect((await api().patch(`/api/summaries/${item.id}`).set(b.auth).send({ saved: true })).status).toBe(404);
    expect((await api().delete(`/api/summaries/${item.id}`).set(b.auth)).status).toBe(404);
  });
});

describe('POST /api/summaries (dokumen)', () => {
  it('TXT: judul dari nama file', async () => {
    const u = await registerAndLogin();
    const res = await api().post('/api/summaries').set(u.auth).field('mode', 'file')
      .attach('file', Buffer.from(`﻿${SAMPLE_TEXT}`), { filename: 'bab_3-fotosintesis.txt', contentType: 'text/plain' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ sourceType: 'file', sourceLabel: 'bab_3-fotosintesis.txt', title: 'Bab 3 fotosintesis' });
    expect(res.body.data.originalWordCount).toBe(countWords(SAMPLE_TEXT));
  });

  it('PDF dan DOCX dibaca teksnya', async () => {
    const u = await registerAndLogin();
    const pdf = await api().post('/api/summaries').set(u.auth)
      .attach('file', makePdf('Mitokondria adalah organel penghasil energi sel melalui respirasi seluler.'), { filename: 'sel.pdf' });
    expect(pdf.status, JSON.stringify(pdf.body)).toBe(201);
    expect(pdf.body.data.keyPoints[0].description).toContain('Mitokondria');

    const docx = await api().post('/api/summaries').set(u.auth)
      .attach('file', makeDocx(SAMPLE_TEXT.split('\n')), { filename: 'Fotosintesis.docx' });
    expect(docx.status, JSON.stringify(docx.body)).toBe(201);
    expect(docx.body.data).toMatchObject({ title: 'Fotosintesis', originalWordCount: countWords(SAMPLE_TEXT) });
  });

  it('menolak format tidak didukung, file rusak, file kosong, dan tanpa file', async () => {
    const u = await registerAndLogin();
    const doc = await api().post('/api/summaries').set(u.auth).attach('file', Buffer.from('x'), { filename: 'lama.doc' });
    expect(doc.status).toBe(415);
    expect(doc.body.error.message).toContain('.doc');
    expect((await api().post('/api/summaries').set(u.auth).attach('file', Buffer.from('x'), { filename: 'virus.exe' })).status).toBe(415);
    expect((await api().post('/api/summaries').set(u.auth).attach('file', Buffer.from('rusak'), { filename: 'rusak.pdf' })).body.error.code)
      .toBe('UNREADABLE_FILE');
    expect((await api().post('/api/summaries').set(u.auth).attach('file', Buffer.from('  '), { filename: 'kosong.txt' })).body.error.code)
      .toBe('NO_TEXT_FOUND');
    expect((await api().post('/api/summaries').set(u.auth).field('mode', 'file')).body.error.code).toBe('FILE_REQUIRED');
  });

  it('file lebih dari 10 MB -> 413', async () => {
    const u = await registerAndLogin();
    const res = await api().post('/api/summaries').set(u.auth)
      .attach('file', Buffer.alloc(10 * 1024 * 1024 + 1, 'a'), { filename: 'besar.txt' });
    expect(res.status).toBe(413);
  });
});

describe('kuota harian (gratis 1x, reset 00.00 WIB)', () => {
  beforeEach(() => { env.AI_FREE_DAILY_LIMIT = original.limit; });

  it('default 1 ringkasan per hari', () => {
    expect(original.limit).toBe(1);
  });

  it('ringkasan kedua di hari yang sama ditolak dengan ajakan upgrade', async () => {
    const u = await registerAndLogin();
    expect((await api().get('/api/summaries/quota').set(u.auth)).body.data)
      .toMatchObject({ premium: false, used: 0, limit: 1, remaining: 1 });
    expect((await summarizeText(u)).status).toBe(201);

    const blocked = await summarizeText(u);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('AI_QUOTA_EXCEEDED');
    expect(blocked.body.error.message).toContain('Upgrade ke S-Tidy Premium');
    expect(blocked.body.error.message).toContain('00.00 WIB');
    expect(blocked.body.error.details).toMatchObject({ limit: 1, used: 1, resetAt: expect.any(String) });
    expect((await api().get('/api/summaries/quota').set(u.auth)).body.data).toMatchObject({ used: 1, remaining: 0 });

    // dokumen juga ditolak sebelum dibaca
    const file = await api().post('/api/summaries').set(u.auth).attach('file', Buffer.from(SAMPLE_TEXT), { filename: 'a.txt' });
    expect(file.status).toBe(429);
  });

  it('resetAt = pukul 00.00 WIB berikutnya', async () => {
    const u = await registerAndLogin();
    const resetAt = new Date((await api().get('/api/summaries/quota').set(u.auth)).body.data.resetAt);
    expect(resetAt.getUTCHours()).toBe(17); // 00.00 WIB = 17.00 UTC hari sebelumnya
    expect(resetAt.getUTCMinutes()).toBe(0);
    expect(resetAt.getTime()).toBeGreaterThan(Date.now());
    expect(resetAt.getTime() - Date.now()).toBeLessThanOrEqual(24 * 3_600_000);
  });

  it('pemakaian kemarin tidak terbawa ke hari ini', async () => {
    const u = await registerAndLogin();
    await query(
      `insert into ai_daily_usage (user_id, usage_date, used)
       values ($1, (now() at time zone 'Asia/Jakarta')::date - 1, 1)`, [u.id]);
    expect((await api().get('/api/summaries/quota').set(u.auth)).body.data).toMatchObject({ used: 0, remaining: 1 });
    expect((await summarizeText(u)).status).toBe(201);
  });

  it('menghapus ringkasan tidak mengembalikan kuota', async () => {
    const u = await registerAndLogin();
    const item = (await summarizeText(u)).body.data;
    expect((await api().delete(`/api/summaries/${item.id}`).set(u.auth)).status).toBe(200);
    expect((await summarizeText(u)).status).toBe(429);
  });

  it('input yang ditolak tidak memakai kuota', async () => {
    const u = await registerAndLogin();
    expect((await summarizeText(u, 'Terlalu pendek')).status).toBe(422);
    expect((await api().post('/api/summaries').set(u.auth).attach('file', Buffer.from('x'), { filename: 'lama.doc' })).status).toBe(415);
    expect((await api().post('/api/summaries').set(u.auth).attach('file', Buffer.from('rusak'), { filename: 'rusak.pdf' })).status).toBe(422);
    expect((await summarizeText(u)).status).toBe(201);
  });

  it('dua permintaan bersamaan: hanya satu yang lolos', async () => {
    const u = await registerAndLogin();
    const results = await Promise.all([summarizeText(u), summarizeText(u)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 429]);
    expect((await query('select count(*)::int n from ai_summaries where user_id = $1', [u.id])).rows[0].n).toBe(1);
  });

  it('kuota dikembalikan bila ringkasan gagal dibuat', async () => {
    const u = await registerAndLogin();
    vi.spyOn(summarizer, 'summarize').mockRejectedValueOnce(new Error('mesin ringkasan error'));
    expect((await summarizeText(u)).status).toBe(500);
    expect((await api().get('/api/summaries/quota').set(u.auth)).body.data).toMatchObject({ used: 0, remaining: 1 });
    expect((await summarizeText(u)).status).toBe(201);
  });

  it('karakter NUL dari dokumen tidak membuat server error', async () => {
    const u = await registerAndLogin();
    const res = await summarizeText(u, `${SAMPLE_TEXT}\u0000`);
    expect(res.status).toBe(201);
  });

  it('akun premium tidak dibatasi', async () => {
    const u = await registerAndLogin();
    await query(
      `with p as (insert into subscription_plans (code, name, price, duration_days) values ('premium_test_' || $1::text, 'Premium', 49000, 30) returning id),
            t as (insert into transactions (order_id, user_id, plan_id, amount, status, paid_at)
                  select 'ORDER-' || $1::text, $1::uuid, p.id, 49000, 'paid', now() from p returning id, plan_id)
       insert into subscriptions (user_id, plan_id, transaction_id, start_at, end_at)
       select $1::uuid, t.plan_id, t.id, now(), now() + interval '30 days' from t`, [u.id]);
    expect((await summarizeText(u)).status).toBe(201);
    expect((await summarizeText(u)).status).toBe(201);
    expect((await api().get('/api/summaries/quota').set(u.auth)).body.data)
      .toMatchObject({ premium: true, used: 2, limit: null, remaining: null });
  });
});

describe('Gemini', () => {
  beforeEach(() => { env.GEMINI_API_KEY = 'test-key'; });

  it('memakai hasil Gemini bila API key ada', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(geminiReply(JSON.stringify(MODEL_DRAFT)));
    const u = await registerAndLogin();
    const res = await summarizeText(u);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      provider: 'gemini', title: MODEL_DRAFT.title, summaryParagraph: MODEL_DRAFT.paragraph, tags: MODEL_DRAFT.tags,
    });
    expect(res.body.data.keyPoints[0].description).toBe('Tempat fotosintesis berlangsung.'); // titik ditambahkan

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent`);
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('test-key');
    const body = JSON.parse(init.body as string);
    expect(body.contents[0].parts[0].text).toContain('Fotosintesis adalah proses');
    expect(body.generationConfig).toEqual({ responseMimeType: 'application/json', maxOutputTokens: 8192 });
  });

  it('menerima JSON yang dibungkus ```json', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(geminiReply(`Berikut hasilnya:\n\`\`\`json\n${JSON.stringify(MODEL_DRAFT)}\n\`\`\``));
    const u = await registerAndLogin();
    expect((await summarizeText(u)).body.data.provider).toBe('gemini');
  });

  it('jatuh ke peringkas bawaan bila Gemini error atau balasannya tidak valid', async () => {
    const u = await registerAndLogin();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(geminiReply('', 429));
    expect((await summarizeText(u)).body.data.provider).toBe('builtin');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(geminiReply('bukan json'));
    expect((await summarizeText(u)).body.data.provider).toBe('builtin');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(geminiReply(JSON.stringify({ ...MODEL_DRAFT, keyPoints: [] })));
    expect((await summarizeText(u)).body.data.provider).toBe('builtin');

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('fetch failed'));
    expect((await summarizeText(u)).body.data.provider).toBe('builtin');
  });
});
