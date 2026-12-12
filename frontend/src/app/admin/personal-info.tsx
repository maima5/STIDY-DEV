import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePreventRemove } from 'expo-router';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import AdminStackHeader, { goBackToProfile } from '@/components/admin/AdminStackHeader';
import Button from '@/components/admin/Button';
import FormField from '@/components/admin/FormField';
import { requestEmailChange } from '@/services/admin';
import { isValidEmail, NAME_REGEX } from '@/utils/validators';

/** Lama state "berhasil" pada tombol sebelum kembali. */
const SUCCESS_HOLD = 600;

/** Layar Informasi pribadi (bagian 6.5). */
export default function PersonalInfoScreen() {
  const { profile, saveProfileName, showToast, openDialog, openSheet, handleError } = useAdmin();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(profile?.name ?? '');
  const [email, setEmail] = useState(profile?.email ?? '');
  const [ready, setReady] = useState(!!profile);
  const [emailError, setEmailError] = useState<string>();
  const [nameError, setNameError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  // isi form saat profil baru selesai dimuat
  if (profile && !ready) {
    setReady(true);
    setName(profile.name);
    setEmail(profile.email);
  }

  const nameChanged = !!profile && name.trim() !== profile.name;
  const emailChanged = !!profile && email.trim().toLowerCase() !== profile.email.toLowerCase();
  const dirty = nameChanged || emailChanged;

  // kembali saat ada perubahan belum disimpan -> dialog Buang perubahan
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
    if (!profile || loading || done) return;
    if (!name.trim()) return;
    if (nameChanged && !NAME_REGEX.test(name.trim())) {
      setNameError('Nama minimal 2 karakter dan hanya boleh huruf, spasi, titik, apostrof, atau strip.');
      return;
    }
    setNameError(undefined);
    if (emailChanged && !isValidEmail(email)) {
      setEmailError('Masukkan alamat email yang valid.');
      return;
    }
    setEmailError(undefined);
    setLoading(true);

    if (nameChanged) {
      const ok = await saveProfileName(name.trim());
      if (!ok) {
        setLoading(false);
        return;
      }
    }

    if (emailChanged) {
      // email baru berlaku setelah tautan verifikasi dibuka
      try {
        await requestEmailChange(email.trim());
        openSheet({ type: 'verifyEmail', email: email.trim() });
      } catch (err) {
        handleError(err);
      }
      setLoading(false);
      return;
    }

    setLoading(false);
    setDone(true);
    showToast({ kind: 'success', message: 'Perubahan profil berhasil disimpan.' });
    timer.current = setTimeout(goBackToProfile, SUCCESS_HOLD);
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <AdminStackHeader title="Informasi pribadi" onBack={goBackToProfile} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <FormField
            label="Nama"
            value={name}
            onChangeText={(t) => { setName(t); if (nameError) setNameError(undefined); }}
            autoCapitalize="words"
            editable={!loading && !done}
            error={nameError}
          />
          <FormField
            label="Email"
            value={email}
            onChangeText={(t) => { setEmail(t); if (emailError) setEmailError(undefined); }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading && !done}
            error={emailError}
          />
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Button
            variant="wide"
            label="Simpan Perubahan"
            onPress={onSave}
            disabled={!dirty || !name.trim()}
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
