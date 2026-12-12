import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import AuthScreen from '@/components/auth/AuthScreen';
import TextField from '@/components/ui/TextField';
import PrimaryButton from '@/components/ui/PrimaryButton';
import Checkbox from '@/components/ui/Checkbox';
import { Colors, Radius } from '@/constants/auth-theme';
import { isValidEmail } from '@/utils/validators';
import { login, logout, getMe, ApiError } from '@/services/auth';

export default function LoginScreen() {
  const { admin } = useLocalSearchParams<{ admin?: string }>();
  const isAdmin = admin === '1';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    const next = {
      email: isValidEmail(email) ? undefined : 'Masukkan alamat email yang valid.',
      password: password.length >= 8 ? undefined : 'Gunakan minimal 8 karakter.',
    };
    setErrors(next);
    if (next.email || next.password) return;

    try {
      setLoading(true);
      setErrors((e) => ({ ...e, general: undefined }));
      await login(email.trim(), password);
      // admin diarahkan ke panel admin, selain itu ke dashboard utama
      const me = await getMe().catch(() => null);
      if (isAdmin && me?.role !== 'admin') {
        await logout();
        setErrors((e) => ({ ...e, general: 'Akun ini bukan akun admin.' }));
        return;
      }
      router.replace(me?.role === 'admin' ? '/admin' : '/home');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors((e) => ({ ...e, general: err.message }));
      } else {
        setErrors((e) => ({ ...e, general: 'Terjadi kesalahan. Coba lagi nanti.' }));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen ring="left" footer="Fokus lebih baik.  •  Belajar lebih teratur.">
      <View style={styles.hero}>
        <LinearGradient colors={[Colors.primaryLight, Colors.primaryDark]} style={styles.heroIcon}>
          <Feather name={isAdmin ? 'shield' : 'lock'} size={24} color="#fff" />
        </LinearGradient>
        <Text style={styles.eyebrow}>{isAdmin ? 'PANEL ADMIN' : 'RUANG BELAJARMU'}</Text>
        <Text style={styles.title}>{isAdmin ? 'Masuk sebagai Admin' : 'Selamat datang kembali'}</Text>
        <Text style={styles.subtitle}>
          {isAdmin
            ? 'Masuk dengan akun admin untuk mengelola pengguna dan aktivitas.'
            : 'Masuk untuk melanjutkan sesi fokus dan melihat progres belajarmu.'}
        </Text>
      </View>

      <View style={styles.card}>
        <TextField
          label="Alamat email"
          icon="mail"
          placeholder="student@university.ac.id"
          value={email}
          onChangeText={(t) => { setEmail(t); if (errors.email) setErrors((e) => ({ ...e, email: undefined })); }}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextField
          label="Kata sandi"
          icon="lock"
          placeholder="Minimal 8 karakter"
          value={password}
          onChangeText={(t) => { setPassword(t); if (errors.password) setErrors((e) => ({ ...e, password: undefined })); }}
          error={errors.password}
          secureTextEntry
        />

        <View style={styles.row}>
          <Checkbox label="Ingat saya" checked={remember} onChange={setRemember} />
          <Pressable onPress={() => router.push('/forgot-password')}>
            <Text style={styles.link}>Lupa kata sandi?</Text>
          </Pressable>
        </View>

        {errors.general ? (
          <Text style={styles.errorText}>{errors.general}</Text>
        ) : null}

        <PrimaryButton label="Masuk" onPress={onSubmit} loading={loading} />

        <View style={styles.bottom}>
          <Text style={styles.muted}>Belum punya akun? </Text>
          <Pressable onPress={() => router.push((isAdmin ? '/register?admin=1' : '/register') as any)}>
            <Text style={styles.link}>{isAdmin ? 'Daftar admin' : 'Buat akun'}</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.adminLinks}>
        {isAdmin ? (
          <Pressable onPress={() => router.replace('/login')}>
            <Text style={styles.adminLink}>← Kembali ke login pengguna</Text>
          </Pressable>
        ) : (
          <>
            <Pressable onPress={() => router.push('/login?admin=1' as any)}>
              <Text style={styles.adminLink}>Login admin</Text>
            </Pressable>
            <Text style={styles.adminDot}>•</Text>
            <Pressable onPress={() => router.push('/register?admin=1' as any)}>
              <Text style={styles.adminLink}>Daftar admin</Text>
            </Pressable>
          </>
        )}
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: 8, marginBottom: 24 },
  heroIcon: {
    width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
    marginBottom: 16, transform: [{ rotate: '-4deg' }],
  },
  eyebrow: { fontSize: 11, letterSpacing: 2, fontWeight: '700', color: Colors.primary, marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '800', color: Colors.text, textAlign: 'center' },
  subtitle: { fontSize: 13.5, color: Colors.muted, textAlign: 'center', marginTop: 8, lineHeight: 20, maxWidth: 280 },
  card: {
    backgroundColor: Colors.card, borderRadius: Radius.card, padding: 20,
    shadowColor: '#0F3D31', shadowOpacity: 0.08, shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 }, elevation: 4,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  link: { fontSize: 12.5, fontWeight: '700', color: Colors.primary },
  bottom: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  muted: { fontSize: 12.5, color: Colors.muted },
  adminLinks: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 20 },
  adminLink: { fontSize: 11, color: Colors.muted, textDecorationLine: 'underline' },
  adminDot: { fontSize: 11, color: Colors.muted },
  errorText: { fontSize: 13, color: '#E53E3E', textAlign: 'center', marginBottom: 12 },
});