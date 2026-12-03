import { AiSummaryItem, AiSummaryKeyPoint, GenerateSummaryPayload } from '@/types/ai-summary';
import { INITIAL_SUMMARY_HISTORY } from '@/constants/ai-summary-data';
import {
  calculateCompressionPercent,
  countWords,
  extractKeywordTags,
  extractSummaryTitle,
} from '@/utils/text-helpers';

/**
 * Fetch saved AI summary history from backend.
 */
export async function fetchSummaryHistory(): Promise<AiSummaryItem[]> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  return [...INITIAL_SUMMARY_HISTORY];
}

function buildKeyPoint(sentence: string, index: number): AiSummaryKeyPoint {
  const cleaned = sentence.trim().replace(/\.$/, '');
  const words = cleaned.split(/\s+/);
  if (words.length >= 4) {
    const keyword = words.slice(0, 2).join(' ');
    const description = words.slice(2).join(' ') + '.';
    return { keyword, description };
  }
  return {
    keyword: `Poin ${index + 1}`,
    description: `${cleaned}.`,
  };
}

/**
 * Generate an AI summary from text input or an uploaded document file.
 * Prepared for backend AI endpoint integration.
 */
export async function generateAiSummary(
  payload: GenerateSummaryPayload
): Promise<AiSummaryItem> {
  await new Promise((resolve) => setTimeout(resolve, 1600));

  if (payload.mode === 'file' && payload.file) {
    const title = extractSummaryTitle(undefined, payload.file.name);
    const summaryParagraph = `Dokumen "${payload.file.name}" membahas konsep inti dan definisi utama secara terstruktur. Materi ini menekankan keterkaitan antara teori dasar dan penerapannya dalam studi kasus.`;
    const keyPoints: AiSummaryKeyPoint[] = [
      {
        keyword: 'Konsep Inti',
        description: `merangkum gagasan pokok dari dokumen ${payload.file.name}.`,
      },
      {
        keyword: 'Struktur Materi',
        description: 'menyusun poin definisi dan hubungan antar konsep secara ringkas.',
      },
      {
        keyword: 'Penerapan',
        description: 'menyoroti bagian contoh dan kesimpulan untuk bahan latihan.',
      },
    ];
    const summaryPoints = keyPoints.map((kp) => `${kp.keyword} ${kp.description}`);
    const originalWordCount = 450;
    const summaryWordCount = countWords(summaryParagraph + ' ' + summaryPoints.join(' '));

    return {
      id: `sum_${Date.now()}`,
      title,
      sourceType: 'file',
      sourceLabel: payload.file.name,
      summaryParagraph,
      keyPoints,
      summaryPoints,
      tags: extractKeywordTags(title, ['Dokumen', 'Materi Belajar', 'Ringkasan']),
      insight: `Fokuskan ulang bacaan pada bagian konsep inti dan contoh penerapan di "${payload.file.name}" untuk persiapan evaluasi.`,
      originalWordCount,
      summaryWordCount,
      compressionPercent: calculateCompressionPercent(originalWordCount, summaryWordCount),
      createdAt: 'Baru saja',
    };
  }

  const rawText = (payload.text || '').trim();
  const originalWordCount = countWords(rawText);
  const sentences = rawText
    .split(/[.!?\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const summaryParagraph =
    sentences.length >= 2
      ? `${sentences.slice(0, 2).join('. ')}.`
      : rawText.length > 0
      ? rawText
      : 'Ringkasan materi berhasil disusun oleh S-Tidy AI.';

  const keyPoints: AiSummaryKeyPoint[] =
    sentences.length >= 2
      ? sentences.slice(0, 3).map((s, idx) => buildKeyPoint(s, idx))
      : [
          {
            keyword: 'Gagasan Utama',
            description: `${rawText.replace(/\.$/, '')}.`,
          },
          {
            keyword: 'Ringkas & Padat',
            description: 'poin kunci materi disusun agar mudah diulang kembali.',
          },
        ];

  const summaryPoints = keyPoints.map((kp) =>
    kp.keyword ? `${kp.keyword} ${kp.description}` : kp.description
  );
  const summaryWordCount = countWords(summaryParagraph);
  const tags = extractKeywordTags(rawText, ['Materi', 'Poin Penting', 'Ringkasan']);

  return {
    id: `sum_${Date.now()}`,
    title: extractSummaryTitle(rawText),
    sourceType: 'text',
    sourceLabel: 'Teks Materi',
    summaryParagraph,
    keyPoints,
    summaryPoints,
    tags,
    insight:
      tags.length >= 2
        ? `Fokuskan belajar pada hubungan antara ${tags[0]} dan ${tags[1]} karena keduanya menjadi inti pemahaman materi ini.`
        : 'Ulangi poin-poin penting di atas dalam sesi belajar singkat untuk memperkuat daya ingat.',
    originalWordCount,
    summaryWordCount,
    compressionPercent: calculateCompressionPercent(originalWordCount, summaryWordCount),
    createdAt: 'Baru saja',
  };
}
