import { api } from './api';

// Backend: /api/payments (Midtrans Snap). Lihat backend/src/modules/payments/payments.routes.ts

export interface Plan {
  code: string;
  name: string;
  description: string;
  price: number;
  /** Harga coret (sebelum diskon) */
  originalPrice: number | null;
  features: string[];
  currency: string;
  durationDays: number;
}

export type PaymentMethod = 'gopay' | 'va';
export type VaBank = 'bca' | 'bni' | 'bri' | 'mandiri';
export type PaymentChannel = 'gopay' | VaBank;

export type TransactionStatus = 'pending' | 'paid' | 'failed' | 'expired' | 'refunded';

export interface PaymentTransaction {
  orderId: string;
  status: TransactionStatus;
  amount: number;
  currency: string;
  paymentMethod: string | null;
  /** Halaman pembayaran Midtrans */
  redirectUrl: string | null;
  token: string | null;
  expiresAt: string | null;
  paidAt: string | null;
  createdAt: string;
  plan: { code: string; name: string; durationDays: number };
  invoiceNumber: string | null;
  paymentChannel: PaymentChannel | null;
  /** Nomor virtual account (Mandiri: bill key) */
  vaNumber: string | null;
  billerCode: string | null;
  /** Deeplink aplikasi GoPay */
  actionUrl: string | null;
  qrUrl: string | null;
  /** Transaksi mode simulasi (backend dev tanpa Server Key Midtrans) */
  simulated: boolean;
}

export interface SubscriptionStatus {
  premium: boolean;
  plan: { code: string; name: string } | null;
  endAt: string | null;
  daysLeft: number;
}

export async function getPlans(): Promise<Plan[]> {
  return (await api<Plan[]>('/payments/plans', { noAuth: true })).data;
}

export async function getSubscription(): Promise<SubscriptionStatus> {
  return (await api<SubscriptionStatus>('/payments/subscription')).data;
}

/**
 * Buat pembayaran (atau lanjutkan yang masih pending untuk paket yang sama).
 * `finishUrl` = deep link aplikasi; Midtrans mengarahkan ke sana setelah pembayaran selesai.
 */
export async function checkout(planCode: string, finishUrl?: string): Promise<PaymentTransaction> {
  return (await api<PaymentTransaction>('/payments/checkout', { method: 'POST', body: { planCode, finishUrl } })).data;
}

/** Bayar di dalam aplikasi: GoPay atau Virtual Account (Midtrans Core API). */
export async function checkoutInApp(
  planCode: string, method: PaymentMethod, bank?: VaBank, finishUrl?: string,
): Promise<PaymentTransaction> {
  return (await api<PaymentTransaction>('/payments/checkout', {
    method: 'POST', body: { planCode, method, ...(bank && { bank }), ...(finishUrl && { finishUrl }) },
  })).data;
}

/** Mode simulasi (dev): tandai transaksi lunas / gagal. */
export async function simulatePayment(orderId: string, result: 'paid' | 'failed'): Promise<PaymentTransaction> {
  return (await api<PaymentTransaction>(`/payments/transactions/${encodeURIComponent(orderId)}/simulate`, {
    method: 'POST', body: { result },
  })).data;
}

export async function listTransactions(): Promise<PaymentTransaction[]> {
  return (await api<PaymentTransaction[]>('/payments/transactions')).data;
}

/** Detail transaksi; bila masih pending, backend mengecek status terbaru langsung ke Midtrans. */
export async function getTransaction(orderId: string): Promise<PaymentTransaction> {
  return (await api<PaymentTransaction>(`/payments/transactions/${encodeURIComponent(orderId)}`)).data;
}

export const formatRupiah = (n: number) => `Rp ${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

export const BANK_LABEL: Record<VaBank, string> = { bca: 'BCA', bni: 'BNI', bri: 'BRI', mandiri: 'Mandiri' };

/** "BCA Virtual Account", "GoPay", ... */
export const channelLabel = (c: PaymentChannel | null) =>
  !c ? '-' : c === 'gopay' ? 'GoPay' : c === 'mandiri' ? 'Mandiri Bill Payment' : `${BANK_LABEL[c]} Virtual Account`;

/** "8808 0812 3456 7890" */
export const groupDigits = (v: string) => v.replace(/\s+/g, '').replace(/(.{4})(?=.)/g, '$1 ');

/** "14 Mei 2025, 09:24" */
export const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}, ${hh}:${mm}`;
};
