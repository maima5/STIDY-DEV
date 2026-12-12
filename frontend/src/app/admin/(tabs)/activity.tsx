import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import AdminHeader from '@/components/admin/AdminHeader';
import EmptyState from '@/components/admin/EmptyState';
import FilterChip from '@/components/admin/FilterChip';
import LogCard from '@/components/admin/LogCard';
import ScreenTitle from '@/components/admin/ScreenTitle';
import Skeleton from '@/components/admin/Skeleton';
import { dayKey, formatNumber, logGroupLabel } from '@/utils/admin-format';
import type { AuditLog, LogFilter } from '@/types/admin';

const FILTERS: { value: LogFilter; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'deactivate', label: 'Dinonaktifkan' },
  { value: 'activate', label: 'Diaktifkan' },
];

export default function AdminActivityScreen() {
  const { logs, summary, loaded, openSheet } = useAdmin();
  const [filter, setFilter] = useState<LogFilter>('all');

  // kelompokkan log per hari (log sudah urut terbaru di atas)
  const groups = useMemo(() => {
    const list = filter === 'all' ? logs : logs.filter((l) => l.action === filter);
    const map = new Map<string, AuditLog[]>();
    list.forEach((l) => {
      const key = dayKey(l.createdAt);
      map.set(key, [...(map.get(key) ?? []), l]);
    });
    return [...map.values()];
  }, [logs, filter]);

  const cols = [
    { label: 'Total tindakan', value: summary?.total, color: AdminColors.text },
    { label: 'Dinonaktifkan', value: summary?.deactivated, color: AdminColors.danger },
    { label: 'Diaktifkan', value: summary?.activated, color: AdminColors.primary },
  ];

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <AdminHeader />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ScreenTitle eyebrow="RIWAYAT ADMIN" title="Aktivitas" sub="Catatan semua perubahan status akun pengguna." />

        {/* ringkasan minggu ini */}
        <View style={styles.summary}>
          <Text style={styles.eyebrow}>MINGGU INI</Text>
          <View style={styles.cols}>
            {cols.map((c, i) => (
              <View key={c.label} style={[styles.col, i > 0 && styles.colBorder]}>
                <Text style={styles.colLabel}>{c.label}</Text>
                {c.value === undefined
                  ? <Skeleton width={32} height={22} style={{ marginTop: 4 }} />
                  : <Text style={[styles.colValue, { color: c.color }]}>{formatNumber(c.value)}</Text>}
              </View>
            ))}
          </View>
        </View>

        <View style={styles.chips}>
          {FILTERS.map((f) => (
            <FilterChip key={f.value} label={f.label} active={filter === f.value} onPress={() => setFilter(f.value)} />
          ))}
        </View>

        {!loaded ? (
          <View style={{ marginTop: 16, gap: 10 }}>
            {[0, 1, 2].map((i) => <Skeleton key={i} height={92} radius={16} />)}
          </View>
        ) : groups.length === 0 ? (
          <EmptyState
            icon="activity"
            title="Belum ada aktivitas"
            sub="Perubahan status akun akan tercatat di sini."
          />
        ) : (
          groups.map((items) => (
            <View key={dayKey(items[0].createdAt)}>
              <Text style={styles.group}>{logGroupLabel(items[0].createdAt)}</Text>
              <View style={{ gap: 10 }}>
                {items.map((l) => (
                  <LogCard key={l.id} log={l} onPress={() => openSheet({ type: 'logDetail', log: l })} />
                ))}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: AdminColors.surface },
  scrollView: { flex: 1, backgroundColor: AdminColors.bg },
  // layar lebar (web/tablet): konten dibatasi agar kartu tidak melebar
  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32, width: '100%', maxWidth: 640, alignSelf: 'center' },
  eyebrow: { fontSize: 10.5, letterSpacing: 1.5, fontWeight: '700', color: AdminColors.muted },
  summary: {
    marginTop: 16, backgroundColor: AdminColors.surface, borderWidth: 1, borderColor: AdminColors.border,
    borderRadius: 20, padding: 16, gap: 12,
  },
  cols: { flexDirection: 'row' },
  col: { flex: 1, gap: 4 },
  colBorder: { borderLeftWidth: 1, borderLeftColor: AdminColors.border, paddingLeft: 12 },
  colLabel: { fontSize: 12, color: AdminColors.muted },
  colValue: { fontSize: 22, fontWeight: '800' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  group: {
    fontSize: 10.5, letterSpacing: 1.5, fontWeight: '700', color: AdminColors.muted, marginTop: 16, marginBottom: 8,
  },
});
