import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { AiSummaryColors } from '@/constants/ai-summary-theme';

interface AiResultStatsRowProps {
  originalWordCount: number;
  compressionPercent: number;
  summaryWordCount: number;
}

export default function AiResultStatsRow({
  originalWordCount,
  compressionPercent,
  summaryWordCount,
}: AiResultStatsRowProps) {
  return (
    <View style={styles.row}>
      {/* Stat 1: Kata Asli */}
      <View style={styles.card}>
        <Feather name="file-text" size={16} color={AiSummaryColors.primary} />
        <Text style={styles.value}>{originalWordCount}</Text>
        <Text style={styles.label}>Kata Asli</Text>
      </View>

      {/* Stat 2: Lebih Ringkas (Highlighted Mint) */}
      <View style={[styles.card, styles.cardHighlighted]}>
        <Text style={styles.pctValue}>{compressionPercent}%</Text>
        <Feather name="arrow-down" size={16} color={AiSummaryColors.primary} style={styles.arrowIcon} />
        <Text style={styles.label}>Lebih Ringkas</Text>
      </View>

      {/* Stat 3: Kata Ringkasan */}
      <View style={styles.card}>
        <Ionicons name="sparkles-outline" size={16} color={AiSummaryColors.primary} />
        <Text style={styles.value}>{summaryWordCount}</Text>
        <Text style={styles.label}>Kata Ringkasan</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  card: {
    flex: 1,
    backgroundColor: AiSummaryColors.cardBg,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.7)',
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.04,
        shadowRadius: 10,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 3px 12px rgba(15, 23, 42, 0.03)',
      },
    }),
  },
  cardHighlighted: {
    backgroundColor: '#EBF9F4',
    borderColor: AiSummaryColors.primarySoftBorder,
  },
  value: {
    fontSize: 20,
    fontWeight: '800',
    color: AiSummaryColors.primaryDark,
    marginTop: 6,
    letterSpacing: -0.3,
  },
  pctValue: {
    fontSize: 17,
    fontWeight: '800',
    color: AiSummaryColors.primaryDark,
    letterSpacing: -0.2,
  },
  arrowIcon: {
    marginTop: 5,
    marginBottom: 3,
  },
  label: {
    fontSize: 10.5,
    color: AiSummaryColors.textSecondary,
    fontWeight: '500',
    marginTop: 3,
    textAlign: 'center',
  },
});
