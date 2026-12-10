import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { AiSummaryColors, AiSummaryLayout } from '@/constants/ai-summary-theme';

export default function AiResultStatusBanner() {
  return (
    <LinearGradient
      colors={['#118B70', '#2FAE8F']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.banner}
    >
      <View style={styles.ringDecor} />

      <View style={styles.checkBox}>
        <Feather name="check" size={20} color="#FFFFFF" />
      </View>

      <View style={styles.textCol}>
        <Text style={styles.title}>Ringkasan Selesai</Text>
        <Text style={styles.subtitle}>
          AI berhasil menemukan inti materi dan menyusunnya untukmu.
        </Text>
      </View>

      <View style={styles.sparklesCircle}>
        <Ionicons name="sparkles" size={18} color="#FFFFFF" />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: AiSummaryLayout.bannerRadius,
    paddingVertical: 15,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: AiSummaryColors.primaryDeep,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.18,
        shadowRadius: 12,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 6px 18px rgba(14, 138, 112, 0.18)',
      },
    }),
  },
  ringDecor: {
    position: 'absolute',
    right: -24,
    top: -26,
    width: 118,
    height: 118,
    borderRadius: 59,
    borderWidth: 14,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  checkBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    borderWidth: 1.4,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textCol: {
    flex: 1,
    paddingRight: 10,
  },
  title: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.88)',
    marginTop: 2,
    lineHeight: 15.5,
  },
  sparklesCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
