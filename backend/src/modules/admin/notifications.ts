import { Pool, PoolClient } from 'pg';
import { pool } from '../../db';

export type AdminNotificationKind = 'new_users' | 'completion_drop' | 'report' | 'login' | 'deactivated';

/** Tambah notifikasi untuk semua admin (dipakai saat registrasi, laporan kendala, dan penonaktifan akun). */
export async function notifyAdmins(
  n: { kind: AdminNotificationKind; title: string; description?: string; targetUserId?: string | null },
  db: Pool | PoolClient = pool,
) {
  await db.query(
    'insert into admin_notifications (kind, title, description, target_user_id) values ($1, $2, $3, $4)',
    [n.kind, n.title, n.description ?? '', n.targetUserId ?? null]);
}
