import { StyleSheet, Text, TextInput, View } from 'react-native';
import { AdminColors, webNoOutline } from '@/constants/admin-theme';

type Props = {
  value: string;
  onChangeText: (t: string) => void;
  label?: string;
  placeholder?: string;
  editable?: boolean;
};

/** Field alasan opsional (maks. 200 karakter) di sheet Nonaktifkan/Aktifkan. */
export default function ReasonField({
  value, onChangeText, label = 'Alasan (Opsional)', placeholder = 'Tulis Alasan…', editable = true,
}: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={AdminColors.muted}
        maxLength={200}
        multiline
        textAlignVertical="top"
        editable={editable}
      />
      <Text style={styles.hint}>Dicatat di log aktivitas admin.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  label: { fontSize: 12, fontWeight: '700', color: AdminColors.text },
  input: {
    height: 88, borderRadius: 14, borderWidth: 1, borderColor: AdminColors.border,
    backgroundColor: AdminColors.input, padding: 12, fontSize: 13, color: AdminColors.text, ...webNoOutline,
  },
  hint: { fontSize: 11, color: AdminColors.muted },
});
