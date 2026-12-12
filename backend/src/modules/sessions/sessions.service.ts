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

export interface WeeklyRecap {
  /** Senin & Minggu minggu ini (zona APP_TIMEZONE), "YYYY-MM-DD" */
  weekStart: string;
  weekEnd: string;
  focusHours: number;
  completedSessions: number;
  /** Jam fokus minggu lalu, untuk persentase naik/turun */
  prevFocusHours: number;
  /** Persentase perubahan jam fokus vs minggu lalu; null bila minggu lalu 0 */
  changePercent: number | null;
  /** Bagian hari dengan menit fokus terbanyak minggu ini (pagi/siang/sore/malam); null bila belum ada sesi */
  bestPeriod: 'pagi' | 'siang' | 'sore' | 'malam' | null;
}

/** Rekap belajar minggu berjalan (Senin–Minggu) untuk kartu "Rekap belajar" di Beranda. */
export async function getWeeklyRecap(userId: string): Promise<WeeklyRecap> {
  const r = await query(
    `with b as (select date_trunc('week', now() at time zone $2) as ws),
     s as (
       select focus_minutes, (coalesce(completed_at, started_at) at time zone $2) as t
       from study_sessions where user_id = $1 and status = 'completed'
     )
     select
       to_char(b.ws, 'YYYY-MM-DD') as "weekStart",
       to_char(b.ws + interval '6 days', 'YYYY-MM-DD') as "weekEnd",
       coalesce(round((select sum(focus_minutes) from s where t >= b.ws) / 60.0, 1), 0)::float8 as "focusHours",
       (select count(*) from s where t >= b.ws)::int as "completedSessions",
       coalesce(round((select sum(focus_minutes) from s where t >= b.ws - interval '7 days' and t < b.ws) / 60.0, 1), 0)::float8 as "prevFocusHours",
       (select p from (
          select case when extract(hour from t) between 4 and 10 then 'pagi'
                      when extract(hour from t) between 11 and 14 then 'siang'
                      when extract(hour from t) between 15 and 17 then 'sore'
                      else 'malam' end as p, sum(focus_minutes) as m
          from s where t >= b.ws group by 1 order by m desc limit 1) x) as "bestPeriod"
     from b`,
    [userId, env.APP_TIMEZONE]);
  const row = r.rows[0];
  const changePercent = row.prevFocusHours > 0
    ? Math.round(((row.focusHours - row.prevFocusHours) / row.prevFocusHours) * 100)
    : null;
  return { ...row, changePercent };
}
