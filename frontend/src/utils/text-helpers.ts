/**
 * Count words in a given string, ignoring extra whitespace.
 */
export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Format file size in bytes into human-readable KB/MB string.
 */
export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Ukuran tidak diketahui';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Extract a concise title from raw text or file name.
 */
export function extractSummaryTitle(text?: string, fileName?: string): string {
  if (fileName) {
    return fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
  }
  if (!text || !text.trim()) return 'Ringkasan Materi Baru';
  const firstSentence = text.trim().split(/[.!?\n]/)[0].trim();
  const words = firstSentence.split(/\s+/).slice(0, 6).join(' ');
  return words.length > 0 ? words : 'Ringkasan Materi Baru';
}

/**
 * Extract uppercase file extension (e.g., "PDF", "DOCX", "TXT").
 */
export function getFileExtensionLabel(fileName: string): string {
  const ext = fileName.split('.').pop()?.trim().toUpperCase();
  return ext || 'FILE';
}

/**
 * Calculate percentage reduction between original and summary word counts.
 */
export function calculateCompressionPercent(
  originalWords: number,
  summaryWords: number
): number {
  if (originalWords <= 0) return 0;
  const pct = Math.round(((originalWords - summaryWords) / originalWords) * 100);
  return Math.max(10, Math.min(95, pct));
}

/**
 * Extract up to 3 concise keyword tags from text.
 */
export function extractKeywordTags(text: string, fallback: string[] = []): string[] {
  const stopWords = new Set([
    'yang', 'dan', 'atau', 'untuk', 'dari', 'pada', 'dalam', 'adalah', 'dengan',
    'oleh', 'sebagai', 'akan', 'juga', 'dapat', 'itu', 'ini', 'ke', 'di', 'sebuah',
    'setiap', 'secara', 'karena', 'agar', 'lebih', 'tidak', 'sudah', 'memiliki',
  ]);
  const words = text
    .replace(/[^a-zA-Z\u00C0-\u024F\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !stopWords.has(w.toLowerCase()));

  const unique: string[] = [];
  for (const w of words) {
    const capitalized = w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    if (!unique.includes(capitalized)) {
      unique.push(capitalized);
    }
    if (unique.length >= 3) break;
  }

  return unique.length > 0 ? unique : fallback;
}
