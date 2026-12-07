export interface InfoEkskul {
  nama: string;
  tagline: string;
  deskripsi: string;
  jadwal: string;
  tempat: string;
}

export interface AnggotaItem {
  id: number | string;
  nama: string;
  jabatan: string;
  divisi: string;
  kelas: string;
}

export interface GaleriItem {
  id: number | string;
  judul: string;
  kategori: string;
  tanggal: string;
  ringkasan: string;
  gambar: string;
  penulis?: string;
  reactions?: Record<string, number>;
}

export interface EventItem {
  id: number | string;
  nama: string;
  tanggal: string;
  lokasi: string;
  status: string;
  deskripsi: string;
  reactions?: Record<string, number>;
}

export interface ChatbotConfig {
  gayaBahasa: string;
  infoTambahan: string;
}

export interface KontenData {
  info: InfoEkskul;
  anggota: AnggotaItem[];
  galeri: GaleriItem[];
  events: EventItem[];
  chatbotConfig: ChatbotConfig;
}

export interface PendaftarItem {
  id: number | string;
  nama: string;
  kelas: string;
  email: string;
  no_wa: string;
  divisi: string;
  alasan: string;
  status: 'Menunggu' | 'Diterima' | 'Ditolak' | string;
  waktuDaftar: string;
  jabatanDiberikan?: string;
  catatanAdmin?: string;
  waktuDiproses?: string;
  statusEmail?: string;
}

export interface ChatHistoryTurn {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

export type PublicChannelId =
  | 'profil-redaksi'
  | 'galeri-jurnal'
  | 'agenda-event'
  | 'tim-redaksi'
  | 'daftar-anggota'
  | 'tanya-redaksi';

export type AdminChannelId =
  | 'pendaftar-masuk'
  | 'kelola-galeri'
  | 'kelola-event'
  | 'kelola-anggota'
  | 'pengaturan-ai';

export type ServerId = 'lensa-muda' | 'admin-redaksi';
