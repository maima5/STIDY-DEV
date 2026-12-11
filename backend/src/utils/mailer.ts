import { env, isTest } from '../config/env';

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

// TODO: ganti `send` dengan provider email (Resend / Nodemailer / dll).
// Untuk sekarang email hanya dicetak ke console server.
// Test mengganti `mailer.send` dengan vi.spyOn untuk membaca isi email (mis. token reset).
export const mailer = {
  async send(mail: Mail) {
    if (!isTest) console.log(`[mailer] ke ${mail.to} | ${mail.subject}\n${mail.text}`);
  },
};

export async function sendVerificationEmail(to: string, token: string) {
  const link = `${env.CLIENT_URL}/verify-email?token=${token}`;
  await mailer.send({ to, subject: 'Verifikasi email S-Tidy', text: `Buka tautan berikut untuk verifikasi: ${link}` });
}

export async function sendPasswordResetEmail(to: string, token: string) {
  const link = `${env.CLIENT_URL}/reset-password?token=${token}`;
  await mailer.send({
    to,
    subject: 'Atur ulang kata sandi S-Tidy',
    text: `Buka tautan berikut untuk membuat kata sandi baru (berlaku 15 menit): ${link}\n`
      + 'Abaikan email ini jika kamu tidak meminta pengaturan ulang kata sandi.',
  });
}

export async function sendEmailChangeEmail(to: string, token: string) {
  const link = `${env.API_URL}/api/auth/email-change/confirm?token=${token}`;
  await mailer.send({
    to,
    subject: 'Konfirmasi perubahan email S-Tidy',
    text: `Buka tautan berikut untuk memakai email ini di akun S-Tidy (berlaku 24 jam): ${link}`,
  });
}
