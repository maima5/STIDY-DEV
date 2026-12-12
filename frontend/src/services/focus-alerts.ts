// Pengingat Mode Fokus: getar + notifikasi "1 menit lagi", dan bunyi alarm saat waktu habis.
// Native: notifikasi lokal dijadwalkan ke jam selesai, jadi tetap berbunyi walau aplikasi di latar belakang.
// Web: bunyi + Notification API browser (bila diizinkan) selama tab terbuka.
import { Platform, Vibration } from 'react-native';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Notifications from 'expo-notifications';
import { FocusPhase } from '@/types/focus';

const WARN_SECONDS = 60;
const CHANNEL = 'focus-timer';
const isNative = Platform.OS !== 'web';

let player: AudioPlayer | null = null;
let scheduled: string[] = [];
let prepared: Promise<boolean> | null = null;

if (isNative) {
  // aplikasi terbuka: tampilkan banner, tetapi bunyi diputar sendiri (alarm.wav) agar tidak dobel
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
    }),
  });
}

/** Minta izin notifikasi + siapkan kanal Android & audio (sekali saja). */
function prepare(): Promise<boolean> {
  prepared ??= (async () => {
    try {
      void setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
      if (!isNative) {
        if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
          await Notification.requestPermission().catch(() => {});
        }
        return true;
      }
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(CHANNEL, {
          name: 'Timer fokus',
          importance: Notifications.AndroidImportance.HIGH,
          sound: 'default',
          vibrationPattern: [0, 400, 200, 400],
        });
      }
      const current = await Notifications.getPermissionsAsync();
      if (current.granted) return true;
      return (await Notifications.requestPermissionsAsync()).granted;
    } catch {
      return false;
    }
  })();
  return prepared;
}

const copy = (phase: FocusPhase) => phase === 'focus'
  ? { warn: 'Sesi fokus tinggal 1 menit lagi. Selesaikan bagianmu!', done: 'Waktu fokus habis! Saatnya istirahat sejenak.' }
  : { warn: 'Istirahat tinggal 1 menit lagi. Siap-siap lanjut belajar.', done: 'Waktu istirahat habis! Yuk lanjut sesi berikutnya.' };

/** Jadwalkan notifikasi untuk fase yang baru dimulai/dilanjutkan (berakhir di `endsAt`). */
export async function scheduleFocusAlerts(endsAt: number, phase: FocusPhase) {
  await cancelFocusAlerts();
  if (!isNative || !(await prepare())) return;
  const text = copy(phase);
  const at = (ms: number, body: string, sound: boolean) => Notifications.scheduleNotificationAsync({
    content: { title: 'S-Tidy · Mode Fokus', body, sound: sound ? 'default' : undefined },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(ms), channelId: CHANNEL },
  });
  try {
    const ids: string[] = [];
    if (endsAt - Date.now() > (WARN_SECONDS + 5) * 1000) ids.push(await at(endsAt - WARN_SECONDS * 1000, text.warn, false));
    ids.push(await at(endsAt, text.done, true));
    scheduled = ids;
  } catch (err) {
    console.warn('Gagal menjadwalkan notifikasi fokus:', err);
  }
}

/** Batalkan notifikasi terjadwal (timer dijeda, direset, atau pengaturan diubah). */
export async function cancelFocusAlerts() {
  const ids = scheduled;
  scheduled = [];
  if (!isNative) return;
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
}

function webNotify(body: string) {
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try { new Notification('S-Tidy · Mode Fokus', { body }); } catch { /* abaikan */ }
  }
}

/** Dipanggil saat sisa waktu menyentuh 1 menit (aplikasi sedang terbuka). */
export function warnFocusEnding(phase: FocusPhase) {
  Vibration.vibrate(isNative ? [0, 250, 150, 250] : 300);
  if (!isNative) webNotify(copy(phase).warn);
}

/** Dipanggil saat waktu habis (aplikasi sedang terbuka): bunyi alarm + getar. */
export function ringFocusDone(phase: FocusPhase) {
  Vibration.vibrate(isNative ? [0, 500, 250, 500, 250, 500] : 600);
  if (!isNative) webNotify(copy(phase).done);
  try {
    player ??= createAudioPlayer(require('@/assets/sounds/alarm.wav'));
    player.volume = 1;
    void player.seekTo(0);
    player.play();
  } catch (err) {
    console.warn('Gagal memutar alarm fokus:', err);
  }
}

/** Hentikan alarm (mis. saat modal "Waktu Habis" ditutup). */
export function stopFocusRing() {
  Vibration.cancel();
  try { player?.pause(); } catch { /* abaikan */ }
}

/** Panggil dari aksi pengguna (tombol Mulai) agar izin + audio siap sebelum waktu habis. */
export function primeFocusAlerts() {
  void prepare();
}
