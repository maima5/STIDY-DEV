// Upgrade ke S-Tidy Plus (pembayaran Midtrans).
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { HelpNavbar } from '@/components/help-center';
import { Colors } from '@/constants/auth-theme';
import { formatRupiah, Plan } from '@/services/payments';
import { useUpgrade } from '@/hooks/use-upgrade';

const BENEFITS = [
  'Ringkasan AI tanpa batas harian',
  'Ringkas dokumen PDF, DOCX, dan TXT',
  'Mendukung pengembangan S-Tidy',
];

export default function UpgradeScreen() {
  const {
    plans, subscription, pending, isLoading, busyPlan, isChecking,
    subscribe, continuePayment, checkPending, formatDate,
  } = useUpgrade();

  const monthly = plans.find((p) => p.durationDays <= 31);
  const savings = (p: Plan) => {
    if (!monthly || p.durationDays <= 31) return null;
    const full = (monthly.price / monthly.durationDays) * p.durationDays;
    const pct = Math.round((1 - p.price / full) * 100);
    return pct > 0 ? `Hemat ${pct}%` : null;
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <HelpNavbar title="S-Tidy Plus" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={[Colors.deep, Colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View style={styles.heroIcon}><Feather name="zap" size={22} color="#fff" /></View>
          <Text style={styles.heroTitle}>
            {subscription?.premium ? 'S-Tidy Plus aktif' : 'Belajar lebih cepat dengan S-Tidy Plus'}
          </Text>
          <Text style={styles.heroText}>
            {subscription?.premium && subscription.endAt
              ? `Berlaku sampai ${formatDate(subscription.endAt)} (${subscription.daysLeft} hari lagi). Membeli lagi akan memperpanjang masa aktif.`
              : 'Pembayaran aman lewat Midtrans: QRIS, GoPay, transfer bank, dan kartu.'}
          </Text>
          {BENEFITS.map((b) => (
            <View key={b} style={styles.benefit}>
              <Feather name="check-circle" size={15} color="#fff" />
              <Text style={styles.benefitText}>{b}</Text>
            </View>
          ))}
        </LinearGradient>

        {pending && (
          <View style={styles.pending}>
            <View style={styles.pendingHead}>
              <Feather name="clock" size={16} color={Colors.amber} />
              <Text style={styles.pendingTitle}>Menunggu pembayaran</Text>
            </View>
            <Text style={styles.pendingText}>
              {pending.plan.name} · {formatRupiah(pending.amount)}
              {pending.expiresAt ? `\nBatas bayar ${formatDate(pending.expiresAt)}, ${new Date(pending.expiresAt).toTimeString().slice(0, 5)}` : ''}
            </Text>
            <View style={styles.pendingActions}>
              <Pressable style={[styles.smallBtn, styles.smallBtnPrimary]} onPress={continuePayment} accessibilityRole="button">
                <Text style={styles.smallBtnPrimaryText}>Lanjutkan Bayar</Text>
              </Pressable>
              <Pressable style={styles.smallBtn} onPress={checkPending} disabled={isChecking} accessibilityRole="button">
                {isChecking ? <ActivityIndicator size="small" color={Colors.primary} /> : <Text style={styles.smallBtnText}>Cek Status</Text>}
              </Pressable>
            </View>
          </View>
        )}

        <Text style={styles.section}>PILIH PAKET</Text>
        {isLoading ? (
          <ActivityIndicator style={{ marginTop: 24 }} color={Colors.primary} />
        ) : plans.length === 0 ? (
          <Text style={styles.empty}>Paket belum tersedia.</Text>
        ) : (
          plans.map((plan) => {
            const badge = savings(plan);
            const busy = busyPlan === plan.code;
            return (
              <View key={plan.code} style={[styles.plan, badge && styles.planHighlight]}>
                <View style={styles.planHead}>
                  <Text style={styles.planName}>{plan.name}</Text>
                  {badge && <Text style={styles.badge}>{badge}</Text>}
                </View>
                <Text style={styles.price}>
                  {formatRupiah(plan.price)}
                  <Text style={styles.per}> / {plan.durationDays} hari</Text>
                </Text>
                {!!plan.description && <Text style={styles.planDesc}>{plan.description}</Text>}
                <Pressable
                  style={({ pressed }) => [styles.payBtn, (pressed || busy) && { opacity: 0.85 }]}
                  onPress={() => subscribe(plan)}
                  disabled={busyPlan !== null}
                  accessibilityRole="button"
                  accessibilityLabel={`Bayar ${plan.name}`}
                >
                  {busy ? <ActivityIndicator color="#fff" /> : (
                    <Text style={styles.payText}>{subscription?.premium ? 'Perpanjang' : 'Langganan Sekarang'}</Text>
                  )}
                </Pressable>
              </View>
            );
          })
        )}
        <Text style={styles.note}>Pembayaran diproses oleh Midtrans. Status langganan diperbarui otomatis setelah pembayaran diterima.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 20, paddingBottom: 40 },
  hero: { borderRadius: 24, padding: 20, marginBottom: 18 },
  heroIcon: {
    width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 14,
  },
  heroTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },
  heroText: { fontSize: 13, color: 'rgba(255,255,255,0.9)', marginTop: 6, marginBottom: 12, lineHeight: 19 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  benefitText: { fontSize: 13, color: '#fff', fontWeight: '600' },
  pending: {
    backgroundColor: Colors.amberSoft, borderRadius: 18, padding: 16, marginBottom: 18,
    borderWidth: 1, borderColor: '#F3D9AE',
  },
  pendingHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pendingTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  pendingText: { fontSize: 12.5, color: Colors.muted, marginTop: 6, lineHeight: 18 },
  pendingActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  smallBtn: {
    flex: 1, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#fff', borderWidth: 1, borderColor: Colors.border,
  },
  smallBtnPrimary: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  smallBtnText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  smallBtnPrimaryText: { fontSize: 13, fontWeight: '700', color: '#fff' },
  section: { fontSize: 11, letterSpacing: 2, fontWeight: '700', color: Colors.muted, marginBottom: 10 },
  empty: { fontSize: 13, color: Colors.muted, textAlign: 'center', marginTop: 16 },
  plan: {
    backgroundColor: Colors.card, borderRadius: 20, padding: 18, marginBottom: 14,
    borderWidth: 1, borderColor: Colors.border,
  },
  planHighlight: { borderColor: Colors.primary, borderWidth: 1.5 },
  planHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planName: { fontSize: 15, fontWeight: '700', color: Colors.text },
  badge: {
    fontSize: 11, fontWeight: '700', color: Colors.deep, backgroundColor: Colors.mint,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden',
  },
  price: { fontSize: 24, fontWeight: '800', color: Colors.text, marginTop: 8 },
  per: { fontSize: 13, fontWeight: '500', color: Colors.muted },
  planDesc: { fontSize: 12.5, color: Colors.muted, marginTop: 6, lineHeight: 18 },
  payBtn: {
    height: 46, borderRadius: 14, backgroundColor: Colors.primary, marginTop: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  payText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  note: { fontSize: 11.5, color: Colors.placeholder, textAlign: 'center', marginTop: 8, lineHeight: 17 },
});
