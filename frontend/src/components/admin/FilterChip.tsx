import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import { AdminColors } from '@/constants/admin-theme';

type Props = {
  label: string;
  count?: string;
  active: boolean;
  onPress: () => void;
  /** 'md' = chip layar (tinggi 36), 'sm' = chip sheet Notifikasi (padding 8/14). */
  size?: 'md' | 'sm';
  style?: StyleProp<ViewStyle>;
};

/** Chip filter. Terpilih: latar primary, teks putih. */
export default function FilterChip({ label, count, active, onPress, size = 'md', style }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, size === 'sm' && styles.sm, active ? styles.active : styles.idle, style]}
    >
      <Text style={[styles.label, size === 'sm' && styles.smLabel, { color: active ? AdminColors.white : AdminColors.text }]}>
        {label}
      </Text>
      {count !== undefined && (
        <Text style={[styles.count, { color: active ? AdminColors.white85 : AdminColors.muted }]}>{count}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 36, paddingHorizontal: 14, borderRadius: 999, flexDirection: 'row',
    alignItems: 'center', gap: 6,
  },
  sm: { height: undefined, paddingVertical: 8 },
  active: { backgroundColor: AdminColors.primary },
  idle: { backgroundColor: AdminColors.surface, borderWidth: 1, borderColor: AdminColors.border },
  label: { fontSize: 13, fontWeight: '700' },
  smLabel: { fontWeight: '600' },
  count: { fontSize: 12 },
});
