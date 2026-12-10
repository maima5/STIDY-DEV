export type SummaryInputMode = 'text' | 'file';

export interface SelectedDocumentFile {
  name: string;
  uri: string;
  size?: number;
  mimeType?: string;
}

export interface AiSummaryKeyPoint {
  keyword?: string;
  description: string;
}

export interface AiSummaryItem {
  id: string;
  title: string;
  sourceType: SummaryInputMode;
  sourceLabel: string;
  summaryParagraph: string;
  keyPoints: AiSummaryKeyPoint[];
  summaryPoints: string[];
  tags: string[];
  insight: string;
  originalWordCount: number;
  summaryWordCount: number;
  compressionPercent: number;
  createdAt: string;
}

export interface GenerateSummaryPayload {
  mode: SummaryInputMode;
  text?: string;
  file?: SelectedDocumentFile | null;
}

export type SmallAlertVariant = 'error' | 'warning' | 'info';

export type ProcessingStepStatus = 'completed' | 'active' | 'pending';

export interface ProcessingStepConfig {
  id: string;
  title: string;
  subtitle: string;
}
