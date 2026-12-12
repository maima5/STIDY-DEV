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
import { isValidEmail, isValidName, passwordError } from '@/utils/validators';
import { register, login, ApiError } from '@/services/auth';

type Errors = {
  email?: string;
  name?: string;
  password?: string;
  confirm?: string;
  adminCode?: string;
  terms?: string;
  general?: string;
};

// syarat kata sandi, ditampilkan sebagai checklist saat mengetik
const RULES: { label: string; test: (v: string) => boolean }[] = [
  { label: 'Min. 8 karakter', test: (v) => v.length >= 8 },
  { label: 'Huruf besar', test: (v) => /[A-Z]/.test(v) },
  { label: 'Huruf kecil', test: (v) => /[a-z]/.test(v) },
  { label: 'Angka', test: (v) => /\d/.test(v) },
];

export default function RegisterScreen() {
  const { admin } = useLocalSearchParams<{ admin?: string }>();
  const isAdmin = admin === '1';

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);

  const clear = (key: keyof Errors) => setErrors((e) => ({ ...e, [key]: undefined, general: undefined }));

  const validate = (): Errors => ({
    name: !name.trim()
      ? 'Nama lengkap wajib diisi.'
      : !isValidName(name)
        ? 'Nama hanya boleh huruf, spasi, titik, apostrof, atau strip (2-100).'
        : undefined,
    email: !email.trim()
      ? 'Alamat email wajib diisi.'
      : !isValidEmail(email) ? 'Masukkan alamat email yang valid.' : undefined,
    password: passwordError(password),
    confirm: !confirm
      ? 'Konfirmasi wajib diisi.'
      : confirm !== password ? 'Kata sandi tidak cocok.' : undefined,
    adminCode: isAdmin && !adminCode.trim() ? 'Kode admin wajib diisi.' : undefined,
    terms: agree ? undefined : 'Setujui Syarat & Ketentuan untuk melanjutkan.',
  });

  const onSubmit = async () => {
    const next = validate();
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    try {
      setLoading(true);
      await register(email.trim(), name.trim(), password, isAdmin ? adminCode.trim() : undefined);
      // langsung masuk setelah daftar berhasil
      await login(email.trim(), password);
      router.replace(isAdmin ? '/admin' : '/home');
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'EMAIL_TAKEN') setErrors((e) => ({ ...e, email: err.message }));
        else if (err.code === 'INVALID_ADMIN_CODE' || err.code === 'ADMIN_REGISTER_DISABLED') {
          setErrors((e) => ({ ...e, adminCode: err.message }));
        } else setErrors((e) => ({ ...e, general: err.message }));
      } else {
        setErrors((e) => ({ ...e, general: 'Tidak dapat terhubung ke server. Coba lagi nanti.' }));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen showBack ring="left" footer="Fokus lebih baik.  •  Belajar lebih teratur.">
      <View style={styles.hero}>
        <View style={styles.heroWrap}>
          <LinearGradient colors={[Colors.primaryLight, Colors.primaryDark]} style={styles.heroIcon}>
            <Feather name={isAdmin ? 'shield' : 'user-plus'} size={28} color="#fff" />
          </LinearGradient>
        </View>
        <Text style={styles.eyebrow}>{isAdmin ? 'PANEL ADMIN' : 'MULAI PERJALANANMU'}</Text>
        <Text style={styles.title}>{isAdmin ? 'Daftar sebagai Admin' : 'Buat Akun Baru'}</Text>
        <Text style={styles.subtitle}>
          {isAdmin
            ? 'Masukkan kode admin dari pengelola untuk membuat akun admin.'
            : 'Daftar untuk mengatur sesi fokus dan pantau progres belajarmu setiap hari.'}
        </Text>
      </View>

      <View style={styles.card}>
        <TextField
          label="Nama lengkap"
          icon="user"
          placeholder="Masukkan nama lengkap"
          value={name}
          onChangeText={(t) => { setName(t); clear('name'); }}
          error={errors.name}
        />
        <TextField
          label="Alamat email"
          icon="mail"
          placeholder="student@university.ac.id"
          value={email}
          onChangeText={(t) => { setEmail(t); clear('email'); }}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextField
          label="Kata sandi"
          icon="lock"
          placeholder="Buat kata sandi"
          value={password}
          onChangeText={(t) => { setPassword(t); clear('password'); }}
          error={errors.password}
          secureTextEntry
        />

        <View style={styles.rules}>
          {RULES.map((r) => {
            const ok = r.test(password);
            return (
              <View key={r.label} style={[styles.rule, ok && styles.ruleOk]}>
                <Feather name={ok ? 'check' : 'circle'} size={10} color={ok ? Colors.primary : Colors.muted} />
                <Text style={[styles.ruleText, ok && styles.ruleTextOk]}>{r.label}</Text>
              </View>
            );
          })}
        </View>

        <TextField
          label="Konfirmasi kata sandi"
          icon="lock"
          placeholder="Ulangi kata sandi"
          value={confirm}
          onChangeText={(t) => { setConfirm(t); clear('confirm'); }}
          error={errors.confirm}
          secureTextEntry
        />

        {isAdmin ? (
          <TextField
            label="Kode admin"
            icon="key"
            placeholder="Kode rahasia admin"
            value={adminCode}
            onChangeText={(t) => { setAdminCode(t); clear('adminCode'); }}
            error={errors.adminCode}
            autoCapitalize="none"
            secureTextEntry
          />
        ) : null}

        <View style={styles.terms}>
          <Checkbox
            checked={agree}
            onChange={(v) => { setAgree(v); clear('terms'); }}
            error={errors.terms}
            label={
              <>
                Saya menyetujui <Text style={styles.link}>Syarat & Ketentuan</Text>
              </>
            }
          />
        </View>

        {errors.general ? <Text style={styles.errorText}>{errors.general}</Text> : null}

        <PrimaryButton label={isAdmin ? 'Daftar Admin' : 'Buat Akun'} onPress={onSubmit} loading={loading} />

        <View style={styles.bottom}>
          <Text style={styles.muted}>Sudah punya akun? </Text>
          <Pressable onPress={() => router.replace((isAdmin ? '/login?admin=1' : '/login') as any)}>
            <Text style={styles.link}>Masuk</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.adminLinks}>
        <Pressable onPress={() => router.replace((isAdmin ? '/register' : '/register?admin=1') as any)}>
          <Text style={styles.adminLink}>{isAdmin ? '← Daftar sebagai pengguna' : 'Daftar sebagai admin'}</Text>
        </Pressable>
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: 4, marginBottom: 20 },
  heroWrap: { marginBottom: 16 },
  heroIcon: {
    width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    transform: [{ rotate: '-4deg' }],
  },
  eyebrow: { fontSize: 11, letterSpacing: 2, fontWeight: '700', color: Colors.primary, marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '800', color: Colors.text, textAlign: 'center' },
  subtitle: { fontSize: 13.5, color: Colors.muted, textAlign: 'center', marginTop: 8, lineHeight: 20, maxWidth: 300 },
  card: {
    backgroundColor: Colors.card, borderRadius: Radius.card, padding: 20,
    shadowColor: '#0F3D31', shadowOpacity: 0.08, shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 }, elevation: 4,
  },
  rules: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: -6, marginBottom: 14 },
  rule: {
    flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: 999, backgroundColor: Colors.bg, borderWidth: 1, borderColor: Colors.border,
  },
  ruleOk: { borderColor: Colors.primary },
  ruleText: { fontSize: 11, color: Colors.muted },
  ruleTextOk: { color: Colors.primary, fontWeight: '700' },
  terms: { marginTop: 2, marginBottom: 20 },
  link: { fontSize: 12.5, fontWeight: '700', color: Colors.primary },
  bottom: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  muted: { fontSize: 12.5, color: Colors.muted },
  errorText: { fontSize: 13, color: '#E53E3E', textAlign: 'center', marginBottom: 12 },
  adminLinks: { alignItems: 'center', marginTop: 20 },
  adminLink: { fontSize: 11, color: Colors.muted, textDecorationLine: 'underline' },
});
