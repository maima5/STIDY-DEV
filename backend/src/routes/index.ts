import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes';
import scheduleRoutes, { attachmentFileRouter } from '../modules/schedules/schedules.routes';
import profileRoutes from '../modules/profile/profile.routes';
import sessionRoutes from '../modules/sessions/sessions.routes';
import examRoutes from '../modules/exams/exams.routes';
import summaryRoutes from '../modules/summaries/summaries.routes';
import helpRoutes from '../modules/help/help.routes';
import adminRoutes from '../modules/admin/admin.routes';
import paymentRoutes from '../modules/payments/payments.routes';
import { ok } from '../utils/response';
import { query } from '../db';

const api = Router();

api.get('/health', async (_req, res) => {
  await query('select 1');
  ok(res, { status: 'up' });
});

api.use('/auth', authRoutes);            // login, register, profil akun, ganti/lupa kata sandi, ganti email
api.use('/files', attachmentFileRouter);    // unduh lampiran materi (URL bertanda tangan)
api.use('/schedules', scheduleRoutes);   // CRUD jadwal belajar (mata kuliah, materi, lampiran)
api.use('/profile', profileRoutes);      // profil + statistik, foto profil, pengaturan
api.use('/sessions', sessionRoutes);     // sesi fokus / belajar (pomodoro)
api.use('/exams', examRoutes);           // hitung mundur ujian
api.use('/summaries', summaryRoutes);    // ringkasan AI (Gemini / peringkas bawaan) + riwayat
api.use('/help', helpRoutes);            // FAQ, kontak dukungan, laporan kendala
api.use('/admin', adminRoutes);          // panel admin (role admin)
api.use('/payments', paymentRoutes);     // S-Tidy Plus via Midtrans (checkout, status, webhook)

export default api;
