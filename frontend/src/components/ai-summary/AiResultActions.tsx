import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AiSummaryColors } from '@/constants/ai-summary-theme';

interface AiResultActionsProps {
  isSaved: boolean;
  onSummarizeAnother: () => void;
  onSaveSummary: () => void;
  onDownloadPdf: () => void;
}

export default function AiResultActions({
  isSaved,
  onSummarizeAnother,
  onSaveSummary,
  onDownloadPdf,
}: AiResultActionsProps) {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        {/* Secondary Outline Button: Ringkas Teks Lain */}
        <Pressable
          onPress={onSummarizeAnother}
          style={({ pressed }) => [
            styles.outlineBtn,
            pressed && styles.outlineBtnPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Ringkas Teks Lain"
        >
          <Text style={styles.outlineText}>Ringkas Teks Lain</Text>
        </Pressable>

        {/* Primary Teal Button: Simpan Ringkasan */}
        <Pressable
          onPress={onSaveSummary}
          style={({ pressed }) => [
            styles.saveBtn,
            isSaved && styles.saveBtnSaved,
            pressed && styles.saveBtnPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Simpan Ringkasan"
        >
          <Feather
            name={isSaved ? 'check' : 'save'}
            size={16}
            color="#FFFFFF"
          />
          <Text style={styles.saveText}>
            {isSaved ? 'Tersimpan' : 'Simpan Ringkasan'}
          </Text>
        </Pressable>
      </View>

      {/* Bottom White Button: Unduh sebagai PDF */}
      <Pressable
        onPress={onDownloadPdf}
        style={({ pressed }) => [
          styles.pdfBtn,
          pressed && styles.pdfBtnPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Unduh sebagai PDF"
      >
        <Feather name="download" size={16} color={AiSummaryColors.textSecondary} />
        <Text style={styles.pdfText}>Unduh sebagai PDF</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 16,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    gap: 10,
  },
  outlineBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: AiSummaryColors.primary,
    backgroundColor: AiSummaryColors.cardBg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  outlineBtnPressed: {
    backgroundColor: AiSummaryColors.primarySoft,
  },
  outlineText: {
    fontSize: 13,
    fontWeight: '700',
    color: AiSummaryColors.primaryDark,
  },
  saveBtn: {
    flex: 1.15,
    height: 48,
    borderRadius: 14,
    backgroundColor: AiSummaryColors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
    ...Platform.select({
      ios: {
        shadowColor: AiSummaryColors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.22,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  saveBtnSaved: {
    backgroundColor: AiSummaryColors.primaryDeep,
  },
  saveBtnPressed: {
    opacity: 0.9,
  },
  saveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pdfBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AiSummaryColors.border,
    backgroundColor: AiSummaryColors.cardBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pdfBtnPressed: {
    backgroundColor: '#F1F5F9',
  },
  pdfText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#475569',
  },
});
