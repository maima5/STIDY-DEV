import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AdminColors } from '@/constants/admin-theme';

type Props = {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  sub?: string;
  iconSize?: number;
};

/** Keadaan kosong: ikon dalam lingkaran 56 greyTile, judul 14/700, sub 12 muted. */
export default function EmptyState({ icon, title, sub, iconSize = 28 }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.circle}>
        <Feather name={icon} size={iconSize} color={AdminColors.muted} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {!!sub && <Text style={styles.sub}>{sub}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 40, gap: 6 },
  circle: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: AdminColors.greyTile,
    alignItems: 'center', justifyContent: 'center', marginBottom: 6,
  },
  title: { fontSize: 14, fontWeight: '700', color: AdminColors.text, textAlign: 'center' },
  sub: { fontSize: 12, color: AdminColors.muted, textAlign: 'center' },
});
