import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { AiSummaryColors } from '@/constants/ai-summary-theme';
import { useAiSummaryResult } from '@/hooks/use-ai-summary-result';
import {
  AiSummaryHeader,
  AiSummaryPageTitle,
  AiResultStatusBanner,
  AiResultStatsRow,
  AiResultContentCard,
  AiResultInsightCard,
  AiResultActions,
  AiSummaryHistoryModal,
} from '@/components/ai-summary';

export default function AiSummaryResultScreen() {
  const {
    summary,
    copied,
    isSaved,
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
  } = useAiSummaryResult();

  return (
    <LinearGradient
      colors={[AiSummaryColors.bgTopMint, AiSummaryColors.bgBottomWhite, '#FFFFFF']}
      locations={[0, 0.35, 1]}
      style={styles.gradientBg}
    >
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Top App Bar */}
        <AiSummaryHeader onHistoryPress={() => setIsHistoryVisible(true)} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Breadcrumb & Page Title */}
          <AiSummaryPageTitle
            eyebrow="HASIL ANALISIS"
            title="Hasil Ringkasan"
            breadcrumbs={[
              { label: 'Beranda', onPress: handleGoHome },
              { label: 'Ringkasan AI', onPress: handleBack },
              { label: 'Hasil' },
            ]}
            onBackPress={handleBack}
          />

          {/* Completion Banner */}
          <AiResultStatusBanner />

          {/* 3-Column Word & Compression Stats */}
          <AiResultStatsRow
            originalWordCount={summary.originalWordCount}
            compressionPercent={summary.compressionPercent}
            summaryWordCount={summary.summaryWordCount}
          />

          {/* Main Summary Card + Key Points + Tags */}
          <AiResultContentCard
            summary={summary}
            copied={copied}
            onCopyPress={handleCopySummary}
          />

          {/* Insight AI Card */}
          <AiResultInsightCard insight={summary.insight} />

          {/* Bottom Action Buttons */}
          <AiResultActions
            isSaved={isSaved}
            onSummarizeAnother={handleSummarizeAnother}
            onSaveSummary={handleSaveSummary}
            onDownloadPdf={handleDownloadPdf}
          />
        </ScrollView>

        <AiSummaryHistoryModal
          visible={isHistoryVisible}
          history={history}
          onClose={() => setIsHistoryVisible(false)}
          onSelectItem={handleOpenHistoryItem}
        />
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientBg: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
});
