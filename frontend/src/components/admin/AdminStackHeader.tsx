import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { AdminColors } from '@/constants/admin-theme';

/** Kembali ke layar sebelumnya, atau ke Profil jika tidak ada riwayat. */
export function goBackToProfile() {
  if (router.canGoBack()) router.back();
  else router.replace('/admin/profile');
}

/** Header layar tumpuk admin: tombol kembali 40x40 + judul 18/800 (bagian 6.5). */
export default function AdminStackHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.row}>
      <Pressable
        style={({ pressed }) => [styles.back, pressed && { backgroundColor: AdminColors.bg }]}
        onPress={onBack}
        hitSlop={6}
        accessibilityLabel="Kembali"
      >
        <Feather name="chevron-left" size={20} color={AdminColors.text} />
      </Pressable>
      <Text style={styles.title} numberOfLines={1}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    height: 64, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: AdminColors.surface, borderBottomWidth: 1, borderBottomColor: AdminColors.border,
  },
  back: {
    width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: AdminColors.border,
    backgroundColor: AdminColors.surface, alignItems: 'center', justifyContent: 'center',
  },
  title: { flex: 1, fontSize: 18, fontWeight: '800', color: AdminColors.text },
});
