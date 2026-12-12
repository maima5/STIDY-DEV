// Pusat bantuan panel admin: panduan singkat fitur admin + kontak dukungan.
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { Feather } from '@expo/vector-icons';
import { AdminColors, webNoOutline } from '@/constants/admin-theme';
import { useAdmin } from '@/context/admin-context';
import AdminStackHeader, { goBackToProfile } from '@/components/admin/AdminStackHeader';
import { SUPPORT_INFO } from '@/constants/help-data';
import { fetchSupportInfo } from '@/services/help';
import { SupportInfo } from '@/types/help';

const GUIDES: { id: string; icon: keyof typeof Feather.glyphMap; q: string; a: string }[] = [
  {
    id: 'stats', icon: 'bar-chart-2', q: 'Apa saja isi Dashboard admin?',
    a: 'Dashboard menampilkan total pengguna, pengguna aktif dan nonaktif, pendaftar baru minggu ini (dihitung mulai Senin), total jadwal belajar, serta grafik pertumbuhan pengguna. Tarik layar ke bawah untuk memuat ulang data.',
  },
  {
    id: 'deactivate', icon: 'user-x', q: 'Bagaimana cara menonaktifkan pengguna?',
    a: 'Buka tab Pengguna, pilih akun, lalu ketuk "Nonaktifkan" dan isi alasannya. Akun langsung keluar dari semua perangkat dan tidak bisa login sampai diaktifkan kembali. Data pengguna tidak dihapus.',
  },
  {
    id: 'activate', icon: 'user-check', q: 'Bagaimana mengaktifkan kembali akun?',
    a: 'Di tab Pengguna, gunakan filter "Nonaktif", pilih akun, lalu ketuk "Aktifkan". Pengguna bisa login lagi dengan kata sandi lamanya.',
  },
  {
    id: 'admin', icon: 'shield', q: 'Kenapa akun admin lain tidak bisa dinonaktifkan?',
    a: 'Demi keamanan, status akun admin (termasuk akunmu sendiri) tidak dapat diubah dari panel. Hubungi pengelola server untuk mencabut peran admin lewat perintah make-admin --revoke.',
  },
  {
    id: 'logs', icon: 'activity', q: 'Apa itu tab Aktivitas?',
    a: 'Tab Aktivitas berisi log audit setiap aktivasi dan penonaktifan akun: siapa adminnya, akun yang diubah, alasan, dan waktunya (kode LOG-0001 dan seterusnya). Log tidak bisa diubah atau dihapus.',
  },
  {
    id: 'notif', icon: 'bell', q: 'Notifikasi apa saja yang diterima admin?',
    a: 'Pengguna atau admin baru mendaftar, akun dinonaktifkan, dan laporan kendala dari pengguna. Status sudah dibaca disimpan per admin, jadi admin lain tetap melihat notifikasi sebagai belum dibaca.',
  },
  {
    id: 'account', icon: 'lock', q: 'Bagaimana mengubah nama, email, atau kata sandi?',
    a: 'Buka Profil, lalu Informasi pribadi untuk mengubah nama dan email (email baru berlaku setelah tautan verifikasi dibuka), atau Keamanan akun untuk mengganti kata sandi.',
  },
];

export default function AdminHelpCenterScreen() {
  const { showToast } = useAdmin();
  const [support, setSupport] = useState<SupportInfo>(SUPPORT_INFO);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<string | null>(GUIDES[0].id);

  useEffect(() => {
    fetchSupportInfo().then(setSupport).catch(() => {});
  }, []);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? GUIDES.filter((g) => `${g.q} ${g.a}`.toLowerCase().includes(q)) : GUIDES;
  }, [search]);

  const copyEmail = async () => {
    await Clipboard.setStringAsync(support.email);
    showToast({ kind: 'success', message: 'Email dukungan disalin.' });
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <AdminStackHeader title="Pusat bantuan" onBack={goBackToProfile} />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.banner}>
          <View style={styles.bannerIcon}><Feather name="help-circle" size={22} color={AdminColors.white} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>Panduan panel admin</Text>
            <Text style={styles.bannerSub}>Cara memakai fitur pengelolaan pengguna S-Tidy.</Text>
          </View>
        </View>

        <View style={styles.search}>
          <Feather name="search" size={16} color={AdminColors.muted} />
          <TextInput
            value={search} onChangeText={setSearch} placeholder="Cari panduan..."
            placeholderTextColor={AdminColors.muted} style={styles.searchInput}
          />
          {!!search && (
            <Pressable onPress={() => setSearch('')} hitSlop={8}><Feather name="x" size={16} color={AdminColors.muted} /></Pressable>
          )}
        </View>

        <Text style={styles.sectionTitle}>Pertanyaan umum</Text>
        <View style={styles.card}>
          {list.length === 0 && <Text style={styles.empty}>Tidak ada panduan yang cocok.</Text>}
          {list.map((g, i) => {
            const expanded = open === g.id;
            return (
              <View key={g.id} style={[styles.item, i === list.length - 1 && { borderBottomWidth: 0 }]}>
                <Pressable style={styles.itemHead} onPress={() => setOpen(expanded ? null : g.id)} accessibilityRole="button">
                  <View style={styles.itemIcon}><Feather name={g.icon} size={16} color={AdminColors.primary} /></View>
                  <Text style={styles.itemQ}>{g.q}</Text>
                  <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={AdminColors.muted} />
                </Pressable>
                {expanded && <Text style={styles.itemA}>{g.a}</Text>}
              </View>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>Butuh bantuan lain?</Text>
        <View style={styles.card}>
          <View style={styles.contact}>
            <View style={styles.itemIcon}><Feather name="mail" size={16} color={AdminColors.primary} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.contactLabel}>Email dukungan</Text>
              <Text style={styles.contactValue} selectable>{support.email}</Text>
              <Text style={styles.contactSub}>{support.hours} · {support.responseEstimate}</Text>
            </View>
            <Pressable style={styles.copy} onPress={copyEmail} accessibilityLabel="Salin email">
              <Feather name="copy" size={16} color={AdminColors.primary} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: AdminColors.surface },
  scrollView: { flex: 1, backgroundColor: AdminColors.bg },
  scroll: { padding: 20, paddingBottom: 40, gap: 12 },
  banner: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18,
    backgroundColor: AdminColors.mint,
  },
  bannerIcon: {
    width: 42, height: 42, borderRadius: 12, backgroundColor: AdminColors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  bannerTitle: { fontSize: 15, fontWeight: '800', color: AdminColors.text },
  bannerSub: { fontSize: 12, color: AdminColors.muted, marginTop: 2 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 14, borderRadius: 14,
    borderWidth: 1, borderColor: AdminColors.border, backgroundColor: AdminColors.input,
  },
  searchInput: { flex: 1, fontSize: 14, color: AdminColors.text, ...webNoOutline },
  sectionTitle: { fontSize: 13, fontWeight: '800', color: AdminColors.text, marginTop: 8 },
  card: { backgroundColor: AdminColors.surface, borderRadius: 18, borderWidth: 1, borderColor: AdminColors.border },
  empty: { padding: 16, fontSize: 13, color: AdminColors.muted, textAlign: 'center' },
  item: { borderBottomWidth: 1, borderBottomColor: AdminColors.border },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  itemIcon: {
    width: 32, height: 32, borderRadius: 10, backgroundColor: AdminColors.mint,
    alignItems: 'center', justifyContent: 'center',
  },
  itemQ: { flex: 1, fontSize: 13.5, fontWeight: '700', color: AdminColors.text },
  itemA: { fontSize: 12.5, color: AdminColors.muted, lineHeight: 19, paddingHorizontal: 14, paddingBottom: 14, paddingLeft: 56 },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  contactLabel: { fontSize: 11, color: AdminColors.muted },
  contactValue: { fontSize: 14, fontWeight: '700', color: AdminColors.text, marginTop: 2 },
  contactSub: { fontSize: 11, color: AdminColors.muted, marginTop: 2 },
  copy: {
    width: 36, height: 36, borderRadius: 11, backgroundColor: AdminColors.mint,
    alignItems: 'center', justifyContent: 'center',
  },
});
