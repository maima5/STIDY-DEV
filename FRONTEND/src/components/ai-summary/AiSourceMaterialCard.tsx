import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { AiSummaryColors, AiSummaryLayout } from '@/constants/ai-summary-theme';
import { AI_FILE_UPLOAD_COPY, AI_SUMMARY_PLACEHOLDER } from '@/constants/ai-summary-data';
import { SelectedDocumentFile, SummaryInputMode } from '@/types/ai-summary';
import SmallAlertBanner from '@/components/ui/SmallAlertBanner';
import AiFileDropzone from './AiFileDropzone';

interface AiSourceMaterialCardProps {
  mode: SummaryInputMode;
  textContent: string;
  wordCount: number;
  selectedFile: SelectedDocumentFile | null;
  validationError: string | null;
  isGenerating: boolean;
  onChangeText: (text: string) => void;
  onPickFile: () => void;
  onClearFile: () => void;
  onSummarize: () => void;
}

export default function AiSourceMaterialCard({
  mode,
  textContent,
  wordCount,
  selectedFile,
  validationError,
  isGenerating,
  onChangeText,
  onPickFile,
  onClearFile,
  onSummarize,
}: AiSourceMaterialCardProps) {
  const [isFocused, setIsFocused] = useState(false);
  const hasError = !!validationError;
  const isTextMode = mode === 'text';

  return (
    <View style={styles.card}>
      {/* Card Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerTextCol}>
          <Text style={styles.eyebrow}>
            {isTextMode ? 'MATERI SUMBER' : AI_FILE_UPLOAD_COPY.eyebrow}
          </Text>
          <Text style={styles.title}>
            {isTextMode
              ? 'Tempel atau ketik materimu'
              : AI_FILE_UPLOAD_COPY.title}
          </Text>
        </View>

        <View style={styles.privateBadge}>
          <Feather name="check" size={13} color={AiSummaryColors.primaryDark} />
          <Text style={styles.privateText}>Privat</Text>
        </View>
      </View>

      {/* Input Area or File Upload Dropzone */}
      {isTextMode ? (
        <>
          <View
            style={[
              styles.textBox,
              isFocused && styles.textBoxFocused,
              hasError && styles.textBoxError,
            ]}
          >
            <TextInput
              style={styles.textInput}
              multiline
              value={textContent}
              onChangeText={onChangeText}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder={AI_SUMMARY_PLACEHOLDER}
              placeholderTextColor={AiSummaryColors.textMuted}
              textAlignVertical="top"
            />
          </View>

          {/* Meta Count Row (Text Mode) */}
          <View style={styles.metaRow}>
            <Text style={styles.metaLeft}>{wordCount} kata dimasukkan</Text>
            <Text style={styles.metaRight}>Tanpa batas minimum</Text>
          </View>
        </>
      ) : (
        <View style={styles.fileSection}>
          <AiFileDropzone
            selectedFile={selectedFile}
            hasError={hasError}
            onPickFile={onPickFile}
            onClearFile={onClearFile}
          />
        </View>
      )}

      {/* Small Inline Alert Banner */}
      <SmallAlertBanner
        message={validationError}
        variant="error"
        style={styles.alertBanner}
      />

      {/* Primary Action Button */}
      <Pressable
        onPress={onSummarize}
        disabled={isGenerating}
        style={({ pressed }) => [
          styles.ctaWrapper,
          pressed && styles.ctaPressed,
          isGenerating && styles.ctaDisabled,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Ringkas Sekarang"
      >
        <LinearGradient
          colors={[AiSummaryColors.primary, '#229E80']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.ctaButton}
        >
          {isGenerating ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="sparkles-outline" size={18} color="#FFFFFF" />
          )}
          <Text style={styles.ctaText}>
            {isGenerating ? 'Sedang Meringkas...' : 'Ringkas Sekarang'}
          </Text>
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: AiSummaryColors.cardBg,
    borderRadius: AiSummaryLayout.cardRadius,
    padding: 18,
    marginTop: 16,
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
    marginBottom: 14,
  },
  headerTextCol: {
    flex: 1,
    paddingRight: 10,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: AiSummaryColors.primary,
    marginBottom: 3,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: AiSummaryColors.textPrimary,
    letterSpacing: -0.1,
  },
  privateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: AiSummaryColors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  privateText: {
    fontSize: 11,
    fontWeight: '700',
    color: AiSummaryColors.primaryDark,
  },
  textBox: {
    minHeight: 168,
    borderRadius: AiSummaryLayout.inputRadius,
    borderWidth: 1.2,
    borderColor: AiSummaryColors.border,
    backgroundColor: AiSummaryColors.inputBg,
    padding: 14,
  },
  textBoxFocused: {
    borderColor: AiSummaryColors.primary,
  },
  textBoxError: {
    borderColor: AiSummaryColors.errorBorder,
  },
  textInput: {
    flex: 1,
    minHeight: 140,
    fontSize: 13.5,
    lineHeight: 20,
    color: AiSummaryColors.textPrimary,
    padding: 0,
  },
  fileSection: {
    marginBottom: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  metaLeft: {
    fontSize: 11,
    color: AiSummaryColors.textMuted,
    fontWeight: '500',
  },
  metaRight: {
    fontSize: 11,
    color: AiSummaryColors.textSecondary,
    fontWeight: '700',
  },
  alertBanner: {
    marginBottom: 14,
  },
  ctaWrapper: {
    borderRadius: AiSummaryLayout.buttonRadius,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: AiSummaryColors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 6px 16px rgba(47, 174, 143, 0.25)',
      },
    }),
  },
  ctaPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
  ctaDisabled: {
    opacity: 0.75,
  },
  ctaButton: {
    height: 52,
    borderRadius: AiSummaryLayout.buttonRadius,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
});
