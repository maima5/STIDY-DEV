import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { ApiError } from '@/services/api';
import { AI_SUMMARY_ERRORS } from '@/constants/ai-summary-data';
import { useAiSummaryContext } from '@/context/ai-summary-context';
import { AI_PROCESSING_STEPS } from '@/constants/ai-summary-data';
import { AiSummaryItem, ProcessingStepStatus } from '@/types/ai-summary';

export function useAiSummaryProcessing() {
  const {
    history,
    pendingPayload,
    setPendingPayload,
    generateSummary,
    setCurrentResult,
  } = useAiSummaryContext();

  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isHistoryVisible, setIsHistoryVisible] = useState(false);
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;

    const payload = pendingPayload ?? {
      mode: 'text',
      text: 'Materi belajar S-Tidy.',
    };

    const stepTimer1 = setTimeout(() => {
      if (!cancelledRef.current) setActiveStepIndex(1);
    }, 450);

    const stepTimer2 = setTimeout(() => {
      if (!cancelledRef.current) setActiveStepIndex(2);
    }, 1050);

    let active = true;
    async function runProcess() {
      try {
        const minDelay = new Promise((resolve) => setTimeout(resolve, 2300));
        await Promise.all([generateSummary(payload), minDelay]);

        if (!cancelledRef.current && active) {
          setActiveStepIndex(3);
          await new Promise((resolve) => setTimeout(resolve, 260));
        }

        if (!cancelledRef.current && active) {
          setPendingPayload(null);
          router.replace('/(app)/(tabs)/ai-summary/result');
        }
      } catch (err) {
        if (!cancelledRef.current && active) {
          router.replace('/(app)/(tabs)/ai-summary');
          if (err instanceof ApiError && err.code === 'AI_QUOTA_EXCEEDED') {
            Alert.alert('Kuota Harian Habis', err.message, [
              { text: 'Nanti', style: 'cancel' },
              { text: 'Upgrade', onPress: () => router.push('/(app)/upgrade') },
            ]);
          } else {
            Alert.alert('Ringkasan Gagal', err instanceof ApiError ? err.message : AI_SUMMARY_ERRORS.genericFailure);
          }
        }
      }
    }

    runProcess();

    return () => {
      active = false;
      cancelledRef.current = true;
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
    };
  }, []);

  const getStepStatus = (index: number): ProcessingStepStatus => {
    if (index < activeStepIndex) return 'completed';
    if (index === activeStepIndex) return 'active';
    return 'pending';
  };

  const handleCancelProcess = () => {
    cancelledRef.current = true;
    setPendingPayload(null);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(app)/(tabs)/ai-summary');
    }
  };

  const handleOpenHistoryItem = (item: AiSummaryItem) => {
    cancelledRef.current = true;
    setIsHistoryVisible(false);
    setCurrentResult(item, true);
    router.replace('/(app)/(tabs)/ai-summary/result');
  };

  return {
    steps: AI_PROCESSING_STEPS,
    getStepStatus,
    history,
    isHistoryVisible,
    setIsHistoryVisible,
    handleCancelProcess,
    handleOpenHistoryItem,
  };
}
