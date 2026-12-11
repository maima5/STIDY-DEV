import React from 'react';
import {
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { AiSummaryColors, AiSummaryLayout } from '@/constants/ai-summary-theme';
import { useAiSummary } from '@/hooks/use-ai-summary';
import {
  AiSummaryHeader,
  AiSummaryPageTitle,
  AiPromoBanner,
  AiInputModeTabs,
  AiSourceMaterialCard,
  AiSummaryHistoryModal,
} from '@/components/ai-summary';

export default function AiSummaryScreen() {
  const {
    inputMode,
    handleModeChange,
    textContent,
    handleTextChange,
    wordCount,
    selectedFile,
    validationError,
    history,
    isGenerating,
    isHistoryVisible,
    setIsHistoryVisible,
    handleBack,
    handleBackToDashboard,
    handleUpgradePress,
    quotaNote,
    isPremium,
    handlePickFile,
    handleClearFile,
    handleSummarize,
    handleOpenHistoryItem,
    deleteSummary,
  } = useAiSummary();

  return (
    <LinearGradient
      colors={[AiSummaryColors.bgTopMint, AiSummaryColors.bgBottomWhite, '#FFFFFF']}
      locations={[0, 0.35, 1]}
      style={styles.gradientBg}
    >
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Top App Bar: S-Tidy Logo & Riwayat Button */}
        <AiSummaryHeader onHistoryPress={() => setIsHistoryVisible(true)} />

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardView}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Title Section + Breadcrumb */}
            <AiSummaryPageTitle
              eyebrow="ASISTEN BELAJAR"
              title="Tambah Ringkasan"
              subtitle="Ubah materi panjang menjadi poin penting dalam hitungan detik."
              onBackPress={handleBack}
              onBreadcrumbHomePress={handleBackToDashboard}
            />

            {/* Promo Banner */}
            <AiPromoBanner onUpgradePress={handleUpgradePress} note={quotaNote} isPremium={isPremium} />

            {/* Segmented Control: Teks / Unggah File */}
            <AiInputModeTabs mode={inputMode} onChangeMode={handleModeChange} />

            {/* Source Material Input Card */}
            <AiSourceMaterialCard
              mode={inputMode}
              textContent={textContent}
              wordCount={wordCount}
              selectedFile={selectedFile}
              validationError={validationError}
              isGenerating={isGenerating}
              onChangeText={handleTextChange}
              onPickFile={handlePickFile}
              onClearFile={handleClearFile}
              onSummarize={handleSummarize}
            />

            {/* Secondary Action: Kembali ke Dashboard */}
            <Pressable
              onPress={handleBackToDashboard}
              style={({ pressed }) => [
                styles.dashboardBtn,
                pressed && styles.dashboardBtnPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Kembali ke Dashboard"
            >
              <Text style={styles.dashboardBtnText}>Kembali ke Dashboard</Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>

        {/* History Modal */}
        <AiSummaryHistoryModal
          visible={isHistoryVisible}
          history={history}
          onClose={() => setIsHistoryVisible(false)}
          onSelectItem={handleOpenHistoryItem}
          onDeleteItem={deleteSummary}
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
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  dashboardBtn: {
    height: 50,
    borderRadius: AiSummaryLayout.buttonRadius,
    backgroundColor: AiSummaryColors.cardBg,
    borderWidth: 1,
    borderColor: AiSummaryColors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 8,
      },
      android: {
        elevation: 1,
      },
      web: {
        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)',
      },
    }),
  },
  dashboardBtnPressed: {
    backgroundColor: '#F1F5F9',
  },
  dashboardBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: AiSummaryColors.textSecondary,
  },
});
