import { fetchUserProfile, updateUserAvatar } from './profile';
// Service Panel Admin (spesifikasi bagian 11).
// Memakai endpoint backend /api/admin (lihat backend/src/modules/admin/admin.routes.ts).
// Ubah USE_MOCK menjadi true untuk mencoba tampilan dengan data mock tanpa backend.
import { api, ApiError, setToken } from './api';
import {
  MOCK_ADMIN_PROFILE, MOCK_LOGS, MOCK_NOTIFICATIONS, MOCK_STATS, MOCK_SUMMARY, MOCK_USERS,
} from '@/constants/mock-admin';
import type {
  AdminNotification, AdminProfile, AdminStats, AdminSummary, AdminUser, AdminUserDetail,
  AuditLog, LogFilter, UserQuery, UserStatus,
} from '@/types/admin';

export const USE_MOCK = false;

/** Jeda palsu agar loading terlihat seperti memanggil server. */
const MOCK_DELAY = 600;

/** Untuk menguji tampilan error saat mock: null (normal), 'network', atau 'server'. */
const MOCK_FAILURE = null as null | 'network' | 'server';

// ── "database" mock di memori (hilang saat app dimuat ulang) ─────

const copy = <T,>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

const db = {
  profile: copy(MOCK_ADMIN_PROFILE),
  users: copy(MOCK_USERS),
  logs: copy(MOCK_LOGS),
  notifications: copy(MOCK_NOTIFICATIONS),
  stats: copy(MOCK_STATS),
  summary: copy(MOCK_SUMMARY),
  logSeq: 241,
};

async function mock<T>(fn: () => T): Promise<T> {
  await new Promise((r) => setTimeout(r, MOCK_DELAY));
  if (MOCK_FAILURE === 'network') throw new TypeError('Network request failed');
  if (MOCK_FAILURE === 'server') throw new ApiError(500, 'INTERNAL_ERROR', 'Server sedang bermasalah.');
  // salinan, supaya layar tidak mengubah data mock secara langsung
  return copy(fn());
}

/** Buang field detail, sisakan bentuk AdminUser. */
function toUser(u: AdminUserDetail): AdminUser {
  const { id, name, email, status, createdAt, lastLoginAt, isOnline, lastActiveAt } = u;
  return { id, name, email, status, createdAt, lastLoginAt, isOnline, lastActiveAt };
}

const time = (iso: string | null) => (iso ? new Date(iso).getTime() : 0);

/** Cari, saring, dan urutkan daftar pengguna. Dipakai mock dan layar Pengguna. */
export function applyUserQuery<T extends AdminUser>(users: T[], { search = '', status = 'all', sort = 'newest' }: UserQuery): T[] {
  const q = search.trim().toLowerCase();
  const list = users.filter((u) => {
    if (status !== 'all' && u.status !== status) return false;
    if (!q) return true;
    return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });
  return list.sort((a, b) => {
    switch (sort) {
      case 'oldest': return time(a.createdAt) - time(b.createdAt);
      case 'name': {
        const an = a.name.toLowerCase();
        const bn = b.name.toLowerCase();
        return an < bn ? -1 : an > bn ? 1 : 0;
      }
      case 'last_login': return time(b.lastLoginAt) - time(a.lastLoginAt);
      default: return time(b.createdAt) - time(a.createdAt);
    }
  });
}

// ── Statistik ───────────────────────────────────────────────────

/** GET /api/admin/stats */
export async function getAdminStats(): Promise<AdminStats> {
  if (!USE_MOCK) return (await api<AdminStats>('/admin/stats')).data;
  return mock(() => db.stats);
}

/** Bagian dari GET /api/admin/stats: jumlah tindakan admin minggu ini. */
export async function getAdminSummary(): Promise<AdminSummary> {
  if (!USE_MOCK) return (await api<{ summary: AdminSummary }>('/admin/stats')).data.summary;
  return mock(() => db.summary);
}

// ── Pengguna ────────────────────────────────────────────────────

/** GET /api/admin/users?search=&status=&sort= */
export async function getUsers(query: UserQuery = {}): Promise<AdminUser[]> {
  if (!USE_MOCK) {
    const params = `search=${encodeURIComponent(query.search ?? '')}&status=${query.status ?? 'all'}&sort=${query.sort ?? 'newest'}`;
    return (await api<AdminUser[]>(`/admin/users?${params}`)).data;
  }
  return mock(() => applyUserQuery(db.users, query).map(toUser));
}

/** GET /api/admin/users/:id */
export async function getUser(id: string): Promise<AdminUserDetail> {
  if (!USE_MOCK) return (await api<AdminUserDetail>(`/admin/users/${id}`)).data;
  return mock(() => {
    const u = db.users.find((x) => x.id === id);
    if (!u) throw new ApiError(404, 'USER_NOT_FOUND', 'Pengguna tidak ditemukan.');
    // info penonaktifan terakhir diambil dari log
    const last = u.status === 'inactive'
      ? db.logs.find((l) => l.target.id === id && l.action === 'deactivate')
      : undefined;
    return { ...u, deactivation: last ? { at: last.createdAt, reason: last.reason } : undefined };
  });
}

/**
 * PATCH /api/admin/users/:id/status  body { status, reason }
 * Aturan: admin tidak bisa menonaktifkan diri sendiri, setiap perubahan menambah log,
 * dan data pengguna tidak dihapus (hanya status yang berubah).
 */
export async function setUserStatus(id: string, status: UserStatus, reason?: string): Promise<AdminUser> {
  if (!USE_MOCK) {
    return (await api<AdminUser>(`/admin/users/${id}/status`, { method: 'PATCH', body: { status, reason } })).data;
  }
  return mock(() => {
    if (id === db.profile.id && status === 'inactive') {
      throw new ApiError(400, 'SELF_DEACTIVATE', 'Tidak bisa menonaktifkan akun sendiri.');
    }
    const u = db.users.find((x) => x.id === id);
    if (!u) throw new ApiError(404, 'USER_NOT_FOUND', 'Pengguna tidak ditemukan.');
    if (u.status === status) return toUser(u);

    u.status = status;
    if (status === 'inactive') u.isOnline = false; // sesi pengguna langsung dihentikan

    const delta = status === 'inactive' ? -1 : 1;
    db.stats.activeUsers += delta;
    db.stats.inactiveUsers -= delta;
    db.summary.total += 1;
    if (status === 'inactive') db.summary.deactivated += 1;
    else db.summary.activated += 1;

    db.logSeq += 1;
    const log: AuditLog = {
      id: `log-${db.logSeq}`,
      code: `LOG-${String(db.logSeq).padStart(4, '0')}`,
      action: status === 'inactive' ? 'deactivate' : 'activate',
      target: { id: u.id, name: u.name, email: u.email },
      actor: { id: db.profile.id, name: db.profile.name },
      reason: reason?.trim() ? reason.trim() : null,
      createdAt: new Date().toISOString(),
    };
    db.logs.unshift(log);
    return toUser(u);
  });
}

// ── Log aktivitas ───────────────────────────────────────────────

/** GET /api/admin/audit-logs?action= */
export async function getAuditLogs({ action = 'all' }: { action?: LogFilter } = {}): Promise<AuditLog[]> {
  if (!USE_MOCK) return (await api<AuditLog[]>(`/admin/audit-logs?action=${action}`)).data;
  return mock(() => db.logs.filter((l) => action === 'all' || l.action === action));
}

// ── Notifikasi ──────────────────────────────────────────────────

/** GET /api/admin/notifications */
export async function getNotifications(): Promise<AdminNotification[]> {
  if (!USE_MOCK) return (await api<AdminNotification[]>('/admin/notifications')).data;
  return mock(() => db.notifications);
}

/** PATCH /api/admin/notifications/read-all */
export async function markAllNotificationsRead(): Promise<void> {
  if (!USE_MOCK) {
    await api('/admin/notifications/read-all', { method: 'PATCH' });
    return;
  }
  await mock(() => db.notifications.forEach((n) => { n.read = true; }));
}

/** PATCH /api/admin/notifications/:id/read */
export async function markNotificationRead(id: string): Promise<void> {
  if (!USE_MOCK) {
    await api(`/admin/notifications/${id}/read`, { method: 'PATCH' });
    return;
  }
  await mock(() => {
    const n = db.notifications.find((x) => x.id === id);
    if (n) n.read = true;
  });
}

// ── Profil admin ────────────────────────────────────────────────

/** GET /api/auth/me (profil admin yang sedang login) */
export async function getAdminProfile(): Promise<AdminProfile> {
  if (!USE_MOCK) {
    const [me, prof] = await Promise.all([
      api<{ id: string; name: string; email: string }>('/auth/me').then((r) => r.data),
      fetchUserProfile().catch(() => null),
    ]);
    return { ...me, initials: me.name.slice(0, 2).toUpperCase(), avatarUri: prof?.profile.avatarUri ?? null };
  }
  return mock(() => db.profile);
}

/** PUT/DELETE /api/profile/avatar — foto profil admin memakai endpoint yang sama dengan pengguna. */
export async function updateAdminAvatar(avatarUri: string | null): Promise<string | null> {
  return (await updateUserAvatar(avatarUri)).avatarUri ?? null;
}

/** PATCH /api/auth/me  body { name } */
export async function updateAdminProfile(data: { name: string }): Promise<AdminProfile> {
  if (!USE_MOCK) {
    const me = (await api<{ id: string; name: string; email: string }>('/auth/me', { method: 'PATCH', body: data })).data;
    const prof = await fetchUserProfile().catch(() => null);
    return { ...me, initials: me.name.slice(0, 2).toUpperCase(), avatarUri: prof?.profile.avatarUri ?? null };
  }
  return mock(() => {
    db.profile.name = data.name.trim();
    return db.profile;
  });
}

/** POST /api/auth/email-change  body { email }. Email baru berlaku setelah tautan verifikasi dibuka. */
export async function requestEmailChange(email: string): Promise<void> {
  if (!USE_MOCK) {
    await api('/auth/email-change', { method: 'POST', body: { email } });
    return;
  }
  await mock(() => undefined);
}

/** POST /api/auth/change-password  body { currentPassword, newPassword } */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  if (!USE_MOCK) {
    // sesi lama dicabut backend; simpan access token baru agar admin tetap masuk
    const res = await api<{ accessToken: string }>('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } });
    await setToken(res.data.accessToken);
    return;
  }
  await mock(() => undefined);
}
