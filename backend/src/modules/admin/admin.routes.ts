// Panel Admin (frontend services/admin.ts). Semua endpoint: login + role admin.
// Bentuk response mengikuti frontend types/admin.ts.
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env';
import { query, withTx } from '../../db';
import { requireAdmin, requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AppError } from '../../utils/errors';
import { ok } from '../../utils/response';
import { likeEscape, uuidParam } from '../../utils/schemas';
import { notifyAdmins } from './notifications';

const router = Router();
router.use(requireAuth, requireAdmin);

const userQuerySchema = z.object({
  search: z.string().trim().max(100).default(''),
  status: z.enum(['all', 'active', 'inactive']).default('all'),
  sort: z.enum(['newest', 'oldest', 'name', 'last_login']).default('newest'),
});
const statusSchema = z.object({
  status: z.enum(['active', 'inactive']),
  reason: z.string().trim().max(500).optional().transform((v) => v || null),
});
const logQuerySchema = z.object({ action: z.enum(['all', 'activate', 'deactivate']).default('all') });

const SORTS: Record<z.infer<typeof userQuerySchema>['sort'], string> = {
  newest: 'u.created_at desc',
  oldest: 'u.created_at asc',
  name: 'lower(u.name) asc, u.created_at desc',
  last_login: 'u.last_login_at desc nulls last, u.created_at desc',
};

// "Online" = punya sesi aktif yang dibuat/diperbarui dalam masa berlaku access token terakhir
// (refresh token dirotasi setiap access token habis, jadi created_at sesi = aktivitas terakhir).
const USER_COLUMNS = `u.id, u.name, u.email, u.status, u.created_at as "createdAt", u.last_login_at as "lastLoginAt",
  coalesce(s.online, false) as "isOnline", greatest(s.last_active, u.last_login_at) as "lastActiveAt"`;
const SESSION_JOIN = `left join lateral (
    select max(created_at) as last_active,
           bool_or(revoked_at is null and expires_at > now() and created_at > now() - make_interval(secs => $1)) as online
    from auth_sessions where user_id = u.id
  ) s on true`;

const notFound = () => new AppError(404, 'USER_NOT_FOUND', 'Pengguna tidak ditemukan.');

// ---------- GET /stats ----------
router.get('/stats', async (_req, res) => {
  const tz = env.APP_TIMEZONE;
  const r = await query(
    `with bounds as (
       select date_trunc('week', now() at time zone $1) as week_start   -- Senin 00:00 waktu lokal
     )
     select
       (select count(*) from users where role = 'user')::int as total_users,
       (select count(*) from users where role = 'user' and status = 'active')::int as active_users,
       (select count(*) from users where role = 'user' and status = 'inactive')::int as inactive_users,
       (select count(*) from users, bounds where role = 'user' and created_at at time zone $1 >= week_start)::int as new_this_week,
       ((select count(*) from courses) + (select count(*) from study_schedules))::int as total_schedules,
       (select json_build_object(
          'completed',  count(*) filter (where status = 'completed'),
          'inProgress', count(*) filter (where status = 'in_progress'),
          'planned',    count(*) filter (where status = 'planned'),
          'skipped',    count(*) filter (where status = 'skipped'),
          'total',      count(*)) from study_sessions) as sessions,
       (select json_agg(n order by d) from (
          select d, (select count(*) from users u
                      where u.role = 'user' and (u.created_at at time zone $1)::date = d::date)::int as n
          from bounds, generate_series(week_start, week_start + interval '6 days', interval '1 day') as d
        ) g) as weekly_growth,
       (select json_build_object(
          'pagi',  count(*) filter (where h >= 4 and h < 10),
          'siang', count(*) filter (where h >= 10 and h < 15),
          'sore',  count(*) filter (where h >= 15 and h < 18),
          'malam', count(*) filter (where h >= 18 or h < 4))
        from (select extract(hour from coalesce(started_at, completed_at) at time zone $1)::int as h
              from study_sessions where status = 'completed' and coalesce(started_at, completed_at) is not null) t
       ) as study_time_counts,
       (select json_build_object(
          'total',       count(*),
          'deactivated', count(*) filter (where action = 'deactivate'),
          'activated',   count(*) filter (where action = 'activate'))
        from admin_audit_logs, bounds where created_at at time zone $1 >= week_start) as summary`,
    [tz]);
  const row = r.rows[0];
  ok(res, {
    totalUsers: row.total_users,
    activeUsers: row.active_users,
    inactiveUsers: row.inactive_users,
    newUsersThisWeek: row.new_this_week,
    totalSchedules: row.total_schedules,
    sessions: row.sessions,
    weeklyGrowth: row.weekly_growth,
    studyTime: toPercentages(row.study_time_counts),
    summary: row.summary,
  });
});

/** Ubah jumlah menjadi persen bulat yang totalnya tepat 100 (metode sisa terbesar). */
export function toPercentages<K extends string>(counts: Record<K, number>): Record<K, number> {
  const keys = Object.keys(counts) as K[];
  const total = keys.reduce((s, k) => s + Number(counts[k]), 0);
  const result = Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
  if (!total) return result;
  const exact = keys.map((k) => ({ k, v: (Number(counts[k]) * 100) / total }));
  exact.forEach(({ k, v }) => { result[k] = Math.floor(v); });
  let rest = 100 - keys.reduce((s, k) => s + result[k], 0);
  for (const { k } of [...exact].sort((a, b) => (b.v % 1) - (a.v % 1))) {
    if (rest-- <= 0) break;
    result[k] += 1;
  }
  return result;
}

// ---------- GET /users?search=&status=&sort= ----------
router.get('/users', async (req, res) => {
  const { search, status, sort } = userQuerySchema.parse(req.query);
  const r = await query(
    `select ${USER_COLUMNS} from users u ${SESSION_JOIN}
     where u.role = 'user'
       and ($2 = '' or u.name ilike '%' || $2 || '%' or u.email ilike '%' || $2 || '%')
       and ($3 = 'all' or u.status::text = $3)
     order by ${SORTS[sort]}`,
    [env.ACCESS_TOKEN_SECONDS, likeEscape(search), status]);
  ok(res, r.rows, undefined, { total: r.rowCount });
});

// ---------- GET /users/:id ----------
router.get('/users/:id', async (req, res) => {
  const r = await query(
    `select ${USER_COLUMNS}, u.role,
       json_build_object(
         'schedules', (select count(*) from courses where user_id = u.id)::int,
         'completedSessions', (select count(*) from study_sessions where user_id = u.id and status = 'completed')::int,
         'completionRate', coalesce((select round(100.0 * count(*) filter (where status = 'completed') / nullif(count(*), 0))
                                     from study_sessions where user_id = u.id), 0)::int
       ) as stats,
       (select json_build_object('at', l.created_at, 'reason', l.note) from admin_audit_logs l
         where u.status = 'inactive' and l.target_user_id = u.id and l.action = 'deactivate'
         order by l.created_at desc limit 1) as deactivation
     from users u ${SESSION_JOIN}
     where u.id = $2`,
    [env.ACCESS_TOKEN_SECONDS, uuidParam(req.params.id)]);
  if (!r.rowCount) throw notFound();
  const { deactivation, ...user } = r.rows[0];
  ok(res, deactivation ? { ...user, deactivation } : user);
});

// ---------- PATCH /users/:id/status { status, reason? } ----------
// Data pengguna tidak dihapus; menonaktifkan akun langsung mencabut semua sesinya. Setiap perubahan dicatat di log.
router.patch('/users/:id/status', validate(statusSchema), async (req, res) => {
  const targetId = uuidParam(req.params.id);
  const adminId = req.user!.id;
  const { status, reason } = req.body as z.infer<typeof statusSchema>;
  if (targetId === adminId) throw new AppError(400, 'SELF_DEACTIVATE', 'Tidak bisa menonaktifkan akun sendiri.');

  await withTx(async (c) => {
    const r = await c.query<{ role: string; status: string; name: string; email: string }>(
      'select role, status, name, email from users where id = $1 for update', [targetId]);
    const target = r.rows[0];
    if (!target) throw notFound();
    if (target.role === 'admin') throw new AppError(403, 'CANNOT_MODIFY_ADMIN', 'Status akun admin tidak dapat diubah dari panel ini.');
    if (target.status === status) return; // tidak ada perubahan, tidak perlu log

    await c.query('update users set status = $2 where id = $1', [targetId, status]);
    if (status === 'inactive') {
      await c.query('update auth_sessions set revoked_at = now() where user_id = $1 and revoked_at is null', [targetId]);
    }
    await c.query(
      'insert into admin_audit_logs (admin_id, target_user_id, action, note) values ($1, $2, $3, $4)',
      [adminId, targetId, status === 'inactive' ? 'deactivate' : 'activate', reason]);
    if (status === 'inactive') {
      await notifyAdmins({
        kind: 'deactivated',
        title: 'Akun dinonaktifkan',
        description: `${target.name} (${target.email}) dinonaktifkan${reason ? `: ${reason}` : '.'}`,
        targetUserId: targetId,
      }, c);
    }
  });

  const u = await query(`select ${USER_COLUMNS} from users u ${SESSION_JOIN} where u.id = $2`,
    [env.ACCESS_TOKEN_SECONDS, targetId]);
  ok(res, u.rows[0], status === 'inactive' ? 'Akun pengguna dinonaktifkan' : 'Akun pengguna diaktifkan');
});

// ---------- GET /audit-logs?action= ----------
router.get('/audit-logs', async (req, res) => {
  const { action } = logQuerySchema.parse(req.query);
  const r = await query(
    `select l.id, 'LOG-' || lpad(l.seq::text, 4, '0') as code, l.action,
       json_build_object('id', l.target_user_id, 'name', coalesce(t.name, '(akun dihapus)'), 'email', coalesce(t.email, '-')) as target,
       json_build_object('id', l.admin_id, 'name', a.name) as actor,
       l.note as reason, l.created_at as "createdAt"
     from admin_audit_logs l
     join users a on a.id = l.admin_id
     left join users t on t.id = l.target_user_id
     where l.action in ('activate', 'deactivate') and ($1 = 'all' or l.action = $1)
     order by l.created_at desc, l.seq desc
     limit 200`,
    [action]);
  ok(res, r.rows, undefined, { total: r.rowCount });
});

// ---------- notifikasi (status dibaca per admin) ----------
router.get('/notifications', async (req, res) => {
  const r = await query(
    `select n.id, n.kind, n.title, n.description, n.created_at as "createdAt", n.target_user_id as "targetUserId",
       exists (select 1 from admin_notification_reads r where r.notification_id = n.id and r.admin_id = $1) as read
     from admin_notifications n
     order by n.created_at desc
     limit 50`,
    [req.user!.id]);
  ok(res, r.rows.map(({ targetUserId, ...n }) => (targetUserId ? { ...n, targetUserId } : n)), undefined,
    { unread: r.rows.filter((n) => !n.read).length });
});

router.patch('/notifications/read-all', async (req, res) => {
  await query(
    `insert into admin_notification_reads (notification_id, admin_id)
     select id, $1 from admin_notifications on conflict do nothing`, [req.user!.id]);
  ok(res, null, 'Semua notifikasi ditandai dibaca');
});

router.patch('/notifications/:id/read', async (req, res) => {
  const id = uuidParam(req.params.id);
  const r = await query(
    `insert into admin_notification_reads (notification_id, admin_id)
     select id, $2 from admin_notifications where id = $1 on conflict do nothing returning notification_id`,
    [id, req.user!.id]);
  if (!r.rowCount) {
    const exists = await query('select 1 from admin_notifications where id = $1', [id]);
    if (!exists.rowCount) throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notifikasi tidak ditemukan');
  }
  ok(res, null, 'Notifikasi ditandai dibaca');
});

export default router;
