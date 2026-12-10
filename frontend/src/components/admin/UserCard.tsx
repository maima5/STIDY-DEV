import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AdminColors } from '@/constants/admin-theme';
import Avatar from '@/components/admin/Avatar';
import { StatusPill } from '@/components/admin/Pill';
import { formatDate } from '@/utils/admin-format';
import type { AdminUser } from '@/types/admin';

type Props = {
  user: AdminUser;
  onPress: () => void;
  onAction: () => void;
};

/** Kartu pengguna di layar Pengguna (bagian 4.5). */
export default function UserCard({ user, onPress, onAction }: Props) {
  const active = user.status === 'active';
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}>
      <View style={styles.top}>
        <Avatar name={user.name} id={user.id} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>{user.name}</Text>
          <Text style={styles.email} numberOfLines={1}>{user.email}</Text>
        </View>
        <StatusPill status={user.status} />
      </View>
      <View style={styles.divider} />
      <View style={styles.bottom}>
        <Text style={styles.date}>Terdaftar {formatDate(user.createdAt)}</Text>
        <Pressable
          onPress={onAction}
          hitSlop={6}
          style={({ pressed }) => [
            styles.action,
            active ? styles.deactivate : styles.activate,
            pressed && { opacity: 0.8 },
          ]}
        >
          <Text style={[styles.actionText, { color: active ? AdminColors.danger : AdminColors.white }]}>
            {active ? 'Nonaktifkan' : 'Aktifkan'}
          </Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: AdminColors.surface, borderWidth: 1, borderColor: AdminColors.border,
    borderRadius: 20, padding: 16, gap: 12,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 14, fontWeight: '700', color: AdminColors.text },
  email: { fontSize: 12, color: AdminColors.muted, marginTop: 2 },
  divider: { height: 1, backgroundColor: AdminColors.border },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  date: { fontSize: 11, color: AdminColors.muted },
  action: { height: 32, paddingHorizontal: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  deactivate: { borderWidth: 1, borderColor: AdminColors.danger, backgroundColor: AdminColors.surface },
  activate: { backgroundColor: AdminColors.primary },
  actionText: { fontSize: 12, fontWeight: '700' },
});
