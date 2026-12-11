import React from 'react';
import { StyleSheet, Text, View, Pressable, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { AiSummaryColors, AiSummaryLayout } from '@/constants/ai-summary-theme';
import { AI_PROMO_COPY } from '@/constants/ai-summary-data';

interface AiPromoBannerProps {
  onUpgradePress: () => void;
  /** Info kuota, mis. "Sisa 1 ringkasan gratis hari ini" */
  note?: string;
  /** Akun premium: tombol menjadi "Kelola" */
  isPremium?: boolean;
}

export default function AiPromoBanner({ onUpgradePress, note, isPremium }: AiPromoBannerProps) {
  return (
    <LinearGradient
      colors={['#118B70', '#2EAE8F']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.banner}
    >
      {/* Decorative concentric rings on right */}
      <View style={styles.ringOuter} />
      <View style={styles.ringInner} />

      <View style={styles.iconBox}>
        <Ionicons name="sparkles-outline" size={22} color="#FFFFFF" />
      </View>

      <View style={styles.textCol}>
        <Text style={styles.eyebrow}>{AI_PROMO_COPY.eyebrow}</Text>
        <Text style={styles.headline}>{AI_PROMO_COPY.headline}</Text>
        {!!note && <Text style={styles.note}>{note}</Text>}
      </View>

      <Pressable
        onPress={onUpgradePress}
        style={({ pressed }) => [styles.upgradeBtn, pressed && styles.upgradeBtnPressed]}
        accessibilityRole="button"
        accessibilityLabel={isPremium ? 'Kelola paket' : 'Upgrade plan'}
      >
        <Text style={styles.upgradeText}>{isPremium ? 'Kelola' : AI_PROMO_COPY.cta}</Text>
        <Feather name="chevron-right" size={14} color="#FFFFFF" />
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  note: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.92)',
    marginTop: 4,
  },
  banner: {
    borderRadius: AiSummaryLayout.bannerRadius,
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: AiSummaryColors.primaryDeep,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 6px 18px rgba(14, 138, 112, 0.2)',
      },
    }),
  },
  ringOuter: {
    position: 'absolute',
    right: -24,
    top: -28,
    width: 118,
    height: 118,
    borderRadius: 59,
    borderWidth: 14,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  ringInner: {
    position: 'absolute',
    right: 6,
    bottom: -36,
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  textCol: {
    flex: 1,
    paddingRight: 8,
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.1,
    color: 'rgba(255, 255, 255, 0.85)',
  },
  headline: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 2,
    lineHeight: 17,
  },
  upgradeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  upgradeBtnPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  upgradeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
