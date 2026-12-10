import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AdminColors } from '@/constants/admin-theme';
import Pill from '@/components/admin/Pill';
import { firstName, formatTime } from '@/utils/admin-format';
import type { AuditLog } from '@/types/admin';

/** Judul log, mis. "Menonaktifkan akun Mas Pey". */
export function logTitle(log: AuditLog) {
  return `${log.action === 'deactivate' ? 'Menonaktifkan' : 'Mengaktifkan'} akun ${log.target.name}`;
}

/** Tile ikon log: nonaktifkan merah, aktifkan hijau. */
export function LogIcon({ action, size = 36 }: { action: AuditLog['action']; size?: number }) {
  const off = action === 'deactivate';
  return (
    <View
      style={[
        styles.tile,
        { width: size, height: size, backgroundColor: off ? AdminColors.dangerSoft : AdminColors.mint },
      ]}
    >
      <Feather name={off ? 'user-x' : 'user-check'} size={18} color={off ? AdminColors.danger : AdminColors.primary} />
    </View>
  );
}

/** Kartu log aktivitas admin (bagian 5.4). */
export default function LogCard({ log, onPress }: { log: AuditLog; onPress: () => void }) {
  const off = log.action === 'deactivate';
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}>
      <LogIcon action={log.action} />
      <View style={styles.body}>
        <Text style={styles.title}>{logTitle(log)}</Text>
        <Text style={styles.reason}>
          <Text style={styles.reasonLabel}>Alasan: </Text>
          {log.reason ?? 'Tidak ada alasan dicatat.'}
        </Text>
        <Text style={styles.meta}>oleh {firstName(log.actor.name)} · {formatTime(log.createdAt)}</Text>
      </View>
      <Pill variant={off ? 'inactiveRed' : 'active'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 16,
    backgroundColor: AdminColors.surface, borderWidth: 1, borderColor: AdminColors.border,
  },
  tile: { borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 3 },
  title: { fontSize: 14, fontWeight: '700', color: AdminColors.text },
  reason: { fontSize: 12, color: AdminColors.muted },
  reasonLabel: { fontWeight: '700', color: AdminColors.text },
  meta: { fontSize: 11, color: AdminColors.muted },
});
