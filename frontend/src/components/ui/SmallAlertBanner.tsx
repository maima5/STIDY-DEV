import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { AiSummaryColors } from '@/constants/ai-summary-theme';
import { SmallAlertVariant } from '@/types/ai-summary';

interface SmallAlertBannerProps {
  message?: string | null;
  variant?: SmallAlertVariant;
  style?: ViewStyle;
}

export default function SmallAlertBanner({
  message,
  variant = 'error',
  style,
}: SmallAlertBannerProps) {
  if (!message) return null;

  const isWarning = variant === 'warning';
  const isInfo = variant === 'info';

  const bgColor = isWarning
    ? AiSummaryColors.warningBg
    : isInfo
    ? AiSummaryColors.primarySoft
    : AiSummaryColors.errorBg;

  const textColor = isWarning
    ? AiSummaryColors.warningText
    : isInfo
    ? AiSummaryColors.primaryDark
    : AiSummaryColors.errorText;

  return (
    <View
      style={[styles.container, { backgroundColor: bgColor }, style]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Text style={[styles.text, { color: textColor }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  text: {
    fontSize: 11.5,
    fontWeight: '700',
    lineHeight: 16,
  },
});
