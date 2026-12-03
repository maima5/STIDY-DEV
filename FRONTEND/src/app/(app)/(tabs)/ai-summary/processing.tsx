import React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { AiSummaryColors } from '@/constants/ai-summary-theme';
import { AI_PROCESSING_COPY } from '@/constants/ai-summary-data';
import { useAiSummaryProcessing } from '@/hooks/use-ai-summary-processing';
import {
  AiSummaryHeader,
  AiSummaryPageTitle,
  AiProcessingHero,
  AiProcessingStepCard,
  AiSummaryHistoryModal,
} from '@/components/ai-summary';

export default function AiSummaryProcessingScreen() {
  const {
    steps,
    getStepStatus,
    history,
    isHistoryVisible,
    setIsHistoryVisible,
    handleCancelProcess,
    handleOpenHistoryItem,
  } = useAiSummaryProcessing();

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
            eyebrow="ASISTEN BELAJAR"
            title="Tambah Ringkasan"
            breadcrumbs={[
              { label: 'Beranda', onPress: () => router.navigate('/(app)/(tabs)/home') },
              { label: 'Ringkasan AI', onPress: handleCancelProcess },
              { label: 'Memproses' },
            ]}
            onBackPress={handleCancelProcess}
          />

          {/* Pulsing AI Hero */}
          <AiProcessingHero />

          {/* Step-by-Step Progress List */}
          <View style={styles.stepsList}>
            {steps.map((step, index) => (
              <AiProcessingStepCard
                key={step.id}
                step={step}
                status={getStepStatus(index)}
              />
            ))}
          </View>

          {/* Cancel Button */}
          <View style={styles.cancelWrap}>
            <Pressable
              onPress={handleCancelProcess}
              style={({ pressed }) => [
                styles.cancelBtn,
                pressed && styles.cancelBtnPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={AI_PROCESSING_COPY.cancelLabel}
            >
              <Text style={styles.cancelText}>{AI_PROCESSING_COPY.cancelLabel}</Text>
            </Pressable>
          </View>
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
  stepsList: {
    gap: 12,
  },
  cancelWrap: {
    alignItems: 'center',
    marginTop: 26,
  },
  cancelBtn: {
    backgroundColor: AiSummaryColors.cardBg,
    borderWidth: 1,
    borderColor: AiSummaryColors.border,
    borderRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 11,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: {
        elevation: 1,
      },
      web: {
        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
      },
    }),
  },
  cancelBtnPressed: {
    backgroundColor: '#F1F5F9',
  },
  cancelText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#475569',
  },
});
