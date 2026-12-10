import { AiSummaryItem, ProcessingStepConfig } from '@/types/ai-summary';

export const AI_SUMMARY_PLACEHOLDER =
  'Contoh: Sistem peredaran darah adalah sistem organ yang berfungsi mengangkut oksigen dan nutrisi ke seluruh tubuh...';

export const AI_PROMO_COPY = {
  eyebrow: 'DIDUKUNG OLEH S-TIDY AI',
  headline: 'Belajar lebih cepat, pahami lebih dalam.',
  cta: 'Upgrade plan',
};

export const AI_FILE_UPLOAD_COPY = {
  eyebrow: 'DOKUMEN SUMBER',
  title: 'Unggah materi belajar',
  dropTitle: 'Pilih dokumen materi',
  dropSubtitle: 'PDF, DOCX, atau TXT hingga 10 MB',
  pickBtnLabel: 'Pilih File',
  changeBtnLabel: 'Ganti File',
};

export const AI_HISTORY_COPY = {
  eyebrow: 'AKTIVITAS TERBARU',
  title: 'Riwayat Ringkasan',
  subtitle: 'Buka kembali materi yang pernah kamu ringkas.',
  closeLabel: 'Tutup',
  emptyText: 'Belum ada riwayat ringkasan AI.',
};

export const AI_PROCESSING_COPY = {
  title: 'AI sedang memproses materimu',
  subtitle: 'Mohon tunggu sebentar. S-Tidy sedang mencari poin-poin terpenting.',
  cancelLabel: 'Batalkan Proses',
};

export const AI_PROCESSING_STEPS: ProcessingStepConfig[] = [
  {
    id: 'step_receive',
    title: 'Materi berhasil diterima',
    subtitle: 'Konten siap untuk diproses',
  },
  {
    id: 'step_analyze',
    title: 'Menganalisis konten',
    subtitle: 'Mengenali topik dan konsep utama',
  },
  {
    id: 'step_compose',
    title: 'Menyusun ringkasan',
    subtitle: 'Merapikan hasil agar mudah dipahami',
  },
];

export const AI_SUMMARY_ERRORS = {
  emptyText: 'Masukkan materi yang ingin diringkas terlebih dahulu.',
  invalidText: 'Materi tidak sesuai. Masukkan teks materi yang valid.',
  emptyFile: 'Pilih atau unggah file materi terlebih dahulu.',
  invalidFileFormat: 'Format file tidak didukung. Gunakan PDF, TXT, DOC, atau DOCX.',
  fileTooLarge: 'Ukuran file terlalu besar. Maksimal ukuran file 10 MB.',
  genericFailure: 'Terjadi kesalahan saat memproses ringkasan AI.',
};

export const MAX_SUMMARY_FILE_SIZE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_SUMMARY_EXTENSIONS = ['pdf', 'txt', 'doc', 'docx'];

export const INITIAL_SUMMARY_HISTORY: AiSummaryItem[] = [
  {
    id: 'sum_01',
    title: 'Sistem Peredaran Darah',
    sourceType: 'text',
    sourceLabel: 'Teks Catatan Biologi',
    summaryParagraph:
      'Sistem peredaran darah bertugas mengedarkan oksigen, nutrisi, dan hormon ke seluruh sel tubuh melalui jaringan pembuluh darah yang dipompa oleh jantung.',
    keyPoints: [
      {
        keyword: 'Jantung',
        description: 'memompa darah beroksigen dari bilik kiri ke seluruh tubuh melalui aorta.',
      },
      {
        keyword: 'Arteri & Vena',
        description: 'mengalirkan darah keluar dari jantung dan mengembalikannya kembali.',
      },
      {
        keyword: 'Hemoglobin',
        description: 'mengikat oksigen di paru-paru pada sel darah merah.',
      },
    ],
    summaryPoints: [
      'Jantung memompa darah beroksigen dari bilik kiri ke seluruh tubuh melalui aorta.',
      'Pembuluh arteri membawa darah keluar dari jantung, sedangkan vena mengembalikan darah ke jantung.',
      'Sel darah merah mengandung hemoglobin yang berperan mengikat oksigen dari paru-paru.',
    ],
    tags: ['Biologi', 'Peredaran Darah', 'Hemoglobin'],
    insight:
      'Pahami perbedaan alur peredaran darah kecil (paru-paru) dan besar (seluruh tubuh) karena sering keluar di ujian.',
    originalWordCount: 468,
    summaryWordCount: 118,
    compressionPercent: 75,
    createdAt: 'Hari ini, 09.42',
  },
  {
    id: 'sum_02',
    title: 'Relasi dan Fungsi',
    sourceType: 'text',
    sourceLabel: 'Catatan Matematika Diskrit',
    summaryParagraph:
      'Relasi memetakan anggota himpunan domain ke kodomain, sedangkan fungsi merupakan relasi khusus di mana setiap elemen domain memiliki tepat satu pasangan di kodomain.',
    keyPoints: [
      {
        keyword: 'Relasi',
        description: 'menghubungkan anggota himpunan domain ke kodomain tanpa batas pasangan.',
      },
      {
        keyword: 'Fungsi',
        description: 'memastikan setiap anggota domain berpasangan tepat satu kali.',
      },
      {
        keyword: 'Bijektif',
        description: 'menggabungkan sifat injektif (satu-satu) dan surjektif (pada).',
      },
    ],
    summaryPoints: [
      'Relasi menghubungkan anggota himpunan domain ke kodomain tanpa batasan jumlah pasangan.',
      'Fungsi merupakan relasi khusus di mana setiap anggota domain memiliki tepat satu pasangan di kodomain.',
      'Fungsi dapat bersifat injektif (satu-satu), surjektif (pada), atau bijektif (korespondensi satu-satu).',
    ],
    tags: ['Matematika', 'Domain', 'Fungsi Bijektif'],
    insight:
      'Latih membedakan fungsi injektif dan surjektif menggunakan diagram panah agar lebih cepat memahami soal pembuktian.',
    originalWordCount: 324,
    summaryWordCount: 96,
    compressionPercent: 70,
    createdAt: 'Kemarin, 20.15',
  },
  {
    id: 'sum_03',
    title: 'Teori Graf Dasar',
    sourceType: 'file',
    sourceLabel: 'Modul_Teori_Graf.pdf',
    summaryParagraph:
      'Graf memodelkan hubungan antar objek menggunakan simpul (vertex) dan sisi (edge), dengan variasi graf berarah maupun tak berarah untuk menyelesaikan masalah lintasan.',
    keyPoints: [
      {
        keyword: 'Simpul & Sisi',
        description: 'membentuk struktur dasar jaringan hubungan antar objek.',
      },
      {
        keyword: 'Graf Berarah',
        description: 'memiliki orientasi arah tertentu pada setiap sisi penghubung.',
      },
      {
        keyword: 'Derajat Simpul',
        description: 'menunjukkan jumlah sisi yang terhubung langsung ke simpul.',
      },
    ],
    summaryPoints: [
      'Graf terdiri dari himpunan simpul (vertex) dan sisi (edge) yang menghubungkan pasangan simpul.',
      'Graf berarah memiliki orientasi panah pada setiap sisi, sedangkan graf tak berarah bersifat simetris.',
      'Derajat suatu simpul menunjukkan jumlah sisi yang terhubung langsung dengan simpul tersebut.',
    ],
    tags: ['Teori Graf', 'Vertex', 'Edge'],
    insight:
      'Fokuskan belajar pada hubungan jumlah derajat total simpul yang selalu bernilai dua kali jumlah sisi pada graf tak berarah.',
    originalWordCount: 512,
    summaryWordCount: 128,
    compressionPercent: 75,
    createdAt: '12 Mei, 14.08',
  },
];
