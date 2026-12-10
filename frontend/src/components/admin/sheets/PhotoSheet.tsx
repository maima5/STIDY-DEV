import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import Button from '@/components/admin/Button';

/** Sheet Foto profil (bagian 8.9). */
export default function PhotoSheet() {
  const { closeSheet } = useAdmin();

  // TODO: belum ada paket kamera atau galeri di proyek. Opsi hanya menutup sheet.
  const options: { icon: keyof typeof Feather.glyphMap; label: string; danger?: boolean }[] = [
    { icon: 'camera', label: 'Ambil foto' },
    { icon: 'image', label: 'Pilih dari galeri' },
    { icon: 'trash-2', label: 'Hapus foto', danger: true },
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
            onPress={() => closeSheet()}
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
