import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  Pressable,
  ScrollView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import { AiSummaryColors, AiSummaryLayout } from '@/constants/ai-summary-theme';
import { AiSummaryItem } from '@/types/ai-summary';

interface AiSummaryResultModalProps {
  visible: boolean;
  summary: AiSummaryItem | null;
  onClose: () => void;
}

export default function AiSummaryResultModal({
  visible,
  summary,
  onClose,
}: AiSummaryResultModalProps) {
  const insets = useSafeAreaInsets();

  if (!visible || !summary) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 16) + 12 },
          ]}
        >
          <View style={styles.handleBar} />

          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.iconBadge}>
              <Ionicons name="sparkles-outline" size={20} color="#FFFFFF" />
            </View>
            <View style={styles.headerTextCol}>
              <Text style={styles.eyebrow}>HASIL RINGKASAN AI</Text>
              <Text style={styles.title} numberOfLines={2}>
                {summary.title}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={8}
              accessibilityLabel="Tutup hasil ringkasan"
              accessibilityRole="button"
            >
              <Feather name="x" size={18} color={AiSummaryColors.textSecondary} />
            </Pressable>
          </View>

          {/* Meta Pill */}
          <View style={styles.metaBar}>
            <View style={styles.metaPill}>
              <Feather
                name={summary.sourceType === 'file' ? 'file-text' : 'align-left'}
                size={13}
                color={AiSummaryColors.primaryDark}
              />
              <Text style={styles.metaPillText} numberOfLines={1}>
                {summary.sourceLabel}
              </Text>
            </View>
            <Text style={styles.metaWords}>
              {summary.originalWordCount} kata • {summary.createdAt}
            </Text>
          </View>

          {/* Points List */}
          <ScrollView
            style={styles.pointsScroll}
            showsVerticalScrollIndicator={false}
          >
            {summary.summaryPoints.map((point, idx) => (
              <View key={idx} style={styles.pointRow}>
                <View style={styles.pointBullet}>
                  <Text style={styles.pointNum}>{idx + 1}</Text>
                </View>
                <Text style={styles.pointText}>{point}</Text>
              </View>
            ))}
          </ScrollView>

          {/* Dismiss Button */}
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.doneBtn, pressed && styles.doneBtnPressed]}
            accessibilityRole="button"
            accessibilityLabel="Selesai"
          >
            <Text style={styles.doneBtnText}>Selesai</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: AiSummaryColors.cardBg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    maxHeight: '82%',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -6 },
        shadowOpacity: 0.12,
        shadowRadius: 18,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  handleBar: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: AiSummaryColors.border,
    alignSelf: 'center',
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: AiSummaryColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextCol: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: AiSummaryColors.primary,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: AiSummaryColors.textPrimary,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: AiSummaryColors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: AiSummaryColors.divider,
    gap: 8,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: AiSummaryColors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    maxWidth: '55%',
  },
  metaPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: AiSummaryColors.primaryDark,
  },
  metaWords: {
    fontSize: 11.5,
    color: AiSummaryColors.textMuted,
  },
  pointsScroll: {
    marginTop: 14,
    marginBottom: 16,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 14,
  },
  pointBullet: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: AiSummaryColors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointNum: {
    fontSize: 12,
    fontWeight: '800',
    color: AiSummaryColors.primaryDark,
  },
  pointText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 20,
    color: AiSummaryColors.textPrimary,
  },
  doneBtn: {
    height: 50,
    borderRadius: AiSummaryLayout.buttonRadius,
    backgroundColor: AiSummaryColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnPressed: {
    opacity: 0.9,
  },
  doneBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
