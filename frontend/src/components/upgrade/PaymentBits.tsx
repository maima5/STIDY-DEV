// Komponen kecil yang dipakai ulang di alur Pembayaran Premium.
import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/constants/auth-theme';
import {
  channelLabel, formatDateTime, formatRupiah, PaymentTransaction, TransactionStatus,
} from '@/services/payments';

export const PayColors = {
  ...Colors,
  pendingBg: '#FFF4DC',
  pendingIcon: '#E2A93B',
  pendingText: '#B7791F',
  failBg: '#FDEBEC',
  failIcon: '#D9534F',
  failText: '#C53030',
  successBg: '#E3F5EE',
};

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Eyebrow({ children, color = Colors.deep }: { children: ReactNode; color?: string }) {
  return <Text style={[styles.eyebrow, { color }]}>{children}</Text>;
}

/** Tombol utama hijau bergradasi, dengan kotak panah/ikon di kanan (sesuai desain). */
export function GradientCta({
  label, onPress, loading, disabled, rightIcon = 'chevron-right', leftIcon,
}: {
  label: string; onPress: () => void; loading?: boolean; disabled?: boolean;
  rightIcon?: keyof typeof Feather.glyphMap | null; leftIcon?: keyof typeof Feather.glyphMap;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [styles.ctaWrap, (pressed || disabled) && { opacity: 0.85 }]}
    >
      <LinearGradient colors={[Colors.primaryLight, Colors.deep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cta}>
        {loading ? <ActivityIndicator color="#fff" /> : (
          <>
            <View style={styles.ctaCenter}>
              {leftIcon && <Feather name={leftIcon} size={16} color="#fff" />}
              <Text style={styles.ctaText}>{label}</Text>
            </View>
            {rightIcon && (
              <View style={styles.ctaIcon}><Feather name={rightIcon} size={18} color="#fff" /></View>
            )}
          </>
        )}
      </LinearGradient>
    </Pressable>
  );
}

/** Tombol garis (outline) putih. */
export function OutlineButton({
  label, onPress, icon, loading, tone = 'white',
}: { label: string; onPress: () => void; icon?: keyof typeof Feather.glyphMap; loading?: boolean; tone?: 'white' | 'mint' }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      style={({ pressed }) => [styles.outline, tone === 'mint' && styles.outlineMint, pressed && { opacity: 0.8 }]}
    >
      {loading ? <ActivityIndicator color={Colors.deep} /> : (
        <>
          {icon && tone === 'white' && <Feather name={icon} size={16} color={Colors.deep} />}
          <Text style={styles.outlineText}>{label}</Text>
          {icon && tone === 'mint' && <Feather name={icon} size={16} color={Colors.deep} />}
        </>
      )}
    </Pressable>
  );
}

const STATUS_PILL: Record<TransactionStatus, { label: string; bg: string; fg: string }> = {
  pending: { label: 'Menunggu pembayaran', bg: PayColors.pendingBg, fg: PayColors.pendingText },
  paid: { label: 'Berhasil', bg: PayColors.successBg, fg: Colors.deep },
  failed: { label: 'Gagal', bg: PayColors.failBg, fg: PayColors.failText },
  expired: { label: 'Kedaluwarsa', bg: PayColors.failBg, fg: PayColors.failText },
  refunded: { label: 'Dikembalikan', bg: '#EEF0EF', fg: Colors.muted },
};

export function StatusPill({ status, short }: { status: TransactionStatus; short?: boolean }) {
  const s = STATUS_PILL[status];
  return (
    <View style={[styles.pill, { backgroundColor: s.bg }]}>
      <Text style={[styles.pillText, { color: s.fg }]}>{short && status === 'pending' ? 'Pending' : s.label}</Text>
    </View>
  );
}

export function DetailRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, bold && styles.rowBold]}>{label}</Text>
      <Text style={[styles.rowValue, bold && styles.rowBoldValue]}>{value}</Text>
    </View>
  );
}

/** Kartu "Rincian transaksi" (sama di status pending / berhasil / gagal). */
export function TransactionDetailCard({ trx }: { trx: PaymentTransaction }) {
  return (
    <Card>
      <View style={styles.detailHead}>
        <Text style={styles.cardTitle}>Rincian transaksi</Text>
        <StatusPill status={trx.status} />
      </View>
      <DetailRow label="ID Transaksi" value={trx.invoiceNumber ?? trx.orderId} />
      <DetailRow label="Paket" value={trx.plan.name} />
      <DetailRow label="Metode" value={channelLabel(trx.paymentChannel)} />
      <DetailRow label="Tanggal" value={formatDateTime(trx.createdAt)} />
      <View style={styles.divider} />
      <DetailRow label="Total" value={formatRupiah(trx.amount)} bold />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff', borderRadius: 24, padding: 18,
    shadowColor: '#0F3D31', shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  eyebrow: { fontSize: 10.5, fontWeight: '800', letterSpacing: 1.6 },
  ctaWrap: {
    borderRadius: 18, shadowColor: Colors.deep, shadowOpacity: 0.25, shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 }, elevation: 4,
  },
  cta: { height: 54, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  ctaCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ctaText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  ctaIcon: {
    position: 'absolute', right: 8, width: 38, height: 38, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
  },
  outline: {
    height: 52, borderRadius: 18, borderWidth: 1, borderColor: Colors.border, backgroundColor: '#fff',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  outlineMint: { backgroundColor: '#F2FBF8', borderColor: Colors.mintBorder, height: 46, borderRadius: 14 },
  outlineText: { fontSize: 14, fontWeight: '800', color: Colors.deep },
  pill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  pillText: { fontSize: 10.5, fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  rowLabel: { fontSize: 12, color: Colors.muted },
  rowValue: { fontSize: 12, color: Colors.text, fontWeight: '600', flexShrink: 1, textAlign: 'right', marginLeft: 12 },
  rowBold: { fontSize: 14, color: Colors.text, fontWeight: '800' },
  rowBoldValue: { fontSize: 15, fontWeight: '800' },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 6 },
  detailHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
});
