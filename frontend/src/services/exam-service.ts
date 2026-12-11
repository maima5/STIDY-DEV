import { api } from './api';
import { Exam } from '@/types/countdown';

// Backend: /api/exams (lihat backend/src/modules/exams/exams.routes.ts)

interface ExamDto {
  id: string;
  subject: string;
  /** ISO (UTC) */
  examAt: string;
  /** Tanggal di zona waktu aplikasi (WIB), "YYYY-MM-DD" */
  localDate: string;
  /** Jam di zona waktu aplikasi, "HH.MM" */
  time: string;
  room: string | null;
  notes: string | null;
}

// `date` memakai tanggal lokal + offset WIB, sama seperti yang dibuat ExamFormModal,
// supaya exam.date.slice(0, 10) tetap tanggal ujian yang benar.
const toExam = (e: ExamDto): Exam => ({
  id: e.id,
  subject: e.subject,
  date: `${e.localDate}T${e.time.replace('.', ':')}:00+07:00`,
  time: e.time,
  room: e.room ?? undefined,
  notes: e.notes ?? undefined,
});

const toBody = (data: Partial<Omit<Exam, 'id'>>) => ({
  ...(data.subject !== undefined && { subject: data.subject.trim() }),
  ...(data.date !== undefined && { examAt: data.date }),
  ...(data.room !== undefined && { room: data.room.trim() || null }),
  ...(data.notes !== undefined && { notes: data.notes.trim() || null }),
});

/** Semua ujian, diurutkan dari tanggal terdekat */
export async function getExams(): Promise<Exam[]> {
  return (await api<ExamDto[]>('/exams')).data.map(toExam);
}

export async function getExamById(id: string): Promise<Exam | undefined> {
  return toExam((await api<ExamDto>(`/exams/${id}`)).data);
}

/** Ujian terdekat yang belum lewat */
export async function getNextExam(): Promise<Exam | undefined> {
  const { data } = await api<ExamDto | null>('/exams/next');
  return data ? toExam(data) : undefined;
}

export async function createExam(data: Omit<Exam, 'id'>): Promise<Exam> {
  return toExam((await api<ExamDto>('/exams', { method: 'POST', body: toBody(data) })).data);
}

export async function updateExam(id: string, data: Partial<Omit<Exam, 'id'>>): Promise<Exam> {
  return toExam((await api<ExamDto>(`/exams/${id}`, { method: 'PATCH', body: toBody(data) })).data);
}

export async function deleteExam(id: string): Promise<void> {
  await api(`/exams/${id}`, { method: 'DELETE' });
}
