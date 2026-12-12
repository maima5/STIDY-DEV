// Upgrade Premium: hero, pilihan paket, pembayaran tertunda, dan tautan ke Ringkasan AI.
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Href, router, useFocusEffect } from 'expo-router';
import { HelpNavbar } from '@/components/help-center';
import { Card, Eyebrow, GradientCta, PayColors, StatusPill } from '@/components/upgrade/PaymentBits';
import { Colors } from '@/constants/auth-theme';
import {
  formatRupiah, getPlans, getSubscription, listTransactions, PaymentTransaction, Plan, SubscriptionStatus,
} from '@/services/payments';
import { ApiError } from '@/services/api';

/** Label tab paket: nama tanpa kata "Premium" ("Premium Bulanan" -> "Bulanan"). */
const periodLabel = (p: Plan) => p.name.replace(/^(S-Tidy\s+)?(Premium|Plus)\s+/i, '') || `${p.durationDays} hari`;

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  const m = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${d.getDate()} ${m[d.getMonth()]} ${d.getFullYear()}`;
};

export default function UpgradeScreen() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [sub, setSub] = useState<SubscriptionStatus | null>(null);
  const [pending, setPending] = useState<PaymentTransaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [p, s, t] = await Promise.all([getPlans(), getSubscription(), listTransactions()]);
      setPlans(p);
      setSelected((cur) => cur ?? p.find((x) => x.durationDays <= 31)?.code ?? p[0]?.code ?? null);
      setSub(s);
      const now = Date.now();
      setPending(t.find((x) => x.status === 'pending' && (!x.expiresAt || new Date(x.expiresAt).getTime() > now)) ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Data paket belum dapat dimuat. Periksa koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  }, []);

  // muat ulang tiap kali layar kembali tampil (mis. setelah bayar)
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const plan = plans.find((p) => p.code === selected) ?? null;
  const discount = plan?.originalPrice && plan.originalPrice > plan.price
    ? Math.round((1 - plan.price / plan.originalPrice) * 100) : 0;
  const per = (p: Plan) => (p.durationDays <= 7 ? '/minggu' : p.durationDays <= 31 ? '/bulan' : p.durationDays >= 360 ? '/tahun' : `/${p.durationDays} hari`);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <HelpNavbar title="S-Tidy Premium" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* hero */}
        <LinearGradient colors={['#1E9C7E', '#178A6F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View style={styles.heroRing} />
          <View style={styles.heroBrand}>
            <MaterialCommunityIcons name="crown-outline" size={15} color="#fff" />
            <Text style={styles.heroBrandText}>S-TIDY PREMIUM</Text>
          </View>
          <Text style={styles.heroTitle}>
            {sub?.premium ? 'Kamu sudah Premium' : 'Belajar lebih cerdas dengan AI'}
          </Text>
          <Text style={styles.heroSub}>
            {sub?.premium && sub.endAt
              ? `Aktif sampai ${fmtDate(sub.endAt)} (${sub.daysLeft} hari lagi). Membeli lagi akan memperpanjang masa aktif.`
              : 'Ubah catatan belajarmu menjadi ringkasan yang singkat, rapi, dan mudah dipahami.'}
          </Text>
          <View style={styles.preview}>
            <View style={styles.previewHead}>
              <View style={styles.previewIcon}><Ionicons name="sparkles" size={16} color="#fff" /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.previewEyebrow}>RINGKASAN AI</Text>
                <Text style={styles.previewTitle}>Fotosintesis & Energi</Text>
              </View>
              <Text style={styles.previewChip}>2 mnt baca</Text>
            </View>
            <View style={[styles.line, { width: '92%' }]} />
            <View style={[styles.line, { width: '72%' }]} />
            <View style={[styles.line, { width: '50%' }]} />
          </View>
        </LinearGradient>

        {/* paket */}
        <Card style={styles.planCard}>
          {loading ? <ActivityIndicator color={Colors.primary} style={{ marginVertical: 40 }} /> : error ? (
            <View style={{ alignItems: 'center', paddingVertical: 20, gap: 12 }}>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable onPress={() => { setLoading(true); void load(); }}>
                <Text style={styles.link}>Coba lagi</Text>
              </Pressable>
            </View>
          ) : !plan ? <Text style={styles.errorText}>Paket belum tersedia.</Text> : (
            <>
              <View style={styles.planHead}>
                <View>
                  <Eyebrow>PILIHAN TERBAIK</Eyebrow>
                  <Text style={styles.planName}>{plan.name}</Text>
                </View>
                {discount > 0 && <Text style={styles.save}>Hemat {discount}%</Text>}
              </View>

              {plans.length > 1 && (
                <View style={styles.switch}>
                  {plans.map((p) => (
                    <Pressable
                      key={p.code}
                      onPress={() => setSelected(p.code)}
                      style={[styles.switchItem, p.code === selected && styles.switchActive]}
                    >
                      <Text style={[styles.switchText, p.code === selected && styles.switchTextActive]}>
                        {periodLabel(p)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}

              <View style={styles.priceBox}>
                <View style={styles.priceTop}>
                  <View>
                    {!!plan.originalPrice && plan.originalPrice > plan.price && (
                      <Text style={styles.strike}>{formatRupiah(plan.originalPrice)}</Text>
                    )}
                    <Text style={styles.price}>
                      {formatRupiah(plan.price)}<Text style={styles.per}> {per(plan)}</Text>
                    </Text>
                  </View>
                  <View style={styles.check}><Feather name="check" size={16} color="#fff" /></View>
                </View>
                <View style={styles.priceDivider} />
                {(plan.features.length ? plan.features : [plan.description]).filter(Boolean).map((f) => (
                  <View key={f} style={styles.feature}>
                    <View style={styles.featureDot}><Feather name="check" size={11} color={Colors.deep} /></View>
                    <Text style={styles.featureText}>{f}</Text>
                  </View>
                ))}
              </View>

              <View style={{ marginTop: 18 }}>
                <GradientCta
                  label={sub?.premium ? 'Perpanjang Premium' : 'Pilih Premium'}
                  onPress={() => router.push(`/upgrade/checkout?plan=${plan.code}` as Href)}
                />
              </View>
              <View style={styles.secure}>
                <Feather name="shield" size={12} color={Colors.placeholder} />
                <Text style={styles.secureText}>Pembayaran aman dan dapat dibatalkan kapan saja</Text>
              </View>
            </>
          )}
        </Card>

        {/* tautan */}
        <Card style={styles.links}>
          {pending && (
            <Pressable
              style={styles.linkRow}
              onPress={() => router.push(`/upgrade/transaction/${encodeURIComponent(pending.orderId)}` as Href)}
            >
              <View style={[styles.linkIcon, { backgroundColor: PayColors.pendingBg }]}>
                <Feather name="clock" size={18} color={PayColors.pendingIcon} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.linkTitle}>Pembayaran tertunda</Text>
                <Text style={styles.linkSub} numberOfLines={1}>
                  {pending.invoiceNumber ?? pending.orderId} · {formatRupiah(pending.amount)}
                </Text>
              </View>
              <StatusPill status="pending" short />
              <Feather name="chevron-right" size={18} color={Colors.text} />
            </Pressable>
          )}
          {pending && <View style={styles.linkDivider} />}
          <Pressable style={styles.linkRow} onPress={() => router.push('/(app)/(tabs)/ai-summary' as Href)}>
            <View style={[styles.linkIcon, { backgroundColor: Colors.mintWash }]}>
              <Ionicons name="sparkles-outline" size={18} color={Colors.deep} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.linkTitle}>Coba Ringkasan AI</Text>
              <Text style={styles.linkSub}>Lihat bagaimana AI membantumu belajar</Text>
            </View>
            <Feather name="chevron-right" size={18} color={Colors.text} />
          </Pressable>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 20, paddingBottom: 40, gap: 18 },
  hero: { borderRadius: 26, padding: 22, overflow: 'hidden' },
  heroRing: {
    position: 'absolute', right: -60, top: -40, width: 200, height: 200, borderRadius: 100,
    borderWidth: 30, borderColor: 'rgba(255,255,255,0.06)',
  },
  heroBrand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroBrandText: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 1.6 },
  heroTitle: { color: '#fff', fontSize: 26, fontWeight: '500', marginTop: 16, lineHeight: 32 },
  heroSub: { color: 'rgba(255,255,255,0.88)', fontSize: 13, lineHeight: 19, marginTop: 8 },
  preview: {
    marginTop: 18, borderRadius: 18, padding: 14, backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', gap: 8,
  },
  previewHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  previewIcon: {
    width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  previewEyebrow: { color: 'rgba(255,255,255,0.75)', fontSize: 8.5, fontWeight: '800', letterSpacing: 1.2 },
  previewTitle: { color: '#fff', fontSize: 13, fontWeight: '700', marginTop: 2 },
  previewChip: {
    color: 'rgba(255,255,255,0.85)', fontSize: 9.5, backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, overflow: 'hidden',
  },
  line: { height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)' },
  planCard: { padding: 20 },
  planHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  planName: { fontSize: 19, fontWeight: '500', color: Colors.text, marginTop: 6 },
  save: {
    fontSize: 10.5, fontWeight: '800', color: Colors.deep, backgroundColor: Colors.mintWash,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, overflow: 'hidden',
  },
  switch: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: Colors.bg, borderRadius: 12, padding: 4, marginTop: 14 },
  switchItem: { flexGrow: 1, minWidth: '30%', paddingVertical: 8, paddingHorizontal: 6, alignItems: 'center', borderRadius: 9 },
  switchActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, elevation: 1 },
  switchText: { fontSize: 12.5, fontWeight: '600', color: Colors.muted },
  switchTextActive: { color: Colors.deep, fontWeight: '800' },
  priceBox: {
    marginTop: 16, borderRadius: 18, borderWidth: 1.5, borderColor: Colors.primary, padding: 16,
    backgroundColor: '#F6FCFA',
  },
  priceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  strike: { fontSize: 12, color: Colors.placeholder, textDecorationLine: 'line-through' },
  price: { fontSize: 24, fontWeight: '800', color: Colors.text, marginTop: 2 },
  per: { fontSize: 12, fontWeight: '500', color: Colors.muted },
  check: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  priceDivider: { height: 1, backgroundColor: Colors.mintBorder, marginVertical: 14 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  featureDot: {
    width: 20, height: 20, borderRadius: 10, backgroundColor: Colors.mint,
    alignItems: 'center', justifyContent: 'center',
  },
  featureText: { fontSize: 13, color: Colors.text },
  secure: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12 },
  secureText: { fontSize: 10.5, color: Colors.placeholder },
  links: { padding: 0, overflow: 'hidden' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  linkIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  linkTitle: { fontSize: 13.5, fontWeight: '700', color: Colors.text },
  linkSub: { fontSize: 11, color: Colors.muted, marginTop: 2 },
  linkDivider: { height: 1, backgroundColor: Colors.border },
  errorText: { fontSize: 13, color: Colors.muted, textAlign: 'center' },
  link: { fontSize: 13, fontWeight: '700', color: Colors.primary },
});
