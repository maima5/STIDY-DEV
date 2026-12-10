import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { AdminColors, AvatarTone, AvatarTones } from '@/constants/admin-theme';
import { avatarToneFor, initials as toInitials } from '@/utils/admin-format';

type Props = {
  name: string;
  /** Id pengguna, untuk memilih warna secara deterministik. */
  id?: string;
  /** Paksa warna tertentu. 'admin' = avatar admin "AD". */
  tone?: AvatarTone | 'admin';
  size?: number;
  /** Default lingkaran penuh. */
  radius?: number;
  fontSize?: number;
  text?: string;
  /** Titik online di kanan bawah. */
  online?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Avatar inisial pengguna atau admin. */
export default function Avatar({ name, id, tone, size = 40, radius, fontSize = 13, text, online, style }: Props) {
  const t = tone ?? avatarToneFor(id ?? name);
  const colors = t === 'admin' ? { bg: AdminColors.avatar, fg: AdminColors.white } : AvatarTones[t];
  return (
    <View style={style}>
      <View
        style={[
          styles.box,
          { width: size, height: size, borderRadius: radius ?? size / 2, backgroundColor: colors.bg },
        ]}
      >
        <Text style={[styles.text, { color: colors.fg, fontSize }]}>{text ?? toInitials(name)}</Text>
      </View>
      {online && <View style={styles.dot} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  text: { fontWeight: '700' },
  dot: {
    position: 'absolute', right: 0, bottom: 0, width: 12, height: 12, borderRadius: 6,
    backgroundColor: AdminColors.primary, borderWidth: 2, borderColor: AdminColors.surface,
  },
});
