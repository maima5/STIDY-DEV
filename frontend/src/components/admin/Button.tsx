import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AdminColors, AdminRadius } from '@/constants/admin-theme';

export type ButtonVariant = 'primary' | 'danger' | 'secondary' | 'wide';

type Props = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  loadingLabel?: string;
  success?: boolean;
  successLabel?: string;
  disabled?: boolean;
  /** Ikon di tile kanan (khusus varian Wide). */
  icon?: keyof typeof Feather.glyphMap;
  style?: StyleProp<ViewStyle>;
};

const LOADING_LABEL: Record<ButtonVariant, string> = {
  primary: 'Menyimpan…',
  danger: 'Memproses…',
  secondary: 'Memuat…',
  wide: 'Menyimpan…',
};

const SUCCESS_LABEL: Record<ButtonVariant, string> = {
  primary: 'Tersimpan',
  danger: 'Dinonaktifkan',
  secondary: '',
  wide: 'Tersimpan',
};

/** Tombol admin dengan 5 state: default, ditekan, loading, nonaktif, berhasil (bagian 2.5). */
export default function Button({
  label, onPress, variant = 'primary', loading, loadingLabel, success, successLabel, disabled, icon = 'check', style,
}: Props) {
  // saat loading atau berhasil tombol tidak bisa ditekan lagi
  const blocked = disabled || loading || success;
  const isSecondary = variant === 'secondary';
  const isWide = variant === 'wide';
  const isDanger = variant === 'danger';

  const fg = isSecondary
    ? disabled ? AdminColors.secondaryDisabledText : success ? AdminColors.primary : AdminColors.text
    : AdminColors.white;

  const text = loading
    ? loadingLabel ?? LOADING_LABEL[variant]
    : success ? successLabel ?? (SUCCESS_LABEL[variant] || label) : label;

  return (
    <Pressable
      onPress={onPress}
      disabled={blocked}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!blocked, busy: !!loading }}
      style={({ pressed }) => {
        const down = pressed && !blocked;
        let bg: string = 'transparent';
        let border: string | undefined;
        if (isSecondary) {
          border = disabled ? AdminColors.greyTile : success ? AdminColors.primary : AdminColors.border;
          if (down) bg = AdminColors.secondaryPressed;
        } else if (isDanger) {
          bg = disabled ? AdminColors.dangerDisabled : down ? AdminColors.dangerPressed : AdminColors.danger;
        } else {
          bg = disabled ? AdminColors.primaryDisabled : down ? AdminColors.primaryPressed : AdminColors.primary;
        }
        return [
          styles.base,
          isWide && styles.wide,
          { backgroundColor: bg },
          border ? { borderWidth: 1, borderColor: border } : null,
          loading && variant === 'primary' && { opacity: 0.85 },
          down && { transform: [{ scale: 0.98 }] },
          style,
        ];
      }}
    >
      {isWide ? (
        <>
          <Text style={styles.wideLabel} numberOfLines={1}>{text}</Text>
          <View style={styles.wideTile}>
            {loading
              ? <ActivityIndicator size="small" color={AdminColors.white} />
              : <Feather name={success ? 'check' : icon} size={18} color={AdminColors.white} />}
          </View>
        </>
      ) : (
        <>
          {loading && <ActivityIndicator size="small" color={fg} />}
          {success && !loading && <Feather name="check" size={18} color={fg} />}
          <Text style={[styles.label, { color: fg }]} numberOfLines={1}>{text}</Text>
        </>
      )}
    </Pressable>
  );
}

/** Tombol teks tanpa latar (13/700 primary, tinggi 40). */
export function TextButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      style={({ pressed }) => [styles.textBtn, (pressed || disabled) && { opacity: 0.6 }]}
    >
      <Text style={styles.textBtnLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 48, borderRadius: AdminRadius.button, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16,
  },
  label: { fontSize: 14, fontWeight: '600' },
  wide: { height: 52, justifyContent: 'space-between', paddingLeft: 16, paddingRight: 8 },
  wideLabel: { flex: 1, fontSize: 14, fontWeight: '700', color: AdminColors.white },
  wideTile: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: AdminColors.white18,
    alignItems: 'center', justifyContent: 'center',
  },
  textBtn: { height: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  textBtnLabel: { fontSize: 13, fontWeight: '700', color: AdminColors.primary },
});
