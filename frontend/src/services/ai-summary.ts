import { api, appendFile } from './api';
import { AiSummaryItem, GenerateSummaryPayload } from '@/types/ai-summary';

// Backend: /api/summaries (Gemini, atau peringkas bawaan bila server tidak punya GEMINI_API_KEY).
// Hasil baru belum masuk riwayat sampai disimpan (saveSummary).

type SummaryDto = Omit<AiSummaryItem, 'createdAt'> & { createdAt: string; saved: boolean; provider: string };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const pad = (n: number) => String(n).padStart(2, '0');

/** "Hari ini, 09.42" / "Kemarin, 20.15" / "12 Mei, 14.08" */
export function formatSummaryDate(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const time = `${pad(d.getHours())}.${pad(d.getMinutes())}`;
  const dayDiff = Math.round(
    (new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
      - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86_400_000,
  );
  if (dayDiff === 0) return `Hari ini, ${time}`;
  if (dayDiff === 1) return `Kemarin, ${time}`;
  const year = d.getFullYear() !== now.getFullYear() ? ` ${d.getFullYear()}` : '';
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${year}, ${time}`;
}

const toItem = ({ saved: _saved, provider: _provider, ...d }: SummaryDto): AiSummaryItem => ({
  ...d,
  createdAt: formatSummaryDate(d.createdAt),
});

const FILE_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  txt: 'text/plain',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

/** Riwayat ringkasan yang disimpan. */
export async function fetchSummaryHistory(): Promise<AiSummaryItem[]> {
  return (await api<SummaryDto[]>('/summaries')).data.map(toItem);
}

/** Buat ringkasan dari teks atau dokumen (PDF, DOCX, TXT). */
export async function generateAiSummary(payload: GenerateSummaryPayload): Promise<AiSummaryItem> {
  if (payload.mode === 'file' && payload.file) {
    const { file } = payload;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const form = new FormData();
    form.append('mode', 'file');
    await appendFile(form, 'file', {
      uri: file.uri,
      name: file.name,
      type: file.mimeType || FILE_TYPES[ext] || 'application/octet-stream',
    });
    return toItem((await api<SummaryDto>('/summaries', { method: 'POST', body: form })).data);
  }
  const res = await api<SummaryDto>('/summaries', { method: 'POST', body: { mode: 'text', text: payload.text ?? '' } });
  return toItem(res.data);
}

export interface SummaryQuota {
  premium: boolean;
  used: number;
  /** null untuk akun premium (tanpa batas) */
  limit: number | null;
  remaining: number | null;
  /** Waktu kuota direset (00.00 WIB berikutnya), ISO */
  resetAt: string;
}

/** Kuota ringkasan AI hari ini (akun gratis: 1x per hari, reset 00.00 WIB). */
export async function getSummaryQuota(): Promise<SummaryQuota> {
  return (await api<SummaryQuota>('/summaries/quota')).data;
}

export async function saveSummary(id: string): Promise<void> {
  await api(`/summaries/${id}`, { method: 'PATCH', body: { saved: true } });
}

export async function deleteSummary(id: string): Promise<void> {
  await api(`/summaries/${id}`, { method: 'DELETE' });
}
