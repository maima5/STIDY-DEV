import { api, apiUrl, appendFile } from './api';
import { logout } from './auth';
import { UserProfile, ProfileStats, ProfileSettings } from '@/types/profile';

// Backend: /api/profile (lihat backend/src/modules/profile/profile.routes.ts)

interface ProfileDto {
  id: string;
  name: string;
  email: string;
  /** Teks peran di profil, mis. "Pelajar" (berbeda dari role akun user/admin) */
  headline: string;
  accountRole: 'user' | 'admin';
  avatarPath: string | null;
  pendingEmail: string | null;
}

interface SettingsDto {
  notifications: boolean;
  isPrivateProfile: boolean;
}

export function toUserProfile(p: ProfileDto): UserProfile {
  return {
    id: p.id,
    name: p.name,
    role: p.headline,
    email: p.email,
    avatarLetter: p.name.trim().charAt(0).toUpperCase() || '?',
    avatarUri: apiUrl(p.avatarPath),
    pendingEmail: p.pendingEmail,
  };
}

export async function fetchUserProfile(): Promise<{
  profile: UserProfile;
  stats: ProfileStats;
  settings: ProfileSettings;
}> {
  const { data } = await api<{ profile: ProfileDto; stats: ProfileStats; settings: SettingsDto }>('/profile');
  return {
    profile: toUserProfile(data.profile),
    stats: data.stats,
    settings: { notifications: data.settings.notifications },
  };
}

/** Ubah nama dan/atau teks peran (`role` di UserProfile = headline di backend). */
export async function updateUserProfile(updates: Pick<Partial<UserProfile>, 'name' | 'role'>): Promise<UserProfile> {
  const body: { name?: string; headline?: string } = {};
  if (updates.name !== undefined) body.name = updates.name.trim();
  if (updates.role !== undefined) body.headline = updates.role.trim();
  if (Object.keys(body).length === 0) return (await fetchUserProfile()).profile;
  const { data } = await api<ProfileDto>('/profile', { method: 'PATCH', body });
  return toUserProfile(data);
}

/**
 * Email baru berlaku setelah tautan konfirmasi yang dikirim ke email tersebut dibuka.
 * Mengembalikan email yang sedang menunggu konfirmasi.
 */
export async function requestEmailChange(email: string): Promise<string> {
  const { data } = await api<{ pendingEmail: string }>('/auth/email-change', { method: 'POST', body: { email: email.trim() } });
  return data.pendingEmail;
}

const imageType = (uri: string) => {
  const ext = uri.split('?')[0].split('.').pop()?.toLowerCase();
  if (ext === 'png') return { ext, type: 'image/png' };
  if (ext === 'webp') return { ext, type: 'image/webp' };
  return { ext: 'jpg', type: 'image/jpeg' };
};

/** Unggah foto profil dari uri lokal (image picker), atau hapus bila null. */
export async function updateUserAvatar(avatarUri: string | null): Promise<UserProfile> {
  if (!avatarUri) {
    const { data } = await api<ProfileDto>('/profile/avatar', { method: 'DELETE' });
    return toUserProfile(data);
  }
  const { ext, type } = imageType(avatarUri);
  const form = new FormData();
  await appendFile(form, 'avatar', { uri: avatarUri, name: `avatar.${ext}`, type });
  const { data } = await api<ProfileDto>('/profile/avatar', { method: 'PUT', body: form });
  return toUserProfile(data);
}

export async function updateNotificationSetting(
  enabled: boolean
): Promise<{ success: boolean; enabled: boolean }> {
  const { data } = await api<SettingsDto>('/profile/settings', { method: 'PATCH', body: { notifications: enabled } });
  return { success: true, enabled: data.notifications };
}

export async function logoutUser(): Promise<{ success: boolean }> {
  await logout();
  return { success: true };
}
