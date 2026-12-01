import { StyleSheet, Text, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { AdminColors } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import Button, { TextButton } from '@/components/admin/Button';
import Dialog from '@/components/admin/Dialog';
import Pill from '@/components/admin/Pill';
import { removeToken } from '@/services/api';
import { logout } from '@/services/auth';
import { initials } from '@/utils/admin-format';

/** Merender dialog global yang sedang dibuka (bagian 9). */
export default function DialogHost() {
  const { dialog, closeDialog } = useAdmin();
  if (!dialog) return null;

  switch (dialog.type) {
    case 'accessDenied':
      // tombol back tidak menutup dialog ini, harus memilih tombol
      return (
        <Dialog
          visible
          tileBg={AdminColors.dangerSoft}
          icon={<MaterialCommunityIcons name="shield-remove-outline" size={26} color={AdminColors.danger} />}
          title="Akses ditolak"
          text="Akun ini tidak punya izin untuk membuka panel admin. Panel ini khusus untuk administrator S-Tidy."
          actions={
            <>
              <Button
                label="Masuk dengan akun lain"
                onPress={async () => {
                  closeDialog();
                  await logout();
                  router.replace('/login');
                }}
              />
              <TextButton
                label="Buka aplikasi S-Tidy"
                onPress={() => {
                  closeDialog();
                  router.replace('/home');
                }}
              />
            </>
          }
        >
          <View style={styles.account}>
            <View style={styles.accountAvatar}>
              <Text style={styles.accountInitials}>{initials(dialog.name || dialog.email)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.accountEmail} numberOfLines={1}>{dialog.email}</Text>
              <Text style={styles.accountRole}>Peran: Pengguna</Text>
            </View>
            <Pill variant="notAdmin" />
          </View>
          <View style={styles.infoBox}>
            <Feather name="info" size={16} color={AdminColors.primary} style={{ marginTop: 1 }} />
            <Text style={styles.infoText}>Butuh akses admin? Hubungi admin utama S-Tidy.</Text>
          </View>
        </Dialog>
      );

    case 'discard':
      return (
        <Dialog
          visible
          onBack={closeDialog}
          tileBg={AdminColors.dangerSoft}
          icon={<Feather name="alert-triangle" size={26} color={AdminColors.amber} />}
          title="Buang perubahan?"
          text="Perubahan yang belum disimpan akan hilang jika kamu keluar dari halaman ini."
          actions={
            <View style={styles.row}>
              <Button label="Lanjut edit" variant="secondary" onPress={closeDialog} style={{ flex: 1 }} />
              <Button
                label="Buang"
                variant="danger"
                onPress={() => {
                  const discard = dialog.onDiscard;
                  closeDialog();
                  discard();
                }}
                style={{ flex: 1 }}
              />
            </View>
          }
        />
      );

    case 'selfDeactivate':
      return (
        <Dialog
          visible
          onBack={closeDialog}
          tileBg={AdminColors.dangerSoft}
          icon={<MaterialCommunityIcons name="shield-alert-outline" size={26} color={AdminColors.danger} />}
          title="Tidak bisa menonaktifkan akun sendiri"
          text="Untuk menjaga keamanan panel admin, akunmu hanya bisa dinonaktifkan oleh admin lain."
          actions={<Button label="Mengerti" onPress={closeDialog} />}
        />
      );

    case 'sessionExpired':
      // tombol back tidak menutup dialog ini, harus login ulang
      return (
        <Dialog
          visible
          tileBg={AdminColors.mint}
          icon={<Feather name="clock" size={26} color={AdminColors.primary} />}
          title="Sesi kamu berakhir"
          text="Demi keamanan, kamu otomatis keluar setelah tidak aktif beberapa saat. Silakan login ulang untuk melanjutkan."
          actions={
            <Button
              label="Login ulang"
              onPress={async () => {
                closeDialog();
                await removeToken();
                router.replace('/login');
              }}
            />
          }
        />
      );
  }
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  account: {
    alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: AdminColors.bg, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12,
  },
  accountAvatar: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: AdminColors.mint,
    alignItems: 'center', justifyContent: 'center',
  },
  accountInitials: { fontSize: 12, fontWeight: '700', color: AdminColors.primary },
  accountEmail: { fontSize: 13, fontWeight: '600', color: AdminColors.text },
  accountRole: { fontSize: 11, color: AdminColors.muted, marginTop: 1 },
  infoBox: {
    alignSelf: 'stretch', flexDirection: 'row', gap: 10, backgroundColor: AdminColors.mint,
    borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14,
  },
  infoText: { flex: 1, fontSize: 12, lineHeight: 17, color: AdminColors.text },
});
