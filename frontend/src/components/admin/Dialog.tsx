import { ReactNode } from 'react';
import { Modal, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { AdminColors, AdminRadius } from '@/constants/admin-theme';

type Props = {
  visible: boolean;
  tileBg: string;
  icon: ReactNode;
  title: string;
  text: string;
  /** Konten tambahan di antara teks dan tombol. */
  children?: ReactNode;
  actions: ReactNode;
  /** Tombol back Android. Tap di luar dialog tidak menutup dialog. */
  onBack?: () => void;
};

/** Dialog admin: tile ikon, judul, teks, tombol (bagian 2.7). */
export default function Dialog({ visible, tileBg, icon, title, text, children, actions, onBack }: Props) {
  const { width } = useWindowDimensions();
  return (
    <Modal transparent visible={visible} animationType="fade" statusBarTranslucent onRequestClose={() => onBack?.()}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { width: Math.min(width - 48, 360) }]}>
          <View style={[styles.tile, { backgroundColor: tileBg }]}>{icon}</View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.text}>{text}</Text>
          {children}
          <View style={styles.actions}>{actions}</View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: AdminColors.overlay, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: AdminColors.surface, borderRadius: AdminRadius.dialog, padding: 24,
    alignItems: 'center', gap: 12,
  },
  tile: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '800', color: AdminColors.text, textAlign: 'center' },
  text: { fontSize: 13, lineHeight: 19, color: AdminColors.muted, textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: 4, marginTop: 4 },
});
