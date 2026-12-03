import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AiSummaryColors } from '@/constants/ai-summary-theme';
import { AI_PROCESSING_COPY } from '@/constants/ai-summary-data';

export default function AiProcessingHero() {
  const pulse = useRef(new Animated.Value(1)).current;
  const iconPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const glowAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.15,
          duration: 950,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 950,
          useNativeDriver: true,
        }),
      ])
    );

    const iconAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(iconPulse, {
          toValue: 1.08,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(iconPulse, {
          toValue: 0.96,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );

    glowAnim.start();
    iconAnim.start();
    return () => {
      glowAnim.stop();
      iconAnim.stop();
    };
  }, [pulse, iconPulse]);

  return (
    <View style={styles.container}>
      <View style={styles.haloWrapper}>
        <Animated.View
          style={[styles.outerGlow, { transform: [{ scale: pulse }] }]}
        />
        <View style={styles.circleCard}>
          <View style={styles.innerCircle}>
            <Animated.View style={{ transform: [{ scale: iconPulse }] }}>
              <Ionicons name="sparkles" size={26} color={AiSummaryColors.primaryDark} />
            </Animated.View>
          </View>
        </View>
      </View>

      <Text style={styles.title}>{AI_PROCESSING_COPY.title}</Text>
      <Text style={styles.subtitle}>{AI_PROCESSING_COPY.subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingTop: 22,
    paddingBottom: 26,
  },
  haloWrapper: {
    width: 118,
    height: 118,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  outerGlow: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(47, 174, 143, 0.08)',
  },
  circleCard: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: AiSummaryColors.cardBg,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: AiSummaryColors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.14,
        shadowRadius: 16,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 6px 22px rgba(47, 174, 143, 0.14)',
      },
    }),
  },
  innerCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#EBF9F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: AiSummaryColors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    color: AiSummaryColors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 18,
    maxWidth: 270,
  },
});
