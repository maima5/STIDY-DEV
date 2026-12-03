import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { AiSummaryColors } from '@/constants/ai-summary-theme';

interface AiResultInsightCardProps {
  insight: string;
}

export default function AiResultInsightCard({ insight }: AiResultInsightCardProps) {
  return (
    <View style={styles.card}>
      <LinearGradient
        colors={['#118B70', '#2FAE8F']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.iconBox}
      >
        <Ionicons name="sparkles" size={20} color="#FFFFFF" />
      </LinearGradient>

      <View style={styles.textCol}>
        <Text style={styles.eyebrow}>INSIGHT AI</Text>
        <Text style={styles.text}>{insight}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EBF9F4',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: AiSummaryColors.primarySoftBorder,
    padding: 15,
    marginTop: 14,
    gap: 13,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: AiSummaryColors.primaryDark,
    marginBottom: 4,
  },
  text: {
    fontSize: 11.5,
    lineHeight: 17,
    color: '#475569',
  },
});
