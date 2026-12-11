-- Pembayaran S-Tidy Plus lewat Midtrans Snap.
-- Jalankan dengan `npm run migrate` (aman dijalankan berulang kali / idempotent).
-- (Sudah ikut disalin ke schema.sql untuk setup dari nol.)

-- refund / chargeback penuh dari Midtrans
alter type transaction_status add value if not exists 'refunded';

alter table subscription_plans add column if not exists description varchar(255) not null default '';
alter table transactions       add column if not exists snap_token  text;   -- untuk membuka ulang pembayaran yang masih pending

create index if not exists transactions_user_plan_status_idx on transactions (user_id, plan_id, status);

-- Paket awal. HARGA CONTOH: ubah sesuai keputusan tim, mis.
--   update subscription_plans set price = 25000 where code = 'premium_monthly';
-- Paket lama cukup dinonaktifkan (is_active = false), jangan dihapus karena dipakai riwayat transaksi.
insert into subscription_plans (code, name, description, price, duration_days)
select v.code, v.name, v.description, v.price, v.duration_days
from (values
  ('premium_monthly', 'S-Tidy Plus Bulanan', 'Ringkasan AI tanpa batas harian selama 30 hari.', 29000, 30),
  ('premium_yearly',  'S-Tidy Plus Tahunan', 'Ringkasan AI tanpa batas harian selama 365 hari. Hemat 2 bulan.', 290000, 365)
) as v(code, name, description, price, duration_days)
where not exists (select 1 from subscription_plans);
