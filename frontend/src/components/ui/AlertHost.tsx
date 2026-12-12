// Di web, Alert.alert milik react-native-web tidak melakukan apa-apa (konfirmasi "Keluar akun",
// pesan "Berhasil disimpan", dll. tidak pernah muncul). Komponen ini mengganti Alert.alert di web
// dengan dialog bergaya aplikasi. Di Android/iOS, Alert bawaan tetap dipakai.
import { useEffect, useState } from 'react';
import { Alert, AlertButton, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/constants/auth-theme';

type Dialog = { id: number; title: string; message?: string; buttons: AlertButton[] };

let queue: Dialog[] = [];
let seq = 0;
const listeners = new Set<(q: Dialog[]) => void>();
const emit = () => listeners.forEach((l) => l(queue));

if (Platform.OS === 'web') {
  Alert.alert = (title: string, message?: string, buttons?: AlertButton[]) => {
    queue = [...queue, { id: ++seq, title, message, buttons: buttons?.length ? buttons : [{ text: 'OK' }] }];
    emit();
  };
}

export default function AlertHost() {
  const [items, setItems] = useState<Dialog[]>(queue);

  useEffect(() => {
    listeners.add(setItems);
    return () => { listeners.delete(setItems); };
  }, []);

  if (Platform.OS !== 'web') return null;
  const current = items[0];

  const close = (button?: AlertButton) => {
    queue = queue.filter((d) => d.id !== current?.id);
    emit();
    button?.onPress?.();
  };

  const cancelBtn = current?.buttons.find((b) => b.style === 'cancel');

  return (
    <Modal transparent visible={!!current} animationType="fade" onRequestClose={() => close(cancelBtn)}>
      <Pressable style={styles.backdrop} onPress={() => cancelBtn && close(cancelBtn)}>
        <Pressable style={styles.card}>
          <Text style={styles.title}>{current?.title}</Text>
          {!!current?.message && <Text style={styles.message}>{current.message}</Text>}
          <View style={[styles.actions, (current?.buttons.length ?? 0) > 2 && styles.actionsColumn]}>
            {current?.buttons.map((b, i) => {
              const primary = b.style !== 'cancel' && i === current.buttons.length - 1;
              const destructive = b.style === 'destructive';
              return (
                <Pressable
                  key={`${b.text}-${i}`}
                  onPress={() => close(b)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.btn,
                    primary && styles.btnPrimary,
                    destructive && styles.btnDestructive,
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Text style={[styles.btnText, (primary || destructive) && styles.btnTextOn]}>{b.text ?? 'OK'}</Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(27,61,54,0.45)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 360, backgroundColor: '#fff', borderRadius: 24, padding: 22 },
  title: { fontSize: 17, fontWeight: '800', color: Colors.text },
  message: { fontSize: 13.5, color: Colors.muted, marginTop: 8, lineHeight: 20 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 20 },
  actionsColumn: { flexDirection: 'column-reverse', alignItems: 'stretch' },
  btn: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: Colors.border,
    alignItems: 'center', minWidth: 84,
  },
  btnPrimary: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  btnDestructive: { backgroundColor: Colors.error, borderColor: Colors.error },
  btnText: { fontSize: 13.5, fontWeight: '700', color: Colors.text },
  btnTextOn: { color: '#fff' },
});
