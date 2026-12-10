import {
  ALLOWED_SUMMARY_EXTENSIONS,
  AI_SUMMARY_ERRORS,
  MAX_SUMMARY_FILE_SIZE_BYTES,
} from '@/constants/ai-summary-data';
import { SelectedDocumentFile } from '@/types/ai-summary';

/**
 * Validasi masukan form menggunakan Regular Expression (RegExp).
 *
 * Sintaks: /pola/flags
 *  ^ $       awal / akhir string (seluruh teks harus cocok)
 *  [a-z]     kelas karakter;  \d = digit;  \s = spasi;  \p{L} = huruf Unicode (flag u)
 *  + * ? {n,m}  quantifier (jumlah pengulangan)
 *  (?=...)   lookahead: "harus ada ...", tanpa memakan karakter
 *  RegExp.test(str) -> true / false
 */

// Email: local-part @ domain . TLD (min. 2 huruf). Contoh: student@university.ac.id
export const EMAIL_REGEX =
  /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

// Nama: diawali huruf, boleh huruf (termasuk aksara Unicode), spasi, ' . -, panjang 2-100.
export const NAME_REGEX = /^\p{L}[\p{L}\s'.-]{1,99}$/u;

// Password: 8-72 karakter, tanpa spasi, memuat huruf kecil, huruf besar, dan angka.
// Setiap (?=...) adalah satu syarat yang harus terpenuhi.
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)\S{8,72}$/;

export const isValidEmail = (v: string) => EMAIL_REGEX.test(v.trim());
export const isValidName = (v: string) => NAME_REGEX.test(v.trim());
export const isValidPassword = (v: string) => PASSWORD_REGEX.test(v);

/** Pesan error spesifik untuk password (mengembalikan undefined jika valid). */
export const passwordError = (v: string): string | undefined => {
  if (!v) return 'Kata sandi wajib diisi.';
  if (/\s/.test(v)) return 'Kata sandi tidak boleh mengandung spasi.';
  if (v.length < 8) return 'Gunakan minimal 8 karakter.';
  if (v.length > 72) return 'Maksimal 72 karakter.';
  if (!/[a-z]/.test(v)) return 'Tambahkan minimal satu huruf kecil.';
  if (!/[A-Z]/.test(v)) return 'Tambahkan minimal satu huruf besar.';
  if (!/\d/.test(v)) return 'Tambahkan minimal satu angka.';
  return undefined;
};

// ── Validasi form profil / keamanan akun / ringkasan AI ──

/**
 * Validates full name input.
 * Returns error string if invalid, or null if valid.
 */
export function validateFullName(name: string): string | null {
  if (!name || name.trim().length === 0) {
    return 'Full Name tidak boleh kosong.';
  }
  if (name.trim().length < 2) {
    return 'Nama minimal 2 karakter.';
  }
  return null;
}

/**
 * Validates email input.
 */
export function validateEmail(email: string): string | null {
  if (!email || email.trim().length === 0) {
    return 'Alamat email tidak boleh kosong.';
  }
  if (!isValidEmail(email)) {
    return 'Format alamat email tidak valid.';
  }
  return null;
}

/**
 * Validates new password.
 * Returns exact error message from design: "Kata sandi baru harus terdiri dari minimal 8 karakter."
 */
export function validateNewPassword(password: string): string | null {
  if (!password || password.length === 0) {
    return 'Kata sandi baru harus terdiri dari minimal 8 karakter.';
  }
  if (password.length < 8) {
    return 'Kata sandi baru harus terdiri dari minimal 8 karakter.';
  }
  return null;
}

/**
 * Validates confirmation password against new password.
 */
export function validateConfirmPassword(
  newPassword: string,
  confirmPassword: string
): string | null {
  if (!confirmPassword || confirmPassword.length === 0) {
    return 'Konfirmasi kata sandi tidak boleh kosong.';
  }
  if (newPassword !== confirmPassword) {
    return 'Konfirmasi kata sandi tidak cocok dengan kata sandi baru.';
  }
  return null;
}

/**
 * Validates current password input.
 */
export function validateCurrentPassword(currentPassword: string): string | null {
  if (!currentPassword || currentPassword.length === 0) {
    return 'Kata sandi saat ini harus diisi.';
  }
  return null;
}

/**
 * Validates AI Summary text input.
 * Returns Indonesian alert string when empty or non-alphanumeric, or null if valid.
 */
export function validateSummaryText(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return AI_SUMMARY_ERRORS.emptyText;
  }
  if (!/[a-zA-Z0-9\u00C0-\u024F]/.test(trimmed)) {
    return AI_SUMMARY_ERRORS.invalidText;
  }
  return null;
}

/**
 * Validates AI Summary uploaded file.
 */
export function validateSummaryFile(file: SelectedDocumentFile | null): string | null {
  if (!file) {
    return AI_SUMMARY_ERRORS.emptyFile;
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_SUMMARY_EXTENSIONS.includes(ext)) {
    return AI_SUMMARY_ERRORS.invalidFileFormat;
  }
  if (file.size && file.size > MAX_SUMMARY_FILE_SIZE_BYTES) {
    return AI_SUMMARY_ERRORS.fileTooLarge;
  }
  return null;
}
