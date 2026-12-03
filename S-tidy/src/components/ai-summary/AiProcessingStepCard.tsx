import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { AiSummaryColors } from '@/constants/ai-summary-theme';
import { ProcessingStepConfig, ProcessingStepStatus } from '@/types/ai-summary';

interface AiProcessingStepCardProps {
  step: ProcessingStepConfig;
  status: ProcessingStepStatus;
}

export default function AiProcessingStepCard({
  step,
  status,
}: AiProcessingStepCardProps) {
  const isCompleted = status === 'completed';
  const isActive = status === 'active';

  return (
    <View
      style={[
        styles.card,
        isCompleted && styles.cardCompleted,
        isActive && styles.cardActive,
      ]}
    >
      <View
        style={[
          styles.iconBox,
          isCompleted && styles.iconBoxCompleted,
          isActive && styles.iconBoxActive,
        ]}
      >
        {isCompleted ? (
          <Feather name="check" size={17} color="#FFFFFF" />
        ) : isActive ? (
          <Ionicons name="sparkles" size={17} color={AiSummaryColors.primaryDark} />
        ) : (
          <Feather name="clock" size={16} color={AiSummaryColors.textMuted} />
        )}
      </View>

      <View style={styles.textCol}>
        <Text
          style={[
            styles.title,
            !isCompleted && !isActive && styles.titlePending,
          ]}
        >
          {step.title}
        </Text>
        <Text
          style={[
            styles.subtitle,
            isCompleted && styles.subtitleCompleted,
          ]}
        >
          {step.subtitle}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1.2,
    borderColor: AiSummaryColors.border,
    backgroundColor: '#F8FAFC',
    gap: 13,
  },
  cardCompleted: {
    backgroundColor: '#EBF9F4',
    borderColor: AiSummaryColors.primarySoftBorder,
  },
  cardActive: {
    backgroundColor: AiSummaryColors.cardBg,
    borderColor: AiSummaryColors.primary,
    borderWidth: 1.5,
    ...Platform.select({
      ios: {
        shadowColor: AiSummaryColors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.14,
        shadowRadius: 12,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0 4px 16px rgba(47, 174, 143, 0.14)',
      },
    }),
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxCompleted: {
    backgroundColor: AiSummaryColors.primary,
  },
  iconBoxActive: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: AiSummaryColors.primarySoft,
  },
  textCol: {
    flex: 1,
  },
  title: {
    fontSize: 13.5,
    fontWeight: '700',
    color: AiSummaryColors.textPrimary,
  },
  titlePending: {
    color: AiSummaryColors.textSecondary,
  },
  subtitle: {
    fontSize: 11,
    color: AiSummaryColors.textSecondary,
    marginTop: 2.5,
  },
  subtitleCompleted: {
    color: AiSummaryColors.primaryDark,
  },
});
