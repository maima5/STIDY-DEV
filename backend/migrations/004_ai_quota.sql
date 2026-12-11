-- Kuota harian Ringkasan AI: penghitung pemakaian per user per tanggal (zona APP_TIMEZONE, reset 00.00).
-- Dipisah dari ai_summaries supaya menghapus ringkasan tidak mengembalikan kuota,
-- dan slot bisa diklaim secara atomik (dua request bersamaan tidak bisa sama-sama lolos).
-- Jalankan dengan `npm run migrate` (aman dijalankan berulang kali / idempotent).
-- (Sudah ikut disalin ke schema.sql untuk setup dari nol.)

create table if not exists ai_daily_usage (
  user_id    uuid not null references users(id) on delete cascade,
  usage_date date not null,
  used       int  not null default 0 check (used >= 0),
  primary key (user_id, usage_date)
);

alter table ai_daily_usage enable row level security;
