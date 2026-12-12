-- Lampiran materi kini bisa berupa file yang diunggah (disimpan di database, seperti foto profil).
-- Jalankan dengan `npm run migrate` (idempotent).
alter table material_attachments add column if not exists mime_type  varchar(127);
alter table material_attachments add column if not exists size_bytes int;
alter table material_attachments add column if not exists data       bytea;
