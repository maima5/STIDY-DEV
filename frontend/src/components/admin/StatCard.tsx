import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AdminColors } from '@/constants/admin-theme';

type Props = {
  icon: keyof typeof Feather.glyphMap;
  iconColor: string;
  tileBg: string;
  borderColor: string;
  label: string;
  value: string;
  unit: string;
  onPress?: () => void;
};

/** Kartu statistik ringkas (ikon kiri, angka kanan) dengan border berwarna sesuai tema. */
export default function StatCard({ icon, iconColor, tileBg, borderColor, label, value, unit, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.card, { borderColor }, pressed && { opacity: 0.85 }]}
    >
      <View style={[styles.tile, { backgroundColor: tileBg }]}>
        <Feather name={icon} size={17} color={iconColor} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.label} numberOfLines={1}>{label}</Text>
        <View style={styles.valueRow}>
          <Text style={styles.value} numberOfLines={1}>{value}</Text>
          <Text style={styles.unit} numberOfLines={1}>{unit}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // tanpa aspectRatio: kartu persegi menjadi raksasa di layar lebar (web/tablet)
  card: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16,
    backgroundColor: AdminColors.surface, borderWidth: 1, paddingVertical: 12, paddingHorizontal: 12, minHeight: 72,
  },
  tile: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 11.5, fontWeight: '700', color: AdminColors.muted },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: 2 },
  value: { fontSize: 20, fontWeight: '800', color: AdminColors.text },
  unit: { fontSize: 11, color: AdminColors.muted, flexShrink: 1 },
});
