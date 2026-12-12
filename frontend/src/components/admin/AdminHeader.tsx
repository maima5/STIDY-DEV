import { Pressable, StyleSheet, Text, View, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';

/** App bar admin: menu, logo, S-Tidy, lonceng, avatar "AD" (bagian 2.1). */
export default function AdminHeader({ showBell = true }: { showBell?: boolean }) {
  const { unreadCount, notifEnabled, profile, setDrawerOpen, setAvatarMenuOpen, openSheet } = useAdmin();
  const showDot = notifEnabled && unreadCount > 0;

  return (
    <View style={styles.row}>
      <View style={styles.left}>
        <Pressable onPress={() => setDrawerOpen(true)} hitSlop={10} accessibilityLabel="Buka menu">
          <Feather name="align-left" size={24} color={AdminColors.text} />
        </Pressable>
        <LinearGradient colors={[AdminColors.logoStart, AdminColors.logoEnd]} style={styles.logo}>
          <Text style={styles.logoText}>S</Text>
        </LinearGradient>
        <Text style={styles.brand}>S-Tidy</Text>
      </View>

      <View style={styles.right}>
        {showBell && (
          <Pressable
            style={({ pressed }) => [styles.bell, pressed && { backgroundColor: AdminColors.bg }]}
            onPress={() => openSheet({ type: 'notifications' })}
            accessibilityLabel="Notifikasi"
          >
            <Feather name="bell" size={20} color={AdminColors.text} />
            {showDot && <View style={styles.dot} />}
          </Pressable>
        )}
        <Pressable style={styles.avatar} onPress={() => setAvatarMenuOpen(true)} accessibilityLabel="Menu akun">
          {profile?.avatarUri ? (
              <Image source={{ uri: profile.avatarUri }} style={StyleSheet.absoluteFill} />
            ) : (
              <Text style={styles.avatarText}>{profile?.initials ?? 'AD'}</Text>
            )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    height: 64, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', backgroundColor: AdminColors.surface,
    borderBottomWidth: 1, borderBottomColor: AdminColors.border,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: AdminColors.white, fontWeight: '800', fontSize: 15 },
  brand: { fontSize: 20, fontWeight: '800', color: AdminColors.text },
  bell: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: AdminColors.surface,
    borderWidth: 1, borderColor: AdminColors.border, alignItems: 'center', justifyContent: 'center',
  },
  // titik 8px + ring 2px (total 12px)
  dot: {
    position: 'absolute', top: 5, right: 5, width: 12, height: 12, borderRadius: 6,
    backgroundColor: AdminColors.danger, borderWidth: 2, borderColor: AdminColors.surface,
  },
  avatar: { overflow: 'hidden',
    width: 40, height: 40, borderRadius: 12, backgroundColor: AdminColors.avatar,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: AdminColors.white, fontWeight: '800', fontSize: 13 },
});
