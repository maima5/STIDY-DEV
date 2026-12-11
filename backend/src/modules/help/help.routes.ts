// Pusat Bantuan: FAQ & info kontak (publik), laporan kendala teknis (wajib login).
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env';
import { query, withTx } from '../../db';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { created, ok } from '../../utils/response';
import { notifyAdmins } from '../admin/notifications';

const router = Router();

const reportSchema = z.object({
  category: z.string().trim().min(1, 'Kategori wajib diisi').max(50),
  description: z.string().trim().min(5, 'Deskripsi minimal 5 karakter').max(2000, 'Deskripsi maksimal 2000 karakter'),
});

/** GET /faqs?q= : FAQ yang dipublikasikan, urut sesuai posisi. `number` = "01", "02", ... */
router.get('/faqs', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  const r = await query(
    `select id, lpad(row_number() over (order by position, created_at)::text, 2, '0') as number, question, answer
     from faqs where is_published
     order by position, created_at`);
  // nomor dihitung dari seluruh FAQ, lalu disaring, supaya nomor tidak berubah saat mencari
  const needle = q.toLowerCase();
  const rows = needle
    ? r.rows.filter((f) => f.question.toLowerCase().includes(needle) || f.answer.toLowerCase().includes(needle))
    : r.rows;
  ok(res, rows, undefined, { total: rows.length });
});

router.get('/support', (_req, res) => {
  ok(res, { email: env.SUPPORT_EMAIL, hours: env.SUPPORT_HOURS, responseEstimate: env.SUPPORT_RESPONSE });
});

/** POST /reports : simpan laporan + kabari admin (notifikasi "report"). */
router.post('/reports', requireAuth, validate(reportSchema), async (req, res) => {
  const { category, description } = req.body as z.infer<typeof reportSchema>;
  const userId = req.user!.id;
  const report = await withTx(async (c) => {
    const r = await c.query(
      `insert into support_reports (user_id, category, description) values ($1, $2, $3)
       returning id, category, description, status, created_at as "createdAt"`,
      [userId, category, description]);
    const u = await c.query<{ name: string }>('select name from users where id = $1', [userId]);
    await notifyAdmins({
      kind: 'report',
      title: `Laporan kendala: ${category}`,
      description: `${u.rows[0].name}: ${description.length > 140 ? `${description.slice(0, 137)}...` : description}`,
      targetUserId: userId,
    }, c);
    return r.rows[0];
  });
  created(res, report, 'Laporan kendala teknis Anda telah terkirim ke tim pengembang.');
});

export default router;
