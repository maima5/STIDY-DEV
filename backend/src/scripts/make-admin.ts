// Jadikan akun yang sudah terdaftar sebagai admin (atau kembalikan ke user biasa).
// Pemakaian: npm run make-admin -- <email>          -> role admin
//            npm run make-admin -- <email> --revoke -> role user
import { pool } from '../db';

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const role = process.argv.includes('--revoke') ? 'user' : 'admin';
  if (!email || email.startsWith('--')) throw new Error('Pemakaian: npm run make-admin -- <email akun> [--revoke]');

  const r = await pool.query<{ name: string }>(
    'update users set role = $2 where lower(email) = $1 returning name', [email, role]);
  if (!r.rowCount) throw new Error(`Akun ${email} tidak ditemukan. Daftar dulu lewat aplikasi.`);
  console.log(`✓ ${r.rows[0].name} <${email}> sekarang ber-role "${role}". Login ulang agar diarahkan ke panel yang sesuai.`);
}

main()
  .catch((err) => { console.error(err.message ?? err); process.exitCode = 1; })
  .finally(() => pool.end());
