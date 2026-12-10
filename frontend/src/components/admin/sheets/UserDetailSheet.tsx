import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import Avatar from '@/components/admin/Avatar';
import Button from '@/components/admin/Button';
import { StatusPill } from '@/components/admin/Pill';
import Skeleton from '@/components/admin/Skeleton';
import { getUser } from '@/services/admin';
import { formatDate, formatDateTime, formatNumber } from '@/utils/admin-format';
import type { AdminUser, AdminUserDetail } from '@/types/admin';

/**
 * Sheet Detail pengguna (bagian 8.5).
 * Admin hanya melihat jumlah jadwal dan sesi, bukan isi catatan atau jadwal pribadi pengguna.
 */
export default function UserDetailSheet({ user }: { user: AdminUser }) {
  const { closeSheet, requestActivate, requestDeactivate, handleError } = useAdmin();
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);

  // muat ulang saat status berubah, supaya info penonaktifan selalu terbaru
  useEffect(() => {
    let alive = true;
    function load() {
      getUser(user.id)
        .then((d) => { if (alive) setDetail(d); })
        .catch((err) => handleError(err, load));
    }
    load();
    return () => { alive = false; };
  }, [user.id, user.status, handleError]);

  const inactive = user.status === 'inactive';
  const d = detail;

  return (
    <>
      <View style={styles.top}>
        <Avatar name={user.name} id={user.id} size={56} fontSize={18} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>{user.name}</Text>
          <Text style={styles.email} numberOfLines={1}>{user.email}</Text>
        </View>
        <StatusPill status={user.status} />
      </View>

      <View style={styles.info}>
        <Row label="Terdaftar" value={formatDate(user.createdAt)} />
        <Row label="Login terakhir" value={user.lastLoginAt ? formatDateTime(user.lastLoginAt) : '–'} />
        <Row
          label="Peran"
          value={d ? (d.role === 'admin' ? 'Administrator' : 'Pengguna') : null}
          last
        />
      </View>

      <View style={{ gap: 10 }}>
        <Text style={styles.eyebrow}>STATISTIK BELAJAR</Text>
        <View style={styles.stats}>
          <StatTile value={d ? formatNumber(d.stats.schedules) : null} label="Jadwal" />
          <StatTile value={d ? formatNumber(d.stats.completedSessions) : null} label="Sesi selesai" />
          <StatTile value={d ? `${d.stats.completionRate}%` : null} label="Penyelesaian" highlight />
        </View>
      </View>

      {inactive && d?.deactivation && (
        <View style={styles.deactivated}>
          <Feather name="user-x" size={18} color={AdminColors.danger} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.deactivatedTitle}>Dinonaktifkan {formatDateTime(d.deactivation.at)}</Text>
            <Text style={styles.deactivatedText}>
              Alasan: {d.deactivation.reason ?? 'Tidak ada alasan dicatat.'}
            </Text>
          </View>
        </View>
      )}

      <View style={styles.actions}>
        <Button label="Tutup" variant="secondary" onPress={() => closeSheet()} style={{ flex: 1 }} />
        {inactive ? (
          <Button label="Aktifkan akun" onPress={() => requestActivate(user)} style={{ flex: 1 }} />
        ) : (
          <Button label="Nonaktifkan akun" variant="danger" onPress={() => requestDeactivate(user)} style={{ flex: 1 }} />
        )}
      </View>
    </>
  );
}

function Row({ label, value, last }: { label: string; value: string | null; last?: boolean }) {
  return (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <Text style={styles.rowLabel}>{label}</Text>
      {value === null ? <Skeleton width={80} height={12} /> : <Text style={styles.rowValue}>{value}</Text>}
    </View>
  );
}

function StatTile({ value, label, highlight }: { value: string | null; label: string; highlight?: boolean }) {
  return (
    <View style={styles.tile}>
      {value === null ? (
        <Skeleton width={36} height={20} style={{ marginVertical: 3 }} />
      ) : (
        <Text style={[styles.tileValue, highlight && { color: AdminColors.primary }]}>{value}</Text>
      )}
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 18, fontWeight: '800', color: AdminColors.text },
  email: { fontSize: 12, color: AdminColors.muted, marginTop: 2 },
  info: { backgroundColor: AdminColors.bg, borderRadius: 16, paddingHorizontal: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: AdminColors.border },
  rowLabel: { fontSize: 12, color: AdminColors.muted },
  rowValue: { fontSize: 13, fontWeight: '600', color: AdminColors.text },
  eyebrow: { fontSize: 10.5, letterSpacing: 1.5, fontWeight: '700', color: AdminColors.muted },
  stats: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, borderWidth: 1, borderColor: AdminColors.border, borderRadius: 14, padding: 12, gap: 2 },
  tileValue: { fontSize: 20, fontWeight: '800', color: AdminColors.text },
  tileLabel: { fontSize: 11, color: AdminColors.muted },
  deactivated: {
    flexDirection: 'row', gap: 10, backgroundColor: AdminColors.dangerSoft, borderRadius: 14,
    paddingVertical: 12, paddingHorizontal: 14,
  },
  deactivatedTitle: { fontSize: 12, fontWeight: '600', color: AdminColors.danger },
  deactivatedText: { fontSize: 12, color: AdminColors.text },
  actions: { flexDirection: 'row', gap: 12 },
});
