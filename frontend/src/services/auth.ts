import { api, setToken, removeToken, ApiError } from './api';

// ── Types (match backend response shapes) ──────────────────────

interface AuthUser {
  id: string;
  email: string;
  name: string;
}

interface LoginData {
  accessToken: string;
  user: AuthUser;
}

interface RegisterData {
  user: AuthUser;
}

// ── POST /api/auth/login ────────────────────────────────────────

export async function login(email: string, password: string) {
  // Backend expects `identifier` (email or username) — see auth.routes.ts
  const res = await api<LoginData>('/auth/login', {
    method: 'POST',
    body: { identifier: email, password },
    noAuth: true,
  });

  // Persist the access token for future authenticated requests
  await setToken(res.data.accessToken);

  return { ok: true, user: res.data.user, message: res.message };
}

// ── POST /api/auth/register ─────────────────────────────────────

export async function register(email: string, name: string, password: string, adminCode?: string) {
  const res = await api<RegisterData>('/auth/register', {
    method: 'POST',
    body: adminCode ? { email, name, password, adminCode } : { email, name, password },
    noAuth: true,
  });

  return { ok: true, user: res.data.user, message: res.message };
}

// ── POST /api/auth/logout ───────────────────────────────────────

export async function logout() {
  try {
    await api('/auth/logout', { method: 'POST' });
  } catch {
    // Even if the server call fails, clear local state
  }
  await removeToken();
  return { ok: true };
}

// ── GET /api/auth/me ────────────────────────────────────────────

export interface MeData extends AuthUser {
  role: 'user' | 'admin';
  status: 'active' | 'inactive';
}

/** Profil user yang sedang login, termasuk role (dipakai untuk mengarahkan admin). */
export async function getMe() {
  const res = await api<MeData>('/auth/me');
  return res.data;
}

// ── Lupa kata sandi ─────────────────────────────────────────────

/** POST /api/auth/forgot-password. Respons selalu sukses (tidak membocorkan email mana yang terdaftar). */
export async function requestPasswordReset(email: string) {
  const res = await api('/auth/forgot-password', { method: 'POST', body: { email }, noAuth: true });
  return { ok: true, message: res.message };
}

/** POST /api/auth/reset-password dengan token dari tautan email. */
export async function resetPassword(token: string, password: string) {
  const res = await api('/auth/reset-password', { method: 'POST', body: { token, password }, noAuth: true });
  return { ok: true, message: res.message };
}

// Re-export ApiError so screens can catch and inspect it
export { ApiError };