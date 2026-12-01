import { StyleSheet, View } from 'react-native';
import { AdminColors } from '@/constants/admin-theme';
import Skeleton from '@/components/admin/Skeleton';

/** Skeleton Beranda saat loading pertama (bagian 3.9). */
export default function HomeSkeleton() {
  return (
    <View>
      {/* sapaan */}
      <View style={styles.greet}>
        <View style={{ flex: 1, gap: 8 }}>
          <Skeleton width={90} height={10} />
          <Skeleton width={200} height={26} radius={8} />
          <Skeleton width={240} height={12} />
        </View>
        <Skeleton width={52} height={56} radius={16} />
      </View>

      {/* hero */}
      <Skeleton height={168} radius={24} style={{ marginTop: 20 }} />

      {/* header section */}
      <View style={{ gap: 8, marginTop: 28, marginBottom: 14 }}>
        <Skeleton width={70} height={10} />
        <Skeleton width={150} height={18} radius={8} />
      </View>

      {/* grid 2x2 */}
      <View style={{ gap: 12 }}>
        {[0, 1].map((r) => (
          <View key={r} style={styles.row}>
            {[0, 1].map((c) => (
              <View key={c} style={styles.card}>
                <Skeleton width={40} height={40} radius={12} />
                <View style={{ gap: 8 }}>
                  <Skeleton width={90} height={10} />
                  <Skeleton width={110} height={22} radius={8} />
                </View>
              </View>
            ))}
          </View>
        ))}
      </View>

      {/* kartu lebar penuh */}
      <View style={[styles.wide]}>
        <Skeleton width={80} height={10} />
        <Skeleton width={120} height={20} radius={8} />
      </View>
    </View>
  );
}

/** Skeleton kartu pengguna (layar Pengguna). */
export function UserCardSkeleton() {
  return (
    <View style={styles.userCard}>
      <View style={styles.userTop}>
        <Skeleton width={40} height={40} radius={20} />
        <View style={{ flex: 1, gap: 6 }}>
          <Skeleton width={120} height={12} />
          <Skeleton width={160} height={10} />
        </View>
        <Skeleton width={52} height={22} radius={999} />
      </View>
      <View style={styles.divider} />
      <View style={styles.userBottom}>
        <Skeleton width={110} height={10} />
        <Skeleton width={96} height={32} radius={10} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  greet: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  card: {
    flex: 1, aspectRatio: 1, borderRadius: 20, backgroundColor: AdminColors.surface, borderWidth: 1,
    borderColor: AdminColors.border, padding: 16, justifyContent: 'space-between',
  },
  wide: {
    marginTop: 24, borderRadius: 20, backgroundColor: AdminColors.surface, borderWidth: 1,
    borderColor: AdminColors.border, padding: 20, gap: 10,
  },
  userCard: {
    backgroundColor: AdminColors.surface, borderWidth: 1, borderColor: AdminColors.border,
    borderRadius: 20, padding: 16, gap: 12,
  },
  userTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { height: 1, backgroundColor: AdminColors.border },
  userBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
