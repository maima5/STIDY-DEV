-- Ujian dari Jadwal Belajar (form Tambah/Edit Mata Kuliah) ikut tampil di Daftar Ujian / Hitung Mundur.
-- Satu mata kuliah punya paling banyak satu ujian tertaut; menghapus mata kuliah menghapus ujiannya.
alter table exams add column if not exists course_id uuid references courses(id) on delete cascade;
create unique index if not exists exams_course_uq on exams (course_id) where course_id is not null;
