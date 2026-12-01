import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { AdminColors } from '@/constants/admin-theme';
import type { UserStatus } from '@/types/admin';

export type PillVariant = 'active' | 'inactive' | 'inactiveRed' | 'online' | 'admin' | 'notAdmin';

const VARIANTS: Record<PillVariant, { bg: string; fg: string; label: string }> = {
  active: { bg: AdminColors.mint, fg: AdminColors.primary, label: 'Aktif' },
  inactive: { bg: AdminColors.greyTile, fg: AdminColors.muted, label: 'Nonaktif' },
  inactiveRed: { bg: AdminColors.dangerSoft, fg: AdminColors.danger, label: 'Nonaktif' },
  online: { bg: AdminColors.mint, fg: AdminColors.primary, label: 'Online' },
  admin: { bg: AdminColors.mint, fg: AdminColors.primary, label: 'Administrator' },
  notAdmin: { bg: AdminColors.dangerSoft, fg: AdminColors.danger, label: 'Bukan admin' },
};

type Props = { variant: PillVariant; label?: string; style?: StyleProp<ViewStyle> };

/** Pill status (bagian 2.9). */
export default function Pill({ variant, label, style }: Props) {
  const v = VARIANTS[variant];
  return (
    <View style={[styles.pill, { backgroundColor: v.bg }, style]}>
      {variant === 'online' && <View style={[styles.dot, { backgroundColor: v.fg }]} />}
      <Text style={[styles.text, { color: v.fg }]}>{label ?? v.label}</Text>
    </View>
  );
}

/** Pill status akun. Nonaktif abu di Pengguna, merah di Aktivitas. */
export function StatusPill({ status, red }: { status: UserStatus; red?: boolean }) {
  if (status === 'active') return <Pill variant="active" />;
  return <Pill variant={red ? 'inactiveRed' : 'inactive'} />;
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start',
    paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontSize: 11, fontWeight: '600' },
});
