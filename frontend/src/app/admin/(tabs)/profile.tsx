import { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import AdminHeader from '@/components/admin/AdminHeader';
import Pill from '@/components/admin/Pill';
import { logout } from '@/services/auth';
import { formatNumber } from '@/utils/admin-format';

export default function AdminProfileScreen() {
  const { profile, summary, notifEnabled, setNotifEnabled, openSheet } = useAdmin();

  const onLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const cols = [
    { label: 'Tindakan', value: summary?.total ?? 0, color: AdminColors.text },
    { label: 'Dinonaktifkan', value: summary?.deactivated ?? 0, color: AdminColors.danger },
    { label: 'Diaktifkan', value: summary?.activated ?? 0, color: AdminColors.primary },
  ];

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <AdminHeader />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* identitas */}
        <View style={styles.identity}>
          <View style={styles.halo} />
          <Pressable onPress={() => openSheet({ type: 'photo' })} accessibilityLabel="Ubah foto profil">
            <View style={styles.avatar}>
              {profile?.avatarUri ? (
              <Image source={{ uri: profile.avatarUri }} style={StyleSheet.absoluteFill} />
            ) : (
              <Text style={styles.avatarText}>{profile?.initials ?? 'AD'}</Text>
            )}
            </View>
            <View style={styles.editBadge}>
              <Feather name="edit-2" size={12} color={AdminColors.white} />
            </View>
          </Pressable>
          <Text style={styles.name}>{profile?.name ?? 'Admin S-Tidy'}</Text>
          <Pill variant="admin" style={{ alignSelf: 'center' }} />
          <View style={styles.emailChip}>
            <Feather name="mail" size={14} color={AdminColors.text} />
            <Text style={styles.emailText}>{profile?.email ?? 'admin@stidy.id'}</Text>
          </View>
        </View>

        {/* minggu ini */}
        <View style={styles.week}>
          <Text style={styles.eyebrow}>MINGGU INI</Text>
          <View style={styles.cols}>
            {cols.map((c, i) => (
              <View key={c.label} style={[styles.col, i > 0 && styles.colBorder]}>
                <Text style={[styles.colValue, { color: c.color }]}>{formatNumber(c.value)}</Text>
                <Text style={styles.colLabel}>{c.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* pengaturan akun */}
        <Text style={styles.sectionTitle}>Pengaturan akun</Text>
        <View style={styles.card}>
          <SettingRow
            icon="user" title="Informasi pribadi" sub="Nama dan alamat email"
            onPress={() => router.push('/admin/personal-info')}
          />
          <SettingRow
            icon="bell" title="Notifikasi" sub="Pemberitahuan aktivitas akun"
            right={
              <Switch
                value={notifEnabled}
                onValueChange={setNotifEnabled}
                trackColor={{ false: AdminColors.handle, true: AdminColors.primary }}
                thumbColor={AdminColors.white}
                ios_backgroundColor={AdminColors.handle}
                // react-native-web memakai activeThumbColor untuk thumb saat aktif
                {...(Platform.OS === 'web' ? { activeThumbColor: AdminColors.white } : null)}
              />
            }
          />
          <SettingRow
            icon="lock" title="Keamanan akun" sub="Kata sandi akun admin" last
            onPress={() => router.push('/admin/security')}
          />
        </View>

        {/* lainnya */}
        <Text style={styles.sectionTitle}>Lainnya</Text>
        <View style={styles.card}>
          <SettingRow
            icon="help-circle" title="Pusat bantuan" sub="Panduan penggunaan panel admin" last
            onPress={() => router.push('/admin/help-center')}
          />
        </View>

        <Pressable style={({ pressed }) => [styles.logout, pressed && { backgroundColor: AdminColors.bg }]} onPress={onLogout}>
          <Feather name="log-in" size={18} color={AdminColors.danger} />
          <Text style={styles.logoutText}>Keluar dari akun</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingRow({ icon, title, sub, right, onPress, last }: {
  icon: keyof typeof Feather.glyphMap; title: string; sub: string; right?: ReactNode; onPress?: () => void; last?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, !last && styles.rowBorder, pressed && { backgroundColor: AdminColors.bg }]}
    >
      <View style={styles.rowTile}>
        <Feather name={icon} size={18} color={AdminColors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowSub}>{sub}</Text>
      </View>
      {right ?? <Feather name="chevron-right" size={20} color={AdminColors.muted} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: AdminColors.surface },
  scrollView: { flex: 1, backgroundColor: AdminColors.bg },
  // layar lebar (web/tablet): konten dibatasi agar kartu tidak melebar
  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32, width: '100%', maxWidth: 640, alignSelf: 'center' },
  eyebrow: { fontSize: 10.5, letterSpacing: 1.5, fontWeight: '700', color: AdminColors.muted },

  identity: {
    backgroundColor: AdminColors.surface, borderWidth: 1, borderColor: AdminColors.border, borderRadius: 20,
    padding: 20, alignItems: 'center', overflow: 'hidden', gap: 8,
  },
  halo: {
    position: 'absolute', top: -80, width: 150, height: 150, borderRadius: 75, backgroundColor: AdminColors.mint,
  },
  avatar: { overflow: 'hidden',
    width: 64, height: 64, borderRadius: 18, backgroundColor: AdminColors.avatar,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: '800', color: AdminColors.white },
  editBadge: {
    position: 'absolute', right: -6, bottom: -6, width: 24, height: 24, borderRadius: 12,
    backgroundColor: AdminColors.dark, borderWidth: 2, borderColor: AdminColors.surface,
    alignItems: 'center', justifyContent: 'center',
  },
  name: { fontSize: 18, fontWeight: '800', color: AdminColors.text, marginTop: 6 },
  emailChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: AdminColors.bg,
    borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12,
  },
  emailText: { fontSize: 12, fontWeight: '600', color: AdminColors.text },

  week: {
    marginTop: 16, backgroundColor: AdminColors.surface, borderWidth: 1, borderColor: AdminColors.border,
    borderRadius: 20, padding: 16, gap: 10,
  },
  cols: { flexDirection: 'row' },
  col: { flex: 1, alignItems: 'center', gap: 2 },
  colBorder: { borderLeftWidth: 1, borderLeftColor: AdminColors.border },
  colValue: { fontSize: 22, fontWeight: '800' },
  colLabel: { fontSize: 11, color: AdminColors.muted },

  sectionTitle: { fontSize: 14, fontWeight: '800', color: AdminColors.text, marginTop: 20, marginBottom: 10 },
  card: {
    backgroundColor: AdminColors.surface, borderWidth: 1, borderColor: AdminColors.border,
    borderRadius: 20, overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: AdminColors.border },
  rowTile: {
    width: 36, height: 36, borderRadius: 12, backgroundColor: AdminColors.mint,
    alignItems: 'center', justifyContent: 'center',
  },
  rowTitle: { fontSize: 14, fontWeight: '700', color: AdminColors.text },
  rowSub: { fontSize: 11, color: AdminColors.muted, marginTop: 2 },

  logout: {
    marginTop: 16, height: 48, borderRadius: 14, borderWidth: 1, borderColor: AdminColors.border,
    backgroundColor: AdminColors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  logoutText: { fontSize: 14, fontWeight: '700', color: AdminColors.danger },
});
