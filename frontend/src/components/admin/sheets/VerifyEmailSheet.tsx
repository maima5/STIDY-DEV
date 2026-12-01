import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import Button, { TextButton } from '@/components/admin/Button';
import { requestEmailChange } from '@/services/admin';

const RESEND_SECONDS = 45;

/** Sheet Verifikasi email (bagian 8.10). Email akun belum berubah sampai tautan dibuka. */
export default function VerifyEmailSheet({ email }: { email: string }) {
  const { closeSheet, handleError } = useAdmin();
  const [left, setLeft] = useState(RESEND_SECONDS);

  // hitung mundur kirim ulang 00:45 -> 00:00
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const resend = () => {
    setLeft(RESEND_SECONDS);
    requestEmailChange(email).catch((err) => handleError(err));
  };

  const openMail = () => {
    // diam saja jika tidak ada aplikasi email
    Linking.openURL('mailto:').catch(() => {});
  };

  const steps = [
    `Buka kotak masuk ${email}`,
    'Klik tombol Verifikasi email di pesan dari S-Tidy',
    'Kembali ke aplikasi, email akan otomatis diperbarui',
  ];

  return (
    <>
      <View style={styles.circle}>
        <MaterialCommunityIcons name="email-check-outline" size={32} color={AdminColors.primary} />
      </View>
      <View style={{ gap: 6 }}>
        <Text style={styles.title}>Cek email barumu</Text>
        <Text style={styles.text}>
          Kami mengirim tautan verifikasi ke alamat di bawah. Email akunmu belum berubah sampai tautan itu dibuka.
        </Text>
      </View>

      <View style={styles.emailChip}>
        <Feather name="mail" size={16} color={AdminColors.text} />
        <Text style={styles.emailText} numberOfLines={1}>{email}</Text>
      </View>

      <View style={styles.steps}>
        {steps.map((s, i) => (
          <View key={s} style={styles.step}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>{i + 1}</Text></View>
            <Text style={styles.stepText}>{s}</Text>
          </View>
        ))}
      </View>

      <View style={styles.info}>
        <Feather name="clock" size={16} color={AdminColors.muted} />
        <Text style={styles.infoText}>Tautan berlaku 30 menit. Cek juga folder spam.</Text>
      </View>

      <View style={styles.resendRow}>
        <Text style={styles.resendLabel}>Belum menerima email? </Text>
        <Pressable onPress={resend} disabled={left > 0} hitSlop={6}>
          <Text style={[styles.resend, { color: left > 0 ? AdminColors.muted : AdminColors.primary }]}>
            {left > 0 ? `Kirim ulang (00:${String(left).padStart(2, '0')})` : 'Kirim ulang'}
          </Text>
        </Pressable>
      </View>

      <View style={{ gap: 4 }}>
        <Button label="Buka aplikasi email" onPress={openMail} />
        <TextButton label="Ubah alamat email" onPress={() => closeSheet()} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignSelf: 'center', width: 72, height: 72, borderRadius: 36, backgroundColor: AdminColors.mint,
    alignItems: 'center', justifyContent: 'center',
  },
  title: { fontSize: 20, fontWeight: '800', color: AdminColors.text, textAlign: 'center' },
  text: { fontSize: 13, lineHeight: 19, color: AdminColors.muted, textAlign: 'center' },
  emailChip: {
    alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '100%',
    backgroundColor: AdminColors.bg, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14,
  },
  emailText: { fontSize: 13, fontWeight: '700', color: AdminColors.text, flexShrink: 1 },
  steps: { borderWidth: 1, borderColor: AdminColors.border, borderRadius: 16, padding: 16, gap: 12 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepNum: {
    width: 24, height: 24, borderRadius: 12, backgroundColor: AdminColors.mint,
    alignItems: 'center', justifyContent: 'center',
  },
  stepNumText: { fontSize: 12, fontWeight: '700', color: AdminColors.primary },
  stepText: { flex: 1, fontSize: 13, color: AdminColors.text },
  info: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: AdminColors.bg,
    borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14,
  },
  infoText: { flex: 1, fontSize: 12, color: AdminColors.muted },
  resendRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  resendLabel: { fontSize: 12, color: AdminColors.muted },
  resend: { fontSize: 12, fontWeight: '700' },
});
