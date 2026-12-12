import crypto from 'crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env';
import { query } from '../src/db';
import { mapMidtransStatus } from '../src/modules/payments/payment.service';
import { api, registerAndLogin, SAMPLE_TEXT, TestUser } from './helpers';

const SERVER_KEY = 'SB-Mid-server-test123';
const SIGNATURE_KEY = 'signature-secret-test';
const original = {
  server: env.MIDTRANS_SERVER_KEY, sig: env.MIDTRANS_SIGNATURE_KEY, prod: env.MIDTRANS_IS_PRODUCTION, limit: env.AI_FREE_DAILY_LIMIT,
};

// ---------- Midtrans palsu: Snap + Get Status dari peta di memori ----------
type GatewayRecord = Record<string, string>;
const gateway = new Map<string, GatewayRecord>();
let snapResponse: { status: number; body: unknown } | null = null;
let statusDown = false;

function mockMidtrans() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input);
    if (url.endsWith('/snap/v1/transactions')) {
      if (snapResponse) return Response.json(snapResponse.body, { status: snapResponse.status });
      const order = JSON.parse(String(init?.body)).transaction_details.order_id;
      return Response.json({ token: `tok-${order}`, redirect_url: `https://app.sandbox.midtrans.com/snap/v4/redirection/tok-${order}` }, { status: 201 });
    }
    if (url.endsWith('/v2/charge')) {
      const b = JSON.parse(String(init?.body));
      const order = b.transaction_details.order_id;
      if (b.payment_type === 'gopay') {
        return Response.json({ status_code: '201', transaction_id: `mt-${order}`, actions: [
          { name: 'generate-qr-code', method: 'GET', url: `https://api.sandbox.midtrans.com/qr/${order}` },
          { name: 'deeplink-redirect', method: 'GET', url: `gojek://gopay/merchanttransfer?tref=${order}` },
        ] });
      }
      if (b.payment_type === 'echannel') {
        return Response.json({ status_code: '201', transaction_id: `mt-${order}`, bill_key: '990011223344', biller_code: '70012' });
      }
      return Response.json({ status_code: '201', transaction_id: `mt-${order}`,
        va_numbers: [{ bank: b.bank_transfer.bank, va_number: '88080812345678' }] });
    }
    if (url.endsWith('/cancel')) return Response.json({ status_code: '200' });
    const m = url.match(/\/v2\/([^/]+)\/status$/);
    if (m) {
      if (statusDown) throw new TypeError('fetch failed');
      const rec = gateway.get(decodeURIComponent(m[1]));
      return rec
        ? Response.json(rec)
        : Response.json({ status_code: '404', status_message: "Transaction doesn't exist." }, { status: 404 });
    }
    throw new Error(`fetch tak terduga: ${url}`);
  });
}

/** Atur status resmi transaksi di "Midtrans". */
function setGateway(orderId: string, transaction_status: string, extra: GatewayRecord = {}) {
  gateway.set(orderId, {
    order_id: orderId, transaction_id: `mt-${orderId}`, transaction_status, status_code: '200',
    gross_amount: '24900.00', currency: 'IDR', payment_type: 'qris', settlement_time: '2026-12-10 10:15:00', ...extra,
  });
}

const sign = (orderId: string, statusCode: string, gross: string, key = SIGNATURE_KEY) =>
  crypto.createHash('sha512').update(`${orderId}${statusCode}${gross}${key}`).digest('hex');

function notify(orderId: string, overrides: Record<string, string> = {}, key?: string) {
  const body: Record<string, string> = {
    order_id: orderId, status_code: '200', gross_amount: '24900.00', transaction_status: 'settlement', ...overrides,
  };
  body.signature_key ??= sign(body.order_id, body.status_code, body.gross_amount, key);
  return api().post('/api/payments/midtrans/notification').send(body);
}

const checkout = (u: TestUser, body: object = { planCode: 'premium_monthly' }) =>
  api().post('/api/payments/checkout').set(u.auth).send(body);
const subscription = async (u: TestUser) => (await api().get('/api/payments/subscription').set(u.auth)).body.data;
const trxStatus = async (orderId: string) =>
  (await query('select status from transactions where order_id = $1', [orderId])).rows[0].status;
const subscriptionsOf = async (userId: string) =>
  (await query('select status, start_at, end_at from subscriptions where user_id = $1 order by start_at', [userId])).rows;

beforeEach(() => {
  env.MIDTRANS_SERVER_KEY = SERVER_KEY;
  env.MIDTRANS_SIGNATURE_KEY = SIGNATURE_KEY;
  env.MIDTRANS_IS_PRODUCTION = false;
  gateway.clear();
  snapResponse = null;
  statusDown = false;
});
afterEach(() => {
  Object.assign(env, {
    MIDTRANS_SERVER_KEY: original.server, MIDTRANS_SIGNATURE_KEY: original.sig,
    MIDTRANS_IS_PRODUCTION: original.prod, AI_FREE_DAILY_LIMIT: original.limit,
  });
  vi.restoreAllMocks();
});

describe('mapMidtransStatus', () => {
  it('mengikuti aturan status Midtrans', () => {
    expect(mapMidtransStatus('settlement')).toBe('paid');
    expect(mapMidtransStatus('capture', 'accept')).toBe('paid');
    expect(mapMidtransStatus('capture', 'challenge')).toBe('review');
    expect(mapMidtransStatus('capture', 'deny')).toBe('failed');
    expect(mapMidtransStatus('PENDING')).toBe('pending'); // Get Status kadang huruf besar
    expect(mapMidtransStatus('authorize')).toBe('pending');
    for (const s of ['deny', 'cancel', 'failure']) expect(mapMidtransStatus(s)).toBe('failed');
    expect(mapMidtransStatus('expire')).toBe('expired');
    expect(mapMidtransStatus('refund')).toBe('refunded');
    expect(mapMidtransStatus('chargeback')).toBe('refunded');
    expect(mapMidtransStatus('partial_refund')).toBe('partial_refund');
    expect(mapMidtransStatus('status_baru')).toBe('review');
  });
});

describe('paket & checkout', () => {
  it('GET /plans publik, urut harga', async () => {
    const res = await api().get('/api/payments/plans');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([
      expect.objectContaining({ code: 'premium_monthly', price: 24900, currency: 'IDR', durationDays: 30 }),
      expect.objectContaining({ code: 'premium_yearly', price: 290000, durationDays: 365 }),
    ]);
  });

  it('checkout wajib login dan Server Key', async () => {
    expect((await api().post('/api/payments/checkout').send({ planCode: 'premium_monthly' })).status).toBe(401);
    env.MIDTRANS_SERVER_KEY = '';
    const u = await registerAndLogin();
    const res = await checkout(u);
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('PAYMENT_NOT_CONFIGURED');
  });

  it('membuat transaksi Snap dengan data yang benar', async () => {
    const fetchSpy = mockMidtrans();
    const u = await registerAndLogin({ name: 'Budi Santoso' });
    const res = await checkout(u, { planCode: 'premium_monthly', finishUrl: 'frontendnew://upgrade' });
    expect(res.status).toBe(201);
    const t = res.body.data;
    expect(t).toMatchObject({
      status: 'pending', amount: 24900, currency: 'IDR', token: `tok-${t.orderId}`,
      redirectUrl: `https://app.sandbox.midtrans.com/snap/v4/redirection/tok-${t.orderId}`,
      plan: { code: 'premium_monthly', name: 'Premium Bulanan', durationDays: 30 },
    });
    expect(t.orderId).toMatch(/^STIDY-[A-Z0-9]+-[A-F0-9]{8}$/);
    expect(new Date(t.expiresAt).getTime() - Date.now()).toBeGreaterThan(55 * 60_000);

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://app.sandbox.midtrans.com/snap/v1/transactions');
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe(`Basic ${Buffer.from(`${SERVER_KEY}:`).toString('base64')}`);
    expect(JSON.parse(String(init.body))).toEqual({
      transaction_details: { order_id: t.orderId, gross_amount: 24900 },
      item_details: [{ id: 'premium_monthly', price: 24900, quantity: 1, name: 'Premium Bulanan' }],
      customer_details: { first_name: 'Budi Santoso', email: u.email },
      expiry: { unit: 'minute', duration: 60 },
      callbacks: { finish: 'frontendnew://upgrade' },
    });
  });

  it('memakai host production bila MIDTRANS_IS_PRODUCTION=true', async () => {
    env.MIDTRANS_IS_PRODUCTION = true;
    const fetchSpy = mockMidtrans();
    const u = await registerAndLogin();
    await checkout(u);
    expect(fetchSpy.mock.calls[0][0]).toBe('https://app.midtrans.com/snap/v1/transactions');
  });

  it('memakai ulang transaksi pending untuk paket yang sama', async () => {
    const fetchSpy = mockMidtrans();
    const u = await registerAndLogin();
    const first = await checkout(u);
    const second = await checkout(u);
    expect(second.status).toBe(200);
    expect(second.body.data.orderId).toBe(first.body.data.orderId);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect((await checkout(u, { planCode: 'premium_yearly' })).body.data.orderId).not.toBe(first.body.data.orderId);
  });

  it('menolak paket tidak dikenal dan URL tujuan di luar aplikasi', async () => {
    mockMidtrans();
    const u = await registerAndLogin();
    expect((await checkout(u, { planCode: 'gratis_selamanya' })).status).toBe(404);
    expect((await checkout(u, { planCode: 'premium_monthly', finishUrl: 'https://situs-lain.com/x' })).status).toBe(422);
    expect((await checkout(u, { planCode: 'premium_monthly', finishUrl: 'javascript:alert(1)' })).status).toBe(422);
    expect((await checkout(u, { planCode: 'premium_monthly', finishUrl: `${env.CLIENT_URL}/upgrade` })).status).toBe(201);
  });

  it('error Snap -> 502 dan transaksi ditandai gagal', async () => {
    mockMidtrans();
    snapResponse = { status: 401, body: { error_messages: ['Access denied due to unauthorized transaction'] } };
    const u = await registerAndLogin();
    const res = await checkout(u);
    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe('PAYMENT_GATEWAY_ERROR');
    const r = await query('select status from transactions where user_id = $1', [u.id]);
    expect(r.rows).toEqual([{ status: 'failed' }]);
  });
});

describe('notifikasi Midtrans (webhook)', () => {
  async function pendingOrder(u?: TestUser) {
    const user = u ?? await registerAndLogin();
    const res = await checkout(user);
    return { user, orderId: res.body.data.orderId as string };
  }

  it('menolak notifikasi tidak lengkap atau signature salah', async () => {
    mockMidtrans();
    const { orderId } = await pendingOrder();
    setGateway(orderId, 'settlement');
    expect((await api().post('/api/payments/midtrans/notification').send({ order_id: orderId })).status).toBe(400);
    const bad = await notify(orderId, { signature_key: 'a'.repeat(128) });
    expect(bad.status).toBe(403);
    expect(bad.body.error.code).toBe('INVALID_SIGNATURE');
    expect((await notify(orderId, {}, 'kunci-salah')).status).toBe(403);
    expect(await trxStatus(orderId)).toBe('pending');
  });

  it('settlement: transaksi lunas, langganan 30 hari aktif, kuota AI tanpa batas', async () => {
    mockMidtrans();
    env.AI_FREE_DAILY_LIMIT = 1;
    const { user, orderId } = await pendingOrder();
    setGateway(orderId, 'settlement');

    const res = await notify(orderId);
    expect(res.status).toBe(200);
    const t = (await query('select status, payment_method, gateway_transaction_id, paid_at from transactions where order_id = $1', [orderId])).rows[0];
    expect(t).toMatchObject({ status: 'paid', payment_method: 'qris', gateway_transaction_id: `mt-${orderId}` });
    expect(new Date(t.paid_at).toISOString()).toBe('2026-12-10T03:15:00.000Z'); // settlement_time WIB

    expect(await subscription(user)).toMatchObject({ premium: true, plan: { code: 'premium_monthly' }, daysLeft: 30 });
    expect((await api().get('/api/summaries/quota').set(user.auth)).body.data.premium).toBe(true);
    for (let i = 0; i < 2; i++) {
      expect((await api().post('/api/summaries').set(user.auth).send({ text: SAMPLE_TEXT })).status).toBe(201);
    }
  });

  it('memakai Server Key untuk signature bila Signature Secret Key kosong', async () => {
    mockMidtrans();
    env.MIDTRANS_SIGNATURE_KEY = '';
    const { orderId } = await pendingOrder();
    setGateway(orderId, 'settlement');
    expect((await notify(orderId, {}, SERVER_KEY)).status).toBe(200);
    expect(await trxStatus(orderId)).toBe('paid');
  });

  it('notifikasi ganda tidak membuat langganan dua kali', async () => {
    mockMidtrans();
    const { user, orderId } = await pendingOrder();
    setGateway(orderId, 'settlement');
    await notify(orderId);
    await notify(orderId);
    expect(await subscriptionsOf(user.id)).toHaveLength(1);
    const logs = await query('select 1 from payment_notifications n join transactions t on t.id = n.transaction_id where t.order_id = $1', [orderId]);
    expect(logs.rowCount).toBe(1);
  });

  it('status diambil dari Midtrans, bukan dari isi notifikasi', async () => {
    mockMidtrans();
    const { user, orderId } = await pendingOrder();
    setGateway(orderId, 'pending'); // Midtrans: belum dibayar
    expect((await notify(orderId, { transaction_status: 'settlement' })).status).toBe(200);
    expect(await trxStatus(orderId)).toBe('pending');
    expect((await subscription(user)).premium).toBe(false);
  });

  it('nominal tidak cocok -> ditandai untuk ditinjau, premium tidak aktif', async () => {
    mockMidtrans();
    const { user, orderId } = await pendingOrder();
    setGateway(orderId, 'settlement', { gross_amount: '1000.00' });
    await notify(orderId, { gross_amount: '1000.00' });
    expect(await trxStatus(orderId)).toBe('pending');
    expect((await subscription(user)).premium).toBe(false);
    const n = await query("select needs_review, review_note from payment_notifications where review_note like 'Nominal%'");
    expect(n.rows[0]).toMatchObject({ needs_review: true });
  });

  it('kartu: capture+challenge menunggu tinjauan, capture+accept lunas', async () => {
    mockMidtrans();
    const { user, orderId } = await pendingOrder();
    setGateway(orderId, 'capture', { fraud_status: 'challenge', payment_type: 'credit_card' });
    await notify(orderId, { transaction_status: 'capture' });
    expect(await trxStatus(orderId)).toBe('pending');
    expect((await subscription(user)).premium).toBe(false);

    setGateway(orderId, 'capture', { fraud_status: 'accept', payment_type: 'credit_card' });
    await notify(orderId, { transaction_status: 'capture' });
    expect(await trxStatus(orderId)).toBe('paid');
    expect((await subscription(user)).premium).toBe(true);
  });

  it('expire / deny menandai transaksi kedaluwarsa / gagal', async () => {
    mockMidtrans();
    const a = await pendingOrder();
    setGateway(a.orderId, 'expire', { status_code: '407' });
    await notify(a.orderId, { status_code: '407', transaction_status: 'expire' });
    expect(await trxStatus(a.orderId)).toBe('expired');

    const b = await pendingOrder();
    setGateway(b.orderId, 'deny', { status_code: '202' });
    await notify(b.orderId, { status_code: '202', transaction_status: 'deny' });
    expect(await trxStatus(b.orderId)).toBe('failed');
  });

  it('notifikasi terlambat tidak menurunkan status lunas', async () => {
    mockMidtrans();
    const { user, orderId } = await pendingOrder();
    setGateway(orderId, 'settlement');
    await notify(orderId);
    setGateway(orderId, 'pending', { status_code: '201' });
    await notify(orderId, { status_code: '201', transaction_status: 'pending' });
    expect(await trxStatus(orderId)).toBe('paid');
    expect((await subscription(user)).premium).toBe(true);
  });

  it('refund penuh membatalkan langganan', async () => {
    mockMidtrans();
    const { user, orderId } = await pendingOrder();
    setGateway(orderId, 'settlement');
    await notify(orderId);
    setGateway(orderId, 'refund');
    await notify(orderId, { transaction_status: 'refund' });
    expect(await trxStatus(orderId)).toBe('refunded');
    expect((await subscriptionsOf(user.id))[0].status).toBe('cancelled');
    expect((await subscription(user)).premium).toBe(false);
  });

  it('perpanjangan ditumpuk setelah langganan yang masih aktif', async () => {
    mockMidtrans();
    const user = await registerAndLogin();
    const first = await pendingOrder(user);
    setGateway(first.orderId, 'settlement');
    await notify(first.orderId);
    const second = await pendingOrder(user);
    expect(second.orderId).not.toBe(first.orderId);
    setGateway(second.orderId, 'settlement');
    await notify(second.orderId);

    const subs = await subscriptionsOf(user.id);
    expect(subs).toHaveLength(2);
    expect(new Date(subs[1].start_at).getTime()).toBe(new Date(subs[0].end_at).getTime());
    expect((await subscription(user)).daysLeft).toBe(60);
  });

  it('order tidak dikenal (mis. notifikasi uji) dijawab 200 dan dicatat untuk ditinjau', async () => {
    mockMidtrans();
    const res = await notify('payment_notif_test_123');
    expect(res.status).toBe(200);
    const n = await query("select needs_review, review_note from payment_notifications where transaction_id is null");
    expect(n.rows).toEqual([{ needs_review: true, review_note: 'order_id tidak dikenal' }]);
  });

  it('Get Status gagal dihubungi -> 503 agar Midtrans mengirim ulang', async () => {
    mockMidtrans();
    const { orderId } = await pendingOrder();
    statusDown = true;
    expect((await notify(orderId)).status).toBe(503);
    expect(await trxStatus(orderId)).toBe('pending');
  });
});

describe('riwayat & cek status dari aplikasi', () => {
  it('transaksi pending dicek ulang ke Midtrans saat dibuka (webhook tidak sampai ke localhost)', async () => {
    mockMidtrans();
    const u = await registerAndLogin();
    const { orderId } = (await checkout(u)).body.data;

    expect((await api().get(`/api/payments/transactions/${orderId}`).set(u.auth)).body.data.status).toBe('pending'); // belum ada di Midtrans
    setGateway(orderId, 'settlement');
    const res = await api().get(`/api/payments/transactions/${orderId}`).set(u.auth);
    expect(res.body.data).toMatchObject({ orderId, status: 'paid', paymentMethod: 'qris' });
    expect((await subscription(u)).premium).toBe(true);

    const list = await api().get('/api/payments/transactions').set(u.auth);
    expect(list.body.data.map((t: { orderId: string }) => t.orderId)).toEqual([orderId]);
  });

  it('cek status tetap mengembalikan data lokal bila Midtrans tidak dapat dihubungi', async () => {
    mockMidtrans();
    const u = await registerAndLogin();
    const { orderId } = (await checkout(u)).body.data;
    statusDown = true;
    const res = await api().get(`/api/payments/transactions/${orderId}`).set(u.auth);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('pending');
  });

  it('transaksi user lain tidak bisa dibuka', async () => {
    mockMidtrans();
    const a = await registerAndLogin();
    const b = await registerAndLogin();
    const { orderId } = (await checkout(a)).body.data;
    expect((await api().get(`/api/payments/transactions/${orderId}`).set(b.auth)).status).toBe(404);
    expect((await api().get('/api/payments/transactions').set(b.auth)).body.data).toEqual([]);
    expect(await subscription(b)).toEqual({ premium: false, plan: null, endAt: null, daysLeft: 0 });
  });
});

describe('checkout dalam aplikasi (GoPay / Virtual Account)', () => {
  it('VA BCA: nomor VA & invoice tersimpan, request Core API benar', async () => {
    const fetchSpy = mockMidtrans();
    const u = await registerAndLogin();
    const res = await checkout(u, { planCode: 'premium_monthly', method: 'va', bank: 'bca' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      status: 'pending', amount: 24900, paymentChannel: 'bca', vaNumber: '88080812345678', simulated: false,
    });
    expect(res.body.data.invoiceNumber).toMatch(/^INV\/ST\/\d{4}\/\d{4}$/);
    const body = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body));
    expect(body).toMatchObject({ payment_type: 'bank_transfer', bank_transfer: { bank: 'bca' } });
  });

  it('GoPay: deeplink & QR; Mandiri: bill key + biller code', async () => {
    mockMidtrans();
    const u = await registerAndLogin();
    const g = (await checkout(u, { planCode: 'premium_monthly', method: 'gopay' })).body.data;
    expect(g.actionUrl).toMatch(/^gojek:/);
    expect(g.qrUrl).toContain('/qr/');
    const m = (await checkout(u, { planCode: 'premium_monthly', method: 'va', bank: 'mandiri' })).body.data;
    expect(m).toMatchObject({ vaNumber: '990011223344', billerCode: '70012' });
    // ganti metode -> transaksi GoPay lama dibatalkan
    expect(await trxStatus(g.orderId)).toBe('failed');
  });

  it('metode yang sama memakai ulang transaksi pending; VA tanpa bank ditolak', async () => {
    mockMidtrans();
    const u = await registerAndLogin();
    const a = (await checkout(u, { planCode: 'premium_monthly', method: 'va', bank: 'bni' })).body.data;
    const b = (await checkout(u, { planCode: 'premium_monthly', method: 'va', bank: 'bni' })).body.data;
    expect(b.orderId).toBe(a.orderId);
    expect((await checkout(u, { planCode: 'premium_monthly', method: 'va' })).status).toBe(422);
  });

  it('mode simulasi tanpa Server Key: VA tiruan, simulate lunas mengaktifkan premium', async () => {
    env.MIDTRANS_SERVER_KEY = '';
    const u = await registerAndLogin();
    const t = (await checkout(u, { planCode: 'premium_monthly', method: 'va', bank: 'bca' })).body.data;
    expect(t).toMatchObject({ simulated: true, status: 'pending' });
    expect(t.vaNumber).toMatch(/^8808\d+/);
    const paid = await api().post(`/api/payments/transactions/${t.orderId}/simulate`).set(u.auth).send({ result: 'paid' });
    expect(paid.body.data.status).toBe('paid');
    expect((await subscription(u)).premium).toBe(true);
  });

  it('simulate gagal & transaksi non-simulasi tidak bisa disimulasikan', async () => {
    env.MIDTRANS_SERVER_KEY = '';
    const u = await registerAndLogin();
    const t = (await checkout(u, { planCode: 'premium_monthly', method: 'gopay' })).body.data;
    const failed = await api().post(`/api/payments/transactions/${t.orderId}/simulate`).set(u.auth).send({ result: 'failed' });
    expect(failed.body.data.status).toBe('failed');

    env.MIDTRANS_SERVER_KEY = SERVER_KEY;
    mockMidtrans();
    const real = (await checkout(u, { planCode: 'premium_monthly', method: 'gopay' })).body.data;
    const res = await api().post(`/api/payments/transactions/${real.orderId}/simulate`).set(u.auth).send({ result: 'paid' });
    expect(res.status).toBe(400);
  });
});
