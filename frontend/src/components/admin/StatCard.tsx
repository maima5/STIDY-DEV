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

/** Kartu statistik persegi dengan border berwarna sesuai tema (bagian 3.3). */
export default function StatCard({ icon, iconColor, tileBg, borderColor, label, value, unit, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.card, { borderColor }, pressed && { opacity: 0.85 }]}
    >
      <View style={[styles.tile, { backgroundColor: tileBg }]}>
        <Feather name={icon} size={20} color={iconColor} />
      </View>
      <View>
        <Text style={styles.label} numberOfLines={1}>{label}</Text>
        <View style={styles.valueRow}>
          <Text style={styles.value}>{value}</Text>
          <Text style={styles.unit}>{unit}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1, aspectRatio: 1, borderRadius: 20, backgroundColor: AdminColors.surface, borderWidth: 1,
    padding: 16, justifyContent: 'space-between',
  },
  tile: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 13, fontWeight: '700', color: AdminColors.text },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: 2 },
  value: { fontSize: 26, fontWeight: '800', color: AdminColors.text },
  unit: { fontSize: 12, color: AdminColors.text },
});
