import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AdminColors } from '@/constants/admin-theme';

const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const HEIGHT = 140;
const DOT = 8;
const LINE = 2.5;

/** Grafik garis sederhana dari View bertumpuk, tanpa paket chart (bagian 3.5). */
export default function GrowthChart({ data }: { data: number[] }) {
  const [width, setWidth] = useState(0);
  const max = Math.max(1, ...data);
  const min = Math.min(...data, 0);
  const pad = DOT / 2 + 2;

  // posisi titik: x merata, y dibalik (nilai besar di atas)
  const points = data.map((v, i) => ({
    x: pad + (data.length > 1 ? (i * (width - pad * 2)) / (data.length - 1) : 0),
    y: pad + (1 - (v - min) / (max - min || 1)) * (HEIGHT - pad * 2),
  }));

  return (
    <View>
      <View style={{ height: HEIGHT }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {/* 3 garis bantu horizontal */}
        {[0, 0.5, 1].map((r) => (
          <View key={r} style={[styles.grid, { top: pad + r * (HEIGHT - pad * 2) }]} />
        ))}

        {width > 0 && points.slice(1).map((p, i) => {
          const a = points[i];
          const dx = p.x - a.x;
          const dy = p.y - a.y;
          const len = Math.sqrt(dx * dx + dy * dy);
          const angle = Math.atan2(dy, dx);
          return (
            <View
              key={`l${i}`}
              style={[
                styles.line,
                {
                  width: len,
                  left: (a.x + p.x) / 2 - len / 2,
                  top: (a.y + p.y) / 2 - LINE / 2,
                  transform: [{ rotate: `${angle}rad` }],
                },
              ]}
            />
          );
        })}

        {width > 0 && points.map((p, i) => (
          <View key={`d${i}`} style={[styles.dot, { left: p.x - DOT / 2, top: p.y - DOT / 2 }]} />
        ))}
      </View>
      <View style={styles.axis}>
        {DAYS.map((d) => <Text key={d} style={styles.axisText}>{d}</Text>)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: AdminColors.border },
  line: { position: 'absolute', height: LINE, borderRadius: LINE, backgroundColor: AdminColors.primary },
  dot: {
    position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2,
    backgroundColor: AdminColors.white, borderWidth: 2, borderColor: AdminColors.primary,
  },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  axisText: { fontSize: 10, color: AdminColors.muted },
});
