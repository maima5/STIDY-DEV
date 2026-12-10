import React from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AiSummaryColors } from '@/constants/ai-summary-theme';

interface AiSummaryHeaderProps {
  onHistoryPress: () => void;
}

export default function AiSummaryHeader({ onHistoryPress }: AiSummaryHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <LinearGradient
          colors={[AiSummaryColors.primaryLight, AiSummaryColors.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.logo}
        >
          <Text style={styles.logoText}>S</Text>
        </LinearGradient>
        <Text style={styles.brandName}>S-Tidy</Text>
      </View>

      <Pressable
        onPress={onHistoryPress}
        style={({ pressed }) => [styles.historyBtn, pressed && styles.historyBtnPressed]}
        accessibilityRole="button"
        accessibilityLabel="Riwayat Ringkasan"
      >
        <MaterialCommunityIcons
          name="history"
          size={16}
          color={AiSummaryColors.primaryDark}
        />
        <Text style={styles.historyText}>Riwayat</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 60,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(226, 232, 240, 0.7)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logo: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
  },
  brandName: {
    fontSize: 20,
    fontWeight: '800',
    color: AiSummaryColors.textPrimary,
    letterSpacing: -0.3,
  },
  historyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: AiSummaryColors.primarySoft,
    borderWidth: 1,
    borderColor: AiSummaryColors.primarySoftBorder,
  },
  historyBtnPressed: {
    opacity: 0.8,
  },
  historyText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: AiSummaryColors.primaryDark,
  },
});
