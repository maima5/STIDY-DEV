import { useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { AdminColors, AdminShadow } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import AdminHeader from '@/components/admin/AdminHeader';
import Avatar from '@/components/admin/Avatar';
import GrowthChart from '@/components/admin/GrowthChart';
import HomeSkeleton from '@/components/admin/HomeSkeleton';
import { StatusPill } from '@/components/admin/Pill';
import SectionHeader from '@/components/admin/SectionHeader';
import StatCard from '@/components/admin/StatCard';
import { applyUserQuery } from '@/services/admin';
import { formatNumber, monthShortUpper } from '@/utils/admin-format';
import type { UserStatusFilter } from '@/types/admin';

export default function AdminHomeScreen() {
  const { stats, users, loaded, refreshing, refresh, setUserFilter, openSheet } = useAdmin();
  const today = new Date();

  const newest = useMemo(() => applyUserQuery(users, { sort: 'newest' }).slice(0, 4), [users]);

  const openUsers = (filter: UserStatusFilter) => {
    setUserFilter(filter);
    router.navigate('/admin/users');
  };

  if (!loaded || !stats) {
    return (
      <SafeAreaView edges={['top']} style={styles.safe}>
        <AdminHeader showBell={false} />
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scroll} scrollEnabled={false}>
          <HomeSkeleton />
        </ScrollView>
      </SafeAreaView>
    );
  }

  const s = stats.sessions;
  const percent = s.total > 0 ? Math.round((s.completed / s.total) * 100) : 0;
  const segments = [
    { label: 'Selesai', value: s.completed, color: AdminColors.primary },
    { label: 'Berjalan', value: s.inProgress, color: AdminColors.amber },
    { label: 'Direncanakan', value: s.planned, color: AdminColors.lightGreen },
    { label: 'Dilewati', value: s.skipped, color: AdminColors.handle },
  ];

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <AdminHeader />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[AdminColors.primary]} tintColor={AdminColors.primary} />
        }
      >
        {/* sapaan */}
        <View style={styles.greetRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>SELAMAT DATANG KEMBALI</Text>
            <Text style={styles.hello}>Halo, Admin</Text>
            <Text style={styles.sub}>Satu sesi kecil hari ini, satu langkah lebih dekat.</Text>
          </View>
          <View style={styles.date}>
            <Text style={styles.dateNum}>{today.getDate()}</Text>
            <Text style={styles.dateMonth}>{monthShortUpper(today)}</Text>
          </View>
        </View>

        {/* hero total pengguna */}
        <View style={styles.heroShadow}>
          <LinearGradient
            colors={[AdminColors.heroStart, AdminColors.heroEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={[styles.ring, { top: -100, right: -50 }]} />
            <View style={[styles.ring, { bottom: -95, right: -30 }]} />
            <View style={styles.heroEyebrowRow}>
              <View style={styles.heroDot} />
              <Text style={styles.heroEyebrow}>TOTAL PENGGUNA</Text>
            </View>
            <Text style={styles.heroNum}>{formatNumber(stats.totalUsers)}</Text>
            <Text style={styles.heroSub}>Pengguna Terdaftar</Text>
            <View style={styles.heroPill}>
              <Text style={styles.heroPillText}>+{formatNumber(stats.newUsersThisWeek)} Pengguna Baru Minggu Ini</Text>
            </View>
          </LinearGradient>
        </View>

        {/* statistik */}
        <SectionHeader
          eyebrow="RINGKASAN"
          title="Statistik Aplikasi"
          action="Lihat semua"
          onActionPress={() => openUsers('all')}
        />
        <View style={styles.grid}>
          <View style={styles.gridRow}>
            <StatCard
              icon="users" iconColor={AdminColors.primary} tileBg={AdminColors.mint} borderColor={AdminColors.primary}
              label="Pengguna Aktif" value={formatNumber(stats.activeUsers)} unit="Pengguna"
              onPress={() => openUsers('active')}
            />
            <StatCard
              icon="user-x" iconColor={AdminColors.muted} tileBg={AdminColors.greyTile} borderColor={AdminColors.muted}
              label="Pengguna Non-Aktif" value={formatNumber(stats.inactiveUsers)} unit="Pengguna"
              onPress={() => openUsers('inactive')}
            />
          </View>
          <View style={styles.gridRow}>
            <StatCard
              icon="calendar" iconColor={AdminColors.amber} tileBg={AdminColors.amberSoft} borderColor={AdminColors.amber}
              label="Jadwal Belajar" value={formatNumber(stats.totalSchedules)} unit="Jadwal"
            />
            <StatCard
              icon="check-circle" iconColor={AdminColors.primary} tileBg={AdminColors.mint} borderColor={AdminColors.primary}
              label="Sesi Selesai" value={formatNumber(s.completed)} unit="Sesi"
            />
          </View>
        </View>

        {/* progres sesi */}
        <View style={[styles.card, { marginTop: 24 }]}>
          <Text style={styles.eyebrow}>PROGRES SESI</Text>
          <View style={styles.percentRow}>
            <Text style={styles.percent}>{percent}%</Text>
            <Text style={styles.percentText}>sesi diselesaikan</Text>
          </View>
          <View style={styles.bar}>
            {segments.map((seg) => (
              <View key={seg.label} style={{ flex: seg.value, backgroundColor: seg.color }} />
            ))}
          </View>
          <View style={styles.legend}>
            {segments.map((seg) => (
              <View key={seg.label} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: seg.color }]} />
                <Text style={styles.legendLabel}>{seg.label}</Text>
                <Text style={styles.legendValue}>{formatNumber(seg.value)}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* pertumbuhan pengguna */}
        <View style={[styles.card, { marginTop: 24 }]}>
          <View>
            <Text style={styles.eyebrow}>7 HARI TERAKHIR</Text>
            <Text style={styles.cardTitle}>Pertumbuhan pengguna</Text>
          </View>
          <GrowthChart data={stats.weeklyGrowth} />
        </View>

        {/* pengguna baru */}
        <SectionHeader
          eyebrow="TERBARU"
          title="Pengguna baru"
          action="Lihat semua"
          onActionPress={() => openUsers('all')}
        />
        <View style={styles.listCard}>
          {newest.map((u, i) => (
            <Pressable
              key={u.id}
              onPress={() => openSheet({ type: 'userDetail', user: u })}
              style={({ pressed }) => [
                styles.userRow,
                i < newest.length - 1 && styles.userRowBorder,
                pressed && { backgroundColor: AdminColors.bg },
              ]}
            >
              <Avatar name={u.name} id={u.id} size={36} fontSize={12} />
              <View style={{ flex: 1 }}>
                <Text style={styles.userName} numberOfLines={1}>{u.name}</Text>
                <Text style={styles.userEmail} numberOfLines={1}>{u.email}</Text>
              </View>
              <StatusPill status={u.status} />
            </Pressable>
          ))}
        </View>

        {/* insight */}
        <Pressable
          onPress={() => openSheet({ type: 'insight' })}
          style={({ pressed }) => [styles.insight, pressed && { opacity: 0.9 }]}
        >
          <View style={styles.insightTile}>
            <Ionicons name="sparkles" size={20} color={AdminColors.white} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.eyebrow}>INSIGHT HARI INI</Text>
            <Text style={styles.insightText}>Pengguna paling aktif belajar di pagi hari.</Text>
          </View>
          <Feather name="chevron-right" size={20} color={AdminColors.text} />
        </Pressable>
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

  greetRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  hello: { fontSize: 26, fontWeight: '800', color: AdminColors.text, marginTop: 6 },
  sub: { fontSize: 12.5, color: AdminColors.muted, marginTop: 6 },
  date: {
    width: 52, height: 56, borderRadius: 16, backgroundColor: AdminColors.surface, borderWidth: 1,
    borderColor: AdminColors.border, alignItems: 'center', justifyContent: 'center',
  },
  dateNum: { fontSize: 20, fontWeight: '800', color: AdminColors.primary },
  dateMonth: { fontSize: 9.5, fontWeight: '700', color: AdminColors.muted, letterSpacing: 1 },

  heroShadow: { marginTop: 20, borderRadius: 24, backgroundColor: AdminColors.heroEnd, ...AdminShadow.hero },
  hero: { borderRadius: 22, padding: 18, gap: 4, overflow: 'hidden' },
  ring: {
    position: 'absolute', width: 180, height: 180, borderRadius: 90, borderWidth: 24,
    borderColor: AdminColors.white08,
  },
  heroEyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroDot: { width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: AdminColors.white },
  heroEyebrow: { fontSize: 10.5, fontWeight: '700', letterSpacing: 1.5, color: AdminColors.white85 },
  heroNum: { fontSize: 36, fontWeight: '800', color: AdminColors.white },
  heroSub: { fontSize: 12, color: AdminColors.white80 },
  heroPill: {
    alignSelf: 'flex-start', marginTop: 4, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999,
    backgroundColor: AdminColors.white18,
  },
  heroPillText: { fontSize: 11, fontWeight: '600', color: AdminColors.white, letterSpacing: 0.5 },

  grid: { gap: 10 },
  gridRow: { flexDirection: 'row', gap: 10 },

  card: {
    backgroundColor: AdminColors.surface, borderWidth: 1, borderColor: AdminColors.border,
    borderRadius: 18, padding: 16, gap: 10,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: AdminColors.text, marginTop: 6 },
  percentRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  percent: { fontSize: 26, fontWeight: '800', color: AdminColors.text },
  percentText: { fontSize: 13, color: AdminColors.muted },
  bar: { height: 10, borderRadius: 999, overflow: 'hidden', flexDirection: 'row' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, columnGap: 12 },
  legendItem: { width: '47%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { flex: 1, fontSize: 12, color: AdminColors.muted },
  legendValue: { fontSize: 12, fontWeight: '700', color: AdminColors.text },

  listCard: { backgroundColor: AdminColors.surface, borderRadius: 20, overflow: 'hidden' },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16 },
  userRowBorder: { borderBottomWidth: 1, borderBottomColor: AdminColors.border },
  userName: { fontSize: 14, fontWeight: '700', color: AdminColors.text },
  userEmail: { fontSize: 12, color: AdminColors.muted, marginTop: 2 },

  insight: {
    marginTop: 24, backgroundColor: AdminColors.mint, borderRadius: 20, padding: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  insightTile: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: AdminColors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  insightText: { fontSize: 13, fontWeight: '600', color: AdminColors.text },
});
