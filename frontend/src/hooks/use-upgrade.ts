import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { ApiError } from '@/services/api';
import {
  checkout, getPlans, getSubscription, getTransaction, listTransactions,
  PaymentTransaction, Plan, SubscriptionStatus,
} from '@/services/payments';

const errorMessage = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback);

const formatDate = (iso: string) => {
  const d = new Date(iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
};

/** Upgrade ke S-Tidy Plus: pilih paket -> bayar di halaman Midtrans -> cek status saat kembali ke aplikasi. */
export function useUpgrade() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);
  const [pending, setPending] = useState<PaymentTransaction | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const load = useCallback(async () => {
    try {
      const [planList, sub, trxs] = await Promise.all([getPlans(), getSubscription(), listTransactions()]);
      setPlans(planList);
      setSubscription(sub);
      const now = Date.now();
      setPending(trxs.find((t) => t.status === 'pending' && !!t.redirectUrl
        && (!t.expiresAt || new Date(t.expiresAt).getTime() > now)) ?? null);
    } catch (err) {
      Alert.alert('Gagal Memuat', errorMessage(err, 'Data paket belum dapat dimuat. Periksa koneksi lalu coba lagi.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /** Tanya status terbaru ke backend (yang mengecek ke Midtrans) dan beri tahu user hasilnya. */
  const checkStatus = useCallback(async (orderId: string, silentWhenPending = false) => {
    setIsChecking(true);
    try {
      const trx = await getTransaction(orderId);
      if (trx.status === 'paid') {
        setPending(null);
        const sub = await getSubscription();
        setSubscription(sub);
        Alert.alert('Pembayaran Berhasil', sub.endAt
          ? `S-Tidy Plus aktif sampai ${formatDate(sub.endAt)}. Ringkasan AI kini tanpa batas harian.`
          : 'S-Tidy Plus sudah aktif. Ringkasan AI kini tanpa batas harian.', [
          { text: 'Lanjut Meringkas', onPress: () => (router.canGoBack() ? router.back() : router.replace('/(app)/(tabs)/ai-summary')) },
        ]);
      } else if (trx.status === 'pending') {
        setPending(trx);
        if (!silentWhenPending) {
          Alert.alert('Menunggu Pembayaran', 'Pembayaran belum kami terima. Selesaikan pembayaran, lalu tekan "Cek Status".');
        }
      } else {
        setPending(null);
        Alert.alert('Pembayaran Tidak Berhasil',
          trx.status === 'expired' ? 'Waktu pembayaran sudah habis. Silakan buat pembayaran baru.' : 'Pembayaran dibatalkan atau ditolak. Silakan coba lagi.');
      }
    } catch (err) {
      Alert.alert('Gagal Mengecek', errorMessage(err, 'Status pembayaran belum dapat dicek. Coba lagi.'));
    } finally {
      setIsChecking(false);
    }
  }, []);

  const openPayment = useCallback(async (trx: PaymentTransaction) => {
    if (!trx.redirectUrl) return;
    if (Platform.OS === 'web') {
      await WebBrowser.openBrowserAsync(trx.redirectUrl);
    } else {
      // tertutup otomatis saat Midtrans mengarahkan kembali ke deep link aplikasi (callbacks.finish)
      await WebBrowser.openAuthSessionAsync(trx.redirectUrl, Linking.createURL('/upgrade'));
    }
    await checkStatus(trx.orderId, Platform.OS === 'web');
  }, [checkStatus]);

  const subscribe = async (plan: Plan) => {
    setBusyPlan(plan.code);
    try {
      // web: Midtrans memakai Finish URL dari dashboard; native: kembali ke aplikasi lewat deep link
      const finishUrl = Platform.OS === 'web' ? undefined : Linking.createURL('/upgrade');
      const trx = await checkout(plan.code, finishUrl);
      setPending(trx);
      await openPayment(trx);
    } catch (err) {
      Alert.alert('Gagal Membuat Pembayaran', errorMessage(err, 'Pembayaran belum dapat dibuat. Coba lagi.'));
    } finally {
      setBusyPlan(null);
    }
  };

  return {
    plans,
    subscription,
    pending,
    isLoading,
    busyPlan,
    isChecking,
    subscribe,
    continuePayment: () => pending && openPayment(pending),
    checkPending: () => pending && checkStatus(pending.orderId),
    formatDate,
  };
}
