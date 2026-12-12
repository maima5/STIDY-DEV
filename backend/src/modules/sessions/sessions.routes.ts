// Sesi belajar / fokus (pomodoro). Dicatat dari timer Mode Fokus di frontend,
// dan menjadi sumber statistik profil (jam fokus, sesi selesai, hari aktif) serta statistik admin.
import { Router } from 'express';
import { z } from 'zod';
import { query } from '../../db';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AppError } from '../../utils/errors';
import { ok, created } from '../../utils/response';
import { idRule, uuidParam } from '../../utils/schemas';
import { getUserStudyStats, getWeeklyRecap } from './sessions.service';

const router = Router();
router.use(requireAuth);

const status = z.enum(['planned', 'in_progress', 'completed', 'skipped']);
const datetime = z.iso.datetime({ offset: true, message: 'Format waktu harus ISO 8601' });
const minutes = z.coerce.number().int().min(0).max(1440);

const createSchema = z.object({
  status: status.default('completed'),
  focusMinutes: minutes.default(0),
  startedAt: datetime.optional(),
  endedAt: datetime.optional(),
  courseId: idRule.optional(),
  materialId: idRule.optional(),
}).refine((v) => !v.startedAt || !v.endedAt || Date.parse(v.endedAt) >= Date.parse(v.startedAt), {
  message: 'endedAt harus setelah startedAt', path: ['endedAt'],
});

const updateSchema = z.object({
  status: status.optional(),
  focusMinutes: minutes.optional(),
}).refine((v) => Object.keys(v).length > 0, 'Minimal satu field');

const SELECT = `id, status, focus_minutes as "focusMinutes", started_at as "startedAt",
  completed_at as "completedAt", course_id as "courseId", material_id as "materialId", created_at as "createdAt"`;

router.get('/', async (req, res) => {
  const limit = z.coerce.number().int().min(1).max(100).default(20).parse(req.query.limit ?? undefined);
  const r = await query(
    `select ${SELECT} from study_sessions where user_id = $1
     order by coalesce(started_at, created_at) desc limit $2`, [req.user!.id, limit]);
  ok(res, r.rows, undefined, { total: r.rowCount });
});

router.get('/stats', async (req, res) => {
  ok(res, await getUserStudyStats(req.user!.id));
});

// rekap minggu berjalan (Beranda)
router.get('/weekly', async (req, res) => {
  ok(res, await getWeeklyRecap(req.user!.id));
});

router.post('/', validate(createSchema), async (req, res) => {
  const userId = req.user!.id;
  const b = req.body as z.infer<typeof createSchema>;

  // course/materi opsional, tapi harus milik user ini
  if (b.materialId) {
    const r = await query(
      `select m.course_id from course_materials m join courses c on c.id = m.course_id
       where m.id = $1 and c.user_id = $2`, [b.materialId, userId]);
    if (!r.rowCount) throw new AppError(404, 'MATERIAL_NOT_FOUND', 'Materi tidak ditemukan');
    if (b.courseId && b.courseId !== r.rows[0].course_id) {
      throw new AppError(400, 'MATERIAL_COURSE_MISMATCH', 'Materi bukan bagian dari mata kuliah ini');
    }
    b.courseId = r.rows[0].course_id;
  } else if (b.courseId) {
    const r = await query('select 1 from courses where id = $1 and user_id = $2', [b.courseId, userId]);
    if (!r.rowCount) throw new AppError(404, 'COURSE_NOT_FOUND', 'Mata kuliah tidak ditemukan');
  }

  // completed/skipped: selesai di endedAt (default sekarang), mulai = selesai - durasi bila tidak dikirim
  // in_progress: mulai di startedAt (default sekarang); planned: belum punya waktu mulai
  const r = await query(
    `with t as (
       select case when $2 in ('completed', 'skipped') then coalesce($5::timestamptz, now()) end as ended
     )
     insert into study_sessions (user_id, status, focus_minutes, started_at, completed_at, course_id, material_id)
     select $1, $2::study_session_status, $3,
       case
         when $2 = 'planned' then $4::timestamptz
         when $2 = 'in_progress' then coalesce($4::timestamptz, now())
         else coalesce($4::timestamptz, t.ended - make_interval(mins => $3))
       end,
       t.ended, $6, $7
     from t
     returning ${SELECT}`,
    [userId, b.status, b.focusMinutes, b.startedAt ?? null, b.endedAt ?? null, b.courseId ?? null, b.materialId ?? null]);
  created(res, r.rows[0], 'Sesi belajar dicatat');
});

router.patch('/:id', validate(updateSchema), async (req, res) => {
  const b = req.body as z.infer<typeof updateSchema>;
  const r = await query(
    `update study_sessions set
       status = coalesce($3::study_session_status, status),
       focus_minutes = coalesce($4::int, focus_minutes),
       started_at = case when $3 = 'in_progress' then coalesce(started_at, now()) else started_at end,
       completed_at = case
         when $3 in ('completed', 'skipped') then coalesce(completed_at, now())
         when $3 in ('planned', 'in_progress') then null
         else completed_at end
     where id = $1 and user_id = $2
     returning ${SELECT}`,
    [uuidParam(req.params.id), req.user!.id, b.status ?? null, b.focusMinutes ?? null]);
  if (!r.rowCount) throw new AppError(404, 'SESSION_NOT_FOUND', 'Sesi tidak ditemukan');
  ok(res, r.rows[0], 'Sesi belajar diperbarui');
});

export default router;
