import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { AdminColors, webNoOutline } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import AdminHeader from '@/components/admin/AdminHeader';
import EmptyState from '@/components/admin/EmptyState';
import FilterChip from '@/components/admin/FilterChip';
import { UserCardSkeleton } from '@/components/admin/HomeSkeleton';
import ScreenTitle from '@/components/admin/ScreenTitle';
import UserCard from '@/components/admin/UserCard';
import { SORT_LABEL } from '@/components/admin/sheets/SortSheet';
import { applyUserQuery } from '@/services/admin';
import { formatNumber } from '@/utils/admin-format';
import type { UserStatusFilter } from '@/types/admin';

const SEARCH_DEBOUNCE = 300;

export default function AdminUsersScreen() {
  const {
    users, stats, loaded, userFilter, setUserFilter, userSort, openSheet, requestDeactivate, requestActivate,
  } = useAdmin();
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');

  // debounce pencarian 300 ms
  useEffect(() => {
    const t = setTimeout(() => setSearch(text), SEARCH_DEBOUNCE);
    return () => clearTimeout(t);
  }, [text]);

  const list = useMemo(
    () => applyUserQuery(users, { search, status: userFilter, sort: userSort }),
    [users, search, userFilter, userSort],
  );

  // jumlah chip diambil dari statistik, bukan dari panjang list
  const chips: { value: UserStatusFilter; label: string; count?: number }[] = [
    { value: 'all', label: 'Semua', count: stats?.totalUsers },
    { value: 'active', label: 'Aktif', count: stats?.activeUsers },
    { value: 'inactive', label: 'Nonaktif', count: stats?.inactiveUsers },
  ];

  const renderEmpty = () => {
    if (search.trim()) {
      return <EmptyState icon="search" iconSize={32} title="Pengguna tidak ditemukan" sub="Coba kata kunci lain." />;
    }
    if (userFilter !== 'all') {
      return (
        <EmptyState
          icon="users"
          title={`Belum ada pengguna ${userFilter === 'active' ? 'aktif' : 'nonaktif'}.`}
        />
      );
    }
    return null;
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <AdminHeader />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenTitle eyebrow="KELOLA AKUN" title="Manajemen Pengguna" sub="Lihat, cari, dan atur status akun pengguna." />

        {/* pencarian */}
        <View style={styles.search}>
          <Feather name="search" size={18} color={AdminColors.muted} />
          <TextInput
            style={styles.searchInput}
            value={text}
            onChangeText={setText}
            placeholder="Cari nama atau email"
            placeholderTextColor={AdminColors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {text.length > 0 && (
            <Pressable onPress={() => { setText(''); setSearch(''); }} hitSlop={8} accessibilityLabel="Kosongkan pencarian">
              <Feather name="x" size={16} color={AdminColors.muted} />
            </Pressable>
          )}
        </View>

        {/* chip filter */}
        <View style={styles.chips}>
          {chips.map((c) => (
            <FilterChip
              key={c.value}
              label={c.label}
              count={c.count !== undefined ? formatNumber(c.count) : undefined}
              active={userFilter === c.value}
              onPress={() => setUserFilter(c.value)}
            />
          ))}
        </View>

        {/* info dan urutan */}
        <View style={styles.infoRow}>
          <Text style={styles.infoText}>Menampilkan {loaded ? list.length : 0} pengguna</Text>
          <Pressable style={styles.sortBtn} onPress={() => openSheet({ type: 'sort' })} hitSlop={8}>
            <Text style={styles.sortText}>{SORT_LABEL[userSort]}</Text>
            <Feather name="chevron-down" size={14} color={AdminColors.primary} />
          </Pressable>
        </View>

        <View style={styles.list}>
          {!loaded
            ? [0, 1, 2, 3].map((i) => <UserCardSkeleton key={i} />)
            : list.length === 0
              ? renderEmpty()
              : list.map((u) => (
                <UserCard
                  key={u.id}
                  user={u}
                  onPress={() => openSheet({ type: 'userDetail', user: u })}
                  onAction={() => (u.status === 'active' ? requestDeactivate(u) : requestActivate(u))}
                />
              ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: AdminColors.surface },
  scrollView: { flex: 1, backgroundColor: AdminColors.bg },
  // layar lebar (web/tablet): konten dibatasi agar kartu tidak melebar
  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32, width: '100%', maxWidth: 640, alignSelf: 'center' },
  search: {
    marginTop: 16, height: 44, borderRadius: 14, backgroundColor: AdminColors.surface, borderWidth: 1,
    borderColor: AdminColors.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  searchInput: { flex: 1, fontSize: 13, color: AdminColors.text, paddingVertical: 0, ...webNoOutline },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  infoRow: { marginTop: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoText: { fontSize: 12, color: AdminColors.muted },
  sortBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sortText: { fontSize: 12, fontWeight: '700', color: AdminColors.primary },
  list: { marginTop: 12, gap: 12 },
});
