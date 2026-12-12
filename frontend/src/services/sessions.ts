import { api } from './api';

// Backend: /api/sessions. Dicatat dari timer Mode Fokus; menjadi sumber statistik profil.

export interface FocusSessionInput {
  focusMinutes: number;
  /** Waktu sesi fokus selesai (ISO) */
  endedAt: string;
  courseId?: string;
  materialId?: string;
}

export async function recordFocusSession(input: FocusSessionInput): Promise<void> {
  await api('/sessions', { method: 'POST', body: { status: 'completed', ...input } });
}

export interface WeeklyRecap {
  weekStart: string;
  weekEnd: string;
  focusHours: number;
  completedSessions: number;
  prevFocusHours: number;
  changePercent: number | null;
  bestPeriod: 'pagi' | 'siang' | 'sore' | 'malam' | null;
}

/** Rekap minggu berjalan (Senin–Minggu) untuk Beranda */
export async function getWeeklyRecap(): Promise<WeeklyRecap> {
  return (await api<WeeklyRecap>('/sessions/weekly')).data;
}
