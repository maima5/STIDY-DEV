import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import Avatar from '@/components/admin/Avatar';
import Button from '@/components/admin/Button';
import Pill from '@/components/admin/Pill';
import ReasonField from '@/components/admin/sheets/ReasonField';
import { firstName, timeAgo } from '@/utils/admin-format';
import type { AdminUser } from '@/types/admin';

/** Lama state "berhasil" pada tombol sebelum sheet ditutup. */
const SUCCESS_HOLD = 600;

/**
 * Sheet konfirmasi ubah status akun.
 * - mode 'deactivate': sheet 8.1, atau 8.3 jika pengguna sedang online.
 * - mode 'activate': sheet 8.2.
 */
export default function StatusSheet({ user, mode }: { user: AdminUser; mode: 'deactivate' | 'activate' }) {
  const { changeUserStatus, showStatusToast, closeSheet, setSheetLocked } = useAdmin();
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const deactivate = mode === 'deactivate';
  const online = deactivate && user.isOnline;
  const status = deactivate ? 'inactive' : 'active';

  const submit = async () => {
    if (loading || done) return;
    setLoading(true);
    setSheetLocked(true);
    const ok = await changeUserStatus(user, status, reason);
    setLoading(false);
    if (!ok) {
      // gagal: tombol kembali normal, sheet tetap terbuka, toast error sudah tampil
      setSheetLocked(false);
      return;
    }
    setDone(true);
    timer.current = setTimeout(() => {
      closeSheet(true);
      showStatusToast(user, status);
    }, SUCCESS_HOLD);
  };

  const busy = loading || done;
  const desc = `${user.name} tidak bisa login sampai akunnya diaktifkan kembali. Data jadwal dan sesi belajarnya tetap tersimpan.`;

  return (
    <>
      {online ? (
        <View style={styles.userChip}>
          <Avatar name={user.name} id={user.id} size={44} online />
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>{user.name}</Text>
            <Text style={styles.email} numberOfLines={1}>{user.email}</Text>
          </View>
          <Pill variant="online" />
        </View>
      ) : (
        <View style={[styles.tile, { backgroundColor: deactivate ? AdminColors.dangerSoft : AdminColors.mint }]}>
          <Feather
            name={deactivate ? 'alert-triangle' : 'check-circle'}
            size={22}
            color={deactivate ? AdminColors.amber : AdminColors.primary}
          />
        </View>
      )}

      <View style={styles.head}>
        <Text style={styles.title}>
          {deactivate ? (online ? 'Nonaktifkan akun?' : 'Nonaktifkan Akun?') : 'Aktifkan Akun?'}
        </Text>
        <Text style={styles.text}>
          {deactivate ? desc : `${user.name} akan bisa login dan memakai aplikasi lagi.`}
        </Text>
      </View>

      {online && (
        <View style={styles.warning}>
          <Feather name="alert-triangle" size={18} color={AdminColors.amber} style={{ marginTop: 1 }} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.warningTitle}>Pengguna sedang online</Text>
            <Text style={styles.warningText}>
              Terakhir aktif {user.lastActiveAt ? timeAgo(user.lastActiveAt) : '2 menit lalu'}. {firstName(user.name)} akan
              langsung keluar dari aplikasi dan sesi fokus yang sedang berjalan akan dihentikan.
            </Text>
          </View>
        </View>
      )}

      <ReasonField
        value={reason}
        onChangeText={setReason}
        editable={!busy}
        label={online ? 'Alasan (opsional)' : undefined}
        placeholder={online ? 'Tulis alasan…' : undefined}
      />

      <View style={styles.actions}>
        <Button label="Batal" variant="secondary" onPress={() => closeSheet()} disabled={busy} style={{ flex: 1 }} />
        <Button
          label={deactivate ? (online ? 'Tetap nonaktifkan' : 'Ya, Nonaktifkan') : 'Ya, Aktifkan'}
          variant={deactivate ? 'danger' : 'primary'}
          onPress={submit}
          loading={loading}
          loadingLabel="Memproses…"
          success={done}
          successLabel={deactivate ? 'Dinonaktifkan' : 'Diaktifkan'}
          style={{ flex: 1 }}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  tile: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  userChip: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: AdminColors.bg,
    borderRadius: 16, padding: 12,
  },
  name: { fontSize: 14, fontWeight: '700', color: AdminColors.text },
  email: { fontSize: 12, color: AdminColors.muted, marginTop: 2 },
  head: { gap: 6 },
  title: { fontSize: 18, fontWeight: '800', color: AdminColors.text },
  text: { fontSize: 13, lineHeight: 19, color: AdminColors.muted },
  warning: {
    flexDirection: 'row', gap: 10, backgroundColor: AdminColors.dangerSoft, borderWidth: 1,
    borderColor: AdminColors.dangerBorder, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14,
  },
  warningTitle: { fontSize: 13, fontWeight: '700', color: AdminColors.danger },
  warningText: { fontSize: 12, lineHeight: 17, color: AdminColors.text },
  actions: { flexDirection: 'row', gap: 12 },
});
