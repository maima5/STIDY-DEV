// Util format untuk Panel Admin. Tidak memakai Intl supaya hasilnya sama di semua platform.
import { AvatarTone } from '@/constants/admin-theme';
import { MONTHS_LONG, MONTHS_SHORT } from '@/utils/date';

const pad = (n: number) => String(n).padStart(2, '0');

/** 1248 -> "1.248" */
export function formatNumber(n: number) {
  const neg = n < 0;
  const s = String(Math.round(Math.abs(n)));
  const parts: string[] = [];
  for (let i = s.length; i > 0; i -= 3) parts.unshift(s.slice(Math.max(0, i - 3), i));
  return (neg ? '-' : '') + parts.join('.');
}

/** ISO -> "09.20" */
export function formatTime(iso: string) {
  const d = new Date(iso);
  return `${pad(d.getHours())}.${pad(d.getMinutes())}`;
}

/** ISO -> "14 Mei 2026" */
export function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
}

/** ISO -> "14 Mei 2026, 09.20" */
export function formatDateTime(iso: string) {
  return `${formatDate(iso)}, ${formatTime(iso)}`;
}

/** Bulan singkat huruf besar untuk tile tanggal, mis. "MEI". */
export function monthShortUpper(d: Date) {
  return MONTHS_SHORT[d.getMonth()].toUpperCase();
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Selisih hari kalender antara hari ini dan tanggal ISO (0 = hari ini, 1 = kemarin). */
export function daysAgo(iso: string) {
  return Math.round((startOfDay(new Date()) - startOfDay(new Date(iso))) / 86_400_000);
}

/** Kunci grup per hari, mis. "2026-05-14". */
export function dayKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Label grup log: "HARI INI · 14 MEI 2026", "KEMARIN · 13 MEI 2026", atau "12 MEI 2026". */
export function logGroupLabel(iso: string) {
  const date = formatDate(iso).toUpperCase();
  const diff = daysAgo(iso);
  if (diff === 0) return `HARI INI · ${date}`;
  if (diff === 1) return `KEMARIN · ${date}`;
  return date;
}

/** Label grup notifikasi: "HARI INI", "KEMARIN", atau tanggal. */
export function notifGroupLabel(iso: string) {
  const diff = daysAgo(iso);
  if (diff === 0) return 'HARI INI';
  if (diff === 1) return 'KEMARIN';
  return formatDate(iso).toUpperCase();
}

/** "2 menit lalu", "3 jam lalu". */
export function timeAgo(iso: string) {
  const minutes = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return `${Math.floor(hours / 24)} hari lalu`;
}

/** "Nadia O'Ara" -> "NA" (awalan sebelum apostrof seperti "O'" diabaikan). */
export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean).map((w) => w.replace(/^[^']{1,2}'(?=.)/, ''));
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/** Nama depan, mis. "Nadia O'Ara" -> "Nadia". */
export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}

const TONES: AvatarTone[] = ['green', 'grey', 'amber', 'purple', 'dark'];

/** Warna avatar dipilih deterministik dari id, supaya warna satu orang selalu sama. */
export function avatarToneFor(id: string): AvatarTone {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}
