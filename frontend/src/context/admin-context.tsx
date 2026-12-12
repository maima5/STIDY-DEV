// Satu sumber state Panel Admin: data, aksi status akun, toast, sheet, dialog, drawer, dan menu avatar.
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'expo-router';
import { ApiError } from '@/services/api';
import {
  getAdminProfile, getAdminStats, getAdminSummary, getAuditLogs, getNotifications, getUsers,
  markAllNotificationsRead, markNotificationRead, setUserStatus, updateAdminProfile,
  updateAdminAvatar,
} from '@/services/admin';
import type {
  AdminNotification, AdminProfile, AdminStats, AdminSummary, AdminUser, AuditLog,
  UserSort, UserStatus, UserStatusFilter,
} from '@/types/admin';

// ── jenis sheet, dialog, dan toast ──────────────────────────────

export type SheetState =
  | { type: 'deactivate'; user: AdminUser }
  | { type: 'activate'; user: AdminUser }
  | { type: 'sort' }
  | { type: 'userDetail'; user: AdminUser }
  | { type: 'logDetail'; log: AuditLog }
  | { type: 'insight' }
  | { type: 'notifications' }
  | { type: 'photo' }
  | { type: 'verifyEmail'; email: string };

export type DialogState =
  | { type: 'accessDenied'; email: string; name: string }
  | { type: 'discard'; onDiscard: () => void }
  | { type: 'selfDeactivate' }
  | { type: 'sessionExpired' };

export type ToastState =
  | { id: number; kind: 'success'; message: string; action?: { label: string; onPress: () => void } }
  | { id: number; kind: 'error'; icon: 'wifi-off' | 'alert-circle'; title: string; sub: string; onRetry?: () => void };

type ToastInput =
  | Omit<Extract<ToastState, { kind: 'success' }>, 'id'>
  | Omit<Extract<ToastState, { kind: 'error' }>, 'id'>;

/** Kode 401 yang berarti sesi tidak bisa dipulihkan (refresh gagal). */
const SESSION_CODES = ['SESSION_EXPIRED', 'NO_REFRESH_TOKEN', 'TOKEN_INVALID', 'UNAUTHORIZED'];

/** Jeda antara menutup satu sheet dan membuka sheet berikutnya (durasi animasi tutup). */
const SHEET_SWAP_DELAY = 280;

type Ctx = {
  // data
  profile: AdminProfile | null;
  stats: AdminStats | null;
  summary: AdminSummary | null;
  users: AdminUser[];
  logs: AuditLog[];
  notifications: AdminNotification[];
  unreadCount: number;
  loaded: boolean;
  refreshing: boolean;
  init: () => void;
  saveAvatar: (avatarUri: string | null) => Promise<boolean>;
  refresh: () => void;

  // preferensi
  notifEnabled: boolean;
  setNotifEnabled: (v: boolean) => void;
  userFilter: UserStatusFilter;
  setUserFilter: (v: UserStatusFilter) => void;
  userSort: UserSort;
  setUserSort: (v: UserSort) => void;

  // aksi
  requestDeactivate: (user: AdminUser) => void;
  requestActivate: (user: AdminUser) => void;
  changeUserStatus: (user: AdminUser, status: UserStatus, reason?: string) => Promise<boolean>;
  showStatusToast: (user: AdminUser, status: UserStatus) => void;
  markNotifRead: (id: string) => void;
  markAllRead: () => void;
  saveProfileName: (name: string) => Promise<boolean>;
  handleError: (err: unknown, retry?: () => void) => void;

  // sheet
  sheet: SheetState | null;
  sheetLocked: boolean;
  openSheet: (s: SheetState) => void;
  closeSheet: (force?: boolean) => void;
  setSheetLocked: (v: boolean) => void;

  // dialog
  dialog: DialogState | null;
  openDialog: (d: DialogState) => void;
  closeDialog: () => void;

  // toast
  toast: ToastState | null;
  showToast: (t: ToastInput) => void;
  hideToast: (id?: number) => void;

  // drawer dan menu avatar
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
  avatarMenuOpen: boolean;
  setAvatarMenuOpen: (v: boolean) => void;
};

const AdminContext = createContext<Ctx | null>(null);

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin harus dipakai di dalam AdminProvider');
  return ctx;
}

export function AdminProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  useEffect(() => { pathRef.current = pathname; }, [pathname]);

  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [notifEnabled, setNotifEnabled] = useState(true);
  const [userFilter, setUserFilter] = useState<UserStatusFilter>('all');
  const [userSort, setUserSort] = useState<UserSort>('newest');

  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [sheetLocked, setSheetLocked] = useState(false);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);

  const sheetRef = useRef<SheetState | null>(null);
  const lockedRef = useRef(false);
  useEffect(() => { sheetRef.current = sheet; }, [sheet]);
  useEffect(() => { lockedRef.current = sheetLocked; }, [sheetLocked]);
  const swapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastSeq = useRef(0);

  useEffect(() => () => { if (swapTimer.current) clearTimeout(swapTimer.current); }, []);

  // ── toast ──
  const showToast = useCallback((t: ToastInput) => {
    toastSeq.current += 1;
    setToast({ ...t, id: toastSeq.current } as ToastState);
  }, []);

  const hideToast = useCallback((id?: number) => {
    setToast((cur) => (cur && (id === undefined || cur.id === id) ? null : cur));
  }, []);

  // toast sukses hilang setelah 3 detik, atau 5 detik jika ada "Urungkan". Toast error tetap tampil.
  useEffect(() => {
    if (!toast || toast.kind !== 'success') return;
    const id = toast.id;
    const timer = setTimeout(() => hideToast(id), toast.action ? 5000 : 3000);
    return () => clearTimeout(timer);
  }, [toast, hideToast]);

  /** Tutup toast error saat data berhasil dimuat. */
  const clearErrorToast = useCallback(() => {
    setToast((cur) => (cur?.kind === 'error' ? null : cur));
  }, []);

  // ── sheet ──
  const openSheet = useCallback((s: SheetState) => {
    if (swapTimer.current) clearTimeout(swapTimer.current);
    if (sheetRef.current) {
      // tutup sheet yang terbuka dulu, lalu buka sheet baru setelah animasinya selesai
      sheetRef.current = null;
      setSheet(null);
      setSheetLocked(false);
      swapTimer.current = setTimeout(() => setSheet(s), SHEET_SWAP_DELAY);
    } else {
      sheetRef.current = s;
      setSheet(s);
    }
  }, []);

  const closeSheet = useCallback((force?: boolean) => {
    if (lockedRef.current && !force) return; // tombol sedang loading
    if (swapTimer.current) clearTimeout(swapTimer.current);
    sheetRef.current = null;
    lockedRef.current = false;
    setSheetLocked(false);
    setSheet(null);
  }, []);

  /** Kunci sheet selama tombol loading: tap latar dan tombol back tidak menutupnya. */
  const lockSheet = useCallback((v: boolean) => {
    lockedRef.current = v;
    setSheetLocked(v);
  }, []);

  // ── dialog ──
  const openDialog = useCallback((d: DialogState) => setDialog(d), []);
  const closeDialog = useCallback(() => setDialog(null), []);

  // ── error global (bagian 10.4) ──
  const handleError = useCallback((err: unknown, retry?: () => void) => {
    const onUsers = pathRef.current.startsWith('/admin/users');
    const serverToast = () => showToast({
      kind: 'error', icon: 'alert-circle',
      title: onUsers ? 'Gagal memuat data pengguna' : 'Gagal memuat data',
      sub: 'Server sedang bermasalah.', onRetry: retry,
    });

    if (err instanceof ApiError) {
      if (err.status === 401 && SESSION_CODES.includes(err.code)) {
        setSheet(null);
        setDialog({ type: 'sessionExpired' });
        return;
      }
      if (err.code === 'SELF_DEACTIVATE') {
        setSheet(null);
        setDialog({ type: 'selfDeactivate' });
        return;
      }
      if (err.status === 403) {
        setSheet(null);
        setDialog({ type: 'accessDenied', email: profile?.email ?? '', name: profile?.name ?? '' });
        return;
      }
      // kesalahan input / aturan bisnis (400, 409, 422, 429): tampilkan pesan dari server apa adanya
      if (err.status >= 400 && err.status < 500) {
        showToast({ kind: 'error', icon: 'alert-circle', title: 'Tidak dapat disimpan', sub: err.message });
        return;
      }
      serverToast();
      return;
    }
    if (err instanceof TypeError) {
      showToast({
        kind: 'error', icon: 'wifi-off', title: 'Tidak ada koneksi',
        sub: 'Periksa internet lalu coba lagi.', onRetry: retry,
      });
      return;
    }
    serverToast();
  }, [profile, showToast]);

  // ── muat data ──
  const loadingRef = useRef(false);
  const load = useCallback((mode: 'initial' | 'refresh') => {
    async function run() {
      if (loadingRef.current) return;
      loadingRef.current = true;
      if (mode === 'refresh') setRefreshing(true);
      try {
      const [p, s, sum, u, l, n] = await Promise.all([
        getAdminProfile(), getAdminStats(), getAdminSummary(), getUsers(), getAuditLogs(), getNotifications(),
      ]);
      setProfile(p);
      setStats(s);
      setSummary(sum);
      setUsers(u);
      setLogs(l);
      setNotifications(n);
      setLoaded(true);
      clearErrorToast();
      } catch (err) {
        handleError(err, () => { void run(); });
      } finally {
        loadingRef.current = false;
        setRefreshing(false);
      }
    }
    return run();
  }, [clearErrorToast, handleError]);

  const init = useCallback(() => { void load('initial'); }, [load]);
  const refresh = useCallback(() => { void load('refresh'); }, [load]);

  // ── status akun (bagian 10.2 dan 10.3) ──
  const requestDeactivate = useCallback((user: AdminUser) => {
    if (profile && user.id === profile.id) {
      closeSheet(true);
      setDialog({ type: 'selfDeactivate' });
      return;
    }
    // sheet memilih tampilan "online" sendiri berdasarkan user.isOnline
    openSheet({ type: 'deactivate', user });
  }, [profile, closeSheet, openSheet]);

  const requestActivate = useCallback((user: AdminUser) => {
    openSheet({ type: 'activate', user });
  }, [openSheet]);

  /** Ubah status akun lalu perbarui semua state terkait. Mengembalikan true jika berhasil. */
  const changeUserStatus = useCallback(async (user: AdminUser, status: UserStatus, reason?: string) => {
    try {
      const updated = await setUserStatus(user.id, status, reason);
      setUsers((list) => list.map((u) => (u.id === updated.id ? updated : u)));
      if (user.status !== status) {
        const delta = status === 'inactive' ? -1 : 1;
        setStats((s) => s && { ...s, activeUsers: s.activeUsers + delta, inactiveUsers: s.inactiveUsers - delta });
        setSummary((s) => s && {
          total: s.total + 1,
          deactivated: s.deactivated + (status === 'inactive' ? 1 : 0),
          activated: s.activated + (status === 'active' ? 1 : 0),
        });
      }
      // log baru dibuat server, ambil ulang tanpa mengganggu layar
      getAuditLogs().then(setLogs).catch(() => {});
      return true;
    } catch (err) {
      handleError(err);
      return false;
    }
  }, [handleError]);

  const showStatusToast = useCallback((user: AdminUser, status: UserStatus) => {
    if (status === 'active') {
      showToast({ kind: 'success', message: `Akun ${user.name} diaktifkan kembali.` });
      return;
    }
    showToast({
      kind: 'success',
      message: `Akun ${user.name} dinonaktifkan.`,
      action: {
        label: 'Urungkan',
        onPress: () => {
          // aktifkan kembali tanpa sheet
          void changeUserStatus({ ...user, status: 'inactive' }, 'active', 'Dibatalkan oleh admin.').then((ok) => {
            if (ok) showToast({ kind: 'success', message: `Akun ${user.name} diaktifkan kembali.` });
          });
        },
      },
    });
  }, [changeUserStatus, showToast]);

  // ── notifikasi ──
  const markNotifRead = useCallback((id: string) => {
    setNotifications((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
    markNotificationRead(id).catch((err) => handleError(err));
  }, [handleError]);

  const markAllRead = useCallback(() => {
    setNotifications((list) => list.map((n) => ({ ...n, read: true })));
    markAllNotificationsRead().catch((err) => handleError(err));
  }, [handleError]);

  // ── profil ──
  const saveAvatar = useCallback(async (avatarUri: string | null) => {
    try {
      const uri = await updateAdminAvatar(avatarUri);
      setProfile((p) => (p ? { ...p, avatarUri: uri } : p));
      showToast({ kind: 'success', message: avatarUri ? 'Foto profil diperbarui' : 'Foto profil dihapus' });
      return true;
    } catch (err) {
      handleError(err);
      return false;
    }
  }, [handleError, showToast]);

  const saveProfileName = useCallback(async (name: string) => {
    try {
      const p = await updateAdminProfile({ name });
      setProfile(p);
      return true;
    } catch (err) {
      handleError(err);
      return false;
    }
  }, [handleError]);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const value: Ctx = {
    profile, stats, summary, users, logs, notifications, unreadCount, loaded, refreshing, init, refresh,
    notifEnabled, setNotifEnabled, userFilter, setUserFilter, userSort, setUserSort,
    requestDeactivate, requestActivate, changeUserStatus, showStatusToast, markNotifRead, markAllRead,
    saveProfileName, saveAvatar, handleError,
    sheet, sheetLocked, openSheet, closeSheet, setSheetLocked: lockSheet,
    dialog, openDialog, closeDialog,
    toast, showToast, hideToast,
    drawerOpen, setDrawerOpen, avatarMenuOpen, setAvatarMenuOpen,
  };

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}
