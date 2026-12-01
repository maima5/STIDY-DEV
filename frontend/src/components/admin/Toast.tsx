import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { usePathname } from 'expo-router';
import { AdminColors } from '@/constants/admin-theme';
import { ToastState, useAdmin } from '@/context/admin-context';
import { ADMIN_TAB_BAR_BASE, ADMIN_TAB_PATHS } from '@/components/admin/AdminBottomTabBar';

/** Tampilan satu toast, muncul dengan fade dan geser naik (bagian 2.8). */
export function ToastView({ toast, onHide }: { toast: ToastState; onHide: (id: number) => void }) {
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  }, [toast.id, anim]);

  const style = {
    opacity: anim,
    transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
  };

  if (toast.kind === 'success') {
    return (
      <Animated.View style={[styles.toast, styles.success, style]} accessibilityLiveRegion="polite">
        <View style={styles.checkCircle}>
          <Feather name="check" size={14} color={AdminColors.white} />
        </View>
        <Text style={styles.successText}>{toast.message}</Text>
        {toast.action && (
          <Pressable
            hitSlop={8}
            onPress={() => {
              const action = toast.action;
              onHide(toast.id);
              action?.onPress();
            }}
          >
            <Text style={styles.actionText}>{toast.action.label}</Text>
          </Pressable>
        )}
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[styles.toast, styles.error, style]} accessibilityLiveRegion="assertive">
      <View style={styles.errorCircle}>
        <Feather name={toast.icon} size={16} color={AdminColors.white} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.errorTitle}>{toast.title}</Text>
        <Text style={styles.errorSub}>{toast.sub}</Text>
      </View>
      <Pressable
        style={({ pressed }) => [styles.retry, pressed && { opacity: 0.7 }]}
        onPress={() => {
          const retry = toast.onRetry;
          onHide(toast.id);
          retry?.();
        }}
      >
        <Text style={styles.retryText}>Coba lagi</Text>
      </Pressable>
    </Animated.View>
  );
}

/**
 * Host toast. 'screen' tampil 16px di atas bottom nav (atau di atas safe area pada layar tumpuk),
 * 'sheet' tampil di atas sheet yang sedang terbuka.
 */
export default function ToastHost({ placement = 'screen' }: { placement?: 'screen' | 'sheet' }) {
  const { toast, hideToast, sheet } = useAdmin();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();

  if (!toast) return null;
  // saat sheet terbuka, toast ditampilkan oleh host di dalam sheet agar tidak tertutup
  if (placement === 'screen' && sheet) return null;

  const onTab = ADMIN_TAB_PATHS.includes(pathname);
  const pos = placement === 'sheet'
    ? { top: insets.top + 16 }
    : { bottom: (onTab ? ADMIN_TAB_BAR_BASE + Math.max(insets.bottom, 10) : insets.bottom) + 16 };

  return (
    <View style={[styles.host, pos]} pointerEvents="box-none">
      <ToastView toast={toast} onHide={hideToast} />
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 20, right: 20 },
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14,
    paddingVertical: 12, paddingHorizontal: 16,
  },
  success: { backgroundColor: AdminColors.dark },
  checkCircle: {
    width: 24, height: 24, borderRadius: 12, backgroundColor: AdminColors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  successText: { flex: 1, fontSize: 13, fontWeight: '600', color: AdminColors.white },
  actionText: { fontSize: 13, fontWeight: '700', color: AdminColors.toastAction },
  error: { backgroundColor: AdminColors.dangerSoft, borderWidth: 1, borderColor: AdminColors.dangerBorder },
  errorCircle: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: AdminColors.danger,
    alignItems: 'center', justifyContent: 'center',
  },
  errorTitle: { fontSize: 13, fontWeight: '700', color: AdminColors.danger },
  errorSub: { fontSize: 12, color: AdminColors.text, marginTop: 1 },
  retry: {
    height: 32, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: AdminColors.danger,
    alignItems: 'center', justifyContent: 'center',
  },
  retryText: { fontSize: 12, fontWeight: '700', color: AdminColors.danger },
});
