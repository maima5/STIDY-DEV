import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import Button from '@/components/admin/Button';
import Pill from '@/components/admin/Pill';
import { LogIcon, logTitle } from '@/components/admin/LogCard';
import { formatDateTime } from '@/utils/admin-format';
import type { AuditLog } from '@/types/admin';

/** Sheet Detail aktivitas (bagian 8.6). */
export default function LogDetailSheet({ log }: { log: AuditLog }) {
  const { closeSheet } = useAdmin();
  const off = log.action === 'deactivate';

  return (
    <>
      <View style={styles.head}>
        <LogIcon action={log.action} size={40} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.eyebrow}>DETAIL AKTIVITAS</Text>
          <Text style={styles.title}>{logTitle(log)}</Text>
        </View>
      </View>

      <View style={styles.change}>
        <Pill variant={off ? 'active' : 'inactiveRed'} />
        <Feather name="arrow-right" size={16} color={AdminColors.muted} />
        <Pill variant={off ? 'inactiveRed' : 'active'} />
      </View>

      <View style={styles.info}>
        <Row label="Akun" value={`${log.target.name}\n(${log.target.email})`} />
        <Row label="Dilakukan oleh" value={log.actor.name} />
        <Row label="Waktu" value={formatDateTime(log.createdAt)} />
        <Row label="ID log" value={log.code} last />
      </View>

      <View style={styles.reason}>
        <Text style={styles.eyebrow}>ALASAN</Text>
        <Text style={styles.reasonText}>{log.reason ?? 'Tidak ada alasan dicatat.'}</Text>
      </View>

      <Button label="Tutup" variant="secondary" onPress={() => closeSheet()} />
    </>
  );
}

function Row({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  eyebrow: { fontSize: 10.5, letterSpacing: 1.5, fontWeight: '700', color: AdminColors.muted },
  title: { fontSize: 16, fontWeight: '800', color: AdminColors.text },
  change: {
    backgroundColor: AdminColors.bg, borderRadius: 16, padding: 14, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 12,
  },
  info: { borderWidth: 1, borderColor: AdminColors.border, borderRadius: 16, paddingHorizontal: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingVertical: 14 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: AdminColors.border },
  rowLabel: { fontSize: 12, color: AdminColors.muted },
  rowValue: { flex: 1, fontSize: 13, fontWeight: '700', color: AdminColors.text, textAlign: 'right' },
  reason: { backgroundColor: AdminColors.bg, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, gap: 4 },
  reasonText: { fontSize: 13, color: AdminColors.text },
});
