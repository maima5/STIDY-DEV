import { Modal, Pressable, StyleSheet, Text, View, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { AdminColors, AdminShadow } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import { logout } from '@/services/auth';

/** Menu popover di bawah avatar app bar (bagian 2.4). Tap di luar menutup menu. */
export default function AvatarMenu() {
  const { avatarMenuOpen, setAvatarMenuOpen, profile } = useAdmin();
  const insets = useSafeAreaInsets();
  const close = () => setAvatarMenuOpen(false);

  const go = (href: '/admin/profile' | '/admin/security') => {
    close();
    router.navigate(href);
  };

  const onLogout = async () => {
    close();
    await logout();
    router.replace('/login');
  };

  return (
    <Modal transparent visible={avatarMenuOpen} animationType="fade" statusBarTranslucent onRequestClose={close}>
      <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Tutup menu" />
      <View style={[styles.menu, { top: insets.top + 60 }]}>
        <View style={styles.head}>
          <View style={styles.avatar}>
            {profile?.avatarUri ? (
              <Image source={{ uri: profile.avatarUri }} style={StyleSheet.absoluteFill} />
            ) : (
              <Text style={styles.avatarText}>{profile?.initials ?? 'AD'}</Text>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>{profile?.name ?? 'Admin S-Tidy'}</Text>
            <Text style={styles.email} numberOfLines={1}>{profile?.email ?? 'admin@stidy.id'}</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <Item icon="user" label="Profil saya" onPress={() => go('/admin/profile')} />
        <Item icon="lock" label="Keamanan akun" onPress={() => go('/admin/security')} />
        <View style={styles.divider} />
        <Item icon="log-in" label="Keluar" danger onPress={onLogout} />
      </View>
    </Modal>
  );
}

function Item({ icon, label, danger, onPress }: {
  icon: keyof typeof Feather.glyphMap; label: string; danger?: boolean; onPress: () => void;
}) {
  const color = danger ? AdminColors.danger : AdminColors.text;
  return (
    <Pressable style={({ pressed }) => [styles.item, pressed && { backgroundColor: AdminColors.bg }]} onPress={onPress}>
      <Feather name={icon} size={18} color={danger ? AdminColors.danger : AdminColors.muted} />
      <Text style={[styles.itemText, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  menu: {
    position: 'absolute', right: 20, width: 240, borderRadius: 16, backgroundColor: AdminColors.surface,
    borderWidth: 1, borderColor: AdminColors.border, paddingVertical: 6, ...AdminShadow.card,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10 },
  avatar: { overflow: 'hidden',
    width: 36, height: 36, borderRadius: 10, backgroundColor: AdminColors.avatar,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: AdminColors.white, fontWeight: '800', fontSize: 12 },
  name: { fontSize: 14, fontWeight: '700', color: AdminColors.text },
  email: { fontSize: 11, color: AdminColors.muted, marginTop: 1 },
  divider: { height: 1, backgroundColor: AdminColors.border, marginHorizontal: 14, marginVertical: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  itemText: { fontSize: 13, fontWeight: '600' },
});
