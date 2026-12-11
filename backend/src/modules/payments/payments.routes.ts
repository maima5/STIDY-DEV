// Pembayaran S-Tidy Plus (Midtrans Snap).
//   GET  /plans                       paket aktif (publik)
//   GET  /subscription                status premium user
//   POST /checkout                    buat / pakai ulang transaksi pending -> { token, redirectUrl }
//   GET  /transactions[/:orderId]     riwayat; detail transaksi pending dicek ulang ke Midtrans
//   POST /midtrans/notification       webhook Midtrans (Payment Notification URL di dashboard)
import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env, isTest } from '../../config/env';
import { query } from '../../db';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AppError } from '../../utils/errors';
import { created, ok } from '../../utils/response';
import {
  createSnapTransaction, getTransactionStatus, isMidtransConfigured, MidtransError, verifySignature,
} from './midtrans';
import { applyMidtransStatus } from './payment.service';

const router = Router();

/**
 * URL tujuan setelah bayar (callbacks.finish). Hanya origin web app (CLIENT_URL) atau skema aplikasi
 * (deep link, mis. frontendnew://, exp://) supaya tidak bisa dipakai sebagai open redirect.
 */
const finishUrlRule = z.string().url().max(255).refine((v) => {
  const u = new URL(v);
  if (u.protocol === 'http:' || u.protocol === 'https:') return u.origin === new URL(env.CLIENT_URL).origin;
  return /^[a-z][a-z0-9+.-]*:$/.test(u.protocol) && !['javascript:', 'data:', 'file:', 'vbscript:'].includes(u.protocol);
}, 'URL tujuan tidak diizinkan');

const checkoutSchema = z.object({
  planCode: z.string().trim().min(1, 'Pilih paket terlebih dahulu').max(50),
  finishUrl: finishUrlRule.optional(),
});

const notificationSchema = z.object({
  order_id: z.string().min(1).max(100),
  status_code: z.string().min(1),
  gross_amount: z.string().min(1),
  signature_key: z.string().min(1),
}).passthrough();

const TRX_COLUMNS = `t.order_id as "orderId", t.status, t.amount::float8 as amount, t.currency,
  t.payment_method as "paymentMethod", t.payment_url as "redirectUrl", t.snap_token as token,
  t.expires_at as "expiresAt", t.paid_at as "paidAt", t.created_at as "createdAt",
  json_build_object('code', p.code, 'name', p.name, 'durationDays', p.duration_days) as plan`;

const notConfigured = () => new AppError(503, 'PAYMENT_NOT_CONFIGURED', 'Pembayaran belum tersedia. Hubungi admin.');

async function getTransaction(orderId: string, userId: string) {
  const r = await query(
    `select ${TRX_COLUMNS} from transactions t join subscription_plans p on p.id = t.plan_id
     where t.order_id = $1 and t.user_id = $2`, [orderId, userId]);
  return r.rows[0] ?? null;
}

// ---------- publik ----------
router.get('/plans', async (_req, res) => {
  const r = await query(
    `select code, name, description, price::float8 as price, currency, duration_days as "durationDays"
     from subscription_plans where is_active order by price asc`);
  ok(res, r.rows);
});

// ---------- webhook Midtrans ----------
// Signature hanya penyaring awal; status yang diterapkan SELALU diambil ulang dari Get Status API
// (rekomendasi Midtrans), jadi notifikasi palsu tidak bisa mengaktifkan premium.
router.post('/midtrans/notification', async (req, res) => {
  const parsed = notificationSchema.safeParse(req.body);
  if (!parsed.success) throw new AppError(400, 'INVALID_NOTIFICATION', 'Notifikasi tidak lengkap');
  if (!isMidtransConfigured()) throw notConfigured();
  if (!verifySignature(parsed.data)) throw new AppError(403, 'INVALID_SIGNATURE', 'Signature notifikasi tidak valid');

  let status;
  try {
    status = await getTransactionStatus(parsed.data.order_id);
  } catch (err) {
    // 503 -> Midtrans mengirim ulang notifikasi nanti
    throw new AppError(503, 'PAYMENT_GATEWAY_UNAVAILABLE', (err as Error).message);
  }
  const payload = { notification: req.body, status };
  if (!status) {
    // order tidak ada di Midtrans (mis. notifikasi uji dari dashboard): catat, jawab 200 agar tidak dikirim ulang
    await applyMidtransStatus({ ...parsed.data, transaction_status: 'unknown' }, payload);
  } else {
    await applyMidtransStatus(status, payload);
  }
  ok(res, { received: true });
});

router.use(requireAuth);

// ---------- status langganan ----------
router.get('/subscription', async (req, res) => {
  const r = await query(
    `select s.start_at as "startAt", s.end_at as "endAt",
       json_build_object('code', p.code, 'name', p.name) as plan
     from subscriptions s join subscription_plans p on p.id = s.plan_id
     where s.user_id = $1 and s.status = 'active' and s.end_at > now()
     order by s.end_at desc limit 1`, [req.user!.id]);
  const current = r.rows[0];
  ok(res, current
    ? { premium: true, plan: current.plan, endAt: current.endAt,
        daysLeft: Math.max(0, Math.ceil((new Date(current.endAt).getTime() - Date.now()) / 86_400_000)) }
    : { premium: false, plan: null, endAt: null, daysLeft: 0 });
});

// ---------- checkout ----------
router.post('/checkout', validate(checkoutSchema), async (req, res) => {
  if (!isMidtransConfigured()) throw notConfigured();
  const userId = req.user!.id;
  const { planCode, finishUrl } = req.body as z.infer<typeof checkoutSchema>;

  const p = await query<{ id: string; code: string; name: string; price: string; currency: string }>(
    'select id, code, name, price, currency from subscription_plans where code = $1 and is_active', [planCode]);
  const plan = p.rows[0];
  if (!plan) throw new AppError(404, 'PLAN_NOT_FOUND', 'Paket tidak ditemukan');

  // masih ada pembayaran pending untuk paket ini? lanjutkan yang itu (hindari tagihan ganda)
  const pending = await query(
    `select ${TRX_COLUMNS} from transactions t join subscription_plans p on p.id = t.plan_id
     where t.user_id = $1 and t.plan_id = $2 and t.status = 'pending' and t.payment_url is not null
       and t.expires_at > now() + interval '2 minutes'
     order by t.created_at desc limit 1`, [userId, plan.id]);
  if (pending.rowCount) return ok(res, pending.rows[0], 'Lanjutkan pembayaran yang sudah dibuat');

  const u = await query<{ name: string; email: string }>('select name, email from users where id = $1', [userId]);
  const orderId = `STIDY-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const amount = Math.round(Number(plan.price));

  const trx = await query<{ id: string }>(
    `insert into transactions (order_id, user_id, plan_id, amount, currency, status, expires_at)
     values ($1, $2, $3, $4, $5, 'pending', now() + make_interval(mins => $6)) returning id`,
    [orderId, userId, plan.id, amount, plan.currency.trim(), env.PAYMENT_EXPIRY_MINUTES]);

  let snap;
  try {
    snap = await createSnapTransaction({
      transaction_details: { order_id: orderId, gross_amount: amount },
      item_details: [{ id: plan.code, price: amount, quantity: 1, name: plan.name.slice(0, 50) }],
      customer_details: { first_name: u.rows[0].name.slice(0, 255), email: u.rows[0].email },
      expiry: { unit: 'minute', duration: env.PAYMENT_EXPIRY_MINUTES },
      ...(finishUrl && { callbacks: { finish: finishUrl } }),
    });
  } catch (err) {
    await query("update transactions set status = 'failed' where id = $1", [trx.rows[0].id]);
    if (!isTest) console.error('[midtrans] gagal membuat transaksi Snap:', (err as Error).message);
    const status = err instanceof MidtransError && err.status === 0 ? 503 : 502;
    throw new AppError(status, 'PAYMENT_GATEWAY_ERROR', 'Gagal membuat pembayaran di Midtrans. Coba lagi beberapa saat lagi.');
  }

  await query('update transactions set payment_url = $2, snap_token = $3 where id = $1',
    [trx.rows[0].id, snap.redirect_url, snap.token]);
  created(res, await getTransaction(orderId, userId), 'Pembayaran dibuat');
});

// ---------- riwayat transaksi ----------
router.get('/transactions', async (req, res) => {
  const r = await query(
    `select ${TRX_COLUMNS} from transactions t join subscription_plans p on p.id = t.plan_id
     where t.user_id = $1 order by t.created_at desc limit 50`, [req.user!.id]);
  ok(res, r.rows, undefined, { total: r.rowCount });
});

/** Detail transaksi. Bila masih pending, status dicek langsung ke Midtrans (webhook tidak sampai ke localhost). */
router.get('/transactions/:orderId', async (req, res) => {
  const orderId = z.string().min(1).max(100).parse(req.params.orderId);
  const trx = await getTransaction(orderId, req.user!.id);
  if (!trx) throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Transaksi tidak ditemukan');

  if (trx.status === 'pending' && isMidtransConfigured()) {
    try {
      const status = await getTransactionStatus(orderId);
      if (status) await applyMidtransStatus(status);
    } catch (err) {
      if (!isTest) console.warn('[midtrans] cek status gagal:', (err as Error).message);
    }
    return ok(res, await getTransaction(orderId, req.user!.id));
  }
  ok(res, trx);
});

export default router;
