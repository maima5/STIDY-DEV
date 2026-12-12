// Klien Midtrans: Snap (buat transaksi), Get Status API, dan verifikasi signature notifikasi.
// Docs: https://docs.midtrans.com/reference/backend-integration
//       https://docs.midtrans.com/docs/https-notification-webhooks
//       https://docs.midtrans.com/reference/get-transaction-status
import crypto from 'crypto';
import { env } from '../../config/env';

const hosts = () => (env.MIDTRANS_IS_PRODUCTION
  ? { snap: 'https://app.midtrans.com', api: 'https://api.midtrans.com' }
  : { snap: 'https://app.sandbox.midtrans.com', api: 'https://api.sandbox.midtrans.com' });

export const isMidtransConfigured = () => env.MIDTRANS_SERVER_KEY.length > 0;

/** Basic auth: Server Key sebagai username, password kosong. */
const headers = () => ({
  Authorization: `Basic ${Buffer.from(`${env.MIDTRANS_SERVER_KEY}:`).toString('base64')}`,
  Accept: 'application/json',
  'Content-Type': 'application/json',
});

export class MidtransError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export interface SnapRequest {
  transaction_details: { order_id: string; gross_amount: number };
  item_details: { id: string; price: number; quantity: number; name: string }[];
  customer_details: { first_name: string; email: string };
  expiry: { unit: 'minute'; duration: number };
  callbacks?: { finish: string };
}

export async function createSnapTransaction(body: SnapRequest): Promise<{ token: string; redirect_url: string }> {
  let res: Response;
  try {
    res = await fetch(`${hosts().snap}/snap/v1/transactions`, {
      method: 'POST', headers: headers(), body: JSON.stringify(body), signal: AbortSignal.timeout(15_000),
    });
  } catch (err) {
    throw new MidtransError(0, `Midtrans tidak dapat dihubungi: ${(err as Error).message}`);
  }
  const json = (await res.json().catch(() => ({}))) as { token?: string; redirect_url?: string; error_messages?: string[] };
  if (!res.ok || !json.token || !json.redirect_url) {
    throw new MidtransError(res.status, json.error_messages?.join('; ') || `Snap HTTP ${res.status}`);
  }
  return { token: json.token, redirect_url: json.redirect_url };
}

/** Bentuk notifikasi HTTP & respons Get Status (field yang dipakai). */
export interface MidtransStatus {
  order_id: string;
  transaction_id?: string;
  transaction_status: string;
  fraud_status?: string;
  status_code: string;
  gross_amount: string;          // "29000.00"
  currency?: string;
  payment_type?: string;
  settlement_time?: string;      // "2026-12-10 10:15:00" (WIB)
  signature_key?: string;
  [key: string]: unknown;
}

/** Status resmi dari Midtrans. null bila order belum/tidak ada di Midtrans (404). */
export async function getTransactionStatus(orderId: string): Promise<MidtransStatus | null> {
  let res: Response;
  try {
    res = await fetch(`${hosts().api}/v2/${encodeURIComponent(orderId)}/status`, {
      headers: headers(), signal: AbortSignal.timeout(15_000),
    });
  } catch (err) {
    throw new MidtransError(0, `Midtrans tidak dapat dihubungi: ${(err as Error).message}`);
  }
  const json = (await res.json().catch(() => ({}))) as MidtransStatus & { status_message?: string };
  // Get Status bisa mengembalikan HTTP 200 dengan status_code "404" di body
  if (res.status === 404 || json.status_code === '404') return null;
  if (!res.ok || !json.transaction_status) {
    throw new MidtransError(res.status, json.status_message || `Get Status HTTP ${res.status}`);
  }
  return json;
}

/**
 * signature_key = SHA512(order_id + status_code + gross_amount + key).
 * key = Signature Secret Key (Dashboard > Settings > Access Keys); bila tidak diisi memakai Server Key
 * (akun/dokumentasi Midtrans versi lama). gross_amount dipakai persis seperti yang dikirim (mis. "29000.00").
 */
export function verifySignature(n: { order_id: string; status_code: string; gross_amount: string; signature_key: string }) {
  const key = env.MIDTRANS_SIGNATURE_KEY || env.MIDTRANS_SERVER_KEY;
  if (!key) return false;
  const expected = crypto.createHash('sha512').update(`${n.order_id}${n.status_code}${n.gross_amount}${key}`).digest('hex');
  const given = Buffer.from(n.signature_key.toLowerCase());
  return given.length === expected.length && crypto.timingSafeEqual(given, Buffer.from(expected));
}

// ---------- Core API (/v2/charge): pembayaran langsung di dalam aplikasi ----------
// Docs: https://docs.midtrans.com/reference/charge-transactions-1
export type PaymentChannel = 'gopay' | 'bca' | 'bni' | 'bri' | 'mandiri';

export interface ChargeResult {
  transactionId: string | null;
  vaNumber: string | null;
  billerCode: string | null;
  actionUrl: string | null;   // deeplink GoPay
  qrUrl: string | null;
}

interface ChargeResponse {
  status_code?: string; status_message?: string; transaction_id?: string;
  va_numbers?: { bank: string; va_number: string }[];
  bill_key?: string; biller_code?: string; permata_va_number?: string;
  actions?: { name: string; method: string; url: string }[];
}

export async function chargeCoreApi(p: {
  orderId: string; amount: number; channel: PaymentChannel; expiryMinutes: number;
  item: { id: string; name: string }; customer: { first_name: string; email: string }; callbackUrl?: string;
}): Promise<ChargeResult> {
  const base = {
    transaction_details: { order_id: p.orderId, gross_amount: p.amount },
    item_details: [{ id: p.item.id, price: p.amount, quantity: 1, name: p.item.name.slice(0, 50) }],
    customer_details: p.customer,
    custom_expiry: { expiry_duration: p.expiryMinutes, unit: 'minute' },
  };
  const body = p.channel === 'gopay'
    ? { ...base, payment_type: 'gopay', gopay: { enable_callback: !!p.callbackUrl, callback_url: p.callbackUrl } }
    : p.channel === 'mandiri'
      ? { ...base, payment_type: 'echannel', echannel: { bill_info1: 'Pembayaran', bill_info2: 'S-Tidy Premium' } }
      : { ...base, payment_type: 'bank_transfer', bank_transfer: { bank: p.channel } };

  let res: Response;
  try {
    res = await fetch(`${hosts().api}/v2/charge`, {
      method: 'POST', headers: headers(), body: JSON.stringify(body), signal: AbortSignal.timeout(15_000),
    });
  } catch (err) {
    throw new MidtransError(0, `Midtrans tidak dapat dihubungi: ${(err as Error).message}`);
  }
  const json = (await res.json().catch(() => ({}))) as ChargeResponse;
  // Core API: HTTP 200 dengan status_code "201" = transaksi pending berhasil dibuat
  if (!res.ok || !['200', '201'].includes(json.status_code ?? '')) {
    throw new MidtransError(Number(json.status_code) || res.status, json.status_message || `Charge HTTP ${res.status}`);
  }
  const action = (name: string) => json.actions?.find((a) => a.name === name)?.url ?? null;
  return {
    transactionId: json.transaction_id ?? null,
    vaNumber: json.va_numbers?.[0]?.va_number ?? json.bill_key ?? json.permata_va_number ?? null,
    billerCode: json.biller_code ?? null,
    actionUrl: action('deeplink-redirect'),
    qrUrl: action('generate-qr-code'),
  };
}

/** Batalkan transaksi pending di Midtrans (dipakai saat user ganti metode pembayaran). */
export async function cancelTransaction(orderId: string): Promise<void> {
  try {
    await fetch(`${hosts().api}/v2/${encodeURIComponent(orderId)}/cancel`, {
      method: 'POST', headers: headers(), signal: AbortSignal.timeout(15_000),
    });
  } catch {
    // tidak fatal: transaksi lama tetap kedaluwarsa sendiri
  }
}
