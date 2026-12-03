import React from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AiSummaryColors } from '@/constants/ai-summary-theme';
import { AiSummaryItem } from '@/types/ai-summary';

interface AiSummaryHistoryItemCardProps {
  item: AiSummaryItem;
  onPress: (item: AiSummaryItem) => void;
}

export default function AiSummaryHistoryItemCard({
  item,
  onPress,
}: AiSummaryHistoryItemCardProps) {
  return (
    <Pressable
      onPress={() => onPress(item)}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      accessibilityRole="button"
      accessibilityLabel={`Buka ringkasan ${item.title}`}
    >
      <View style={styles.iconBox}>
        <Feather
          name="file-text"
          size={19}
          color={AiSummaryColors.primaryDark}
        />
      </View>

      <View style={styles.textCol}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {item.createdAt} · {item.originalWordCount} kata
        </Text>
      </View>

      <Feather
        name="chevron-right"
        size={17}
        color={AiSummaryColors.textMuted}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AiSummaryColors.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: AiSummaryColors.border,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 10,
    gap: 12,
  },
  cardPressed: {
    backgroundColor: '#F8FCFA',
    borderColor: AiSummaryColors.primarySoftBorder,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: AiSummaryColors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
  },
  title: {
    fontSize: 13.5,
    fontWeight: '700',
    color: AiSummaryColors.textPrimary,
    letterSpacing: -0.1,
  },
  meta: {
    fontSize: 11.5,
    color: AiSummaryColors.textMuted,
    marginTop: 3,
    fontWeight: '500',
  },
});
