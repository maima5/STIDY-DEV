// Data mock Panel Admin (spesifikasi bagian 4.6, 5.5, dan 7).
// Semua waktu dibuat relatif terhadap hari ini, supaya label "HARI INI" dan "KEMARIN" selalu benar.
import type {
  AdminNotification, AdminProfile, AdminStats, AdminSummary, AdminUserDetail, AuditLog,
} from '@/types/admin';

/** Tanggal ISO pada jam tertentu, `days` hari sebelum hari ini. */
function at(days: number, hours: number, minutes: number) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, hours, minutes).toISOString();
}

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

export const MOCK_ADMIN_PROFILE: AdminProfile = {
  id: 'adm-0001',
  name: 'Admin S-Tidy',
  email: 'admin@stidy.id',
  initials: 'AD',
};

const ACTOR = { id: MOCK_ADMIN_PROFILE.id, name: MOCK_ADMIN_PROFILE.name };

// Id dipilih supaya warna avatar (hash id) sesuai tabel 4.6.
export const MOCK_USERS: AdminUserDetail[] = [
  {
    id: 'usr-1000', name: "Nadia O'Ara", email: 'nadiaoraora@gmail.com', status: 'active',
    createdAt: at(2, 10, 12), lastLoginAt: minutesAgo(45), isOnline: true, lastActiveAt: minutesAgo(2),
    role: 'user', stats: { schedules: 8, completedSessions: 21, completionRate: 74 },
  },
  {
    id: 'usr-1001', name: 'Limelion Maouriz', email: 'lemilionthe3rd@gmail.com', status: 'active',
    createdAt: at(4, 14, 30), lastLoginAt: at(1, 19, 5), isOnline: false, lastActiveAt: at(1, 19, 48),
    role: 'user', stats: { schedules: 5, completedSessions: 12, completionRate: 60 },
  },
  {
    id: 'usr-1002', name: 'Hamud Habibi', email: 'hamudhabibihamud@gmail.com', status: 'active',
    createdAt: at(6, 9, 15), lastLoginAt: at(1, 17, 2), isOnline: false, lastActiveAt: at(1, 18, 10),
    role: 'user', stats: { schedules: 10, completedSessions: 27, completionRate: 71 },
  },
  {
    id: 'usr-1003', name: 'Mas Ambasuki', email: 'sukiyo@gmail.com', status: 'inactive',
    createdAt: at(9, 11, 0), lastLoginAt: at(8, 20, 10), isOnline: false, lastActiveAt: at(8, 20, 40),
    role: 'user', stats: { schedules: 2, completedSessions: 3, completionRate: 25 },
  },
  {
    id: 'usr-1004', name: 'Mas Pey', email: 'maspeyganteng@gmail.com', status: 'inactive',
    createdAt: at(11, 8, 0), lastLoginAt: at(1, 21, 40), isOnline: false, lastActiveAt: at(1, 22, 5),
    role: 'user', stats: { schedules: 12, completedSessions: 34, completionRate: 68 },
  },
  {
    id: 'usr-1006', name: 'An Techa Sin', email: 'antechasin@gmail.com', status: 'inactive',
    createdAt: at(13, 16, 45), lastLoginAt: at(2, 13, 0), isOnline: false, lastActiveAt: at(2, 13, 25),
    role: 'user', stats: { schedules: 1, completedSessions: 0, completionRate: 0 },
  },
];

const target = (id: string) => {
  const u = MOCK_USERS.find((x) => x.id === id)!;
  return { id: u.id, name: u.name, email: u.email };
};

export const MOCK_LOGS: AuditLog[] = [
  {
    id: 'log-241', code: 'LOG-0241', action: 'deactivate', target: target('usr-1004'), actor: ACTOR,
    reason: 'Mengirim spam berulang di fitur diskusi.', createdAt: at(0, 9, 20),
  },
  {
    id: 'log-240', code: 'LOG-0240', action: 'deactivate', target: target('usr-1006'), actor: ACTOR,
    reason: 'Terindikasi akun palsu.', createdAt: at(0, 8, 45),
  },
  {
    id: 'log-239', code: 'LOG-0239', action: 'activate', target: target('usr-1001'), actor: ACTOR,
    reason: 'Sudah verifikasi ulang email.', createdAt: at(0, 8, 10),
  },
  {
    id: 'log-238', code: 'LOG-0238', action: 'activate', target: target('usr-1002'), actor: ACTOR,
    reason: 'Permintaan banding disetujui.', createdAt: at(1, 16, 30),
  },
  {
    id: 'log-237', code: 'LOG-0237', action: 'deactivate', target: target('usr-1003'), actor: ACTOR,
    reason: 'Tidak aktif lebih dari 6 bulan.', createdAt: at(1, 10, 5),
  },
];

export const MOCK_NOTIFICATIONS: AdminNotification[] = [
  {
    id: 'ntf-5', kind: 'new_users', title: '12 pengguna baru mendaftar',
    description: 'Total pengguna kini 1.248.', createdAt: at(0, 10, 15), read: false,
  },
  {
    id: 'ntf-4', kind: 'completion_drop', title: 'Penyelesaian sesi turun 15%',
    description: 'Dibanding minggu lalu. Cek kartu Progres Sesi di Beranda.', createdAt: at(0, 8, 0), read: false,
  },
  {
    id: 'ntf-3', kind: 'report', title: 'Akun dilaporkan pengguna lain',
    description: 'An Techa Sin dilaporkan oleh 3 pengguna.', createdAt: at(0, 7, 30), read: false,
    targetUserId: 'usr-1006',
  },
  {
    id: 'ntf-2', kind: 'login', title: 'Login baru ke panel admin',
    description: 'Perangkat Android · Jakarta.', createdAt: at(1, 19, 20), read: true,
  },
  {
    id: 'ntf-1', kind: 'deactivated', title: 'Akun Mas Ambasuki dinonaktifkan',
    description: 'Oleh Admin S-Tidy.', createdAt: at(1, 10, 5), read: true, targetUserId: 'usr-1003',
  },
];

// Total keseluruhan aplikasi. List mock hanya berisi 6 orang sebagai contoh.
export const MOCK_STATS: AdminStats = {
  totalUsers: 1248,
  activeUsers: 1102,
  inactiveUsers: 146,
  newUsersThisWeek: 36,
  totalSchedules: 3586,
  sessions: { completed: 5840, inProgress: 811, planned: 973, skipped: 486, total: 8110 },
  weeklyGrowth: [4, 6, 5, 7, 6, 4, 4],
  studyTime: { pagi: 46, siang: 22, sore: 18, malam: 14 },
};

export const MOCK_SUMMARY: AdminSummary = { total: 24, deactivated: 15, activated: 9 };
