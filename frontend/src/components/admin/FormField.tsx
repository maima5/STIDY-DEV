import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { AdminColors, webNoOutline } from '@/constants/admin-theme';

type Props = Omit<TextInputProps, 'style'> & { label: string; error?: string };

/** Field form admin: label 12/700, input tinggi 48 radius 14 (bagian 6.5). */
export default function FormField({ label, error, ...input }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={AdminColors.muted}
        {...input}
        style={[styles.input, !!error && { borderColor: AdminColors.danger }]}
      />
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  label: { fontSize: 12, fontWeight: '700', color: AdminColors.text },
  input: {
    height: 48, borderRadius: 14, borderWidth: 1, borderColor: AdminColors.border,
    backgroundColor: AdminColors.input, paddingHorizontal: 14, fontSize: 14, color: AdminColors.text, ...webNoOutline,
  },
  error: { fontSize: 11, color: AdminColors.danger },
});
