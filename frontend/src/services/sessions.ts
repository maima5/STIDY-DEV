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
