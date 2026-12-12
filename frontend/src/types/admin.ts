// Tipe data Panel Admin (spesifikasi bagian 11).

export type UserStatus = 'active' | 'inactive';

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
  createdAt: string;
  lastLoginAt: string | null;
  isOnline: boolean;
  lastActiveAt: string | null;
};

export type AdminUserDetail = AdminUser & {
  role: 'user' | 'admin';
  stats: { schedules: number; completedSessions: number; completionRate: number };
  deactivation?: { at: string; reason: string | null };
};

export type AuditAction = 'deactivate' | 'activate';

export type AuditLog = {
  id: string;
  code: string; // contoh: 'LOG-0241'
  action: AuditAction;
  target: { id: string; name: string; email: string };
  actor: { id: string; name: string };
  reason: string | null;
  createdAt: string;
};

export type AdminNotification = {
  id: string;
  kind: 'new_users' | 'completion_drop' | 'report' | 'login' | 'deactivated';
  title: string;
  description: string;
  createdAt: string;
  read: boolean;
  /** Pengguna yang dibahas notifikasi (dipakai untuk membuka Detail pengguna). */
  targetUserId?: string;
};

export type AdminStats = {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  newUsersThisWeek: number;
  totalSchedules: number;
  sessions: { completed: number; inProgress: number; planned: number; skipped: number; total: number };
  weeklyGrowth: number[]; // 7 angka, Senin sampai Minggu
  studyTime: { pagi: number; siang: number; sore: number; malam: number }; // persen
};

export type AdminSummary = { total: number; deactivated: number; activated: number };

export type AdminProfile = { id: string; name: string; email: string; initials: string; avatarUri?: string | null };

export type UserStatusFilter = 'all' | UserStatus;
export type UserSort = 'newest' | 'oldest' | 'name' | 'last_login';
export type LogFilter = 'all' | AuditAction;

export type UserQuery = { search?: string; status?: UserStatusFilter; sort?: UserSort };
