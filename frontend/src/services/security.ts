import { api, setToken } from './api';
import { PasswordChangeFormData, SecurityPreferences } from '@/types/security';

/**
 * POST /api/auth/change-password. Backend mencabut semua sesi lama dan mengirim access token baru,
 * jadi token baru langsung disimpan agar user tetap masuk di perangkat ini.
 */
export async function changePassword(
  data: PasswordChangeFormData
): Promise<{ success: boolean; message: string }> {
  const res = await api<{ accessToken: string }>('/auth/change-password', {
    method: 'POST',
    body: { currentPassword: data.currentPassword, newPassword: data.newPassword },
  });
  await setToken(res.data.accessToken);
  return { success: true, message: res.message ?? 'Kata sandi berhasil diperbarui.' };
}

export async function fetchSecurityPreferences(): Promise<SecurityPreferences> {
  const { data } = await api<{ isPrivateProfile: boolean }>('/profile/settings');
  return { isPrivateProfile: data.isPrivateProfile };
}

export async function updateSecurityPreferences(
  prefs: Partial<SecurityPreferences>
): Promise<{ success: boolean; data: SecurityPreferences }> {
  const { data } = await api<{ isPrivateProfile: boolean }>('/profile/settings', {
    method: 'PATCH',
    body: { isPrivateProfile: prefs.isPrivateProfile },
  });
  return { success: true, data: { isPrivateProfile: data.isPrivateProfile } };
}
