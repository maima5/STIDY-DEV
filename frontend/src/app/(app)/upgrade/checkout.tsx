// Konfirmasi langganan: pilih GoPay atau Virtual Account (BCA/BRI/BNI/Mandiri), lalu buat pembayaran.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Href, router, useLocalSearchParams } from 'expo-router';
import { HelpNavbar } from '@/components/help-center';
import { Card, DetailRow, GradientCta } from '@/components/upgrade/PaymentBits';
import { Colors } from '@/constants/auth-theme';
import { ApiError } from '@/services/api';
import {
  BANK_LABEL, checkoutInApp, formatRupiah, getPlans, PaymentMethod, Plan, VaBank,
} from '@/services/payments';

const BANKS: VaBank[] = ['bca', 'bri', 'bni', 'mandiri'];

export default function CheckoutScreen() {
  const { plan: planCode } = useLocalSearchParams<{ plan?: string }>();
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState<PaymentMethod>('gopay');
  const [bank, setBank] = useState<VaBank>('bca');
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    getPlans()
      .then((list) => setPlan(list.find((p) => p.code === planCode) ?? list[0] ?? null))
      .catch(() => setPlan(null))
      .finally(() => setLoading(false));
  }, [planCode]);

  const pay = async () => {
    if (!plan) return;
    setPaying(true);
    try {
      // GoPay mengarahkan kembali ke aplikasi setelah bayar (native saja)
      const finishUrl = Platform.OS === 'web' ? undefined : Linking.createURL('/upgrade');
      const trx = await checkoutInApp(plan.code, method, method === 'va' ? bank : undefined, finishUrl);
      router.replace(`/upgrade/transaction/${encodeURIComponent(trx.orderId)}` as Href);
    } catch (err) {
      Alert.alert('Gagal membuat pembayaran', err instanceof ApiError ? err.message : 'Coba lagi beberapa saat lagi.');
    } finally {
      setPaying(false);
    }
  };

  const monthly = (plan?.durationDays ?? 30) <= 31;

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <HelpNavbar title="Konfirmasi langganan" />
      {loading ? <ActivityIndicator color={Colors.primary} style={{ marginTop: 60 }} /> : !plan ? (
        <Text style={styles.empty}>Paket tidak ditemukan.</Text>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <LinearGradient colors={['#13866B', Colors.primaryLight]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
              <View style={styles.heroIcon}>
                <MaterialCommunityIcons name="crown-outline" size={26} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroEyebrow}>PAKET PILIHANMU</Text>
                <Text style={styles.heroTitle}>S-Tidy Premium</Text>
                <Text style={styles.heroSub}>
                  Langganan {monthly ? 'bulanan' : 'tahunan'} · {plan.durationDays} hari akses
                </Text>
              </View>
            </LinearGradient>

            <View style={styles.sectionHead}>
              <Text style={styles.section}>Pilih metode pembayaran</Text>
              <Text style={styles.secure}>Aman & terenkripsi</Text>
            </View>

            <Card style={styles.methods}>
              <MethodRow
                active={method === 'gopay'} onPress={() => setMethod('gopay')}
                logo={<Text style={styles.goLogo}>go</Text>} logoBg="#00AED6"
                title="GoPay" sub="Bayar instan dari aplikasi"
              />
              <View style={styles.methodDivider} />
              <MethodRow
                active={method === 'va'} onPress={() => setMethod('va')}
                logo={<Text style={styles.vaLogo}>VA</Text>} logoBg="#E8F1FC"
                title="Virtual Account" sub="BCA, BRI, BNI, Mandiri"
              />
              {method === 'va' && (
                <View style={styles.banks}>
                  {BANKS.map((b) => (
                    <Pressable
                      key={b}
                      onPress={() => setBank(b)}
                      style={[styles.bank, bank === b && styles.bankActive]}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: bank === b }}
                    >
                      <Text style={[styles.bankText, bank === b && styles.bankTextActive]}>{BANK_LABEL[b]}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </Card>

            <Card>
              <Text style={styles.cardTitle}>Rincian pembayaran</Text>
              <DetailRow label={plan.name} value={formatRupiah(plan.price)} />
              <DetailRow label="Biaya layanan" value="Rp 0" />
              <View style={styles.divider} />
              <DetailRow label="Total pembayaran" value={formatRupiah(plan.price)} bold />
            </Card>
          </ScrollView>

          <View style={styles.footer}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.total}>{formatRupiah(plan.price)}</Text>
            </View>
            <GradientCta label="Bayar sekarang" onPress={pay} loading={paying} />
            <Text style={styles.terms}>Dengan melanjutkan, kamu menyetujui Syarat & Ketentuan langganan S-Tidy.</Text>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

function MethodRow({ active, onPress, logo, logoBg, title, sub }: {
  active: boolean; onPress: () => void; logo: React.ReactNode; logoBg: string; title: string; sub: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.method, active && styles.methodActive]}
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
    >
      <View style={[styles.logo, { backgroundColor: logoBg }]}>{logo}</View>
      <View style={{ flex: 1 }}>
        <Text style={styles.methodTitle}>{title}</Text>
        <Text style={styles.methodSub}>{sub}</Text>
      </View>
      <View style={[styles.radio, active && styles.radioActive]}>{active && <View style={styles.radioDot} />}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 20, paddingBottom: 24, gap: 16 },
  empty: { textAlign: 'center', color: Colors.muted, marginTop: 60 },
  hero: { borderRadius: 24, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 },
  heroIcon: {
    width: 54, height: 54, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  heroEyebrow: { color: 'rgba(255,255,255,0.8)', fontSize: 10, fontWeight: '800', letterSpacing: 1.6 },
  heroTitle: { color: '#fff', fontSize: 19, fontWeight: '500', marginTop: 4 },
  heroSub: { color: 'rgba(255,255,255,0.8)', fontSize: 10.5, marginTop: 4 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: -6 },
  section: { fontSize: 14, color: Colors.text, fontWeight: '500' },
  secure: { fontSize: 10.5, color: Colors.deep, fontWeight: '700' },
  methods: { padding: 0, overflow: 'hidden' },
  method: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  methodActive: { backgroundColor: '#F2FBF8' },
  methodDivider: { height: 1, backgroundColor: Colors.border },
  logo: { width: 42, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  goLogo: { color: '#fff', fontWeight: '800', fontSize: 13 },
  vaLogo: { color: '#2563EB', fontWeight: '800', fontSize: 12 },
  methodTitle: { fontSize: 13.5, fontWeight: '700', color: Colors.text },
  methodSub: { fontSize: 10.5, color: Colors.muted, marginTop: 2 },
  radio: {
    width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: Colors.placeholder,
    alignItems: 'center', justifyContent: 'center',
  },
  radioActive: { borderColor: Colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary },
  banks: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 16, backgroundColor: '#F2FBF8' },
  bank: {
    flex: 1, paddingVertical: 9, borderRadius: 10, borderWidth: 1, borderColor: Colors.border,
    backgroundColor: '#fff', alignItems: 'center',
  },
  bankActive: { borderColor: Colors.primary, backgroundColor: Colors.mintWash },
  bankText: { fontSize: 12, fontWeight: '600', color: Colors.muted },
  bankTextActive: { color: Colors.deep, fontWeight: '800' },
  cardTitle: { fontSize: 15, fontWeight: '500', color: Colors.text, marginBottom: 6 },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 6 },
  footer: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, backgroundColor: Colors.bg },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 },
  totalLabel: { fontSize: 11, color: Colors.muted },
  total: { fontSize: 22, fontWeight: '800', color: Colors.text },
  terms: { fontSize: 10, color: Colors.placeholder, textAlign: 'center', marginTop: 10 },
});
