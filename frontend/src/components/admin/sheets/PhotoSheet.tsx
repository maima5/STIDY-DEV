import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import Button from '@/components/admin/Button';
import * as ImagePicker from 'expo-image-picker';

/** Sheet Foto profil (bagian 8.9). */
export default function PhotoSheet() {
  const { closeSheet, saveAvatar, profile, showToast } = useAdmin();

  const pick = async (source: 'camera' | 'library') => {
    const perm = source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast({ kind: 'error', icon: 'alert-circle', title: 'Izin ditolak', sub: 'Berikan izin akses untuk memilih foto.' });
      return;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 };
    const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets?.[0]) return;
    closeSheet();
    await saveAvatar(res.assets[0].uri);
  };

  const options: { icon: keyof typeof Feather.glyphMap; label: string; danger?: boolean; onPress: () => void }[] = [
    { icon: 'camera', label: 'Ambil foto', onPress: () => void pick('camera') },
    { icon: 'image', label: 'Pilih dari galeri', onPress: () => void pick('library') },
    ...(profile?.avatarUri
      ? [{ icon: 'trash-2' as const, label: 'Hapus foto', danger: true, onPress: () => { closeSheet(); void saveAvatar(null); } }]
      : []),
  ];

  return (
    <>
      <View style={{ gap: 4 }}>
        <Text style={styles.title}>Foto profil</Text>
        <Text style={styles.sub}>Foto terlihat oleh admin lain di log aktivitas.</Text>
      </View>
      <View style={{ gap: 8 }}>
        {options.map((o) => (
          <Pressable
            key={o.label}
            onPress={o.onPress}
            style={({ pressed }) => [styles.option, pressed && { backgroundColor: AdminColors.bg }]}
          >
            <View style={[styles.tile, { backgroundColor: o.danger ? AdminColors.dangerSoft : AdminColors.mint }]}>
              <Feather name={o.icon} size={18} color={o.danger ? AdminColors.danger : AdminColors.primary} />
            </View>
            <Text style={[styles.label, o.danger && { color: AdminColors.danger }]}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
      <Button label="Batal" variant="secondary" onPress={() => closeSheet()} />
    </>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: '800', color: AdminColors.text },
  sub: { fontSize: 12, color: AdminColors.muted },
  option: {
    height: 56, borderRadius: 14, borderWidth: 1, borderColor: AdminColors.border, padding: 12,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  tile: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14, fontWeight: '600', color: AdminColors.text },
});
