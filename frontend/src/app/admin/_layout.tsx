import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { AdminColors } from '@/constants/admin-theme';
import { AdminProvider, useAdmin } from '@/context/admin-context';
import AdminDrawer from '@/components/admin/AdminDrawer';
import AvatarMenu from '@/components/admin/AvatarMenu';
import DialogHost from '@/components/admin/DialogHost';
import ToastHost from '@/components/admin/Toast';
import SheetHost from '@/components/admin/sheets/SheetHost';
import { getToken } from '@/services/api';
import { getMe } from '@/services/auth';

// Mode demo tampilan: true = lewati cek login/role. Harus false saat di-push.
const DEMO_MODE = false;

export default function AdminLayout() {
  return (
    <AdminProvider>
      <AdminGate />
    </AdminProvider>
  );
}

/** Memeriksa token dan role sebelum panel admin dibuka (bagian 10.1). */
function AdminGate() {
  const { init, openDialog, handleError } = useAdmin();
  const [allowed, setAllowed] = useState(false);

  const check = useCallback(() => {
    async function run() {
      if (DEMO_MODE) {
        setAllowed(true);
        init();
        return;
      }
      const token = await getToken();
      if (!token) {
        router.replace('/login');
        return;
      }
      try {
        const me = await getMe();
        if (me.role === 'admin') {
          setAllowed(true);
          init();
        } else {
          openDialog({ type: 'accessDenied', email: me.email, name: me.name });
        }
      } catch (err) {
        // sesi berakhir, tanpa koneksi, atau error server ditangani secara global
        handleError(err, () => { void run(); });
      }
    }
    return run();
  }, [init, openDialog, handleError]);

  useEffect(() => {
    void check();
    // pemeriksaan hanya sekali saat panel dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.root}>
      {allowed ? (
        <>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: AdminColors.bg } }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="personal-info" />
            <Stack.Screen name="security" />
            <Stack.Screen name="help-center" />
          </Stack>
          <AdminDrawer />
          <AvatarMenu />
          <SheetHost />
        </>
      ) : null}
      <ToastHost />
      <DialogHost />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: AdminColors.bg },
});
