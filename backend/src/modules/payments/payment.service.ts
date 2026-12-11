// Menerapkan status Midtrans ke transaksi & langganan.
// Dipakai oleh notifikasi HTTP (webhook) dan pengecekan status saat user kembali dari halaman bayar.
// Aman dipanggil berulang: log dideduplikasi (gateway_event_id unik) dan satu transaksi hanya bisa
// membuat satu langganan (subscriptions.transaction_id unik).
import crypto from 'crypto';
import { PoolClient } from 'pg';
import { withTx } from '../../db';
import type { MidtransStatus } from './midtrans';

export type TrxStatus = 'pending' | 'paid' | 'failed' | 'expired' | 'refunded';

/** Arti status Midtrans untuk aplikasi. 'review' = jangan diproses otomatis, perlu dicek manual. */
export type GatewayOutcome = TrxStatus | 'review' | 'partial_refund';

export function mapMidtransStatus(transactionStatus: string, fraudStatus?: string): GatewayOutcome {
  const status = transactionStatus.toLowerCase();   // Get Status kadang mengirim huruf besar (mis. "PENDING")
  const fraud = fraudStatus?.toLowerCase();
  switch (status) {
    case 'settlement':
      return 'paid';
    case 'capture':                                  // kartu: aman dianggap lunas bila FDS "accept"
      if (!fraud || fraud === 'accept') return 'paid';
      if (fraud === 'deny') return 'failed';
      return 'review';                               // "challenge": tunggu keputusan di dashboard Midtrans
    case 'pending':
    case 'authorize':
      return 'pending';
    case 'deny':
    case 'cancel':
    case 'failure':
      return 'failed';
    case 'expire':
      return 'expired';
    case 'refund':
    case 'chargeback':
      return 'refunded';
    case 'partial_refund':
    case 'partial_chargeback':
      return 'partial_refund';
    default:
      return 'review';
  }
}

/** "2026-12-10 10:15:00" (WIB, format Midtrans) -> Date */
const parseMidtransTime = (v: unknown) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(v)) return null;
  const d = new Date(`${v.replace(' ', 'T')}+07:00`);
  return Number.isNaN(d.getTime()) ? null : d;
};

const eventId = (s: MidtransStatus) => crypto.createHash('sha256')
  .update([s.order_id, s.transaction_id, s.transaction_status, s.fraud_status, s.status_code, s.gross_amount].join('|'))
  .digest('hex');

interface TrxRow {
  id: string; user_id: string; plan_id: string; amount: string; currency: string; status: TrxStatus; duration_days: number;
}

interface Decision { status: TrxStatus; review: string | null; activate: boolean; cancelSubscription: boolean }

function decide(trx: TrxRow, s: MidtransStatus): Decision {
  const outcome = mapMidtransStatus(s.transaction_status, s.fraud_status);
  const keep = (review: string | null = null): Decision => ({ status: trx.status, review, activate: false, cancelSubscription: false });

  if (outcome === 'review') return keep(`Status Midtrans "${s.transaction_status}"/"${s.fraud_status ?? '-'}" perlu dicek manual`);

  if (outcome === 'paid') {
    const amountOk = Math.round(Number(s.gross_amount)) === Math.round(Number(trx.amount));
    const currencyOk = !s.currency || s.currency.toUpperCase() === trx.currency.trim().toUpperCase();
    if (!amountOk || !currencyOk) {
      return keep(`Nominal tidak cocok: Midtrans ${s.gross_amount} ${s.currency ?? ''}, transaksi ${trx.amount} ${trx.currency}`.trim());
    }
    if (trx.status === 'refunded') return keep('Notifikasi lunas untuk transaksi yang sudah direfund');
    // gagal/kedaluwarsa -> lunas tetap diterima: Midtrans sudah menerima uangnya
    return { status: 'paid', review: null, activate: true, cancelSubscription: false };
  }

  if (outcome === 'refunded') {
    if (trx.status !== 'paid') return keep(`Refund untuk transaksi berstatus ${trx.status}`);
    return { status: 'refunded', review: null, activate: false, cancelSubscription: true };
  }
  if (outcome === 'partial_refund') return keep('Refund sebagian: tentukan nasib langganan secara manual');

  // pending / failed / expired hanya mengubah transaksi yang masih pending
  // (notifikasi bisa datang tidak berurutan; status final tidak boleh turun kembali)
  if (trx.status !== 'pending') return keep();
  return { status: outcome, review: null, activate: false, cancelSubscription: false };
}

async function activateSubscription(c: PoolClient, trx: TrxRow) {
  // perpanjangan ditumpuk: mulai dari akhir langganan aktif yang masih berjalan
  await c.query(
    `insert into subscriptions (user_id, plan_id, transaction_id, start_at, end_at)
     select $1, $2, $3, s.start_at, s.start_at + make_interval(days => $4)
     from (select greatest(now(), coalesce(
             (select max(end_at) from subscriptions where user_id = $1 and status = 'active'), now())) as start_at) s
     on conflict (transaction_id) do nothing`,
    [trx.user_id, trx.plan_id, trx.id, trx.duration_days]);
}

/**
 * Terapkan status resmi Midtrans ke transaksi `status.order_id`.
 * `payload` = data yang dicatat di payment_notifications (isi webhook asli, atau respons Get Status).
 * Mengembalikan id transaksi, atau null bila order tidak dikenal (tetap dicatat untuk ditinjau).
 */
export async function applyMidtransStatus(status: MidtransStatus, payload: unknown = status): Promise<string | null> {
  return withTx(async (c) => {
    const r = await c.query<TrxRow>(
      `select t.id, t.user_id, t.plan_id, t.amount, t.currency, t.status, p.duration_days
       from transactions t join subscription_plans p on p.id = t.plan_id
       where t.order_id = $1 for update of t`, [status.order_id]);
    const trx = r.rows[0];

    if (!trx) {
      await c.query(
        `insert into payment_notifications (gateway_event_id, payload, processed, needs_review, review_note, processed_at)
         values ($1, $2, true, true, 'order_id tidak dikenal', now()) on conflict (gateway_event_id) do nothing`,
        [eventId(status), JSON.stringify(payload)]);
      return null;
    }

    const d = decide(trx, status);
    const logged = await c.query(
      `insert into payment_notifications
         (transaction_id, gateway_event_id, payload, processed, needs_review, review_note, processed_at)
       values ($1, $2, $3, true, $4, $5, now())
       on conflict (gateway_event_id) do nothing returning id`,
      [trx.id, eventId(status), JSON.stringify(payload), d.review !== null, d.review]);
    if (!logged.rowCount) return trx.id; // status yang sama sudah pernah diproses

    await c.query(
      `update transactions set
         status = $2::transaction_status,
         payment_method = coalesce($3, payment_method),
         gateway_transaction_id = coalesce($4, gateway_transaction_id),
         paid_at = case when $2::transaction_status = 'paid' then coalesce(paid_at, $5::timestamptz, now()) else paid_at end
       where id = $1`,
      [trx.id, d.status, status.payment_type ?? null, status.transaction_id ?? null, parseMidtransTime(status.settlement_time)]);

    if (d.activate) await activateSubscription(c, trx);
    if (d.cancelSubscription) {
      await c.query("update subscriptions set status = 'cancelled' where transaction_id = $1", [trx.id]);
    }
    return trx.id;
  });
}
