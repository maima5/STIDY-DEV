// Hitung Mundur Ujian: CRUD jadwal ujian milik user.
// Bentuk response mengikuti tipe `Exam` di frontend (types/countdown.ts):
//   examAt    = waktu ujian (ISO, UTC)
//   localDate = tanggal ujian di zona APP_TIMEZONE ("YYYY-MM-DD")
//   time      = jam mulai di zona APP_TIMEZONE ("HH.MM")
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env';
import { query } from '../../db';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AppError } from '../../utils/errors';
import { ok, created } from '../../utils/response';
import { uuidParam } from '../../utils/schemas';

const router = Router();
router.use(requireAuth);

const optionalText = (max: number) =>
  z.string().trim().max(max).nullable().optional().transform((v) => (v ? v : v === undefined ? undefined : null));

const createSchema = z.object({
  subject: z.string().trim().min(1, 'Nama mata pelajaran wajib diisi').max(100),
  examAt: z.iso.datetime({ offset: true, message: 'Format waktu ujian harus ISO 8601, mis. 2026-12-10T08:30:00+07:00' }),
  room: optionalText(100),
  notes: optionalText(1000),
});
const updateSchema = createSchema.partial().refine((v) => Object.keys(v).length > 0, 'Minimal satu field');

// $TZ selalu parameter terakhir di setiap query
const select = (tz: string) => `id, subject, exam_at as "examAt",
  to_char(exam_at at time zone ${tz}, 'YYYY-MM-DD') as "localDate",
  to_char(exam_at at time zone ${tz}, 'HH24.MI') as time,
  room, notes, created_at as "createdAt"`;

const notFound = () => new AppError(404, 'EXAM_NOT_FOUND', 'Ujian tidak ditemukan');

router.get('/', async (req, res) => {
  const r = await query(`select ${select('$2')} from exams where user_id = $1 order by exam_at asc`,
    [req.user!.id, env.APP_TIMEZONE]);
  ok(res, r.rows, undefined, { total: r.rowCount });
});

/** Ujian terdekat yang belum lewat (data null bila tidak ada). */
router.get('/next', async (req, res) => {
  const r = await query(
    `select ${select('$2')} from exams where user_id = $1 and exam_at > now() order by exam_at asc limit 1`,
    [req.user!.id, env.APP_TIMEZONE]);
  ok(res, r.rows[0] ?? null);
});

router.get('/:id', async (req, res) => {
  const r = await query(`select ${select('$3')} from exams where id = $1 and user_id = $2`,
    [uuidParam(req.params.id), req.user!.id, env.APP_TIMEZONE]);
  if (!r.rowCount) throw notFound();
  ok(res, r.rows[0]);
});

router.post('/', validate(createSchema), async (req, res) => {
  const { subject, examAt, room, notes } = req.body as z.infer<typeof createSchema>;
  const r = await query(
    `insert into exams (user_id, subject, exam_at, room, notes) values ($1, $2, $3, $4, $5)
     returning ${select('$6')}`,
    [req.user!.id, subject, examAt, room ?? null, notes ?? null, env.APP_TIMEZONE]);
  created(res, r.rows[0], 'Ujian ditambahkan');
});

// room/notes: kirim null atau "" untuk mengosongkan; field yang tidak dikirim tidak berubah
router.patch('/:id', validate(updateSchema), async (req, res) => {
  const b = req.body as z.infer<typeof updateSchema>;
  const r = await query(
    `update exams set
       subject = coalesce($3, subject),
       exam_at = coalesce($4::timestamptz, exam_at),
       room = case when $5::boolean then $6 else room end,
       notes = case when $7::boolean then $8 else notes end
     where id = $1 and user_id = $2
     returning ${select('$9')}`,
    [uuidParam(req.params.id), req.user!.id, b.subject ?? null, b.examAt ?? null,
      b.room !== undefined, b.room ?? null, b.notes !== undefined, b.notes ?? null, env.APP_TIMEZONE]);
  if (!r.rowCount) throw notFound();
  // ujian dari Jadwal Belajar: tanggal mata kuliahnya ikut diperbarui
  if (b.examAt) {
    await query(
      `update courses c set exam_date = (e.exam_at at time zone $2)::date
       from exams e where e.id = $1 and e.course_id = c.id`,
      [uuidParam(req.params.id), env.APP_TIMEZONE]);
  }
  ok(res, r.rows[0], 'Ujian diperbarui');
});

router.delete('/:id', async (req, res) => {
  const r = await query('delete from exams where id = $1 and user_id = $2', [uuidParam(req.params.id), req.user!.id]);
  if (!r.rowCount) throw notFound();
  ok(res, null, 'Ujian dihapus');
});

export default router;
