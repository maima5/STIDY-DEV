import { env } from '../../config/env';
import { query } from '../../db';

export interface UserStudyStats {
  /** Total menit fokus dari sesi selesai, dalam jam (1 desimal) */
  focusHours: number;
  completedSessions: number;
  /** Jumlah hari (zona APP_TIMEZONE) dengan sesi fokus selesai atau materi yang ditandai selesai */
  activeDays: number;
}

export async function getUserStudyStats(userId: string): Promise<UserStudyStats> {
  const r = await query(
    `select
       coalesce((select round(sum(focus_minutes) / 60.0, 1) from study_sessions
                 where user_id = $1 and status = 'completed'), 0)::float8 as "focusHours",
       (select count(*) from study_sessions where user_id = $1 and status = 'completed')::int as "completedSessions",
       (select count(*) from (
          select (coalesce(completed_at, started_at) at time zone $2)::date as d
            from study_sessions where user_id = $1 and status = 'completed'
          union
          select m.completed_on from course_materials m join courses c on c.id = m.course_id
            where c.user_id = $1 and m.completed_on is not null
        ) days)::int as "activeDays"`,
    [userId, env.APP_TIMEZONE]);
  return r.rows[0];
}
