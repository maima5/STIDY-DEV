-- Alur pembayaran Premium di dalam aplikasi (desain "Pembayaran Premium"):
-- pilih metode (GoPay / Virtual Account) -> nomor VA / deeplink GoPay tampil di aplikasi -> status.
-- Memakai Midtrans Core API (/v2/charge). Jalankan dengan `npm run migrate` (idempotent).

-- paket: harga coret + daftar keunggulan
alter table subscription_plans add column if not exists original_price numeric(12,2) check (original_price is null or original_price >= 0);
alter table subscription_plans add column if not exists features jsonb not null default '[]'::jsonb;

-- transaksi: nomor invoice yang ramah dibaca + detail instruksi bayar
create sequence if not exists invoice_seq;
alter table transactions add column if not exists invoice_number  varchar(30);
alter table transactions add column if not exists payment_channel varchar(20);   -- gopay | bca | bni | bri | mandiri
alter table transactions add column if not exists va_number       varchar(50);   -- nomor VA (Mandiri: bill key)
alter table transactions add column if not exists biller_code     varchar(20);   -- khusus Mandiri Bill Payment
alter table transactions add column if not exists action_url      text;          -- deeplink GoPay / simulator
alter table transactions add column if not exists qr_url          text;          -- QR GoPay (web)
alter table transactions add column if not exists is_simulated    boolean not null default false;
create unique index if not exists transactions_invoice_uq on transactions (invoice_number) where invoice_number is not null;

-- harga sesuai desain (Premium Bulanan Rp24.900, coret Rp31.000)
update subscription_plans set
  name = 'Premium Bulanan', price = 24900, original_price = 31000,
  features = '["Ringkasan AI tanpa batas","Insight pola belajar personal","Sinkronisasi semua perangkat"]'::jsonb
where code = 'premium_monthly';

update subscription_plans set
  name = 'Premium Tahunan', original_price = 298800,
  features = '["Ringkasan AI tanpa batas","Insight pola belajar personal","Sinkronisasi semua perangkat","Hemat untuk setahun penuh"]'::jsonb
where code = 'premium_yearly';
