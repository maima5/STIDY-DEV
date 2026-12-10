// Token desain Panel Admin (spesifikasi bagian 1.1 dan 1.3).
// Semua warna admin wajib diambil dari sini. Jangan memakai hex lain di komponen.
import { Platform, TextStyle } from 'react-native';

export const AdminColors = {
  bg: '#F6F5EE',
  surface: '#FFFEFA',
  border: '#E8E6DC',
  input: '#FFFFFF',
  primary: '#1E8A6E',
  primaryPressed: '#17705A',
  primaryDisabled: '#C9D9D2',
  mint: '#E3F3EC',
  avatar: '#0F7A5E',
  logoStart: '#4CC4A5',
  logoEnd: '#2BA886',
  heroStart: '#2FAE8B',
  heroEnd: '#12775D',
  danger: '#A3452F',
  dangerPressed: '#8A3A27',
  dangerDisabled: '#E2C4BA',
  dangerSoft: '#FBEEDB',
  dangerBorder: '#EBC9BC',
  amber: '#C98A2B',
  amberSoft: '#FBEEDB',
  greyTile: '#EEEDE6',
  text: '#1A2B26',
  muted: '#6B7570',
  handle: '#D4D2C8',
  dark: '#1C3A32',
  overlay: 'rgba(28,58,50,0.4)',
  skeleton: '#ECEAE2',
  skeletonShine: '#F6F5EE',
  skeletonShineClear: 'rgba(246,245,238,0)',
  lightGreen: '#BFE3D4',
  toastAction: '#5FD3A8',
  white: '#FFFFFF',
  // status tombol secondary (tabel 2.5)
  secondaryPressed: '#F1F0EA',
  secondaryDisabledText: '#B8BDB9',
  // transparansi putih di atas gradient hero dan tombol Wide
  white85: 'rgba(255,255,255,0.85)',
  white80: 'rgba(255,255,255,0.8)',
  white18: 'rgba(255,255,255,0.18)',
  white08: 'rgba(255,255,255,0.08)',
};

/** Warna avatar inisial pengguna (bagian 1.1). */
export const AvatarTones = {
  green: { bg: '#E3F3EC', fg: '#1E8A6E' },
  grey: { bg: '#EEEDE6', fg: '#1A2B26' },
  amber: { bg: '#FBEEDB', fg: '#C98A2B' },
  purple: { bg: '#EFE7F6', fg: '#8A5BB0' },
  dark: { bg: '#1C3A32', fg: '#FFFFFF' },
} as const;

export type AvatarTone = keyof typeof AvatarTones;

export const AdminRadius = {
  card: 20,
  hero: 24,
  sheet: 24,
  dialog: 24,
  button: 14,
  input: 14,
  tile: 12,
  pill: 999,
};

export const AdminSpacing = {
  screen: 20,      // padding horizontal layar
  top: 20,         // padding atas konten scroll
  bottom: 32,      // padding bawah konten scroll
  section: 28,     // jarak antar section
  list: 12,        // jarak antar kartu dalam list
};

export const AdminShadow = {
  card: {
    shadowColor: '#1A2B26', shadowOpacity: 0.04, shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  hero: {
    shadowColor: '#12775D', shadowOpacity: 0.25, shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 }, elevation: 6,
  },
};

/** Gaya teks yang sering dipakai (bagian 1.2). */
export const AdminText = {
  eyebrow: { fontSize: 10.5, fontWeight: '700' as const, letterSpacing: 1.5, color: AdminColors.muted },
  screenTitle: { fontSize: 26, fontWeight: '800' as const, color: AdminColors.text },
  sectionTitle: { fontSize: 18, fontWeight: '800' as const, color: AdminColors.text },
  sheetTitle: { fontSize: 18, fontWeight: '800' as const, color: AdminColors.text },
  dialogTitle: { fontSize: 20, fontWeight: '800' as const, color: AdminColors.text },
  name: { fontSize: 14, fontWeight: '700' as const, color: AdminColors.text },
  body: { fontSize: 13, color: AdminColors.text },
  small: { fontSize: 12, color: AdminColors.muted },
  caption: { fontSize: 11, fontWeight: '600' as const },
};

/** Hilangkan outline fokus bawaan browser pada input (hanya web; tipe RN belum mengenal 'none'). */
export const webNoOutline = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as TextStyle;
