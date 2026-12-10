import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Animated, Dimensions, KeyboardAvoidingView, Modal, Platform, Pressable, StyleProp, StyleSheet, View, ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AdminColors, AdminRadius } from '@/constants/admin-theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Saat true (tombol loading), tap latar dan tombol back tidak menutup sheet. */
  locked?: boolean;
  /** Dipanggil setelah animasi tutup selesai. */
  onClosed?: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Lapisan tambahan di atas sheet (mis. toast error). */
  overlay?: ReactNode;
};

/** Bottom sheet admin: handle, radius atas 24, latar overlay, naik dari bawah (bagian 2.6). */
export default function BottomSheet({ visible, onClose, locked, onClosed, children, style, overlay }: Props) {
  const insets = useSafeAreaInsets();
  const [progress] = useState(() => new Animated.Value(0));
  const [mounted, setMounted] = useState(visible);
  const onClosedRef = useRef(onClosed);

  useEffect(() => { onClosedRef.current = onClosed; }, [onClosed]);

  // pasang Modal saat sheet dibuka; dilepas setelah animasi tutup selesai
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (visible) {
      Animated.timing(progress, { toValue: 1, duration: 260, useNativeDriver: true }).start();
    } else {
      Animated.timing(progress, { toValue: 0, duration: 220, useNativeDriver: true }).start(({ finished }) => {
        if (finished) {
          setMounted(false);
          onClosedRef.current?.();
        }
      });
    }
  }, [visible, progress]);

  const requestClose = () => {
    if (!locked) onClose();
  };

  const screenH = Dimensions.get('window').height;
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [screenH, 0] });

  return (
    <Modal transparent visible={mounted} animationType="none" statusBarTranslucent onRequestClose={requestClose}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: progress }]}>
        <Pressable style={{ flex: 1 }} onPress={requestClose} accessibilityLabel="Tutup" />
      </Animated.View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.wrap}
        pointerEvents="box-none"
      >
        <Animated.View
          style={[
            styles.sheet,
            { paddingBottom: 32 + insets.bottom, transform: [{ translateY }] },
            style,
          ]}
        >
          <View style={styles.handle} />
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
      {overlay}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: AdminColors.overlay },
  wrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: AdminColors.surface, borderTopLeftRadius: AdminRadius.sheet, borderTopRightRadius: AdminRadius.sheet,
    paddingTop: 12, paddingHorizontal: 20, gap: 16,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 999, backgroundColor: AdminColors.handle },
});
