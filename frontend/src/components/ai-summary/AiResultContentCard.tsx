import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { AiSummaryColors, AiSummaryLayout } from '@/constants/ai-summary-theme';
import { AiSummaryItem } from '@/types/ai-summary';

interface AiResultContentCardProps {
  summary: AiSummaryItem;
  copied: boolean;
  onCopyPress: () => void;
}

export default function AiResultContentCard({
  summary,
  copied,
  onCopyPress,
}: AiResultContentCardProps) {
  return (
    <View style={styles.card}>
      {/* Card Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerTextCol}>
          <Text style={styles.eyebrow}>RINGKASAN MATERI</Text>
          <Text style={styles.title}>{summary.title}</Text>
        </View>

        <Pressable
          onPress={onCopyPress}
          style={({ pressed }) => [styles.copyBtn, pressed && styles.copyBtnPressed]}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Salin ringkasan"
        >
          <Feather
            name={copied ? 'check' : 'copy'}
            size={16}
            color={AiSummaryColors.primaryDark}
          />
        </Pressable>
      </View>

      {/* Main Summary Paragraph */}
      <Text style={styles.paragraph}>{summary.summaryParagraph}</Text>

      {/* Nested Key Points Box */}
      <View style={styles.keyPointsBox}>
        <View style={styles.keyPointsHeader}>
          <Ionicons name="sparkles-outline" size={16} color={AiSummaryColors.primaryDark} />
          <Text style={styles.keyPointsTitle}>POIN PENTING</Text>
        </View>

        {summary.keyPoints.map((kp, idx) => (
          <View key={idx} style={styles.keyPointRow}>
            <Text style={styles.keyPointText}>
              {kp.keyword ? (
                <Text style={styles.keyPointBold}>{kp.keyword} </Text>
              ) : null}
              {kp.description}
            </Text>
          </View>
        ))}
      </View>

      {/* Tags */}
      {summary.tags.length > 0 && (
        <View style={styles.tagsRow}>
          {summary.tags.map((tag, idx) => (
            <View key={`${tag}-${idx}`} style={styles.tagPill}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: AiSummaryColors.cardBg,
    borderRadius: AiSummaryLayout.cardRadius,
    padding: 18,
    marginTop: 14,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.7)',
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.05,
        shadowRadius: 16,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 6px 20px rgba(15, 23, 42, 0.04)',
      },
    }),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTextCol: {
    flex: 1,
    paddingRight: 12,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: AiSummaryColors.primary,
    marginBottom: 4,
  },
  title: {
    fontSize: 16.5,
    fontWeight: '800',
    color: AiSummaryColors.textPrimary,
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  copyBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: AiSummaryColors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyBtnPressed: {
    opacity: 0.75,
  },
  paragraph: {
    fontSize: 13,
    lineHeight: 20,
    color: '#475569',
  },
  keyPointsBox: {
    backgroundColor: '#F2FAF7',
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
  },
  keyPointsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 10,
  },
  keyPointsTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: AiSummaryColors.primaryDark,
  },
  keyPointRow: {
    marginBottom: 10,
    paddingLeft: 23,
  },
  keyPointText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#475569',
  },
  keyPointBold: {
    fontWeight: '700',
    color: AiSummaryColors.textPrimary,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  tagPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
});
