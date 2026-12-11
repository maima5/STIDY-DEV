import { useCallback, useState, useMemo } from 'react';
import { Alert } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { getSummaryQuota, SummaryQuota } from '@/services/ai-summary';
import { useAiSummaryContext } from '@/context/ai-summary-context';
import { AiSummaryItem, SelectedDocumentFile, SummaryInputMode } from '@/types/ai-summary';
import { pickSummaryDocument } from '@/utils/file-picker';
import { countWords } from '@/utils/text-helpers';
import { validateSummaryFile, validateSummaryText } from '@/utils/validators';

export function useAiSummary() {
  const {
    history,
    isGenerating,
    setPendingPayload,
    setCurrentResult,
    deleteSummary,
  } = useAiSummaryContext();

  const [inputMode, setInputMode] = useState<SummaryInputMode>('text');
  const [textContent, setTextContent] = useState('');
  const [selectedFile, setSelectedFile] = useState<SelectedDocumentFile | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isHistoryVisible, setIsHistoryVisible] = useState(false);

  const wordCount = useMemo(() => countWords(textContent), [textContent]);

  // Kuota dimuat ulang setiap layar dibuka (setelah meringkas atau kembali dari halaman upgrade)
  const [quota, setQuota] = useState<SummaryQuota | null>(null);
  useFocusEffect(useCallback(() => {
    getSummaryQuota().then(setQuota).catch(() => setQuota(null));
  }, []));
  const quotaExhausted = !!quota && !quota.premium && quota.remaining === 0;
  const quotaNote = !quota
    ? undefined
    : quota.premium
      ? 'S-Tidy Plus aktif · ringkasan tanpa batas'
      : quotaExhausted
        ? 'Kuota gratis hari ini habis · reset pukul 00.00 WIB'
        : `Sisa ${quota.remaining} ringkasan gratis hari ini`;

  const promptUpgrade = () => {
    Alert.alert(
      'Kuota Harian Habis',
      'Ringkasan AI gratis hanya 1x per hari dan direset pukul 00.00 WIB. Upgrade ke S-Tidy Plus untuk meringkas lagi sekarang.',
      [
        { text: 'Nanti', style: 'cancel' },
        { text: 'Upgrade', onPress: () => router.push('/(app)/upgrade') },
      ]
    );
  };

  const handleModeChange = (mode: SummaryInputMode) => {
    setInputMode(mode);
    setValidationError(null);
  };

  const handleTextChange = (text: string) => {
    setTextContent(text);
    if (validationError) {
      setValidationError(validateSummaryText(text));
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.navigate('/(app)/(tabs)/home');
    }
  };

  const handleBackToDashboard = () => {
    router.navigate('/(app)/(tabs)/home');
  };

  const handleUpgradePress = () => {
    router.push('/(app)/upgrade');
  };

  const handlePickFile = async () => {
    try {
      const file = await pickSummaryDocument();
      if (!file) return;

      const fileErr = validateSummaryFile(file);
      if (fileErr) {
        setSelectedFile(null);
        setValidationError(fileErr);
        return;
      }

      setSelectedFile(file);
      setValidationError(null);
    } catch (error) {
      console.error('Document picker error:', error);
      setValidationError('Tidak dapat memilih dokumen dari perangkat.');
    }
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setValidationError(null);
  };

  const handleSummarize = () => {
    // kuota habis: langsung tawarkan upgrade tanpa melewati layar proses (backend tetap memeriksa ulang)
    if (quotaExhausted) {
      promptUpgrade();
      return;
    }
    const error =
      inputMode === 'text'
        ? validateSummaryText(textContent)
        : validateSummaryFile(selectedFile);

    if (error) {
      setValidationError(error);
      return;
    }

    setValidationError(null);
    setPendingPayload({
      mode: inputMode,
      text: textContent,
      file: selectedFile,
    });
    router.push('/(app)/(tabs)/ai-summary/processing');
  };

  const handleOpenHistoryItem = (item: AiSummaryItem) => {
    setIsHistoryVisible(false);
    setCurrentResult(item, true);
    router.push('/(app)/(tabs)/ai-summary/result');
  };

  return {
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
    isPremium: !!quota?.premium,
    handlePickFile,
    handleClearFile,
    handleSummarize,
    handleOpenHistoryItem,
    deleteSummary,
  };
}
