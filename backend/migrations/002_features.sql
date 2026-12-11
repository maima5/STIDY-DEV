-- Endpoint fitur: profil, keamanan akun, lupa kata sandi, ganti email, sesi fokus,
-- hitung mundur ujian, ringkasan AI, pusat bantuan, dan panel admin.
-- Jalankan dengan `npm run migrate` (aman dijalankan berulang kali / idempotent).
-- (Sudah ikut disalin ke schema.sql untuk setup dari nol.)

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
  created_at timestamptz  not null default now(),
  updated_at timestamptz  not null default now()
);
create index if not exists exams_user_idx on exams (user_id, exam_at);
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
