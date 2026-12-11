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
