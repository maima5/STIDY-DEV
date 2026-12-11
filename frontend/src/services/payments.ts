import { api } from './api';

// Backend: /api/payments (Midtrans Snap). Lihat backend/src/modules/payments/payments.routes.ts

export interface Plan {
  code: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  durationDays: number;
}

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

export async function listTransactions(): Promise<PaymentTransaction[]> {
  return (await api<PaymentTransaction[]>('/payments/transactions')).data;
}

/** Detail transaksi; bila masih pending, backend mengecek status terbaru langsung ke Midtrans. */
export async function getTransaction(orderId: string): Promise<PaymentTransaction> {
  return (await api<PaymentTransaction>(`/payments/transactions/${encodeURIComponent(orderId)}`)).data;
}

export const formatRupiah = (n: number) => `Rp${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
