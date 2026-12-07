import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ADMIN_PIN = process.env.ADMIN_PIN || 'redaksi2026';

function getAiClient() {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const dataDir = path.join(__dirname, 'data');
const kontenFile = path.join(dataDir, 'konten.json');
const pendaftarFile = path.join(dataDir, 'pendaftar.json');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dataAwal = {
  info: {
    nama: 'Pers Sekolah - Lensa Muda',
    tagline: 'Suara Kritis, Kreatif, dan Inspiratif Pelajar',
    deskripsi:
      'Ekstrakurikuler Jurnalistik adalah wadah bagi siswa yang memiliki minat di bidang kepenulisan berita, fotografi jurnalistik, videografi, desain majalah dinding (mading), dan penyiaran sekolah.',
    jadwal: 'Setiap Rabu & Jumat, Pukul 15.30 - 17.00 WIB',
    tempat: 'Ruang Redaksi / Perpustakaan Lt. 2',
  },
  chatbotConfig: {
    gayaBahasa: 'Ramah, informatif, ringkas, dan profesional ala pelajar jurnalistik.',
    infoTambahan:
      'Pendaftaran gelombang ini terbuka untuk seluruh siswa kelas X dan XI. Tidak perlu pengalaman sebelumnya karena akan dibimbing dari nol.',
  },
  anggota: [
    { id: 1, nama: 'Alya Putri', jabatan: 'Pemimpin Redaksi', divisi: 'Kepenulisan & Berita', kelas: 'XI IPA 1' },
    { id: 2, nama: 'Raka Pratama', jabatan: 'Redaktur Pelaksana', divisi: 'Investigasi', kelas: 'XI IPS 2' },
    { id: 1796358709396, nama: 'Bima Sakti', jabatan: 'Anggota Muda', divisi: 'Videografi & Penyiaran', kelas: 'X IPA 2' },
  ],
  galeri: [
    {
      id: 1796367333098,
      judul: 'Karya Anak Bangsa',
      kategori: 'Berita Utama',
      tanggal: '3 Desember 2026',
      ringkasan:
        'Liputan khusus pameran inovasi teknologi pelajar yang menampilkan purwarupa ramah lingkungan dan sistem otomasi karya siswa.',
      gambar: '/src/assets/images/karya_anak_bangsa_1796445034213.jpg',
      penulis: 'Alya Putri',
      reactions: { '🔥': 14, '📸': 9, '👏': 21 },
    },
    {
      id: 1796352487023,
      judul: 'Liputan Terbaru: Galeri Seni Banjarnegara',
      kategori: 'Berita Utama',
      tanggal: '4 Desember 2026',
      ringkasan:
        'Dokumentasi pameran seni rupa pelajar dan diskusi kuratorial bersama komunitas seni daerah di ruang galeri utama.',
      gambar: '/src/assets/images/galeri_seni_banjarnegara_1796445034767.jpg',
      penulis: 'Raka Pratama',
      reactions: { '🎨': 18, '❤️': 12, '📰': 7 },
    },
    {
      id: 1,
      judul: 'Liputan Khusus: Inovasi Energi Terbarukan Siswa',
      kategori: 'Berita Utama',
      tanggal: '12 November 2026',
      ringkasan:
        'Tim robotik dan karya ilmiah remaja sekolah berhasil menciptakan panel surya mini dari bahan daur ulang untuk laboratorium sekolah.',
      gambar: '/src/assets/images/inovasi_energi_terbarukan_1796445035914.jpg',
      penulis: 'Bima Sakti',
      reactions: { '⚡': 24, '👏': 16, '🔖': 11 },
    },
  ],
  events: [
    {
      id: 1796354189257,
      nama: 'Workshop Jurnalistik: Menyiapkan Videografi Profesional',
      tanggal: '21 Januari 2027',
      lokasi: 'Perpustakaan Lt. 2',
      status: 'Akan Datang',
      deskripsi: 'Pelatihan videografer profesional untuk menghadirkan liputan berita visual yang kuat dan menarik minat pembaca.',
      reactions: { '🎥': 15, '✅': 11 },
    },
    {
      id: 1,
      nama: 'Workshop Jurnalistik Dasar & Teknik Wawancara',
      tanggal: '19 Desember 2026',
      lokasi: 'Aula Utama Sekolah',
      status: 'Akan Datang',
      deskripsi: 'Pelatihan menulis berita 5W+1H dan etika wawancara bersama jurnalis media lokal.',
      reactions: { '✍️': 19, '📅': 13 },
    },
  ],
};

if (!fs.existsSync(kontenFile)) {
  fs.writeFileSync(kontenFile, JSON.stringify(dataAwal, null, 2));
}
if (!fs.existsSync(pendaftarFile)) {
  fs.writeFileSync(pendaftarFile, JSON.stringify([], null, 2));
}

function bacaKonten() {
  const data = JSON.parse(fs.readFileSync(kontenFile, 'utf8'));
  if (!data.chatbotConfig) {
    data.chatbotConfig = dataAwal.chatbotConfig;
  }
  return data;
}

function simpanKonten(konten: unknown) {
  fs.writeFileSync(kontenFile, JSON.stringify(konten, null, 2));
}

function bacaPendaftar() {
  return JSON.parse(fs.readFileSync(pendaftarFile, 'utf8'));
}

function simpanPendaftar(list: unknown) {
  fs.writeFileSync(pendaftarFile, JSON.stringify(list, null, 2));
}

function escapeHtmlText(str: unknown): string {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function buatTransporterEmail() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function buatSuratPernyataan({
  calon,
  aksi,
  jabatan,
  catatanAdmin,
  infoEkskul,
}: {
  calon: Record<string, string>;
  aksi: string;
  jabatan: string;
  catatanAdmin: string;
  infoEkskul: Record<string, string>;
}) {
  const diterima = aksi === 'terima';
  const tanggalSurat = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const subjek = diterima
    ? `Surat Pernyataan Diterima - ${infoEkskul.nama}`
    : `Surat Pemberitahuan Seleksi - ${infoEkskul.nama}`;

  const catatanFinal =
    catatanAdmin ||
    (diterima
      ? 'Silakan hadir pada jadwal pertemuan rutin berikutnya untuk orientasi redaksi.'
      : 'Tetap semangat berkarya dan nantikan kesempatan pendaftaran pada periode berikutnya.');

  const isiTeks = diterima
    ? `SURAT PERNYATAAN PENERIMAAN ANGGOTA BARU
Tanggal: ${tanggalSurat}
Pengirim: ${infoEkskul.nama}

Kepada Yth.
${calon.nama} (Kelas ${calon.kelas})

Selamat! Berdasarkan hasil seleksi dan verifikasi pengurus redaksi, Anda dinyatakan DITERIMA sebagai anggota ekstrakurikuler ${infoEkskul.nama}.

Rincian Penempatan:
- Divisi: ${calon.divisi}
- Jabatan Awal: ${jabatan || 'Anggota Muda'}
- Jadwal Kegiatan: ${infoEkskul.jadwal}
- Lokasi Markas: ${infoEkskul.tempat}

Catatan dari Redaksi:
${catatanFinal}

Salam jurnalistik,
Pengurus ${infoEkskul.nama}`
    : `SURAT PEMBERITAHUAN HASIL SELEKSI PENDAFTARAN
Tanggal: ${tanggalSurat}
Pengirim: ${infoEkskul.nama}

Kepada Yth.
${calon.nama} (Kelas ${calon.kelas})

Terima kasih atas minat dan pendaftaran Anda untuk bergabung di divisi ${calon.divisi} pada ekstrakurikuler ${infoEkskul.nama}.

Setelah melalui proses peninjauan pengurus redaksi, saat ini kami mohon maaf karena Anda BELUM DAPAT DITERIMA sebagai anggota pada periode ini.

Catatan dari Redaksi:
${catatanFinal}

Salam hangat,
Pengurus ${infoEkskul.nama}`;

  const isiHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #552758; border-radius: 12px; overflow: hidden; background: #0e103d; color: #f2d7ee;">
      <div style="background: #69306d; color: #fdf7fc; padding: 20px;">
        <h2 style="margin: 0; font-size: 18px;">${escapeHtmlText(infoEkskul.nama)}</h2>
        <p style="margin: 4px 0 0; font-size: 12px; color: #f2d7ee;">Surat Resmi Pengurus Redaksi • ${escapeHtmlText(tanggalSurat)}</p>
      </div>
      <div style="padding: 24px; color: #ede4e5; line-height: 1.6; font-size: 14px;">
        <p>Kepada Yth. <strong style="color: #fdf7fc;">${escapeHtmlText(calon.nama)}</strong> (Kelas <strong style="color: #fdf7fc;">${escapeHtmlText(calon.kelas)}</strong>),</p>
        ${
          diterima
            ? `<p>Selamat! Anda dinyatakan <strong style="color: #f2d7ee;">DITERIMA</strong> bergabung bersama <strong style="color: #fdf7fc;">${escapeHtmlText(infoEkskul.nama)}</strong>.</p>
               <ul>
                 <li><strong>Divisi:</strong> ${escapeHtmlText(calon.divisi)}</li>
                 <li><strong>Jabatan:</strong> ${escapeHtmlText(jabatan || 'Anggota Muda')}</li>
                 <li><strong>Jadwal:</strong> ${escapeHtmlText(infoEkskul.jadwal)}</li>
                 <li><strong>Tempat:</strong> ${escapeHtmlText(infoEkskul.tempat)}</li>
               </ul>`
            : `<p>Terima kasih telah mendaftar pada divisi <strong>${escapeHtmlText(calon.divisi)}</strong>. Setelah peninjauan redaksi, saat ini Anda <strong style="color: #dc93d1;">BELUM DAPAT DITERIMA</strong> pada periode ini.</p>`
        }
        <p><strong>Catatan Redaksi:</strong><br>${escapeHtmlText(catatanFinal)}</p>
        <p style="margin-top: 24px;">Salam redaksi,<br><strong>Pengurus ${escapeHtmlText(infoEkskul.nama)}</strong></p>
      </div>
    </div>
  `;

  return { subjek, isiTeks, isiHtml };
}

async function kirimEmailPernyataan(
  tujuanEmail: string,
  surat: { subjek: string; isiTeks: string; isiHtml: string }
) {
  if (!tujuanEmail || tujuanEmail === '-') {
    return {
      terkirim: false,
      mode: 'tanpa-email',
      info: 'Pendaftar tidak mencantumkan alamat email.',
    };
  }

  const transporter = buatTransporterEmail();
  if (!transporter) {
    console.log('\n=== SIMULASI SURAT PERNYATAAN EMAIL ===');
    console.log('Ke:', tujuanEmail);
    console.log('Subjek:', surat.subjek);
    console.log(surat.isiTeks);
    console.log('======================================\n');
    return {
      terkirim: true,
      mode: 'simulasi',
      info: `SMTP belum diatur di .env — surat pernyataan dicatat & ditampilkan di terminal untuk ${tujuanEmail}.`,
    };
  }

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to: tujuanEmail,
    subject: surat.subjek,
    text: surat.isiTeks,
    html: surat.isiHtml,
  });

  return {
    terkirim: true,
    mode: 'smtp',
    info: `Surat pernyataan resmi berhasil dikirim ke ${tujuanEmail}.`,
  };
}

function cekAdmin(req: Request, res: Response, next: NextFunction) {
  const pin = req.headers['x-admin-pin'];
  if (!pin || pin !== ADMIN_PIN) {
    return res.status(401).json({ success: false, message: 'PIN Admin salah atau belum login.' });
  }
  next();
}

// ==========================================
// RUTE PUBLIK
// ==========================================
app.get('/api/content', (_req, res) => {
  res.json(bacaKonten());
});

app.post('/api/daftar', (req, res) => {
  const { nama, kelas, email, no_wa, divisi, alasan } = req.body;
  if (!nama || !kelas || !divisi) {
    return res.status(400).json({ success: false, message: 'Nama, kelas, dan divisi wajib diisi!' });
  }

  const pendaftarBaru = {
    id: Date.now(),
    nama,
    kelas,
    email: email || '-',
    no_wa: no_wa || '-',
    divisi,
    alasan: alasan || '-',
    status: 'Menunggu',
    waktuDaftar: new Date().toISOString(),
  };

  const list = bacaPendaftar();
  list.unshift(pendaftarBaru);
  simpanPendaftar(list);

  res.json({
    success: true,
    message: `Terima kasih ${nama}! Pendaftaranmu di divisi ${divisi} telah terkirim dan menunggu verifikasi redaksi.`,
  });
});

// Toggle reaction count on gallery or event items
app.post('/api/react/:tipe/:id', (req, res) => {
  const { tipe, id } = req.params;
  const { emoji, delta } = req.body as { emoji?: string; delta?: number };
  if (!['galeri', 'events'].includes(tipe) || !emoji) {
    return res.status(400).json({ success: false, message: 'Parameter reaksi tidak valid.' });
  }
  const konten = bacaKonten();
  const list = konten[tipe] as Array<Record<string, unknown>>;
  const item = list.find((entry, idx) => String(entry.id ?? idx) === String(id));
  if (!item) {
    return res.status(404).json({ success: false, message: 'Item tidak ditemukan.' });
  }
  const reactions = (item.reactions as Record<string, number>) || {};
  const step = delta === -1 ? -1 : 1;
  reactions[emoji] = Math.max(0, (reactions[emoji] || 0) + step);
  if (reactions[emoji] === 0 && step === -1) {
    delete reactions[emoji];
  }
  item.reactions = reactions;
  simpanKonten(konten);
  res.json({ success: true, reactions });
});

// ==========================================
// RUTE KHUSUS ADMIN
// ==========================================
app.post('/api/admin/login', (req, res) => {
  const { pin } = req.body;
  if (pin === ADMIN_PIN) {
    return res.json({ success: true, message: 'Login admin berhasil.' });
  }
  res.status(401).json({ success: false, message: 'PIN Admin tidak sesuai.' });
});

app.get('/api/admin/pendaftar', cekAdmin, (_req, res) => {
  res.json({ success: true, data: bacaPendaftar() });
});

app.post('/api/admin/pendaftar/:id/aksi', cekAdmin, async (req, res) => {
  try {
    const idTarget = String(req.params.id);
    const { aksi, jabatan, catatanAdmin } = req.body;

    if (!['terima', 'tolak'].includes(aksi)) {
      return res.status(400).json({ success: false, message: 'Aksi harus berupa terima atau tolak.' });
    }

    const list = bacaPendaftar();
    const index = list.findIndex((item: Record<string, unknown>, idx: number) => String(item.id ?? idx) === idTarget);

    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Data pendaftar tidak ditemukan.' });
    }

    const calon = list[index];
    const konten = bacaKonten();
    const jabatanFinal = jabatan || 'Anggota Muda';

    if (aksi === 'terima') {
      calon.status = 'Diterima';
      calon.jabatanDiberikan = jabatanFinal;
      konten.anggota.push({
        id: Date.now(),
        nama: calon.nama,
        jabatan: jabatanFinal,
        divisi: calon.divisi,
        kelas: calon.kelas,
      });
      simpanKonten(konten);
    } else {
      calon.status = 'Ditolak';
    }

    calon.catatanAdmin = catatanAdmin || '';
    calon.waktuDiproses = new Date().toISOString();

    const surat = buatSuratPernyataan({
      calon,
      aksi,
      jabatan: jabatanFinal,
      catatanAdmin: calon.catatanAdmin,
      infoEkskul: konten.info,
    });

    const statusEmail = await kirimEmailPernyataan(calon.email, surat);
    calon.statusEmail = statusEmail.info;
    simpanPendaftar(list);

    res.json({
      success: true,
      message: `${aksi === 'terima' ? `${calon.nama} diterima` : `Pendaftaran ${calon.nama} ditolak`}. ${statusEmail.info}`,
      emailInfo: statusEmail,
    });
  } catch (error) {
    console.error('Error proses pendaftar & kirim email:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat memproses pendaftar atau mengirim email.',
    });
  }
});

app.post('/api/galeri', cekAdmin, (req, res) => {
  const { judul, kategori, tanggal, ringkasan, gambar, penulis } = req.body;
  if (!judul || !kategori || !ringkasan) {
    return res.status(400).json({ success: false, message: 'Judul, kategori, dan ringkasan wajib diisi.' });
  }
  const konten = bacaKonten();
  konten.galeri.unshift({
    id: Date.now(),
    judul,
    kategori,
    tanggal: tanggal || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    ringkasan,
    gambar: gambar || '/src/assets/images/karya_anak_bangsa_1796445034213.jpg',
    penulis: penulis || 'Redaksi Lensa Muda',
    reactions: { '📰': 1 },
  });
  simpanKonten(konten);
  res.json({ success: true, message: 'Galeri jurnal berhasil ditambahkan!' });
});

app.put('/api/galeri/:id', cekAdmin, (req, res) => {
  const idTarget = String(req.params.id);
  const { judul, kategori, tanggal, ringkasan, gambar, penulis } = req.body;
  if (!judul || !kategori || !ringkasan) {
    return res.status(400).json({ success: false, message: 'Judul, kategori, dan ringkasan wajib diisi.' });
  }

  const konten = bacaKonten();
  const index = konten.galeri.findIndex(
    (item: Record<string, unknown>, idx: number) => String(item.id ?? idx) === idTarget
  );

  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Postingan jurnal tidak ditemukan.' });
  }

  const existing = konten.galeri[index];
  konten.galeri[index] = {
    ...existing,
    judul: String(judul).trim(),
    kategori: String(kategori).trim(),
    tanggal: String(tanggal || '').trim() || existing.tanggal,
    ringkasan: String(ringkasan).trim(),
    gambar: String(gambar || '').trim() || existing.gambar || '/src/assets/images/karya_anak_bangsa_1796445034213.jpg',
    penulis: String(penulis || '').trim() || existing.penulis || 'Redaksi Lensa Muda',
  };

  simpanKonten(konten);
  res.json({
    success: true,
    message: 'Postingan jurnal berhasil diperbarui!',
    data: konten.galeri[index],
  });
});

app.post('/api/events', cekAdmin, (req, res) => {
  const { nama, tanggal, lokasi, status, deskripsi } = req.body;
  if (!nama || !tanggal || !lokasi) {
    return res.status(400).json({ success: false, message: 'Nama event, tanggal, dan lokasi wajib diisi.' });
  }
  const konten = bacaKonten();
  konten.events.unshift({
    id: Date.now(),
    nama,
    tanggal,
    lokasi,
    status: status || 'Akan Datang',
    deskripsi: deskripsi || '',
    reactions: { '📅': 1 },
  });
  simpanKonten(konten);
  res.json({ success: true, message: 'Event berhasil ditambahkan!' });
});

app.post('/api/anggota', cekAdmin, (req, res) => {
  const { nama, jabatan, divisi, kelas } = req.body;
  if (!nama || !jabatan || !divisi || !kelas) {
    return res.status(400).json({ success: false, message: 'Semua field anggota wajib diisi.' });
  }
  const konten = bacaKonten();
  konten.anggota.push({ id: Date.now(), nama, jabatan, divisi, kelas });
  simpanKonten(konten);
  res.json({ success: true, message: 'Anggota berhasil ditambahkan!' });
});

app.delete('/api/admin/hapus/:tipe/:id', cekAdmin, (req, res) => {
  const { tipe } = req.params;
  const idTarget = String(req.params.id);
  const konten = bacaKonten();

  if (!['galeri', 'events', 'anggota'].includes(tipe)) {
    return res.status(400).json({ success: false, message: 'Tipe data tidak valid.' });
  }

  konten[tipe] = konten[tipe].filter((item: Record<string, unknown>, idx: number) => String(item.id ?? idx) !== idTarget);
  simpanKonten(konten);
  res.json({ success: true, message: 'Data berhasil dihapus.' });
});

app.post('/api/admin/chatbot-config', cekAdmin, (req, res) => {
  const { gayaBahasa, infoTambahan, jadwal, tempat } = req.body;
  const konten = bacaKonten();

  if (jadwal) konten.info.jadwal = jadwal;
  if (tempat) konten.info.tempat = tempat;
  konten.chatbotConfig = {
    gayaBahasa: gayaBahasa || konten.chatbotConfig.gayaBahasa,
    infoTambahan: infoTambahan ?? konten.chatbotConfig.infoTambahan,
  };

  simpanKonten(konten);
  res.json({ success: true, message: 'Pengaturan chatbot & info ekskul berhasil diperbarui!' });
});

app.delete('/api/admin/pendaftar/:id', cekAdmin, (req, res) => {
  const idTarget = String(req.params.id);
  const list = bacaPendaftar();
  const baru = list.filter((item: Record<string, unknown>, idx: number) => String(item.id ?? idx) !== idTarget);

  if (baru.length === list.length) {
    return res.status(404).json({ success: false, message: 'Data pendaftar tidak ditemukan.' });
  }

  simpanPendaftar(baru);
  res.json({ success: true, message: 'Riwayat pendaftar berhasil dihapus.' });
});

// ==========================================
// ENDPOINT CHATBOT AI
// ==========================================
app.post('/api/chat', async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message) {
      return res.status(400).json({ reply: 'Pesan tidak boleh kosong.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        reply: 'GEMINI_API_KEY belum dikonfigurasi pada panel Secrets AI Studio.',
      });
    }

    const kontenWeb = bacaKonten();
    const daftarPendaftar = bacaPendaftar();
    const botCfg = kontenWeb.chatbotConfig || {};

    const konteksPengetahuan = `
[INFORMASI UMUM EKSKUL]
- Nama Ekskul: ${kontenWeb.info.nama}
- Tagline: ${kontenWeb.info.tagline}
- Deskripsi: ${kontenWeb.info.deskripsi}
- Jadwal Pertemuan: ${kontenWeb.info.jadwal}
- Lokasi Markas: ${kontenWeb.info.tempat}

[INSTRUKSI & INFO KHUSUS DARI ADMIN REDAKSI]
${botCfg.infoTambahan || 'Tidak ada catatan tambahan.'}

[DIVISI YANG TERSEDIA]
- Kepenulisan & Berita
- Fotografi Jurnalistik
- Videografi & Penyiaran
- Desain Grafis & Mading

[ANGGOTA & PENGURUS REDAKSI]
${kontenWeb.anggota.map((a: Record<string, string>) => `- ${a.nama} (${a.jabatan} - Divisi ${a.divisi}, Kelas ${a.kelas})`).join('\n')}

[KARYA JURNAL & GALERI]
${kontenWeb.galeri.map((g: Record<string, string>) => `- "${g.judul}" [${g.kategori}, ${g.tanggal}]: ${g.ringkasan}`).join('\n')}

[EVENT & AGENDA JURNALISTIK]
${kontenWeb.events.map((e: Record<string, string>) => `- ${e.nama} | Tanggal: ${e.tanggal} | Lokasi: ${e.lokasi} | Status: ${e.status} | Info: ${e.deskripsi}`).join('\n')}

[STATUS PENDAFTARAN]
- Cara daftar: Mengisi formulir pada channel #daftar-anggota di server Lensa Muda.
- Total pendaftar masuk: ${daftarPendaftar.length} orang.
`;

    const contents = [
      ...history,
      { role: 'user', parts: [{ text: message }] },
    ];

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents,
      config: {
        systemInstruction: `Kamu adalah Asisten Redaksi AI untuk server komunitas ${kontenWeb.info.nama}.

GAYA BAHASA YANG DIATUR ADMIN:
${botCfg.gayaBahasa || 'Ramah, informatif, dan ringkas.'}

ATURAN INTERAKSI & FORMAT:
1. LANGSUNG KE JAWABAN: Jangan mengulang salam pembuka ("Halo!", "Hai!") atau memperkenalkan diri lagi karena sapaan awal sudah tampil di channel #tanya-redaksi.
2. TATA TULISAN RAPI:
  - Gunakan paragraf pendek (maksimal 2-3 kalimat).
  - Gunakan poin daftar ("- ") untuk rincian jadwal, divisi, anggota, event, atau langkah pendaftaran.
  - Gunakan **teks tebal** untuk kata kunci penting.
3. BATASAN PENGETAHUAN:
  - Jawab HANYA berdasarkan DATA RESMI WEBSITE dan INFO KHUSUS DARI ADMIN REDAKSI di bawah ini.
  - Jangan membocorkan data pribadi pendaftar (nomor WA/email).
  - Jika pertanyaan di luar topik atau belum ada di data, sampaikan dengan sopan bahwa informasi tersebut belum tersedia.

${konteksPengetahuan}`,
      },
    });

    res.json({ reply: response.text || 'Tidak ada respons dari asisten.' });
  } catch (error) {
    console.error('Error Gemini API:', error);
    const errMessage = error instanceof Error ? error.message : 'Terjadi kesalahan saat menghubungi Gemini API.';
    res.status(500).json({
      reply: `Maaf, asisten redaksi mengalami kendala teknis: ${errMessage}`,
    });
  }
});

// ==========================================
// VITE / PRODUCTION STATIC SERVING
// ==========================================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use('/src/assets', express.static(path.join(distPath, 'src/assets')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Lensa Muda berjalan di http://0.0.0.0:${PORT}`);
  });
}

startServer();
