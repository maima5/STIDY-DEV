import http from 'http';
import zlib from 'zlib';
import request from 'supertest';
import { afterAll, expect } from 'vitest';
import app from '../src/app';
import { query } from '../src/db';

// Satu server HTTP per file test + koneksi keep-alive.
// supertest standar membuka & menutup koneksi TCP baru di setiap request; di Node 24 + Windows hal itu
// kadang membuat worker vitest crash tanpa pesan (exit 0xC0000409, ~1 dari 2 run penuh). Dengan koneksi
// yang dipakai ulang, crash hilang (diuji ulang berkali-kali). Bukan bug di kode aplikasi.
const server = http.createServer(app).listen(0, '127.0.0.1');
const keepAlive = new http.Agent({ keepAlive: true });
afterAll(() => new Promise<void>((resolve) => {
  keepAlive.destroy();
  server.closeAllConnections();
  server.close(() => resolve());
}));

type Api = ReturnType<typeof request>;
export const api = (): Api => {
  const r = request(server);
  const withAgent = (method: 'get' | 'post' | 'put' | 'patch' | 'delete') => (url: string) => r[method](url).agent(keepAlive);
  return { ...r, get: withAgent('get'), post: withAgent('post'), put: withAgent('put'), patch: withAgent('patch'), delete: withAgent('delete') };
};
export const PASSWORD = 'Rahasia123';

let seq = 0;
export const uniqueEmail = (prefix = 'user') => `${prefix}.${Date.now()}.${++seq}@test.id`;

export interface TestUser {
  id: string;
  email: string;
  name: string;
  password: string;
  token: string;
  auth: { Authorization: string };
  /** cookie refresh_token dari login */
  cookies: string[];
}

export async function registerAndLogin(opts: { name?: string; email?: string; password?: string } = {}): Promise<TestUser> {
  const email = opts.email ?? uniqueEmail();
  const password = opts.password ?? PASSWORD;
  const name = opts.name ?? 'Budi Santoso';
  const reg = await api().post('/api/auth/register').send({ email, name, password });
  expect(reg.status, JSON.stringify(reg.body)).toBe(201);
  return login(reg.body.data.user.id, email, name, password);
}

export async function login(id: string, email: string, name: string, password: string): Promise<TestUser> {
  const res = await api().post('/api/auth/login').send({ identifier: email, password });
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  const token = res.body.data.accessToken as string;
  return { id, email, name, password, token, auth: { Authorization: `Bearer ${token}` }, cookies: res.get('Set-Cookie') ?? [] };
}

export async function registerAdmin(opts: { name?: string } = {}) {
  const user = await registerAndLogin({ name: opts.name ?? 'Admin Satu', email: uniqueEmail('admin') });
  await query("update users set role = 'admin' where id = $1", [user.id]);
  return user;
}

/** 1×1 PNG */
export const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

/** PDF satu halaman berisi `text` (ASCII), dibuat manual dengan tabel xref yang benar. */
export function makePdf(text: string): Buffer {
  const content = `BT /F1 12 Tf 72 720 Td (${text.replace(/[\\()]/g, (m) => `\\${m}`)}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out, 'latin1'));
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out, 'latin1');
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
    + offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
    + `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

/** Arsip ZIP tanpa kompresi (cukup untuk membuat file .docx minimal). */
function makeZip(files: Record<string, string>): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = Buffer.from(text, 'utf8');
    const nameBuf = Buffer.from(name, 'utf8');
    const crc = zlib.crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0, 6); local.writeUInt16LE(0, 8);
    local.writeUInt32LE(0, 10); local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBuf.length, 26); local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8); central.writeUInt16LE(0, 10); central.writeUInt32LE(0, 12); central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, data);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + data.length;
  }
  const centralBuf = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(centralBuf.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralBuf, end]);
}

/** File Word .docx minimal berisi paragraf-paragraf `paragraphs`. */
export function makeDocx(paragraphs: string[]): Buffer {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return makeZip({
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
      + '<Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
      + paragraphs.map((p) => `<w:p><w:r><w:t>${esc(p)}</w:t></w:r></w:p>`).join('') + '</w:body></w:document>',
  });
}

export const SAMPLE_TEXT = `Fotosintesis adalah proses tumbuhan hijau mengubah energi cahaya menjadi energi kimia.
Proses fotosintesis terjadi di kloroplas yang mengandung klorofil sebagai pigmen penyerap cahaya.
Reaksi terang fotosintesis menghasilkan ATP dan NADPH serta melepaskan oksigen ke udara.
Siklus Calvin memakai ATP dan NADPH untuk mengikat karbon dioksida menjadi glukosa.
Faktor yang memengaruhi fotosintesis antara lain intensitas cahaya, suhu, dan kadar karbon dioksida.`;
