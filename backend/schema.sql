-- ---------- ENUM ----------
create type user_role           as enum ('user', 'admin');
create type account_status      as enum ('active', 'inactive');
create type study_session_status as enum ('planned', 'in_progress', 'completed', 'skipped');
create type transaction_status  as enum ('pending', 'paid', 'failed', 'expired', 'refunded');
create type subscription_status as enum ('active', 'expired', 'cancelled');

-- ---------- Helper: auto-update updated_at ----------
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table users (
  id            uuid primary key default gen_random_uuid(),
  name          varchar(100)   not null,
  email         varchar(255)   not null,
  password_hash text           not null,              -- bcrypt/argon2, jangan simpan password asli
  role          user_role      not null default 'user',
  status        account_status not null default 'active',  -- diubah admin (aktif/nonaktif)
  last_login_at timestamptz,
  created_at    timestamptz    not null default now(),
  updated_at    timestamptz    not null default now()
);
create unique index users_email_uq on users (lower(email));
create index users_status_idx on users (status);
create trigger users_updated before update on users
  for each row execute function set_updated_at();

-- Refresh token / session (simpan HASH token-nya, bukan token mentah)
create table auth_sessions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  token_hash  text not null unique,
  user_agent  text,
  ip_address  inet,
  expires_at  timestamptz not null,
  revoked_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index auth_sessions_user_idx on auth_sessions (user_id);

-- =====================================================================
-- 2. JADWAL & SESI BELAJAR
-- =====================================================================
create table study_schedules (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  title       varchar(150) not null,
  description text,
  start_time  timestamptz  not null,
  end_time    timestamptz  not null,
  created_at  timestamptz  not null default now(),
  updated_at  timestamptz  not null default now(),
  constraint study_schedules_time_chk check (end_time > start_time)
);
create index study_schedules_user_idx on study_schedules (user_id, start_time);
create trigger study_schedules_updated before update on study_schedules
  for each row execute function set_updated_at();

create table study_sessions (
  id           uuid primary key default gen_random_uuid(),
  schedule_id  uuid not null references study_schedules(id) on delete cascade,
  user_id      uuid not null references users(id) on delete cascade,
  status       study_session_status not null default 'planned',
  started_at   timestamptz,
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index study_sessions_user_idx     on study_sessions (user_id);
create index study_sessions_schedule_idx on study_sessions (schedule_id);
create index study_sessions_status_idx   on study_sessions (status);
create trigger study_sessions_updated before update on study_sessions
  for each row execute function set_updated_at();

-- Jadwal belajar per mata kuliah (dipakai frontend: Jadwal Belajar)

create table courses (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references users(id) on delete cascade,
  name          varchar(100) not null,
  exam_date     date         not null,
  hours_per_day smallint     not null default 2 check (hours_per_day between 1 and 24),
  created_at    timestamptz  not null default now(),
  updated_at    timestamptz  not null default now()
);
create index courses_user_idx on courses (user_id, exam_date);
create trigger courses_updated before update on courses
  for each row execute function set_updated_at();

create table course_materials (
  id               uuid primary key default gen_random_uuid(),
  course_id        uuid not null references courses(id) on delete cascade,
  position         int          not null default 0,       -- urutan materi di dalam mata kuliah
  title            varchar(200) not null,
  estimate_minutes int          not null default 45 check (estimate_minutes > 0),
  level            varchar(10)  not null default 'Menengah' check (level in ('Dasar', 'Menengah', 'Lanjut')),
  completed_on     date,                                   -- null = belum selesai
  note             text         not null default '',
  summary          jsonb,                                  -- ringkasan materi (diisi fitur AI)
  created_at       timestamptz  not null default now(),
  updated_at       timestamptz  not null default now()
);
create index course_materials_course_idx on course_materials (course_id, position);
create trigger course_materials_updated before update on course_materials
  for each row execute function set_updated_at();

create table material_attachments (
  id          uuid primary key default gen_random_uuid(),
  material_id uuid not null references course_materials(id) on delete cascade,
  name        varchar(255) not null,
  description varchar(255) not null default '',
  url         text,
  mime_type   varchar(127),
  size_bytes  int,
  data        bytea,                                  -- isi file bila diunggah (maks 10 MB)
  created_at  timestamptz  not null default now()
);
create index material_attachments_material_idx on material_attachments (material_id);

-- =====================================================================
-- 3. RINGKASAN AI (fitur premium; pengecekan premium dilakukan di backend)
-- =====================================================================
create table ai_summaries (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references users(id) on delete cascade,
  title            varchar(150) not null,
  source_content   text not null,
  summary_content  text not null,
  created_at       timestamptz not null default now()
);
create index ai_summaries_user_idx on ai_summaries (user_id, created_at desc);

-- =====================================================================
-- 4. PREMIUM, PEMBAYARAN, PAYMENT GATEWAY
-- =====================================================================
create table subscription_plans (
  id            uuid primary key default gen_random_uuid(),
  code          varchar(50)  not null unique,        -- contoh: 'premium_monthly'
  name          varchar(100) not null,
  price         numeric(12,2) not null check (price >= 0),
  currency      char(3)      not null default 'IDR',
  duration_days int          not null check (duration_days > 0),
  original_price numeric(12,2) check (original_price is null or original_price >= 0), -- harga coret
  features      jsonb        not null default '[]'::jsonb,  -- daftar keunggulan paket
  is_active     boolean      not null default true,
  created_at    timestamptz  not null default now()
);

-- Satu percobaan pembayaran = satu baris. Retry setelah gagal/kedaluwarsa = baris baru.
create table transactions (
  id                     uuid primary key default gen_random_uuid(),
  order_id               varchar(100) not null unique,   -- order id yang dikirim ke gateway
  user_id                uuid not null references users(id),
  plan_id                uuid not null references subscription_plans(id),
  amount                 numeric(12,2) not null check (amount >= 0),
  currency               char(3)  not null default 'IDR',
  status                 transaction_status not null default 'pending',
  payment_method         varchar(50),
  gateway_transaction_id varchar(100),
  payment_url            text,                           -- supaya detail transaksi pending bisa dibuka lagi
  invoice_number         varchar(30),                    -- INV/ST/MMYY/NNNN
  payment_channel        varchar(20),                    -- gopay | bca | bni | bri | mandiri
  va_number              varchar(50),                    -- nomor virtual account (Mandiri: bill key)
  biller_code            varchar(20),
  action_url             text,                           -- deeplink GoPay
  qr_url                 text,
  is_simulated           boolean not null default false, -- mode simulasi (dev, tanpa Midtrans)
  expires_at             timestamptz,
  paid_at                timestamptz,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create index transactions_user_idx   on transactions (user_id, created_at desc);
create index transactions_status_idx on transactions (status);
create sequence invoice_seq;
create unique index transactions_invoice_uq on transactions (invoice_number) where invoice_number is not null;
create trigger transactions_updated before update on transactions
  for each row execute function set_updated_at();

-- Log semua notifikasi gateway (idempotensi + audit amount/status mismatch)
create table payment_notifications (
  id               uuid primary key default gen_random_uuid(),
  transaction_id   uuid references transactions(id) on delete set null,
  gateway_event_id varchar(150) not null unique,         -- notifikasi duplikat ditolak oleh unique ini
  payload          jsonb not null,
  processed        boolean not null default false,
  needs_review     boolean not null default false,       -- true jika amount/status tidak cocok
  review_note      text,
  received_at      timestamptz not null default now(),
  processed_at     timestamptz
);
create index payment_notifications_trx_idx    on payment_notifications (transaction_id);
create index payment_notifications_review_idx on payment_notifications (needs_review) where needs_review;

-- transaction_id UNIQUE: satu transaksi hanya bisa mengaktifkan premium sekali
-- (mencegah periode aktif bertambah dua kali saat notifikasi duplikat)
create table subscriptions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references users(id) on delete cascade,
  plan_id        uuid not null references subscription_plans(id),
  transaction_id uuid not null unique references transactions(id),
  status         subscription_status not null default 'active',
  start_at       timestamptz not null,
  end_at         timestamptz not null,
  created_at     timestamptz not null default now(),
  constraint subscriptions_time_chk check (end_at > start_at)
);
create index subscriptions_user_idx on subscriptions (user_id, end_at desc);

-- =====================================================================
-- 5. ADMIN
-- =====================================================================
create table admin_audit_logs (
  id             uuid primary key default gen_random_uuid(),
  admin_id       uuid not null references users(id),
  target_user_id uuid references users(id) on delete set null,
  action         varchar(50) not null,                   -- 'activate_user', 'deactivate_user', dst.
  note           text,
  created_at     timestamptz not null default now()
);
create index admin_audit_logs_admin_idx on admin_audit_logs (admin_id, created_at desc);

-- =====================================================================
-- 6. VIEW & FUNCTION
-- =====================================================================
-- Statistik Dashboard Admin
create view admin_dashboard_stats with (security_invoker = true) as
select
  (select count(*) from users where role = 'user')                        as total_users,
  (select count(*) from users where role = 'user' and status = 'active')  as active_users,
  (select count(*) from study_schedules)                                  as total_schedules,
  (select count(*) from study_sessions)                                   as total_sessions,
  (select count(*) from study_sessions where status = 'completed')        as completed_sessions,
  round(
    100.0 * (select count(*) from study_sessions where status = 'completed')
    / nullif((select count(*) from study_sessions), 0), 2)                as completion_rate_pct;

-- Cek apakah user sedang premium
create or replace function is_premium(p_user_id uuid) returns boolean
language sql stable as $$
  select exists (
    select 1 from subscriptions
    where user_id = p_user_id and status = 'active' and end_at > now()
  );
$$;

alter table users                 enable row level security;
alter table auth_sessions         enable row level security;
alter table study_schedules       enable row level security;
alter table study_sessions        enable row level security;
alter table ai_summaries          enable row level security;
alter table subscription_plans    enable row level security;
alter table transactions          enable row level security;
alter table payment_notifications enable row level security;
alter table subscriptions         enable row level security;
alter table admin_audit_logs      enable row level security;
alter table courses              enable row level security;
alter table course_materials     enable row level security;
alter table material_attachments enable row level security;

-- =====================================================================
-- 7. FITUR LANJUTAN (sama dengan migrations/002_features.sql)
--    profil, keamanan akun, sesi fokus, ujian, ringkasan AI, bantuan, admin
-- =====================================================================
-- ---------- Profil & pengaturan akun ----------
alter table users add column if not exists headline              varchar(60) not null default 'Pelajar';
alter table users add column if not exists notifications_enabled boolean     not null default false;
alter table users add column if not exists is_private            boolean     not null default false;

create table if not exists user_avatars (
  user_id    uuid primary key references users(id) on delete cascade,
  mime_type  varchar(50) not null,
  data       bytea       not null,
  updated_at timestamptz not null default now()
);

-- ---------- Lupa kata sandi & ganti email (simpan HASH token, bukan token mentah) ----------
create table if not exists password_reset_tokens (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists password_reset_tokens_user_idx on password_reset_tokens (user_id);

create table if not exists email_change_requests (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  new_email  varchar(255) not null,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists email_change_requests_user_idx on email_change_requests (user_id);

-- ---------- Sesi fokus (pomodoro) memakai study_sessions; jadwal lama jadi opsional ----------
alter table study_sessions alter column schedule_id drop not null;
alter table study_sessions add column if not exists course_id     uuid references courses(id) on delete set null;
alter table study_sessions add column if not exists material_id   uuid references course_materials(id) on delete set null;
alter table study_sessions add column if not exists focus_minutes int  not null default 0
  check (focus_minutes between 0 and 1440);
create index if not exists study_sessions_user_started_idx on study_sessions (user_id, started_at desc);

-- ---------- Hitung mundur ujian ----------
create table if not exists exams (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  subject    varchar(100) not null,
  exam_at    timestamptz  not null,
  room       varchar(100),
  notes      text,
  course_id  uuid references courses(id) on delete cascade,  -- ujian dari Jadwal Belajar
  created_at timestamptz  not null default now(),
  updated_at timestamptz  not null default now()
);
create index if not exists exams_user_idx on exams (user_id, exam_at);
create unique index if not exists exams_course_uq on exams (course_id) where course_id is not null;
drop trigger if exists exams_updated on exams;
create trigger exams_updated before update on exams
  for each row execute function set_updated_at();

-- ---------- Ringkasan AI: simpan hasil terstruktur ----------
alter table ai_summaries add column if not exists source_type varchar(10) not null default 'text'
  check (source_type in ('text', 'file'));
alter table ai_summaries add column if not exists source_label        varchar(255) not null default 'Teks Materi';
alter table ai_summaries add column if not exists result              jsonb        not null default '{}'::jsonb;
alter table ai_summaries add column if not exists original_word_count int          not null default 0;
alter table ai_summaries add column if not exists summary_word_count  int          not null default 0;
alter table ai_summaries add column if not exists provider            varchar(20)  not null default 'builtin';
alter table ai_summaries add column if not exists saved               boolean      not null default false; -- masuk riwayat
create index if not exists ai_summaries_saved_idx on ai_summaries (user_id, saved, created_at desc);

-- ---------- Pusat bantuan ----------
create table if not exists faqs (
  id           uuid primary key default gen_random_uuid(),
  position     int          not null default 0,
  question     varchar(255) not null,
  answer       text         not null,
  is_published boolean      not null default true,
  created_at   timestamptz  not null default now(),
  updated_at   timestamptz  not null default now()
);
drop trigger if exists faqs_updated on faqs;
create trigger faqs_updated before update on faqs
  for each row execute function set_updated_at();

insert into faqs (position, question, answer)
select v.position, v.question, v.answer
from (values
  (1, 'Bagaimana cara mengatur jadwal belajar?',
   'Buka menu Jadwal dari navigasi utama, pilih tanggal yang diinginkan, lalu tekan tombol tambah untuk membuat sesi belajar baru.'),
  (2, 'Mengapa notifikasi pengingat tidak muncul?',
   'Pastikan notifikasi S-Tidy sudah aktif di Pengaturan Akun dan izin notifikasi pada perangkatmu tidak dinonaktifkan.'),
  (3, 'Bagaimana cara menyinkronkan data akun?',
   'Masuk menggunakan akun yang sama di perangkat lain. Progres dan jadwal belajarmu akan disinkronkan secara otomatis.')
) as v(position, question, answer)
where not exists (select 1 from faqs);

create table if not exists support_reports (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  category    varchar(50) not null,
  description text        not null,
  status      varchar(10) not null default 'open' check (status in ('open', 'resolved')),
  created_at  timestamptz not null default now()
);
create index if not exists support_reports_status_idx on support_reports (status, created_at desc);

-- ---------- Panel admin ----------
-- nomor urut untuk kode log (LOG-0001, LOG-0002, ...)
alter table admin_audit_logs add column if not exists seq bigint generated always as identity;

create table if not exists admin_notifications (
  id             uuid primary key default gen_random_uuid(),
  kind           varchar(30)  not null
    check (kind in ('new_users', 'completion_drop', 'report', 'login', 'deactivated')),
  title          varchar(150) not null,
  description    text         not null default '',
  target_user_id uuid references users(id) on delete set null,
  created_at     timestamptz  not null default now()
);
create index if not exists admin_notifications_created_idx on admin_notifications (created_at desc);

-- status "sudah dibaca" per admin
create table if not exists admin_notification_reads (
  notification_id uuid not null references admin_notifications(id) on delete cascade,
  admin_id        uuid not null references users(id) on delete cascade,
  read_at         timestamptz not null default now(),
  primary key (notification_id, admin_id)
);

alter table user_avatars             enable row level security;
alter table password_reset_tokens    enable row level security;
alter table email_change_requests    enable row level security;
alter table exams                    enable row level security;
alter table faqs                     enable row level security;
alter table support_reports          enable row level security;
alter table admin_notifications      enable row level security;
alter table admin_notification_reads enable row level security;

-- =====================================================================
-- 8. PEMBAYARAN MIDTRANS (sama dengan migrations/003_payments.sql)
-- =====================================================================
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

-- =====================================================================
-- 9. KUOTA HARIAN RINGKASAN AI (sama dengan migrations/004_ai_quota.sql)
-- =====================================================================
create table if not exists ai_daily_usage (
  user_id    uuid not null references users(id) on delete cascade,
  usage_date date not null,
  used       int  not null default 0 check (used >= 0),
  primary key (user_id, usage_date)
);

alter table ai_daily_usage enable row level security;
