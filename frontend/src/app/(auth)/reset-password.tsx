// Dibuka dari tautan email "Atur ulang kata sandi": /reset-password?token=...
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import AuthScreen from '@/components/auth/AuthScreen';
import TextField from '@/components/ui/TextField';
import PrimaryButton from '@/components/ui/PrimaryButton';
import { Colors, Radius } from '@/constants/auth-theme';
import { passwordError } from '@/utils/validators';
import { ApiError, resetPassword } from '@/services/auth';

export default function ResetPasswordScreen() {
  const { token = '' } = useLocalSearchParams<{ token: string }>();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; general?: string }>({});
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    const next = {
      password: passwordError(password),
      confirm: confirm !== password ? 'Konfirmasi kata sandi tidak cocok.' : undefined,
      general: token ? undefined : 'Tautan tidak lengkap. Minta tautan baru dari halaman Lupa Kata Sandi.',
    };
    setErrors(next);
    if (next.password || next.confirm || next.general) return;

    try {
      setLoading(true);
      await resetPassword(token, password);
      Alert.alert('Berhasil', 'Kata sandi berhasil diatur ulang. Silakan masuk dengan kata sandi baru.', [
        { text: 'Masuk', onPress: () => router.replace('/login') },
      ]);
    } catch (err) {
      setErrors({ general: err instanceof ApiError ? err.message : 'Gagal mengatur ulang kata sandi. Coba lagi.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen ring="bottom" footer="S-Tidy  •  Fokus lebih baik setiap hari">
      <View style={styles.hero}>
        <LinearGradient colors={[Colors.primaryLight, Colors.primaryDark]} style={styles.heroIcon}>
          <Feather name="key" size={34} color="#fff" />
        </LinearGradient>
        <Text style={styles.eyebrow}>PEMULIHAN AKUN</Text>
        <Text style={styles.title}>Kata Sandi Baru</Text>
        <Text style={styles.subtitle}>
          Gunakan minimal 8 karakter dengan huruf besar, huruf kecil, dan angka.
        </Text>
      </View>

      <View style={styles.card}>
        <TextField
          label="Kata sandi baru"
          icon="lock"
          placeholder="Minimal 8 karakter"
          value={password}
          onChangeText={(t) => { setPassword(t); if (errors.password) setErrors((e) => ({ ...e, password: undefined })); }}
          error={errors.password}
          secureTextEntry
          autoCapitalize="none"
        />
        <TextField
          label="Konfirmasi kata sandi"
          icon="lock"
          placeholder="Ulangi kata sandi baru"
          value={confirm}
          onChangeText={(t) => { setConfirm(t); if (errors.confirm) setErrors((e) => ({ ...e, confirm: undefined })); }}
          error={errors.confirm}
          secureTextEntry
          autoCapitalize="none"
          containerStyle={{ marginTop: 14 }}
        />
        {!!errors.general && <Text style={styles.general}>{errors.general}</Text>}
        <View style={{ marginTop: 18 }}>
          <PrimaryButton label="Simpan Kata Sandi" icon="check" onPress={onSubmit} loading={loading} />
        </View>
      </View>

      <View style={styles.bottom}>
        <Text style={styles.muted}>Tautan kedaluwarsa? </Text>
        <Pressable onPress={() => router.replace('/forgot-password')}>
          <Text style={styles.link}>Kirim ulang</Text>
        </Pressable>
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: 8, marginBottom: 24 },
  heroIcon: { width: 84, height: 84, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  eyebrow: { fontSize: 11, letterSpacing: 2, fontWeight: '700', color: Colors.primary, marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '800', color: Colors.text },
  subtitle: { fontSize: 13.5, color: Colors.muted, textAlign: 'center', marginTop: 10, lineHeight: 20 },
  card: {
    backgroundColor: Colors.card, borderRadius: Radius.card, padding: 20,
    shadowColor: '#0F3D31', shadowOpacity: 0.08, shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 }, elevation: 4,
  },
  general: { fontSize: 12, color: Colors.error, marginTop: 12, textAlign: 'center' },
  bottom: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  muted: { fontSize: 13, color: Colors.muted },
  link: { fontSize: 13, fontWeight: '700', color: Colors.primary },
});
