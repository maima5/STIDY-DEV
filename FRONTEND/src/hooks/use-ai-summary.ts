import { useState, useMemo } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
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
    Alert.alert(
      'S-Tidy Plus AI',
      'Tingkatkan ke S-Tidy Plus untuk ringkasan dokumen panjang tanpa batas, kuis otomatis, dan ekspor catatan ke PDF.',
      [{ text: 'Mengerti', style: 'default' }]
    );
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
    handlePickFile,
    handleClearFile,
    handleSummarize,
    handleOpenHistoryItem,
    deleteSummary,
  };
}
