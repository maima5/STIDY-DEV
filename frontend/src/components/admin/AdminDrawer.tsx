import { useEffect, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Href, router, usePathname } from 'expo-router';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import { ADMIN_TABS } from '@/components/admin/AdminBottomTabBar';
import Pill from '@/components/admin/Pill';
import { logout } from '@/services/auth';

/** Drawer admin dari kiri (bagian 2.3). Animasi geser seperti AppDrawer. */
export default function AdminDrawer() {
  const { drawerOpen, setDrawerOpen, profile } = useAdmin();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const W = Math.min(screenW * 0.82, 320);
  const [x] = useState(() => new Animated.Value(-W));
  const [mounted, setMounted] = useState(false);

  // pasang Modal saat drawer dibuka; dilepas setelah animasi tutup selesai
  if (drawerOpen && !mounted) setMounted(true);

  useEffect(() => {
    if (drawerOpen) {
      Animated.timing(x, { toValue: 0, duration: 240, useNativeDriver: true }).start();
    } else {
      Animated.timing(x, { toValue: -W, duration: 200, useNativeDriver: true })
        .start(({ finished }) => finished && setMounted(false));
    }
  }, [drawerOpen, x, W]);

  const close = () => setDrawerOpen(false);

  const go = (href: string) => {
    close();
    if (pathname !== href) router.navigate(href as Href);
  };

  const onLogout = async () => {
    close();
    await logout();
    router.replace('/login');
  };

  const backdrop = x.interpolate({ inputRange: [-W, 0], outputRange: [0, 1], extrapolate: 'clamp' });

  return (
    <Modal transparent visible={mounted} animationType="none" statusBarTranslucent onRequestClose={close}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: backdrop }]}>
        <Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel="Tutup menu" />
      </Animated.View>

      <Animated.View
        style={[
          styles.drawer,
          { width: W, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 16, transform: [{ translateX: x }] },
        ]}
      >
        {/* kepala */}
        <View style={styles.head}>
          <View style={styles.avatar}>
            {profile?.avatarUri ? (
              <Image source={{ uri: profile.avatarUri }} style={StyleSheet.absoluteFill} />
            ) : (
              <Text style={styles.avatarText}>{profile?.initials ?? 'AD'}</Text>
            )}
          </View>
          <View style={{ gap: 4, flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>{profile?.name ?? 'Admin S-Tidy'}</Text>
            <Pill variant="admin" style={styles.rolePill} />
          </View>
        </View>
        <View style={styles.divider} />

        <Text style={styles.section}>MENU UTAMA</Text>
        {Object.values(ADMIN_TABS).map((m) => {
          const active = pathname === m.href;
          const color = active ? AdminColors.primary : AdminColors.text;
          return (
            <Pressable key={m.href} style={[styles.item, active && styles.itemActive]} onPress={() => go(m.href)}>
              <Feather name={m.icon} size={20} color={color} />
              <Text style={[styles.itemText, { color }]}>{m.label}</Text>
            </Pressable>
          );
        })}

        <View style={[styles.divider, { marginTop: 12 }]} />
        <Text style={styles.section}>LAINNYA</Text>
        {/* TODO: halaman Pusat bantuan belum ada */}
        <Pressable style={styles.item} onPress={close}>
          <Feather name="help-circle" size={20} color={AdminColors.text} />
          <Text style={styles.itemText}>Pusat bantuan</Text>
        </Pressable>

        <View style={{ flex: 1 }} />

        <Pressable style={({ pressed }) => [styles.logout, pressed && { backgroundColor: AdminColors.bg }]} onPress={onLogout}>
          <Feather name="log-in" size={18} color={AdminColors.danger} />
          <Text style={styles.logoutText}>Keluar dari akun</Text>
        </Pressable>
        <Text style={styles.version}>S-Tidy Admin versi 1.0.0</Text>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: AdminColors.overlay },
  drawer: {
    position: 'absolute', top: 0, bottom: 0, left: 0, paddingHorizontal: 16,
    backgroundColor: AdminColors.surface, borderTopRightRadius: 28, borderBottomRightRadius: 28,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4, paddingBottom: 16 },
  avatar: { overflow: 'hidden',
    width: 44, height: 44, borderRadius: 12, backgroundColor: AdminColors.avatar,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: AdminColors.white, fontWeight: '800', fontSize: 14 },
  name: { fontSize: 15, fontWeight: '800', color: AdminColors.text },
  rolePill: { paddingVertical: 3, paddingHorizontal: 8 },
  divider: { height: 1, backgroundColor: AdminColors.border },
  section: {
    fontSize: 10.5, letterSpacing: 1.5, fontWeight: '700', color: AdminColors.muted,
    marginTop: 20, marginBottom: 10, marginLeft: 8,
  },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 14 },
  itemActive: { backgroundColor: AdminColors.mint },
  itemText: { fontSize: 14, fontWeight: '600', color: AdminColors.text },
  logout: {
    height: 48, borderRadius: 14, borderWidth: 1, borderColor: AdminColors.border, backgroundColor: AdminColors.surface,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  logoutText: { color: AdminColors.danger, fontWeight: '700', fontSize: 14 },
  version: { fontSize: 11, color: AdminColors.muted, textAlign: 'center', marginTop: 12 },
});
