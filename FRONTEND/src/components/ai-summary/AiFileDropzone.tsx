import React from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AiSummaryColors } from '@/constants/ai-summary-theme';
import { AI_FILE_UPLOAD_COPY } from '@/constants/ai-summary-data';
import { SelectedDocumentFile } from '@/types/ai-summary';
import { formatFileSize, getFileExtensionLabel } from '@/utils/text-helpers';

interface AiFileDropzoneProps {
  selectedFile: SelectedDocumentFile | null;
  hasError?: boolean;
  onPickFile: () => void;
  onClearFile: () => void;
}

export default function AiFileDropzone({
  selectedFile,
  hasError = false,
  onPickFile,
  onClearFile,
}: AiFileDropzoneProps) {
  if (selectedFile) {
    const extLabel = getFileExtensionLabel(selectedFile.name);

    return (
      <View style={[styles.selectedContainer, hasError && styles.containerError]}>
        <View style={styles.selectedTopRow}>
          <View style={styles.fileIconBadge}>
            <Feather name="file-text" size={22} color={AiSummaryColors.primaryDeep} />
          </View>

          <View style={styles.fileInfoCol}>
            <View style={styles.extRow}>
              <View style={styles.extPill}>
                <Text style={styles.extPillText}>{extLabel}</Text>
              </View>
              <Text style={styles.fileSize}>{formatFileSize(selectedFile.size)}</Text>
            </View>
            <Text style={styles.fileName} numberOfLines={2}>
              {selectedFile.name}
            </Text>
          </View>

          <Pressable
            onPress={onClearFile}
            style={({ pressed }) => [styles.removeBtn, pressed && styles.removeBtnPressed]}
            hitSlop={8}
            accessibilityLabel="Hapus file"
            accessibilityRole="button"
          >
            <Feather name="x" size={16} color={AiSummaryColors.danger} />
          </Pressable>
        </View>

        <View style={styles.selectedFooter}>
          <View style={styles.readyStatus}>
            <Feather name="check-circle" size={13} color={AiSummaryColors.primaryDark} />
            <Text style={styles.readyText}>Siap untuk diringkas</Text>
          </View>

          <Pressable
            onPress={onPickFile}
            style={({ pressed }) => [styles.changeBtn, pressed && styles.changeBtnPressed]}
            accessibilityRole="button"
            accessibilityLabel="Ganti File"
          >
            <Text style={styles.changeBtnText}>{AI_FILE_UPLOAD_COPY.changeBtnLabel}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPickFile}
      style={({ pressed }) => [
        styles.dropzone,
        pressed && styles.dropzonePressed,
        hasError && styles.containerError,
      ]}
      accessibilityRole="button"
      accessibilityLabel="Pilih dokumen materi"
    >
      <View style={styles.uploadIconBox}>
        <Feather name="upload" size={22} color={AiSummaryColors.primaryDeep} />
      </View>

      <Text style={styles.dropTitle}>{AI_FILE_UPLOAD_COPY.dropTitle}</Text>
      <Text style={styles.dropSubtitle}>{AI_FILE_UPLOAD_COPY.dropSubtitle}</Text>

      <Pressable
        onPress={onPickFile}
        style={({ pressed }) => [styles.pickBtn, pressed && styles.pickBtnPressed]}
        accessibilityRole="button"
        accessibilityLabel="Pilih File"
      >
        <Text style={styles.pickBtnText}>{AI_FILE_UPLOAD_COPY.pickBtnLabel}</Text>
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dropzone: {
    borderRadius: 18,
    borderWidth: 1.3,
    borderStyle: 'dashed',
    borderColor: AiSummaryColors.dashedBorder,
    backgroundColor: '#FAFCFB',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
  },
  dropzonePressed: {
    backgroundColor: AiSummaryColors.primarySoft,
  },
  containerError: {
    borderColor: AiSummaryColors.errorBorder,
    backgroundColor: '#FFF9F9',
  },
  uploadIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: AiSummaryColors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  dropTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: AiSummaryColors.textPrimary,
    textAlign: 'center',
  },
  dropSubtitle: {
    fontSize: 11.5,
    color: AiSummaryColors.textMuted,
    marginTop: 5,
    marginBottom: 18,
    textAlign: 'center',
  },
  pickBtn: {
    backgroundColor: AiSummaryColors.uploadBtnBg,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickBtnPressed: {
    opacity: 0.88,
  },
  pickBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  selectedContainer: {
    borderRadius: 18,
    borderWidth: 1.3,
    borderStyle: 'dashed',
    borderColor: AiSummaryColors.primary,
    backgroundColor: AiSummaryColors.fileDropBg,
    padding: 16,
  },
  selectedTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  fileIconBadge: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: AiSummaryColors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  fileInfoCol: {
    flex: 1,
    paddingRight: 8,
  },
  extRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  extPill: {
    backgroundColor: AiSummaryColors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  extPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: AiSummaryColors.primaryDeep,
  },
  fileSize: {
    fontSize: 11,
    color: AiSummaryColors.textSecondary,
    fontWeight: '500',
  },
  fileName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: AiSummaryColors.textPrimary,
    lineHeight: 19,
  },
  removeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: AiSummaryColors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtnPressed: {
    opacity: 0.75,
  },
  selectedFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(199, 236, 225, 0.7)',
  },
  readyStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  readyText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: AiSummaryColors.primaryDark,
  },
  changeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: AiSummaryColors.primarySoft,
    borderWidth: 1,
    borderColor: AiSummaryColors.primarySoftBorder,
  },
  changeBtnPressed: {
    opacity: 0.8,
  },
  changeBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: AiSummaryColors.primaryDeep,
  },
});
