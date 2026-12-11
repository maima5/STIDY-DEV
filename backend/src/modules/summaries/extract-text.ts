// Ambil teks dari dokumen yang diunggah untuk diringkas (PDF, DOCX, TXT).
import path from 'path';
import { AppError } from '../../utils/errors';

export const SUMMARY_FILE_MAX_BYTES = 10 * 1024 * 1024;

const unreadable = () => new AppError(422, 'UNREADABLE_FILE', 'Dokumen tidak dapat dibaca. Pastikan file tidak rusak atau terkunci kata sandi.');

/** multer membaca nama file multipart sebagai latin1; kembalikan ke UTF-8 bila perlu. */
export function fixFileName(name: string) {
  if (!/[\u0080-ÿ]/.test(name)) return name;
  const utf8 = Buffer.from(name, 'latin1').toString('utf8');
  return utf8.includes('�') ? name : utf8;
}

export async function extractText(file: { originalname: string; buffer: Buffer }): Promise<string> {
  const ext = path.extname(file.originalname).slice(1).toLowerCase();
  switch (ext) {
    case 'txt':
      return file.buffer.toString('utf8').replace(/^﻿/, '');
    case 'docx': {
      const mammoth = await import('mammoth');
      try {
        return (await mammoth.extractRawText({ buffer: file.buffer })).value;
      } catch {
        throw unreadable();
      }
    }
    case 'pdf': {
      const { extractText: pdfText, getDocumentProxy } = await import('unpdf');
      try {
        const pdf = await getDocumentProxy(new Uint8Array(file.buffer));
        return (await pdfText(pdf, { mergePages: true })).text;
      } catch {
        throw unreadable();
      }
    }
    case 'doc':
      throw new AppError(415, 'UNSUPPORTED_FILE', 'File .doc (Word 97-2003) belum didukung. Simpan ulang sebagai DOCX atau PDF.');
    default:
      throw new AppError(415, 'UNSUPPORTED_FILE', 'Format file tidak didukung. Gunakan PDF, TXT, atau DOCX.');
  }
}
