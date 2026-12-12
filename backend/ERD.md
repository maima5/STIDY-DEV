# ERD Database S-Tidy

Diambil langsung dari database Supabase pada 2026-12-12, setelah migrasi `001`–`004`. Isinya identik dengan `schema.sql` + `migrations/`.
Kalau skema berubah, perbarui file ini bersama migrasinya.

Notasi: `||` tepat satu, `|o` nol atau satu, `o{` nol atau banyak. Label garis = kolom FK di tabel anak.

```mermaid
erDiagram
  admin_notifications ||--o{ admin_notification_reads : "notification_id"
  course_materials ||--o{ material_attachments : "material_id"
  course_materials |o--o{ study_sessions : "material_id"
  courses ||--o{ course_materials : "course_id"
  courses |o--o{ study_sessions : "course_id"
  study_schedules |o--o{ study_sessions : "schedule_id"
  subscription_plans ||--o{ subscriptions : "plan_id"
  subscription_plans ||--o{ transactions : "plan_id"
  transactions |o--o{ payment_notifications : "transaction_id"
  transactions ||--o| subscriptions : "transaction_id"
  users ||--o{ admin_audit_logs : "admin_id"
  users |o--o{ admin_audit_logs : "target_user_id"
  users ||--o{ admin_notification_reads : "admin_id"
  users |o--o{ admin_notifications : "target_user_id"
  users ||--o{ ai_daily_usage : "user_id"
  users ||--o{ ai_summaries : "user_id"
  users ||--o{ auth_sessions : "user_id"
  users ||--o{ courses : "user_id"
  users ||--o{ email_change_requests : "user_id"
  users ||--o{ exams : "user_id"
  users ||--o{ password_reset_tokens : "user_id"
  users ||--o{ study_schedules : "user_id"
  users ||--o{ study_sessions : "user_id"
  users ||--o{ subscriptions : "user_id"
  users ||--o{ support_reports : "user_id"
  users ||--o{ transactions : "user_id"
  users ||--o| user_avatars : "user_id"
  admin_audit_logs {
    uuid id PK
    uuid admin_id FK
    uuid target_user_id FK "nullable"
    varchar_50 action
    text note "nullable"
    timestamptz created_at
    bigint seq
  }
  admin_notification_reads {
    uuid notification_id PK,FK
    uuid admin_id PK,FK
    timestamptz read_at
  }
  admin_notifications {
    uuid id PK
    varchar_30 kind
    varchar_150 title
    text description
    uuid target_user_id FK "nullable"
    timestamptz created_at
  }
  ai_daily_usage {
    uuid user_id PK,FK
    date usage_date PK
    int used
  }
  ai_summaries {
    uuid id PK
    uuid user_id FK
    varchar_150 title
    text source_content
    text summary_content
    timestamptz created_at
    varchar_10 source_type
    varchar_255 source_label
    jsonb result
    int original_word_count
    int summary_word_count
    varchar_20 provider
    bool saved
  }
  auth_sessions {
    uuid id PK
    uuid user_id FK
    text token_hash UK
    text user_agent "nullable"
    inet ip_address "nullable"
    timestamptz expires_at
    timestamptz revoked_at "nullable"
    timestamptz created_at
  }
  course_materials {
    uuid id PK
    uuid course_id FK
    int position
    varchar_200 title
    int estimate_minutes
    varchar_10 level
    date completed_on "nullable"
    text note
    jsonb summary "nullable"
    timestamptz created_at
    timestamptz updated_at
  }
  courses {
    uuid id PK
    uuid user_id FK
    varchar_100 name
    date exam_date
    smallint hours_per_day
    timestamptz created_at
    timestamptz updated_at
  }
  email_change_requests {
    uuid id PK
    uuid user_id FK
    varchar_255 new_email
    text token_hash UK
    timestamptz expires_at
    timestamptz used_at "nullable"
    timestamptz created_at
  }
  exams {
    uuid id PK
    uuid user_id FK
    varchar_100 subject
    timestamptz exam_at
    varchar_100 room "nullable"
    text notes "nullable"
    timestamptz created_at
    timestamptz updated_at
  }
  faqs {
    uuid id PK
    int position
    varchar_255 question
    text answer
    bool is_published
    timestamptz created_at
    timestamptz updated_at
  }
  material_attachments {
    uuid id PK
    uuid material_id FK
    varchar_255 name
    varchar_255 description
    text url "nullable"
    timestamptz created_at
  }
  password_reset_tokens {
    uuid id PK
    uuid user_id FK
    text token_hash UK
    timestamptz expires_at
    timestamptz used_at "nullable"
    timestamptz created_at
  }
  payment_notifications {
    uuid id PK
    uuid transaction_id FK "nullable"
    varchar_150 gateway_event_id UK
    jsonb payload
    bool processed
    bool needs_review
    text review_note "nullable"
    timestamptz received_at
    timestamptz processed_at "nullable"
  }
  study_schedules {
    uuid id PK
    uuid user_id FK
    varchar_150 title
    text description "nullable"
    timestamptz start_time
    timestamptz end_time
    timestamptz created_at
    timestamptz updated_at
  }
  study_sessions {
    uuid id PK
    uuid schedule_id FK "nullable"
    uuid user_id FK
    study_session_status status
    timestamptz started_at "nullable"
    timestamptz completed_at "nullable"
    timestamptz created_at
    timestamptz updated_at
    uuid course_id FK "nullable"
    uuid material_id FK "nullable"
    int focus_minutes
  }
  subscription_plans {
    uuid id PK
    varchar_50 code UK
    varchar_100 name
    numeric_12_2 price
    char_3 currency
    int duration_days
    bool is_active
    timestamptz created_at
    varchar_255 description
  }
  subscriptions {
    uuid id PK
    uuid user_id FK
    uuid plan_id FK
    uuid transaction_id FK,UK
    subscription_status status
    timestamptz start_at
    timestamptz end_at
    timestamptz created_at
  }
  support_reports {
    uuid id PK
    uuid user_id FK
    varchar_50 category
    text description
    varchar_10 status
    timestamptz created_at
  }
  transactions {
    uuid id PK
    varchar_100 order_id UK
    uuid user_id FK
    uuid plan_id FK
    numeric_12_2 amount
    char_3 currency
    transaction_status status
    varchar_50 payment_method "nullable"
    varchar_100 gateway_transaction_id "nullable"
    text payment_url "nullable"
    timestamptz expires_at "nullable"
    timestamptz paid_at "nullable"
    timestamptz created_at
    timestamptz updated_at
    text snap_token "nullable"
  }
  user_avatars {
    uuid user_id PK,FK
    varchar_50 mime_type
    bytea data
    timestamptz updated_at
  }
  users {
    uuid id PK
    varchar_100 name
    varchar_255 email
    text password_hash
    user_role role
    account_status status
    timestamptz last_login_at "nullable"
    timestamptz created_at
    timestamptz updated_at
    varchar_60 headline
    bool notifications_enabled
    bool is_private
  }
```

## Kelompok tabel

| Domain | Tabel |
|---|---|
| Akun & keamanan | `users`, `auth_sessions`, `user_avatars`, `password_reset_tokens`, `email_change_requests` |
| Belajar | `courses`, `course_materials`, `material_attachments`, `study_schedules`, `study_sessions`, `exams` |
| Ringkasan AI | `ai_summaries`, `ai_daily_usage` |
| Pembayaran | `subscription_plans`, `transactions`, `subscriptions`, `payment_notifications` |
| Bantuan & admin | `faqs`, `support_reports`, `admin_audit_logs`, `admin_notifications`, `admin_notification_reads` |

## Relasi (foreign key)

| Tabel anak | Kolom | Ke | Kardinalitas (induk : anak) | On delete |
|---|---|---|---|---|
| `admin_notification_reads` | `notification_id` | `admin_notifications.id` | 1 : 0..N | cascade |
| `material_attachments` | `material_id` | `course_materials.id` | 1 : 0..N | cascade |
| `study_sessions` | `material_id` | `course_materials.id` | 0..1 : 0..N | set null |
| `course_materials` | `course_id` | `courses.id` | 1 : 0..N | cascade |
| `study_sessions` | `course_id` | `courses.id` | 0..1 : 0..N | set null |
| `study_sessions` | `schedule_id` | `study_schedules.id` | 0..1 : 0..N | cascade |
| `subscriptions` | `plan_id` | `subscription_plans.id` | 1 : 0..N | no action |
| `transactions` | `plan_id` | `subscription_plans.id` | 1 : 0..N | no action |
| `payment_notifications` | `transaction_id` | `transactions.id` | 0..1 : 0..N | set null |
| `subscriptions` | `transaction_id` | `transactions.id` | 1 : 0..1 | no action |
| `admin_audit_logs` | `admin_id` | `users.id` | 1 : 0..N | no action |
| `admin_audit_logs` | `target_user_id` | `users.id` | 0..1 : 0..N | set null |
| `admin_notification_reads` | `admin_id` | `users.id` | 1 : 0..N | cascade |
| `admin_notifications` | `target_user_id` | `users.id` | 0..1 : 0..N | set null |
| `ai_daily_usage` | `user_id` | `users.id` | 1 : 0..N | cascade |
| `ai_summaries` | `user_id` | `users.id` | 1 : 0..N | cascade |
| `auth_sessions` | `user_id` | `users.id` | 1 : 0..N | cascade |
| `courses` | `user_id` | `users.id` | 1 : 0..N | cascade |
| `email_change_requests` | `user_id` | `users.id` | 1 : 0..N | cascade |
| `exams` | `user_id` | `users.id` | 1 : 0..N | cascade |
| `password_reset_tokens` | `user_id` | `users.id` | 1 : 0..N | cascade |
| `study_schedules` | `user_id` | `users.id` | 1 : 0..N | cascade |
| `study_sessions` | `user_id` | `users.id` | 1 : 0..N | cascade |
| `subscriptions` | `user_id` | `users.id` | 1 : 0..N | cascade |
| `support_reports` | `user_id` | `users.id` | 1 : 0..N | cascade |
| `transactions` | `user_id` | `users.id` | 1 : 0..N | no action |
| `user_avatars` | `user_id` | `users.id` | 1 : 0..1 | cascade |

Catatan aturan hapus:
- Hampir semua data milik user ikut terhapus (`cascade`) bila user dihapus.
- `transactions.user_id`, `admin_audit_logs.admin_id`, dan relasi ke `subscription_plans` / `transactions` sengaja `no action`: riwayat pembayaran dan log audit tidak boleh hilang. Karena itu user yang sudah bertransaksi tidak bisa dihapus (aplikasi memang hanya menonaktifkan akun), dan paket lama cukup di-set `is_active = false`.
- `study_sessions` ke `courses`/`course_materials` memakai `set null`: riwayat fokus tetap ada walau mata kuliah dihapus.

## Enum

| Tipe | Nilai |
|---|---|
| `account_status` | active, inactive |
| `study_session_status` | planned, in_progress, completed, skipped |
| `subscription_status` | active, expired, cancelled |
| `transaction_status` | pending, paid, failed, expired, refunded |
| `user_role` | user, admin |

## Objek lain

- View `admin_dashboard_stats`: ringkasan statistik untuk dashboard admin.
- Fungsi: `is_premium(p_user_id uuid)`, `set_updated_at()`.
- Semua tabel memakai Row Level Security tanpa policy, jadi hanya backend (koneksi `postgres`) yang bisa membaca/menulis; akses langsung lewat Supabase API publik tertutup.
