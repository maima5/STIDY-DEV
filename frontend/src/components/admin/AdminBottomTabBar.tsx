import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Feather } from '@expo/vector-icons';
import { Href, router } from 'expo-router';
import { AdminColors } from '@/constants/admin-theme';

type Tab = { label: string; href: string; icon: keyof typeof Feather.glyphMap };

export const ADMIN_TABS: Record<string, Tab> = {
  index: { label: 'Beranda', href: '/admin', icon: 'home' },
  users: { label: 'Pengguna', href: '/admin/users', icon: 'users' },
  activity: { label: 'Aktivitas', href: '/admin/activity', icon: 'activity' },
  profile: { label: 'Profil', href: '/admin/profile', icon: 'user' },
};

export const ADMIN_TAB_PATHS = Object.values(ADMIN_TABS).map((t) => t.href);

/** Tinggi tab bar tanpa padding bawah: paddingTop 10 + pill 32 + gap 4 + label 14. */
export const ADMIN_TAB_BAR_BASE = 60;

/** Bottom navigation admin (bagian 2.2). */
export default function AdminBottomTabBar({ state }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route, index) => {
        const tab = ADMIN_TABS[route.name];
        if (!tab) return null;
        const focused = state.index === index;
        const color = focused ? AdminColors.primary : AdminColors.muted;
        return (
          <Pressable
            key={route.key}
            style={styles.item}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            onPress={() => router.navigate(tab.href as Href)}
          >
            <View style={[styles.pill, focused && styles.pillActive]}>
              <Feather name={tab.icon} size={22} color={color} />
            </View>
            <Text style={[styles.label, { color }, focused && { fontWeight: '700' }]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row', paddingTop: 10, backgroundColor: AdminColors.surface,
    borderTopWidth: 1, borderTopColor: AdminColors.border,
  },
  item: { flex: 1, alignItems: 'center', gap: 4 },
  pill: { width: 56, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pillActive: { backgroundColor: AdminColors.mint },
  label: { fontSize: 11, lineHeight: 14 },
});
