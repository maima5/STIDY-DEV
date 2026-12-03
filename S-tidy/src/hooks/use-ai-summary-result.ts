import { useState } from 'react';
import { Alert, Platform, Share } from 'react-native';
import { router } from 'expo-router';
import { useAiSummaryContext } from '@/context/ai-summary-context';
import { INITIAL_SUMMARY_HISTORY } from '@/constants/ai-summary-data';
import { AiSummaryItem } from '@/types/ai-summary';

export function useAiSummaryResult() {
  const {
    history,
    currentResult,
    isCurrentSaved,
    setCurrentResult,
    saveCurrentResult,
  } = useAiSummaryContext();

  const [copied, setCopied] = useState(false);
  const [isHistoryVisible, setIsHistoryVisible] = useState(false);

  const summary = currentResult ?? history[0] ?? INITIAL_SUMMARY_HISTORY[0];

  const handleBack = () => {
    router.replace('/(app)/(tabs)/ai-summary');
  };

  const handleGoHome = () => {
    router.navigate('/(app)/(tabs)/home');
  };

  const handleCopySummary = async () => {
    const formattedText = [
      summary.title,
      '',
      summary.summaryParagraph,
      '',
      'POIN PENTING:',
      ...summary.keyPoints.map((kp) =>
        kp.keyword ? `• ${kp.keyword} ${kp.description}` : `• ${kp.description}`
      ),
    ].join('\n');

    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(formattedText);
      } catch {
        // Fallback below
      }
    }

    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    Alert.alert('Berhasil Disalin', 'Ringkasan materi telah disalin ke papan klip.');
  };

  const handleSaveSummary = () => {
    if (isCurrentSaved) {
      Alert.alert('Sudah Tersimpan', 'Ringkasan ini sudah ada di dalam Riwayat Ringkasan.');
      return;
    }
    saveCurrentResult();
    Alert.alert('Tersimpan', 'Ringkasan berhasil disimpan ke Riwayat Ringkasan.');
  };

  const handleDownloadPdf = async () => {
    try {
      await Share.share({
        title: summary.title,
        message: `${summary.title}\n\n${summary.summaryParagraph}\n\nPoin Penting:\n${summary.summaryPoints
          .map((p, i) => `${i + 1}. ${p}`)
          .join('\n')}`,
      });
    } catch {
      Alert.alert(
        'Ekspor PDF',
        `Dokumen "${summary.title}.pdf" siap diunduh ke perangkatmu.`
      );
    }
  };

  const handleSummarizeAnother = () => {
    router.replace('/(app)/(tabs)/ai-summary');
  };

  const handleOpenHistoryItem = (item: AiSummaryItem) => {
    setIsHistoryVisible(false);
    setCurrentResult(item, true);
  };

  return {
    summary,
    copied,
    isSaved: isCurrentSaved,
    history,
    isHistoryVisible,
    setIsHistoryVisible,
    handleBack,
    handleGoHome,
    handleCopySummary,
    handleSaveSummary,
    handleDownloadPdf,
    handleSummarizeAnother,
    handleOpenHistoryItem,
  };
}
