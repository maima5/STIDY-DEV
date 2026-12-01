import { StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import Button from '@/components/admin/Button';

/** Sheet Insight: sebaran waktu belajar (bagian 8.7). */
export default function InsightSheet() {
  const { stats, closeSheet } = useAdmin();
  const t = stats?.studyTime ?? { pagi: 0, siang: 0, sore: 0, malam: 0 };

  const rows = [
    { label: 'Pagi (05.00–11.00)', value: t.pagi, bar: AdminColors.primary, top: true },
    { label: 'Siang (11.00–15.00)', value: t.siang, bar: AdminColors.amber },
    { label: 'Sore (15.00–18.00)', value: t.sore, bar: AdminColors.lightGreen },
    { label: 'Malam (18.00–24.00)', value: t.malam, bar: AdminColors.handle },
  ];

  return (
    <>
      <View style={styles.head}>
        <View style={styles.tile}>
          <Ionicons name="sparkles" size={20} color={AdminColors.white} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.eyebrow}>INSIGHT HARI INI</Text>
          <Text style={styles.title}>Pengguna paling aktif belajar di pagi hari</Text>
        </View>
      </View>

      <Text style={styles.desc}>
        Berdasarkan sesi belajar yang selesai dalam 7 hari terakhir dari semua pengguna.
      </Text>

      <View style={styles.box}>
        {rows.map((r) => (
          <View key={r.label} style={{ gap: 6 }}>
            <View style={styles.rowHead}>
              <Text style={styles.rowLabel}>{r.label}</Text>
              <Text style={[styles.rowValue, r.top && styles.rowValueTop]}>{r.value}%</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${Math.min(100, r.value)}%`, backgroundColor: r.bar }]} />
            </View>
          </View>
        ))}
      </View>

      <View style={styles.tip}>
        <MaterialCommunityIcons name="lightbulb-outline" size={18} color={AdminColors.primary} />
        <Text style={styles.tipText}>
          Saran: kirim pengingat jadwal belajar di pagi hari agar lebih banyak sesi yang selesai.
        </Text>
      </View>

      <Button label="Tutup" variant="secondary" onPress={() => closeSheet()} />
    </>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tile: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: AdminColors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  eyebrow: { fontSize: 10.5, letterSpacing: 1.5, fontWeight: '700', color: AdminColors.muted },
  title: { fontSize: 16, fontWeight: '800', color: AdminColors.text },
  desc: { fontSize: 12, lineHeight: 17, color: AdminColors.muted },
  box: { backgroundColor: AdminColors.bg, borderRadius: 16, padding: 16, gap: 12 },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowLabel: { fontSize: 13, fontWeight: '600', color: AdminColors.text },
  rowValue: { fontSize: 12, color: AdminColors.muted },
  rowValueTop: { color: AdminColors.primary, fontWeight: '700' },
  track: { height: 6, borderRadius: 999, backgroundColor: AdminColors.border, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 999 },
  tip: {
    flexDirection: 'row', gap: 10, backgroundColor: AdminColors.mint, borderRadius: 14,
    paddingVertical: 12, paddingHorizontal: 14,
  },
  tipText: { flex: 1, fontSize: 12, lineHeight: 17, color: AdminColors.text },
});
