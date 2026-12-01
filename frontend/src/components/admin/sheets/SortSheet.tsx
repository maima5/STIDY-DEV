import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import Button from '@/components/admin/Button';
import type { UserSort } from '@/types/admin';

const OPTIONS: { value: UserSort; label: string }[] = [
  { value: 'newest', label: 'Terbaru mendaftar' },
  { value: 'oldest', label: 'Terlama mendaftar' },
  { value: 'name', label: 'Nama (A–Z)' },
  { value: 'last_login', label: 'Login terakhir' },
];

/** Label singkat urutan untuk layar Pengguna. */
export const SORT_LABEL: Record<UserSort, string> = {
  newest: 'Terbaru',
  oldest: 'Terlama',
  name: 'Nama A–Z',
  last_login: 'Login terakhir',
};

/** Sheet Urutkan pengguna (bagian 8.4). Pilihan berlaku setelah Terapkan. */
export default function SortSheet() {
  const { userSort, setUserSort, closeSheet } = useAdmin();
  const [draft, setDraft] = useState<UserSort>(userSort);

  return (
    <>
      <Text style={styles.title}>Urutkan pengguna</Text>
      <View style={styles.list}>
        {OPTIONS.map((o) => {
          const selected = draft === o.value;
          return (
            <Pressable
              key={o.value}
              onPress={() => setDraft(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              style={[styles.option, selected && styles.optionSelected]}
            >
              <Text style={styles.optionText}>{o.label}</Text>
              <View style={[styles.radio, selected && styles.radioOn]}>
                {selected && <View style={styles.radioDot} />}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.actions}>
        <Button label="Reset" variant="secondary" onPress={() => setDraft('newest')} style={{ flex: 1 }} />
        <Button
          label="Terapkan"
          onPress={() => {
            setUserSort(draft);
            closeSheet();
          }}
          style={{ flex: 1 }}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: '800', color: AdminColors.text },
  list: { gap: 8 },
  option: {
    height: 48, borderRadius: 14, borderWidth: 1, borderColor: AdminColors.border, paddingHorizontal: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  optionSelected: { backgroundColor: AdminColors.mint, borderColor: AdminColors.primary },
  optionText: { fontSize: 13, fontWeight: '600', color: AdminColors.text },
  radio: {
    width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: AdminColors.handle,
    alignItems: 'center', justifyContent: 'center',
  },
  radioOn: { backgroundColor: AdminColors.primary, borderColor: AdminColors.primary },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: AdminColors.white },
  actions: { flexDirection: 'row', gap: 12 },
});
