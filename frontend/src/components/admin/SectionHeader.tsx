import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AdminColors } from '@/constants/admin-theme';

type Props = {
  eyebrow: string;
  title: string;
  action?: string;
  onActionPress?: () => void;
};

/** Header section admin: eyebrow, judul 18/800, link di kanan. */
export default function SectionHeader({ eyebrow, title, action, onActionPress }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <View style={styles.row}>
        <Text style={styles.title}>{title}</Text>
        {!!action && (
          <Pressable onPress={onActionPress} hitSlop={8}>
            <Text style={styles.action}>{action}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 28, marginBottom: 14 },
  eyebrow: { fontSize: 10.5, letterSpacing: 1.5, fontWeight: '700', color: AdminColors.muted, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 18, fontWeight: '800', color: AdminColors.text },
  action: { fontSize: 12, fontWeight: '700', color: AdminColors.primary },
});
