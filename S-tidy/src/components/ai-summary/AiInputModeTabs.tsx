import React from 'react';
import { StyleSheet, Text, View, Pressable, Platform } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { AiSummaryColors, AiSummaryLayout } from '@/constants/ai-summary-theme';
import { SummaryInputMode } from '@/types/ai-summary';

interface AiInputModeTabsProps {
  mode: SummaryInputMode;
  onChangeMode: (mode: SummaryInputMode) => void;
}

export default function AiInputModeTabs({
  mode,
  onChangeMode,
}: AiInputModeTabsProps) {
  const isText = mode === 'text';
  const isFile = mode === 'file';

  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => onChangeMode('text')}
        style={[styles.tab, isText && styles.tabActive]}
        accessibilityRole="tab"
        accessibilityState={{ selected: isText }}
      >
        <MaterialCommunityIcons
          name="format-text"
          size={17}
          color={isText ? AiSummaryColors.primary : AiSummaryColors.textSecondary}
        />
        <Text style={[styles.tabText, isText && styles.tabTextActive]}>Teks</Text>
      </Pressable>

      <Pressable
        onPress={() => onChangeMode('file')}
        style={[styles.tab, isFile && styles.tabActive]}
        accessibilityRole="tab"
        accessibilityState={{ selected: isFile }}
      >
        <Feather
          name="upload"
          size={16}
          color={isFile ? AiSummaryColors.primary : AiSummaryColors.textSecondary}
        />
        <Text style={[styles.tabText, isFile && styles.tabTextActive]}>
          Unggah File
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: AiSummaryColors.segmentBg,
    borderRadius: AiSummaryLayout.segmentRadius,
    padding: 4,
    marginTop: 16,
  },
  tab: {
    flex: 1,
    height: 40,
    borderRadius: AiSummaryLayout.segmentItemRadius,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  tabActive: {
    backgroundColor: AiSummaryColors.cardBg,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 2px 6px rgba(15, 23, 42, 0.06)',
      },
    }),
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: AiSummaryColors.textSecondary,
  },
  tabTextActive: {
    fontWeight: '700',
    color: AiSummaryColors.textPrimary,
  },
});
