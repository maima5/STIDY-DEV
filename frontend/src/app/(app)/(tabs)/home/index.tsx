import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Href, router, useFocusEffect } from 'expo-router';
import AppHeader from '@/components/dashboard/AppHeader';
import FocusCard from '@/components/dashboard/FocusCard';
import CountdownCard from '@/components/dashboard/CountdownCard';
import SectionHeader from '@/components/dashboard/SectionHeader';
import StatCard from '@/components/dashboard/StatCard';
import InsightCard from '@/components/dashboard/InsightCard';
import { Colors } from '@/constants/auth-theme';
import { useCurrentUser } from '@/context/profile-context';
import { useFocus } from '@/context/focus-context';
import { getExams } from '@/services/exam-service';
import { getWeeklyRecap, WeeklyRecap } from '@/services/sessions';
import { Exam } from '@/types/countdown';
import { pad2 } from '@/utils/time';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** "2026-12-07".."2026-12-13" -> "7–13 Des" (atau "29 Des–4 Jan") */
function weekLabel(start: string, end: string) {
  const [, sm, sd] = start.split('-').map(Number);
  const [, em, ed] = end.split('-').map(Number);
  return sm === em
    ? `${sd}–${ed} ${SHORT_MONTHS[em - 1]}`
    : `${sd} ${SHORT_MONTHS[sm - 1]}–${ed} ${SHORT_MONTHS[em - 1]}`;
}

/** < 1 hari: "HH:MM" (jam:menit); selain itu jumlah hari */
function examCountdown(exam: Exam): { value: string; suffix?: string } {
  const ms = new Date(exam.date).getTime() - Date.now();
  if (ms < 86_400_000) {
    const mins = Math.max(0, Math.floor(ms / 60_000));
    return { value: `${pad2(Math.floor(mins / 60))}:${pad2(mins % 60)}` };
  }
  return { value: String(Math.ceil(ms / 86_400_000)), suffix: 'hari lagi' };
}

const formatHours = (h: number) => String(h).replace('.', ',');

const INSIGHT: Record<NonNullable<WeeklyRecap['bestPeriod']>, string> = {
  pagi: 'Waktu fokus terbaikmu ada di pagi hari. Pertahankan ritmenya.',
  siang: 'Kamu paling fokus di siang hari. Jadwalkan materi sulit di jam itu.',
  sore: 'Sore hari jadi waktu fokus terbaikmu minggu ini. Pertahankan!',
  malam: 'Kamu paling produktif di malam hari. Jangan lupa istirahat cukup.',
};

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];

export default function HomeScreen() {
  const currentUser = useCurrentUser();
  const timer = useFocus();
  const today = new Date();
  const [exams, setExams] = useState<Exam[]>([]);
  const [recap, setRecap] = useState<WeeklyRecap | null>(null);

  // muat ulang setiap kembali ke Beranda (mis. setelah menambah ujian / menyelesaikan sesi fokus)
  useFocusEffect(useCallback(() => {
    getExams()
      .then((list) => setExams(list.filter((e) => new Date(e.date).getTime() > Date.now()).slice(0, 3)))
      .catch(() => {});
    getWeeklyRecap().then(setRecap).catch(() => {});
  }, [timer.recorded]));

  const change = recap?.changePercent;

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <AppHeader initials={currentUser.initials} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* greeting */}
        <View style={styles.greetRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>SELAMAT DATANG KEMBALI</Text>
            <Text style={styles.hello}>Halo, {currentUser.firstName}</Text>
            <Text style={styles.sub}>Satu sesi kecil hari ini, satu langkah lebih dekat.</Text>
          </View>
          <View style={styles.date}>
            <Text style={styles.dateNum}>{today.getDate()}</Text>
            <Text style={styles.dateMonth}>{MONTHS[today.getMonth()]}</Text>
          </View>
        </View>

        <FocusCard
          time={timer.time} running={timer.running} endingSoon={timer.endingSoon} onToggle={timer.toggle} onReset={timer.reset}
          session={`Sesi ${timer.session} dari ${timer.settings.sessions}`}
          onPress={() => router.push('/home/focus-settings' as Href)}
        />

        {/* hitung mundur */}
        <SectionHeader
          eyebrow="TARGET TERDEKAT"
          title="Hitung mundur"
          action="Lihat semua"
          onActionPress={() => router.push('/countdown')}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
          {exams.map((exam, i) => (
            <CountdownCard
              key={exam.id}
              variant={i === 0 ? 'dark' : 'teal'}
              label={exam.subject}
              {...examCountdown(exam)}
              onPress={() => router.push({ pathname: '/countdown', params: { examId: exam.id } })}
            />
          ))}
          <CountdownCard
            variant="add"
            onPress={() => router.push({ pathname: '/countdown', params: { add: '1' } })}
          />
        </ScrollView>

        {/* rekap */}
        <SectionHeader eyebrow="PROGRES MINGGU INI" title="Rekap belajar" chip={recap ? weekLabel(recap.weekStart, recap.weekEnd) : undefined} />
        <View style={styles.stats}>
          <StatCard
            highlighted icon="clock"
            badge={change != null && change !== 0 ? `${change > 0 ? '+' : ''}${change}%` : undefined}
            iconColor={Colors.primary} iconBg={Colors.primarySoft}
            label="Total fokus" value={formatHours(recap?.focusHours ?? 0)} unit="jam"
          />
          <StatCard
            icon="book-open" iconColor={Colors.amber} iconBg={Colors.amberSoft}
            label="Sesi selesai" value={String(recap?.completedSessions ?? 0)} unit="sesi"
          />
        </View>
        <InsightCard
          text={recap?.bestPeriod
            ? INSIGHT[recap.bestPeriod]
            : 'Belum ada sesi fokus minggu ini. Mulai satu sesi kecil sekarang, yuk!'}
          onPress={() => router.navigate('/ai-summary')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.cream },
  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 24 },
  greetRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  eyebrow: { fontSize: 10.5, letterSpacing: 1.5, fontWeight: '700', color: Colors.muted },
  hello: { fontSize: 30, fontWeight: '800', color: Colors.text, marginTop: 6 },
  sub: { fontSize: 12.5, color: Colors.muted, marginTop: 6 },
  date: {
    width: 52, height: 56, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center',
    justifyContent: 'center', borderWidth: 1, borderColor: Colors.border,
  },
  dateNum: { fontSize: 20, fontWeight: '800', color: Colors.primary },
  dateMonth: { fontSize: 9.5, fontWeight: '700', color: Colors.muted, letterSpacing: 1 },
  hScroll: { gap: 12, paddingRight: 8 },
  stats: { flexDirection: 'row', gap: 12 },
});