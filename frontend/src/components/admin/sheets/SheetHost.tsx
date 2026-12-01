import { useState } from 'react';
import { useAdmin, SheetState } from '@/context/admin-context';
import BottomSheet from '@/components/admin/BottomSheet';
import ToastHost from '@/components/admin/Toast';
import StatusSheet from '@/components/admin/sheets/StatusSheet';
import SortSheet from '@/components/admin/sheets/SortSheet';
import UserDetailSheet from '@/components/admin/sheets/UserDetailSheet';
import LogDetailSheet from '@/components/admin/sheets/LogDetailSheet';
import InsightSheet from '@/components/admin/sheets/InsightSheet';
import NotificationsSheet from '@/components/admin/sheets/NotificationsSheet';
import PhotoSheet from '@/components/admin/sheets/PhotoSheet';
import VerifyEmailSheet from '@/components/admin/sheets/VerifyEmailSheet';

/** Merender sheet global yang sedang dibuka (bagian 8). */
export default function SheetHost() {
  const { sheet, closeSheet, sheetLocked, users } = useAdmin();
  // simpan isi sheet terakhir supaya tetap tampil selama animasi tutup
  const [shown, setShown] = useState<SheetState | null>(sheet);
  if (sheet && sheet !== shown) setShown(sheet);

  /** Pakai data pengguna terbaru dari state bersama (status bisa sudah berubah). */
  const fresh = (id: string, fallback: Parameters<typeof StatusSheet>[0]['user']) =>
    users.find((u) => u.id === id) ?? fallback;

  const render = (s: SheetState) => {
    switch (s.type) {
      case 'deactivate': return <StatusSheet user={fresh(s.user.id, s.user)} mode="deactivate" />;
      case 'activate': return <StatusSheet user={fresh(s.user.id, s.user)} mode="activate" />;
      case 'sort': return <SortSheet />;
      case 'userDetail': return <UserDetailSheet user={fresh(s.user.id, s.user)} />;
      case 'logDetail': return <LogDetailSheet log={s.log} />;
      case 'insight': return <InsightSheet />;
      case 'notifications': return <NotificationsSheet />;
      case 'photo': return <PhotoSheet />;
      case 'verifyEmail': return <VerifyEmailSheet email={s.email} />;
    }
  };

  return (
    <BottomSheet
      visible={!!sheet}
      onClose={() => closeSheet()}
      locked={sheetLocked}
      onClosed={() => { if (!sheet) setShown(null); }}
      style={shown?.type === 'notifications' ? { height: '80%' } : undefined}
      overlay={<ToastHost placement="sheet" />}
    >
      {shown ? render(shown) : null}
    </BottomSheet>
  );
}
