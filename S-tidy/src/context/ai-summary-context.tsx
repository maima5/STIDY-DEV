import React, { createContext, useContext, useState, useEffect } from 'react';
import { AiSummaryItem, GenerateSummaryPayload } from '@/types/ai-summary';
import { INITIAL_SUMMARY_HISTORY } from '@/constants/ai-summary-data';
import {
  fetchSummaryHistory,
  generateAiSummary as apiGenerateAiSummary,
} from '@/services/ai-summary';

interface AiSummaryContextType {
  history: AiSummaryItem[];
  isGenerating: boolean;
  pendingPayload: GenerateSummaryPayload | null;
  currentResult: AiSummaryItem | null;
  isCurrentSaved: boolean;
  setPendingPayload: (payload: GenerateSummaryPayload | null) => void;
  setCurrentResult: (item: AiSummaryItem | null, alreadySaved?: boolean) => void;
  generateSummary: (payload: GenerateSummaryPayload) => Promise<AiSummaryItem>;
  saveCurrentResult: () => void;
  deleteSummary: (id: string) => void;
}

const AiSummaryContext = createContext<AiSummaryContextType | undefined>(undefined);

export function AiSummaryProvider({ children }: { children: React.ReactNode }) {
  const [history, setHistory] = useState<AiSummaryItem[]>(INITIAL_SUMMARY_HISTORY);
  const [isGenerating, setIsGenerating] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<GenerateSummaryPayload | null>(null);
  const [currentResult, setCurrentResultState] = useState<AiSummaryItem | null>(null);
  const [isCurrentSaved, setIsCurrentSaved] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetchSummaryHistory()
      .then((items) => {
        if (mounted) setHistory(items);
      })
      .catch((err) => {
        console.error('Failed to fetch summary history:', err);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const setCurrentResult = (item: AiSummaryItem | null, alreadySaved = false) => {
    setCurrentResultState(item);
    setIsCurrentSaved(alreadySaved);
  };

  const generateSummary = async (payload: GenerateSummaryPayload) => {
    setIsGenerating(true);
    try {
      const result = await apiGenerateAiSummary(payload);
      setCurrentResultState(result);
      setIsCurrentSaved(false);
      return result;
    } finally {
      setIsGenerating(false);
    }
  };

  const saveCurrentResult = () => {
    if (!currentResult) return;
    setHistory((prev) => {
      if (prev.some((item) => item.id === currentResult.id)) {
        return prev;
      }
      return [currentResult, ...prev];
    });
    setIsCurrentSaved(true);
  };

  const deleteSummary = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <AiSummaryContext.Provider
      value={{
        history,
        isGenerating,
        pendingPayload,
        currentResult,
        isCurrentSaved,
        setPendingPayload,
        setCurrentResult,
        generateSummary,
        saveCurrentResult,
        deleteSummary,
      }}
    >
      {children}
    </AiSummaryContext.Provider>
  );
}

export function useAiSummaryContext() {
  const ctx = useContext(AiSummaryContext);
  if (!ctx) {
    throw new Error('useAiSummaryContext must be used within an AiSummaryProvider');
  }
  return ctx;
}
