// Detail transaksi: pending (nomor VA / GoPay + hitung mundur), berhasil, atau gagal/kedaluwarsa.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { Feather, Ionicons } from '@expo/vector-icons';
import { Href, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { HelpNavbar } from '@/components/help-center';
import {
  Card, Eyebrow, GradientCta, OutlineButton, PayColors, TransactionDetailCard,
} from '@/components/upgrade/PaymentBits';
import { Colors } from '@/constants/auth-theme';
import { ApiError } from '@/services/api';
import {
  channelLabel, formatRupiah, getTransaction, groupDigits, PaymentTransaction, simulatePayment,
} from '@/services/payments';

const POLL_MS = 10_000;

const pad = (n: number) => String(n).padStart(2, '0');
const remaining = (iso: string | null) => {
  if (!iso) return null;
  const ms = Math.max(0, new Date(iso).getTime() - Date.now());
  const s = Math.floor(ms / 1000);
  return { ms, text: `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}` };
};

export default function TransactionScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const [trx, setTrx] = useState<PaymentTransaction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [, tick] = useState(0);
  const busy = useRef(false);

  const refresh = useCallback(async (manual = false) => {
    if (!orderId || busy.current) return;
    busy.current = true;
    if (manual) setChecking(true);
    try {
      setTrx(await getTransaction(orderId));
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Transaksi belum dapat dimuat.');
    } finally {
      busy.current = false;
      if (manual) setChecking(false);
    }
  }, [orderId]);

  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  const isPending = trx?.status === 'pending';

  // hitung mundur tiap detik + cek status otomatis tiap 10 detik selama pending
  useEffect(() => {
    if (!isPending) return;
    const t1 = setInterval(() => tick((n) => n + 1), 1000);
    const t2 = setInterval(() => { void refresh(); }, POLL_MS);
    return () => { clearInterval(t1); clearInterval(t2); };
  }, [isPending, refresh]);

  const copy = async (value: string) => {
    await Clipboard.setStringAsync(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const simulate = async (result: 'paid' | 'failed') => {
    if (!trx) return;
    setChecking(true);
    try {
      setTrx(await simulatePayment(trx.orderId, result));
    } finally {
      setChecking(false);
    }
  };

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/upgrade' as Href));

  if (!trx) {
    return (
      <SafeAreaView edges={['top']} style={styles.safe}>
        <HelpNavbar title="Detail transaksi" onBackPress={goBack} />
        {error ? (
          <View style={styles.center}>
            <Text style={styles.muted}>{error}</Text>
            <Pressable onPress={() => refresh(true)}><Text style={styles.link}>Coba lagi</Text></Pressable>
          </View>
        ) : <ActivityIndicator color={Colors.primary} style={{ marginTop: 60 }} />}
      </SafeAreaView>
    );
  }

  const left = remaining(trx.expiresAt);
  // QR selalu tampil untuk GoPay; tombol deeplink hanya di HP (web tidak bisa membuka aplikasi Gojek)
  const payUrl = Platform.OS === 'web' ? null : trx.actionUrl;
  const isGopay = trx.paymentChannel === 'gopay';

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <HelpNavbar title="Detail transaksi" onBackPress={goBack} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* status */}
        {trx.status === 'pending' && (
          <StatusHero
            bg={PayColors.pendingBg} iconBg={PayColors.pendingIcon} icon="clock"
            eyebrow="PEMBAYARAN PENDING" title="Selesaikan pembayaranmu"
            sub="Premium akan aktif otomatis setelah pembayaran berhasil dikonfirmasi."
          >
            {left && (
              <View style={styles.timer}>
                <Feather name="clock" size={13} color={PayColors.pendingText} />
                <Text style={styles.timerLabel}>Selesaikan dalam</Text>
                <Text style={styles.timerValue}>{left.text}</Text>
              </View>
            )}
          </StatusHero>
        )}
        {trx.status === 'paid' && (
          <StatusHero
            bg={PayColors.successBg} iconBg={Colors.primary} icon="check"
            eyebrow="PEMBAYARAN BERHASIL" title="Selamat, kamu Premium!"
            sub="Akses Ringkasan AI dan seluruh fitur belajar premium sudah aktif."
          />
        )}
        {(trx.status === 'failed' || trx.status === 'expired' || trx.status === 'refunded') && (
          <StatusHero
            bg={PayColors.failBg} iconBg={PayColors.failIcon} icon="alert-triangle"
            eyebrow={trx.status === 'expired' ? 'PEMBAYARAN KEDALUWARSA' : trx.status === 'refunded' ? 'DANA DIKEMBALIKAN' : 'PEMBAYARAN GAGAL'}
            title={trx.status === 'refunded' ? 'Pembayaran dikembalikan' : 'Pembayaran belum berhasil'}
            sub={trx.status === 'expired'
              ? 'Batas waktu pembayaran sudah habis. Coba lagi dengan pembayaran baru.'
              : trx.status === 'refunded' ? 'Dana sudah dikembalikan dan langganan dibatalkan.'
                : 'Tidak ada dana yang ditarik. Coba lagi dengan metode pembayaran baru.'}
          />
        )}

        {/* instruksi bayar (pending) */}
        {isPending && (trx.vaNumber || payUrl || isGopay) && (
          <Card>
            {trx.vaNumber ? (
              <>
                <Eyebrow>{trx.paymentChannel === 'mandiri' ? 'KODE BAYAR (BILL KEY)' : 'NOMOR VIRTUAL ACCOUNT'}</Eyebrow>
                <View style={styles.vaRow}>
                  <Text style={styles.va} selectable>{groupDigits(trx.vaNumber)}</Text>
                  <Pressable
                    style={styles.copy}
                    onPress={() => copy(trx.vaNumber!)}
                    accessibilityLabel="Salin nomor"
                  >
                    <Feather name={copied ? 'check' : 'copy'} size={17} color={Colors.deep} />
                  </Pressable>
                </View>
                <Text style={styles.vaSub}>
                  {channelLabel(trx.paymentChannel)}
                  {trx.billerCode ? ` · Kode perusahaan ${trx.billerCode}` : ''}
                  {copied ? ' · Tersalin' : ''}
                </Text>
              </>
            ) : (
              <>
                <Eyebrow>SCAN QR GOPAY</Eyebrow>
                <View style={styles.qrBox}>
                  {trx.qrUrl ? (
                    <Image source={{ uri: trx.qrUrl }} style={styles.qr} resizeMode="contain" accessibilityLabel="QR GoPay" />
                  ) : (
                    // mode simulasi: QR tiruan dibuat di aplikasi
                    <QRCode value={`GOPAY-SIMULASI|${trx.orderId}|${Math.round(trx.amount)}`} size={190} />
                  )}
                </View>
                <View style={styles.payee}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.payeeLabel}>Bayar ke</Text>
                    <Text style={styles.payeeValue}>S-Tidy (Merchant GoPay)</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.payeeLabel}>Nominal</Text>
                    <Text style={styles.payeeValue}>{formatRupiah(trx.amount)}</Text>
                  </View>
                </View>
                <Text style={styles.gopayText}>
                  Buka aplikasi Gojek / GoPay, pilih <Text style={{ fontWeight: '800' }}>Bayar</Text>, lalu scan QR di atas.
                  {payUrl ? ' Atau ketuk tombol di bawah bila aplikasi ada di HP ini.' : ''}
                </Text>
              </>
            )}
            {payUrl && (
              <View style={{ marginTop: 16 }}>
                <OutlineButton
                  tone="mint" icon="chevron-right" label="Buka aplikasi pembayaran"
                  onPress={() => void Linking.openURL(payUrl)}
                />
              </View>
            )}
          </Card>
        )}

        <TransactionDetailCard trx={trx} />

        {/* aksi */}
        {isPending && (
          <OutlineButton icon="refresh-cw" label="Periksa status pembayaran" onPress={() => refresh(true)} loading={checking} />
        )}
        {trx.status === 'paid' && (
          <GradientCta
            label="Buka Ringkasan AI"
            rightIcon={null}
            onPress={() => router.replace('/(app)/(tabs)/ai-summary' as Href)}
          />
        )}
        {(trx.status === 'failed' || trx.status === 'expired') && (
          <GradientCta
            label="Coba pembayaran baru" leftIcon="refresh-cw"
            onPress={() => router.replace(`/upgrade/checkout?plan=${trx.plan.code}` as Href)}
          />
        )}

        {/* mode simulasi (backend dev tanpa Midtrans) */}
        {isPending && trx.simulated && (
          <View style={styles.sim}>
            <Ionicons name="flask-outline" size={13} color={Colors.muted} />
            <Text style={styles.simText}>Mode simulasi:</Text>
            <Pressable onPress={() => simulate('paid')}><Text style={styles.simLink}>Bayar berhasil</Text></Pressable>
            <Text style={styles.simText}>·</Text>
            <Pressable onPress={() => simulate('failed')}><Text style={styles.simLink}>Bayar gagal</Text></Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function StatusHero({ bg, iconBg, icon, eyebrow, title, sub, children }: {
  bg: string; iconBg: string; icon: keyof typeof Feather.glyphMap;
  eyebrow: string; title: string; sub: string; children?: React.ReactNode;
}) {
  return (
    <View style={[styles.hero, { backgroundColor: bg }]}>
      <View style={[styles.heroIcon, { backgroundColor: iconBg }]}>
        <Feather name={icon} size={26} color="#fff" />
      </View>
      <Eyebrow>{eyebrow}</Eyebrow>
      <Text style={styles.heroTitle}>{title}</Text>
      <Text style={styles.heroSub}>{sub}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 20, paddingBottom: 40, gap: 16 },
  center: { alignItems: 'center', marginTop: 60, gap: 12, paddingHorizontal: 24 },
  muted: { color: Colors.muted, textAlign: 'center' },
  link: { color: Colors.primary, fontWeight: '700' },
  hero: { borderRadius: 26, padding: 22, alignItems: 'center' },
  heroIcon: {
    width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 16,
    shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 3,
  },
  heroTitle: { fontSize: 21, fontWeight: '500', color: Colors.text, marginTop: 10, textAlign: 'center' },
  heroSub: { fontSize: 11.5, color: Colors.muted, textAlign: 'center', marginTop: 8, lineHeight: 17, maxWidth: 290 },
  timer: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.7)',
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, marginTop: 16,
  },
  timerLabel: { fontSize: 10.5, color: PayColors.pendingText },
  timerValue: { fontSize: 11.5, fontWeight: '800', color: PayColors.pendingText },
  vaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  va: { fontSize: 21, fontWeight: '800', color: Colors.text, letterSpacing: 0.5, flexShrink: 1 },
  copy: {
    width: 36, height: 36, borderRadius: 11, backgroundColor: Colors.mintWash,
    alignItems: 'center', justifyContent: 'center',
  },
  vaSub: { fontSize: 10.5, color: Colors.muted, marginTop: 4 },
  qrBox: {
    alignSelf: 'center', marginTop: 14, padding: 14, backgroundColor: '#fff', borderRadius: 18,
    borderWidth: 1, borderColor: Colors.border,
  },
  qr: { width: 190, height: 190 },
  payee: {
    flexDirection: 'row', marginTop: 14, paddingVertical: 10, paddingHorizontal: 12,
    backgroundColor: Colors.mintWash, borderRadius: 12,
  },
  payeeLabel: { fontSize: 10.5, color: Colors.muted },
  payeeValue: { fontSize: 13, fontWeight: '700', color: Colors.text, marginTop: 2 },
  gopayText: { fontSize: 13, color: Colors.text, marginTop: 10, lineHeight: 19 },
  sim: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  simText: { fontSize: 11, color: Colors.muted },
  simLink: { fontSize: 11, color: Colors.deep, fontWeight: '700', textDecorationLine: 'underline' },
});
