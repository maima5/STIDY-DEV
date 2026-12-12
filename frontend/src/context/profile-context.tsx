import React, { createContext, useCallback, useContext, useState, useEffect } from 'react';
import { Alert } from 'react-native';
import { UserProfile, ProfileStats, ProfileSettings } from '@/types/profile';
import { SecurityPreferences } from '@/types/security';
import {
  INITIAL_USER_PROFILE,
  INITIAL_PROFILE_STATS,
  INITIAL_PROFILE_SETTINGS,
} from '@/constants/profile-data';
import { INITIAL_SECURITY_PREFERENCES } from '@/constants/security-data';
import {
  fetchUserProfile,
  requestEmailChange as apiRequestEmailChange,
  updateUserProfile as apiUpdateProfile,
  updateUserAvatar as apiUpdateAvatar,
  updateNotificationSetting as apiUpdateNotification,
  logoutUser as apiLogout,
} from '@/services/profile';
import {
  fetchSecurityPreferences,
  updateSecurityPreferences as apiUpdateSecurityPreferences,
} from '@/services/security';
import { ApiError } from '@/services/api';

const errorMessage = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback);

interface ProfileContextType {
  profile: UserProfile;
  stats: ProfileStats;
  settings: ProfileSettings;
  securityPreferences: SecurityPreferences;
  isLoading: boolean;
  /** Muat ulang profil & statistik dari server (mis. setelah sesi fokus selesai). */
  refresh: () => Promise<void>;
  /**
   * Simpan nama/peran. Bila email berubah, kirim tautan konfirmasi ke email baru;
   * `emailChangeSentTo` berisi email tersebut (email lama tetap dipakai sampai dikonfirmasi).
   */
  updateProfile: (updates: Partial<UserProfile>) => Promise<{ emailChangeSentTo: string | null }>;
  updateAvatar: (avatarUri: string | null) => Promise<void>;
  toggleNotifications: (enabled: boolean) => Promise<void>;
  updateSecurityPreferences: (prefs: Partial<SecurityPreferences>) => Promise<void>;
  logout: () => Promise<void>;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile>(INITIAL_USER_PROFILE);
  const [stats, setStats] = useState<ProfileStats>(INITIAL_PROFILE_STATS);
  const [settings, setSettings] = useState<ProfileSettings>(INITIAL_PROFILE_SETTINGS);
  const [securityPreferences, setSecurityPreferences] = useState<SecurityPreferences>(
    INITIAL_SECURITY_PREFERENCES
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refresh = useCallback(async () => {
    try {
      const [profileData, secData] = await Promise.all([fetchUserProfile(), fetchSecurityPreferences()]);
      setProfile(profileData.profile);
      setStats(profileData.stats);
      setSettings(profileData.settings);
      setSecurityPreferences(secData);
    } catch (error) {
      console.error('Failed to load profile data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const updateProfile = async (updates: Partial<UserProfile>) => {
    let next = profile;
    if (updates.name !== undefined || updates.role !== undefined) {
      next = await apiUpdateProfile({ name: updates.name, role: updates.role });
    }
    let emailChangeSentTo: string | null = null;
    const email = updates.email?.trim();
    if (email && email.toLowerCase() !== profile.email.toLowerCase()) {
      emailChangeSentTo = await apiRequestEmailChange(email);
      next = { ...next, pendingEmail: emailChangeSentTo };
    }
    setProfile(next);
    return { emailChangeSentTo };
  };

  const updateAvatar = async (avatarUri: string | null) => {
    const previous = profile;
    setProfile((prev) => ({ ...prev, avatarUri })); // tampilkan langsung, lalu unggah
    try {
      setProfile(await apiUpdateAvatar(avatarUri));
    } catch (err) {
      setProfile(previous);
      Alert.alert('Gagal', errorMessage(err, 'Foto profil gagal disimpan. Coba lagi.'));
    }
  };

  const toggleNotifications = async (enabled: boolean) => {
    setSettings((prev) => ({ ...prev, notifications: enabled }));
    try {
      await apiUpdateNotification(enabled);
    } catch {
      setSettings((prev) => ({ ...prev, notifications: !enabled }));
    }
  };

  const updateSecurityPreferences = async (prefs: Partial<SecurityPreferences>) => {
    const previous = securityPreferences;
    setSecurityPreferences((prev) => ({ ...prev, ...prefs }));
    try {
      await apiUpdateSecurityPreferences(prefs);
    } catch (error) {
      setSecurityPreferences(previous);
      console.error('Failed to update security preferences:', error);
    }
  };

  const logout = async () => {
    await apiLogout();
  };

  return (
    <ProfileContext.Provider
      value={{
        profile,
        stats,
        settings,
        securityPreferences,
        isLoading,
        refresh,
        updateProfile,
        updateAvatar,
        toggleNotifications,
        updateSecurityPreferences,
        logout,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfileContext() {
  const context = useContext(ProfileContext);
  if (!context) {
    throw new Error('useProfileContext must be used within a ProfileProvider');
  }
  return context;
}

/** Nama & inisial user yang sedang login (aman dipakai di luar ProfileProvider). */
export function useCurrentUser() {
  const ctx = useContext(ProfileContext);
  const name = ctx?.profile?.name?.trim() || 'Pengguna';
  const parts = name.split(/\s+/);
  const initials = ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? parts[0]?.[1] ?? '')).toUpperCase();
  return { name, firstName: parts[0], initials, role: ctx?.profile?.role || 'Pelajar', avatarUri: ctx?.profile?.avatarUri ?? null };
}
