import { useEffect, useState } from 'react';
import { Animated, DimensionValue, Easing, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AdminColors } from '@/constants/admin-theme';

// Satu nilai animasi untuk semua blok, supaya semua berkilau bersamaan (bagian 2.10).
const progress = new Animated.Value(0);
let subscribers = 0;
let loop: Animated.CompositeAnimation | null = null;

function useShimmer() {
  useEffect(() => {
    subscribers += 1;
    if (subscribers === 1) {
      progress.setValue(0);
      loop = Animated.loop(
        Animated.timing(progress, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: true }),
      );
      loop.start();
    }
    return () => {
      subscribers -= 1;
      if (subscribers === 0) {
        loop?.stop();
        loop = null;
      }
    };
  }, []);
  return progress;
}

type Props = {
  width?: DimensionValue;
  height: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

/** Blok skeleton dengan kilau yang bergerak kiri ke kanan setiap 1,4 detik. */
export default function Skeleton({ width = '100%', height, radius = 6, style }: Props) {
  const p = useShimmer();
  const [w, setW] = useState(0);
  const translateX = p.interpolate({ inputRange: [0, 1], outputRange: [-w, w] });

  return (
    <View
      style={[styles.block, { width, height, borderRadius: radius }, style]}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
    >
      {w > 0 && (
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX }] }]}>
          <LinearGradient
            colors={[AdminColors.skeletonShineClear, AdminColors.skeletonShine, AdminColors.skeletonShineClear]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { backgroundColor: AdminColors.skeleton, overflow: 'hidden' },
});
