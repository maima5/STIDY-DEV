import * as DocumentPicker from 'expo-document-picker';
import { SelectedDocumentFile } from '@/types/ai-summary';

const SUPPORTED_MIME_TYPES = [
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

/**
 * Open system document picker for PDF, DOCX, DOC, or TXT files.
 * Returns null if the user cancels.
 */
export async function pickSummaryDocument(): Promise<SelectedDocumentFile | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type: SUPPORTED_MIME_TYPES,
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (res.canceled || !res.assets || res.assets.length === 0) {
    return null;
  }

  const asset = res.assets[0];
  return {
    name: asset.name,
    uri: asset.uri,
    size: asset.size,
    mimeType: asset.mimeType,
  };
}
