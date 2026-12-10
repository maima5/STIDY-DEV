import { ReactNode, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import { TextButton } from '@/components/admin/Button';
import EmptyState from '@/components/admin/EmptyState';
import FilterChip from '@/components/admin/FilterChip';
import { formatTime, notifGroupLabel } from '@/utils/admin-format';
import type { AdminNotification } from '@/types/admin';

const ICONS: Record<AdminNotification['kind'], { bg: string; icon: (c: string) => ReactNode; color: string }> = {
  new_users: { bg: AdminColors.mint, color: AdminColors.primary, icon: (c) => <Feather name="user-plus" size={18} color={c} /> },
  completion_drop: { bg: AdminColors.amberSoft, color: AdminColors.amber, icon: (c) => <Feather name="trending-down" size={18} color={c} /> },
  report: { bg: AdminColors.dangerSoft, color: AdminColors.danger, icon: (c) => <Feather name="flag" size={18} color={c} /> },
  login: { bg: AdminColors.mint, color: AdminColors.primary, icon: (c) => <MaterialCommunityIcons name="shield-check-outline" size={20} color={c} /> },
  deactivated: { bg: AdminColors.greyTile, color: AdminColors.muted, icon: (c) => <Feather name="user-x" size={18} color={c} /> },
};

/** Sheet Notifikasi (bagian 8.8). Tinggi tetap ~80% layar, daftar bisa di-scroll. */
export default function NotificationsSheet() {
  const { notifications, unreadCount, markNotifRead, markAllRead, closeSheet, openSheet, users } = useAdmin();
  const [onlyUnread, setOnlyUnread] = useState(false);

  const groups = useMemo(() => {
    const list = onlyUnread ? notifications.filter((n) => !n.read) : notifications;
    const map = new Map<string, AdminNotification[]>();
    list.forEach((n) => {
      const key = notifGroupLabel(n.createdAt);
      map.set(key, [...(map.get(key) ?? []), n]);
    });
    return [...map.entries()];
  }, [notifications, onlyUnread]);

  const onItem = (n: AdminNotification) => {
    if (!n.read) markNotifRead(n.id);
    if (n.kind === 'completion_drop') {
      closeSheet();
      router.navigate('/admin');
      return;
    }
    if (n.kind === 'report' && n.targetUserId) {
      const u = users.find((x) => x.id === n.targetUserId);
      if (u) openSheet({ type: 'userDetail', user: u });
    }
  };

  return (
    <>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Notifikasi</Text>
          <Text style={styles.sub}>{unreadCount > 0 ? `${unreadCount} belum dibaca` : 'Semua sudah dibaca'}</Text>
        </View>
        <TextButton label="Tandai semua dibaca" onPress={() => { if (unreadCount > 0) markAllRead(); }} />
      </View>

      <View style={styles.chips}>
        <FilterChip label="Semua" size="sm" active={!onlyUnread} onPress={() => setOnlyUnread(false)} />
        <FilterChip label="Belum dibaca" size="sm" active={onlyUnread} onPress={() => setOnlyUnread(true)} />
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 8 }} showsVerticalScrollIndicator={false}>
        {groups.length === 0 ? (
          <EmptyState icon="bell-off" title="Tidak ada notifikasi baru" sub="Semua sudah kamu baca." />
        ) : (
          groups.map(([label, items], gi) => (
            <View key={label} style={{ marginTop: gi === 0 ? 0 : 16 }}>
              <Text style={styles.group}>{label}</Text>
              <View style={{ gap: 12 }}>
                {items.map((n) => {
                  const ic = ICONS[n.kind];
                  return (
                    <Pressable
                      key={n.id}
                      onPress={() => onItem(n)}
                      style={({ pressed }) => [styles.item, n.read && styles.itemRead, pressed && { opacity: 0.85 }]}
                    >
                      <View style={[styles.tile, { backgroundColor: ic.bg }]}>{ic.icon(ic.color)}</View>
                      <View style={{ flex: 1, gap: 2, paddingRight: n.read ? 0 : 12 }}>
                        <Text style={[styles.itemTitle, n.read && { fontWeight: '600' }]}>{n.title}</Text>
                        <Text style={styles.itemDesc}>{n.description}</Text>
                        <Text style={styles.itemTime}>{formatTime(n.createdAt)}</Text>
                      </View>
                      {!n.read && <View style={styles.dot} />}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { fontSize: 18, fontWeight: '800', color: AdminColors.text },
  sub: { fontSize: 12, color: AdminColors.muted, marginTop: 2 },
  chips: { flexDirection: 'row', gap: 8 },
  group: { fontSize: 10.5, letterSpacing: 1.5, fontWeight: '700', color: AdminColors.muted, marginBottom: 10 },
  item: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 16,
    borderWidth: 1, borderColor: AdminColors.border, backgroundColor: AdminColors.surface,
  },
  itemRead: { backgroundColor: AdminColors.bg },
  tile: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  itemTitle: { fontSize: 14, fontWeight: '700', color: AdminColors.text },
  itemDesc: { fontSize: 12, color: AdminColors.muted },
  itemTime: { fontSize: 11, color: AdminColors.muted },
  dot: { position: 'absolute', top: 14, right: 14, width: 8, height: 8, borderRadius: 4, backgroundColor: AdminColors.danger },
});
