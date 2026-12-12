// Ringkasan AI.
// POST /            buat ringkasan dari teks (JSON) atau dokumen (multipart, field "file")
//                   -> belum masuk riwayat (saved=false) sampai user menekan "Simpan"
// PATCH /:id        { saved: true|false } simpan ke / keluarkan dari riwayat
// GET /             riwayat (yang disimpan), GET /:id, DELETE /:id, GET /quota
// Akun non-premium dibatasi AI_FREE_DAILY_LIMIT ringkasan per hari (default 1x, reset 00.00 zona APP_TIMEZONE);
// lebih dari itu wajib upgrade ke S-Tidy Plus. Menghapus ringkasan tidak mengembalikan kuota.
import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { z } from 'zod';
import { env } from '../../config/env';
import { query } from '../../db';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AppError } from '../../utils/errors';
import { created, ok } from '../../utils/response';
import { uuidParam } from '../../utils/schemas';
import { extractText, fixFileName, SUMMARY_FILE_MAX_BYTES } from './extract-text';
import { compressionPercent, countWords, MAX_MODEL_CHARS, summarize, type SummaryDraft } from './summarizer';

const router = Router();
router.use(requireAuth); // sebelum multer: request tanpa login ditolak sebelum file dibaca

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: SUMMARY_FILE_MAX_BYTES, files: 1 } });

const MIN_WORDS = 5;
/** Postgres tidak bisa menyimpan karakter NUL (\u0000) di text/jsonb; PDF kadang menghasilkannya. */
const stripNul = (v: string) => v.replace(/\u0000/g, '');
const MAX_TEXT_CHARS = 50_000;

const createSchema = z.object({
  mode: z.enum(['text', 'file']).optional(),
  text: z.string().max(MAX_TEXT_CHARS, `Teks maksimal ${MAX_TEXT_CHARS.toLocaleString('id-ID')} karakter`).optional(),
});
const updateSchema = z.object({ saved: z.boolean() });

const COLUMNS = `id, title, source_type, source_label, result, original_word_count, summary_word_count,
  provider, saved, created_at`;

interface Row {
  id: string; title: string; source_type: 'text' | 'file'; source_label: string;
  result: SummaryDraft; original_word_count: number; summary_word_count: number;
  provider: string; saved: boolean; created_at: Date;
}

/** Bentuk `AiSummaryItem` frontend (createdAt ISO; label "Hari ini, 09.42" dibuat di client). */
const toItem = (r: Row) => ({
  id: r.id,
  title: r.title,
  sourceType: r.source_type,
  sourceLabel: r.source_label,
  summaryParagraph: r.result.paragraph,
  keyPoints: r.result.keyPoints,
  summaryPoints: r.result.keyPoints.map((k) => (k.keyword ? `${k.keyword}: ${k.description}` : k.description)),
  tags: r.result.tags,
  insight: r.result.insight,
  originalWordCount: r.original_word_count,
  summaryWordCount: r.summary_word_count,
  compressionPercent: compressionPercent(r.original_word_count, r.summary_word_count),
  provider: r.provider,
  saved: r.saved,
  createdAt: r.created_at,
});

// ---------- kuota harian (reset 00.00 di zona APP_TIMEZONE) ----------
const TZ_LABEL: Record<string, string> = { 'Asia/Jakarta': 'WIB', 'Asia/Makassar': 'WITA', 'Asia/Jayapura': 'WIT' };
const resetLabel = () => `00.00${TZ_LABEL[env.APP_TIMEZONE] ? ` ${TZ_LABEL[env.APP_TIMEZONE]}` : ''}`;

async function getQuota(userId: string) {
  const r = await query<{ used: number; premium: boolean; reset_at: Date }>(
    `select
       coalesce((select used from ai_daily_usage
                 where user_id = $1 and usage_date = (now() at time zone $2)::date), 0) as used,
       is_premium($1) as premium,
       (date_trunc('day', now() at time zone $2) + interval '1 day') at time zone $2 as reset_at`,
    [userId, env.APP_TIMEZONE]);
  const { used, premium, reset_at } = r.rows[0];
  const limit = env.AI_FREE_DAILY_LIMIT;
  return {
    premium, used, resetAt: reset_at,
    limit: premium ? null : limit,
    remaining: premium ? null : Math.max(0, limit - used),
  };
}

/**
 * Klaim satu slot kuota hari ini secara atomik. Mengembalikan tanggal slot (untuk dikembalikan bila gagal),
 * atau melempar 429 bila kuota gratis habis. Akun premium tetap dicatat tetapi tidak dibatasi.
 */
async function claimQuota(userId: string): Promise<string> {
  const limit = env.AI_FREE_DAILY_LIMIT;
  const r = await query<{ usage_date: string }>(
    `with p as (select is_premium($1) as premium)
     insert into ai_daily_usage as u (user_id, usage_date, used)
     select $1, (now() at time zone $2)::date, 1 from p where p.premium or $3::int > 0
     on conflict (user_id, usage_date) do update set used = u.used + 1
       where (select premium from p) or u.used < $3::int
     returning usage_date::text`,
    [userId, env.APP_TIMEZONE, limit]);
  if (r.rowCount) return r.rows[0].usage_date;
  throw quotaExceeded(await getQuota(userId));
}

const quotaExceeded = (q: Awaited<ReturnType<typeof getQuota>>) => new AppError(429, 'AI_QUOTA_EXCEEDED',
  `Kuota ringkasan AI gratis hari ini (${env.AI_FREE_DAILY_LIMIT}x) sudah terpakai. Upgrade ke S-Tidy Premium untuk meringkas lagi, `
  + `atau tunggu kuota direset pukul ${resetLabel()}.`,
  { limit: env.AI_FREE_DAILY_LIMIT, used: q.used, resetAt: q.resetAt });

const releaseQuota = (userId: string, usageDate: string) => query(
  'update ai_daily_usage set used = used - 1 where user_id = $1 and usage_date = $2 and used > 0', [userId, usageDate]);

router.get('/', async (req, res) => {
  const r = await query<Row>(
    `select ${COLUMNS} from ai_summaries where user_id = $1 and saved order by created_at desc limit 100`,
    [req.user!.id]);
  ok(res, r.rows.map(toItem), undefined, { total: r.rowCount });
});

router.get('/quota', async (req, res) => {
  ok(res, await getQuota(req.user!.id));
});

router.post('/', upload.single('file'), validate(createSchema), async (req, res) => {
  const userId = req.user!.id;
  const body = req.body as z.infer<typeof createSchema>;
  const mode = body.mode ?? (req.file ? 'file' : 'text');

  // cek cepat sebelum membaca dokumen; klaim atomik tetap dilakukan setelah input valid
  const quota = await getQuota(userId);
  if (quota.remaining === 0) throw quotaExceeded(quota);

  let text: string;
  let sourceLabel: string;
  let titleHint: string | undefined;
  if (mode === 'file') {
    if (!req.file) throw new AppError(400, 'FILE_REQUIRED', 'Pilih atau unggah file materi terlebih dahulu.');
    const name = fixFileName(req.file.originalname);
    text = stripNul(await extractText({ originalname: name, buffer: req.file.buffer })).trim();
    sourceLabel = name.slice(0, 255);
    titleHint = path.parse(name).name.replace(/[_-]+/g, ' ').trim();
    if (countWords(text) < MIN_WORDS) {
      throw new AppError(422, 'NO_TEXT_FOUND', 'Tidak ada teks yang dapat dibaca dari dokumen ini (dokumen hasil scan belum didukung).');
    }
  } else {
    text = stripNul(body.text ?? '').trim();
    sourceLabel = 'Teks Materi';
    if (!text) throw new AppError(422, 'TEXT_REQUIRED', 'Masukkan materi yang ingin diringkas terlebih dahulu.');
    if (!/[\p{L}\p{N}]/u.test(text)) throw new AppError(422, 'INVALID_TEXT', 'Materi tidak sesuai. Masukkan teks materi yang valid.');
    if (countWords(text) < MIN_WORDS) {
      throw new AppError(422, 'TEXT_TOO_SHORT', `Materi terlalu pendek untuk diringkas (minimal ${MIN_WORDS} kata).`);
    }
  }

  // input valid -> klaim slot kuota; input yang ditolak di atas tidak memakai kuota
  const usageDate = await claimQuota(userId);
  try {
    const { draft, provider } = await summarize(text, { sourceLabel, titleHint });
    const r = await query<Row>(
      `insert into ai_summaries (user_id, title, source_content, summary_content, source_type, source_label, result,
         original_word_count, summary_word_count, provider)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       returning ${COLUMNS}`,
      [userId, draft.title, text.slice(0, MAX_MODEL_CHARS), draft.paragraph, mode, sourceLabel, JSON.stringify(draft),
        countWords(text), countWords(draft.paragraph), provider]);
    created(res, toItem(r.rows[0]), 'Ringkasan berhasil dibuat');
  } catch (err) {
    await releaseQuota(userId, usageDate); // gagal membuat ringkasan -> kuota dikembalikan
    throw err;
  }
});

router.get('/:id', async (req, res) => {
  const r = await query<Row>(`select ${COLUMNS} from ai_summaries where id = $1 and user_id = $2`,
    [uuidParam(req.params.id), req.user!.id]);
  if (!r.rowCount) throw new AppError(404, 'SUMMARY_NOT_FOUND', 'Ringkasan tidak ditemukan');
  ok(res, toItem(r.rows[0]));
});

router.patch('/:id', validate(updateSchema), async (req, res) => {
  const r = await query<Row>(
    `update ai_summaries set saved = $3 where id = $1 and user_id = $2 returning ${COLUMNS}`,
    [uuidParam(req.params.id), req.user!.id, req.body.saved]);
  if (!r.rowCount) throw new AppError(404, 'SUMMARY_NOT_FOUND', 'Ringkasan tidak ditemukan');
  ok(res, toItem(r.rows[0]), req.body.saved ? 'Ringkasan disimpan ke riwayat' : 'Ringkasan dikeluarkan dari riwayat');
});

router.delete('/:id', async (req, res) => {
  const r = await query('delete from ai_summaries where id = $1 and user_id = $2', [uuidParam(req.params.id), req.user!.id]);
  if (!r.rowCount) throw new AppError(404, 'SUMMARY_NOT_FOUND', 'Ringkasan tidak ditemukan');
  ok(res, null, 'Ringkasan dihapus');
});

export default router;
