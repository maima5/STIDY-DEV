import { StyleSheet, Text, View } from 'react-native';
import { AdminColors } from '@/constants/admin-theme';

/** Judul layar tab: eyebrow, judul 26/800, deskripsi 13 muted. */
export default function ScreenTitle({ eyebrow, title, sub }: { eyebrow: string; title: string; sub: string }) {
  return (
    <View>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.sub}>{sub}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  eyebrow: { fontSize: 10.5, letterSpacing: 1.5, fontWeight: '700', color: AdminColors.muted },
  title: { fontSize: 26, fontWeight: '800', color: AdminColors.text, marginTop: 6 },
  sub: { fontSize: 13, color: AdminColors.muted, marginTop: 4 },
});
