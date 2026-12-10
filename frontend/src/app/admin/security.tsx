import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePreventRemove } from 'expo-router';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import AdminStackHeader, { goBackToProfile } from '@/components/admin/AdminStackHeader';
import Button from '@/components/admin/Button';
import FormField from '@/components/admin/FormField';
import { changePassword } from '@/services/admin';
import { isValidPassword } from '@/utils/validators';

const SUCCESS_HOLD = 600;

type Errors = { next?: string; confirm?: string };

/** Layar Keamanan akun: ganti kata sandi admin (bagian 6.5). */
export default function SecurityScreen() {
  const { showToast, openDialog, handleError } = useAdmin();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const dirty = !!(current || next || confirm);
  const filled = !!(current && next && confirm);

  // kembali dengan isian terisi -> dialog Buang perubahan
  usePreventRemove(dirty && !done && !leaving, ({ repeat }) => {
    openDialog({
      type: 'discard',
      onDiscard: () => {
        setLeaving(true);
        repeat();
      },
    });
  });

  const onSave = async () => {
    if (loading || done) return;
    // minimal 8 karakter dan kedua kata sandi baru harus sama
    const nextErrors: Errors = {
      next: isValidPassword(next) ? undefined : 'Gunakan minimal 8 karakter.',
      confirm: confirm === next ? undefined : 'Kata sandi tidak cocok.',
    };
    setErrors(nextErrors);
    if (nextErrors.next || nextErrors.confirm) return;

    setLoading(true);
    try {
      await changePassword(current, next);
    } catch (err) {
      setLoading(false);
      handleError(err);
      return;
    }
    setLoading(false);
    setDone(true);
    showToast({ kind: 'success', message: 'Kata sandi berhasil diperbarui.' });
    timer.current = setTimeout(goBackToProfile, SUCCESS_HOLD);
  };

  const editable = !loading && !done;

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <AdminStackHeader title="Keamanan akun" onBack={goBackToProfile} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <FormField label="Kata sandi saat ini" value={current} onChangeText={setCurrent} secureTextEntry editable={editable} />
          <FormField
            label="Kata sandi baru"
            value={next}
            onChangeText={(t) => { setNext(t); if (errors.next) setErrors((e) => ({ ...e, next: undefined })); }}
            placeholder="Minimal 8 karakter"
            secureTextEntry
            editable={editable}
            error={errors.next}
          />
          <FormField
            label="Ulangi kata sandi baru"
            value={confirm}
            onChangeText={(t) => { setConfirm(t); if (errors.confirm) setErrors((e) => ({ ...e, confirm: undefined })); }}
            secureTextEntry
            editable={editable}
            error={errors.confirm}
          />
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Button
            variant="wide"
            label="Simpan Perubahan"
            onPress={onSave}
            disabled={!filled}
            loading={loading}
            success={done}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: AdminColors.surface },
  scrollView: { flex: 1, backgroundColor: AdminColors.bg },
  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32, gap: 16 },
  footer: { paddingHorizontal: 20, paddingTop: 12, backgroundColor: AdminColors.bg },
});
