import { RequestHandler } from 'express';
import { verifyAccessToken } from '../utils/security';
import { AppError } from '../utils/errors';
import { query } from '../db';

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: 'user' | 'admin' };
    }
  }
}

/**
 * Lindungi route: wajib header `Authorization: Bearer <accessToken>`.
 * Status akun dicek ke database di setiap request, sehingga akun yang dinonaktifkan admin
 * langsung kehilangan akses (tidak menunggu access token kedaluwarsa).
 */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw new AppError(401, 'UNAUTHORIZED', 'Token akses tidak ditemukan');
  }
  let userId: string;
  try {
    userId = verifyAccessToken(header.slice(7)).sub as string;
  } catch {
    throw new AppError(401, 'TOKEN_INVALID', 'Token tidak valid atau sudah kedaluwarsa');
  }

  const r = await query<{ role: 'user' | 'admin'; status: string }>(
    'select role, status from users where id = $1', [userId]);
  const user = r.rows[0];
  if (!user) throw new AppError(401, 'TOKEN_INVALID', 'Token tidak valid atau sudah kedaluwarsa');
  if (user.status !== 'active') throw new AppError(403, 'ACCOUNT_INACTIVE', 'Akun tidak aktif, hubungi admin');

  req.user = { id: userId, role: user.role };
  next();
};

/** Pakai setelah requireAuth: hanya role admin. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') throw new AppError(403, 'FORBIDDEN', 'Hanya admin yang dapat mengakses fitur ini');
  next();
};
