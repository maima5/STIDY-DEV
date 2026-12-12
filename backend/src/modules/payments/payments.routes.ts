// Pembayaran S-Tidy Plus (Midtrans Snap).
//   GET  /plans                       paket aktif (publik)
//   GET  /subscription                status premium user
//   POST /checkout                    buat / pakai ulang transaksi pending -> { token, redirectUrl }
//   GET  /transactions[/:orderId]     riwayat; detail transaksi pending dicek ulang ke Midtrans
//   POST /midtrans/notification       webhook Midtrans (Payment Notification URL di dashboard)
//   POST /checkout {method, bank}     alur dalam aplikasi (Core API): GoPay / Virtual Account
//   POST /transactions/:orderId/simulate  mode simulasi (dev tanpa Server Key): tandai lunas / gagal
import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env, isProd, isTest } from '../../config/env';
import { query } from '../../db';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AppError } from '../../utils/errors';
import { created, ok } from '../../utils/response';
import {
  cancelTransaction, chargeCoreApi, createSnapTransaction, getTransactionStatus, isMidtransConfigured,
  MidtransError, PaymentChannel, verifySignature,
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
  // tanpa `method` = halaman Snap Midtrans (alur lama); dengan `method` = bayar di dalam aplikasi
  method: z.enum(['gopay', 'va']).optional(),
  bank: z.enum(['bca', 'bni', 'bri', 'mandiri']).optional(),
}).refine((v) => v.method !== 'va' || !!v.bank, { message: 'Pilih bank virtual account', path: ['bank'] });

const simulateSchema = z.object({ result: z.enum(['paid', 'failed']) });

/** Mode simulasi: hanya di luar production dan bila Server Key Midtrans belum diisi. */
const isSimulation = () => !isProd && !isMidtransConfigured();

const notificationSchema = z.object({
  order_id: z.string().min(1).max(100),
  status_code: z.string().min(1),
  gross_amount: z.string().min(1),
  signature_key: z.string().min(1),
}).passthrough();

const TRX_COLUMNS = `t.order_id as "orderId", t.status, t.amount::float8 as amount, t.currency,
  t.payment_method as "paymentMethod", t.payment_url as "redirectUrl", t.snap_token as token,
  t.expires_at as "expiresAt", t.paid_at as "paidAt", t.created_at as "createdAt",
  t.invoice_number as "invoiceNumber", t.payment_channel as "paymentChannel", t.va_number as "vaNumber",
  t.biller_code as "billerCode", t.action_url as "actionUrl", t.qr_url as "qrUrl", t.is_simulated as simulated,
  json_build_object('code', p.code, 'name', p.name, 'durationDays', p.duration_days) as plan`;

const INVOICE_SQL = `'INV/ST/' || to_char(now() at time zone '${env.APP_TIMEZONE.replace(/'/g, '')}', 'MMYY') || '/' || lpad(nextval('invoice_seq')::text, 4, '0')`;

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
    `select code, name, description, price::float8 as price, original_price::float8 as "originalPrice",
       features, currency, duration_days as "durationDays"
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
  const body = req.body as z.infer<typeof checkoutSchema>;
  if (body.method) return chargeCheckout(req.user!.id, body, res);
  if (!isMidtransConfigured()) throw notConfigured();
  const userId = req.user!.id;
  const { planCode, finishUrl } = body;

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

/** Alur dalam aplikasi: buat charge GoPay / VA lewat Core API (atau simulasi saat dev). */
async function chargeCheckout(userId: string, body: z.infer<typeof checkoutSchema>, res: import('express').Response) {
  const simulated = isSimulation();
  if (!simulated && !isMidtransConfigured()) throw notConfigured();
  const channel: PaymentChannel = body.method === 'gopay' ? 'gopay' : body.bank!;

  const p = await query<{ id: string; code: string; name: string; price: string; currency: string }>(
    'select id, code, name, price, currency from subscription_plans where code = $1 and is_active', [body.planCode]);
  const plan = p.rows[0];
  if (!plan) throw new AppError(404, 'PLAN_NOT_FOUND', 'Paket tidak ditemukan');

  // pending dengan metode yang sama dipakai ulang; metode lain dibatalkan supaya tidak ada tagihan ganda
  const pendings = await query<{ id: string; order_id: string; payment_channel: string | null; is_simulated: boolean }>(
    `select id, order_id, payment_channel, is_simulated from transactions
     where user_id = $1 and plan_id = $2 and status = 'pending' and expires_at > now() + interval '2 minutes'
     order by created_at desc`, [userId, plan.id]);
  const same = pendings.rows.find((t) => t.payment_channel === channel && t.is_simulated === simulated);
  if (same) return ok(res, await getTransaction(same.order_id, userId), 'Lanjutkan pembayaran yang sudah dibuat');
  for (const t of pendings.rows) {
    if (!t.is_simulated && t.payment_channel) await cancelTransaction(t.order_id);
    await query("update transactions set status = 'failed' where id = $1 and status = 'pending'", [t.id]);
  }

  const u = await query<{ name: string; email: string }>('select name, email from users where id = $1', [userId]);
  const orderId = `STIDY-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const amount = Math.round(Number(plan.price));
  const methodLabel = channel === 'gopay' ? 'gopay' : channel === 'mandiri' ? 'echannel' : 'bank_transfer';

  const trx = await query<{ id: string }>(
    `insert into transactions (order_id, user_id, plan_id, amount, currency, status, expires_at,
       invoice_number, payment_channel, payment_method, is_simulated)
     values ($1, $2, $3, $4, $5, 'pending', now() + make_interval(mins => $6), ${INVOICE_SQL}, $7, $8, $9) returning id`,
    [orderId, userId, plan.id, amount, plan.currency.trim(), env.PAYMENT_EXPIRY_MINUTES, channel, methodLabel, simulated]);

  let result;
  if (simulated) {
    // nomor VA / deeplink tiruan agar alur bisa dicoba tanpa akun Midtrans
    const digits = crypto.randomInt(1e9, 1e10 - 1).toString();
    result = {
      transactionId: null,
      vaNumber: channel === 'gopay' ? null : `${{ bca: '8808', bni: '9881', bri: '1234', mandiri: '8900' }[channel]}${digits}`.slice(0, 16),
      billerCode: channel === 'mandiri' ? '70012' : null,
      actionUrl: null,
      qrUrl: null,
    };
  } else {
    try {
      result = await chargeCoreApi({
        orderId, amount, channel, expiryMinutes: env.PAYMENT_EXPIRY_MINUTES,
        item: { id: plan.code, name: plan.name }, customer: { first_name: u.rows[0].name.slice(0, 255), email: u.rows[0].email },
        callbackUrl: body.finishUrl,
      });
    } catch (err) {
      await query("update transactions set status = 'failed' where id = $1", [trx.rows[0].id]);
      if (!isTest) console.error('[midtrans] charge gagal:', (err as Error).message);
      const status = err instanceof MidtransError && err.status === 0 ? 503 : 502;
      throw new AppError(status, 'PAYMENT_GATEWAY_ERROR', 'Gagal membuat pembayaran di Midtrans. Coba lagi beberapa saat lagi.');
    }
  }

  await query(
    `update transactions set va_number = $2, biller_code = $3, action_url = $4, qr_url = $5, gateway_transaction_id = $6
     where id = $1`,
    [trx.rows[0].id, result.vaNumber, result.billerCode, result.actionUrl, result.qrUrl, result.transactionId]);
  created(res, await getTransaction(orderId, userId), 'Pembayaran dibuat');
}

// ---------- simulasi (dev) ----------
router.post('/transactions/:orderId/simulate', validate(simulateSchema), async (req, res) => {
  if (isProd) throw new AppError(404, 'NOT_FOUND', 'Tidak tersedia');
  const orderId = z.string().min(1).max(100).parse(req.params.orderId);
  const r = await query<{ amount: string; status: string; is_simulated: boolean }>(
    'select amount, status, is_simulated from transactions where order_id = $1 and user_id = $2', [orderId, req.user!.id]);
  const t = r.rows[0];
  if (!t) throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Transaksi tidak ditemukan');
  if (!t.is_simulated) throw new AppError(400, 'NOT_SIMULATED', 'Hanya transaksi simulasi yang bisa disimulasikan');
  const paid = req.body.result === 'paid';
  await applyMidtransStatus({
    order_id: orderId, transaction_status: paid ? 'settlement' : 'deny', status_code: paid ? '200' : '202',
    gross_amount: Number(t.amount).toFixed(2), currency: 'IDR', transaction_id: `SIM-${orderId}`,
  }, { simulated: true, result: req.body.result });
  ok(res, await getTransaction(orderId, req.user!.id));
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

  if (trx.status === 'pending' && trx.expiresAt && new Date(trx.expiresAt).getTime() < Date.now() && trx.simulated) {
    await query("update transactions set status = 'expired' where order_id = $1 and status = 'pending'", [orderId]);
    return ok(res, await getTransaction(orderId, req.user!.id));
  }
  if (trx.status === 'pending' && !trx.simulated && isMidtransConfigured()) {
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
