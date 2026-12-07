import React, { useState } from 'react';
import {
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  Hash,
  ArrowLeft,
  AlertTriangle,
  Pencil,
  X,
} from 'lucide-react';
import type { AdminChannelId, GaleriItem, KontenData, PendaftarItem } from '../types';

interface AdminServerViewProps {
  channel: AdminChannelId;
  authenticated: boolean;
  adminPin: string;
  konten: KontenData;
  pendaftar: PendaftarItem[];
  onLoginSuccess: (pin: string) => void;
  onRefreshAll: () => Promise<void>;
  onBackToPublic: () => void;
}

interface ConfirmState {
  title: string;
  description: string;
  onConfirm: () => Promise<void>;
}

interface EditingGaleriState {
  id: string | number;
  judul: string;
  kategori: string;
  tanggal: string;
  penulis: string;
  gambar: string;
  ringkasan: string;
}

export const AdminServerView: React.FC<AdminServerViewProps> = ({
  channel,
  authenticated,
  adminPin,
  konten,
  pendaftar,
  onLoginSuccess,
  onRefreshAll,
  onBackToPublic,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmModal, setConfirmModal] = useState<ConfirmState | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  // Per-applicant inline inputs
  const [jabatanMap, setJabatanMap] = useState<Record<string, string>>({});
  const [catatanMap, setCatatanMap] = useState<Record<string, string>>({});

  // Content forms
  const [galeriForm, setGaleriForm] = useState({
    judul: '',
    kategori: '',
    tanggal: '',
    penulis: '',
    gambar: '',
    ringkasan: '',
  });
  const [editingGaleri, setEditingGaleri] = useState<EditingGaleriState | null>(null);

  const [eventForm, setEventForm] = useState({
    nama: '',
    tanggal: '',
    lokasi: '',
    status: 'Akan Datang',
    deskripsi: '',
  });
  const [anggotaForm, setAnggotaForm] = useState({
    nama: '',
    jabatan: '',
    divisi: '',
    kelas: '',
  });
  const [cfgForm, setCfgForm] = useState({
    jadwal: konten.info.jadwal,
    tempat: konten.info.tempat,
    gayaBahasa: konten.chatbotConfig.gayaBahasa,
    infoTambahan: konten.chatbotConfig.infoTambahan,
  });

  React.useEffect(() => {
    setCfgForm({
      jadwal: konten.info.jadwal,
      tempat: konten.info.tempat,
      gayaBahasa: konten.chatbotConfig.gayaBahasa,
      infoTambahan: konten.chatbotConfig.infoTambahan,
    });
  }, [konten]);

  function showToast(ok: boolean, text: string) {
    setToast({ ok, text });
  }

  function authHeaders() {
    return {
      'Content-Type': 'application/json',
      'x-admin-pin': adminPin,
    };
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginErr('');
    setLoginBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinInput.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        onLoginSuccess(pinInput.trim());
        setPinInput('');
      } else {
        setLoginErr(data.message || 'PIN Admin tidak sesuai.');
      }
    } catch {
      setLoginErr('Gagal terhubung ke server.');
    } finally {
      setLoginBusy(false);
    }
  }

  async function handleApplicantDecision(id: string | number, aksi: 'terima' | 'tolak') {
    const key = String(id);
    const jabatan = (jabatanMap[key] ?? 'Anggota Muda').trim() || 'Anggota Muda';
    const catatanAdmin = (catatanMap[key] ?? '').trim();
    setBusyAction(true);
    try {
      const res = await fetch(`/api/admin/pendaftar/${encodeURIComponent(key)}/aksi`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ aksi, jabatan, catatanAdmin }),
      });
      const result = await res.json();
      showToast(Boolean(result.success), result.message || 'Selesai diproses.');
      if (result.success) {
        await onRefreshAll();
      }
    } catch {
      showToast(false, 'Terjadi kesalahan saat memproses pendaftar.');
    } finally {
      setBusyAction(false);
    }
  }

  function requestDeleteApplicant(id: string | number, nama: string) {
    setConfirmModal({
      title: 'Hapus Riwayat Pendaftar',
      description: `Yakin ingin menghapus data pendaftaran atas nama "${nama}"? Tindakan ini tidak dapat dibatalkan.`,
      onConfirm: async () => {
        const res = await fetch(`/api/admin/pendaftar/${encodeURIComponent(String(id))}`, {
          method: 'DELETE',
          headers: authHeaders(),
        });
        const result = await res.json();
        showToast(Boolean(result.success), result.message || 'Dihapus.');
        if (result.success) await onRefreshAll();
      },
    });
  }

  function requestDeleteContent(tipe: 'galeri' | 'events' | 'anggota', id: string | number, label: string) {
    setConfirmModal({
      title: 'Hapus Item Konten',
      description: `Yakin ingin menghapus "${label}" dari daftar ${tipe}?`,
      onConfirm: async () => {
        const res = await fetch(`/api/admin/hapus/${encodeURIComponent(tipe)}/${encodeURIComponent(String(id))}`, {
          method: 'DELETE',
          headers: authHeaders(),
        });
        const result = await res.json();
        showToast(Boolean(result.success), result.message || 'Data dihapus.');
        if (result.success) await onRefreshAll();
      },
    });
  }

  function openEditGaleri(item: GaleriItem, idx: number) {
    setEditingGaleri({
      id: item.id ?? idx,
      judul: item.judul || '',
      kategori: item.kategori || '',
      tanggal: item.tanggal || '',
      penulis: item.penulis || '',
      gambar: item.gambar || '',
      ringkasan: item.ringkasan || '',
    });
  }

  async function handleUpdateGaleri(e: React.FormEvent) {
    e.preventDefault();
    if (!editingGaleri) return;
    setBusyAction(true);
    try {
      const res = await fetch(`/api/galeri/${encodeURIComponent(String(editingGaleri.id))}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          judul: editingGaleri.judul,
          kategori: editingGaleri.kategori,
          tanggal: editingGaleri.tanggal,
          penulis: editingGaleri.penulis,
          gambar: editingGaleri.gambar,
          ringkasan: editingGaleri.ringkasan,
        }),
      });
      const result = await res.json();
      showToast(Boolean(result.success), result.message || 'Postingan jurnal diperbarui.');
      if (result.success) {
        setEditingGaleri(null);
        await onRefreshAll();
      }
    } catch {
      showToast(false, 'Gagal memperbarui postingan jurnal.');
    } finally {
      setBusyAction(false);
    }
  }

  async function submitAdminForm(endpoint: string, payload: Record<string, string>, onReset: () => void) {
    setBusyAction(true);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      showToast(Boolean(result.success), result.message || 'Tersimpan.');
      if (result.success) {
        onReset();
        await onRefreshAll();
      }
    } catch {
      showToast(false, 'Gagal mengirim data ke server.');
    } finally {
      setBusyAction(false);
    }
  }

  // ==========================================
  // PIN LOGIN GATE
  // ==========================================
  if (!authenticated) {
    return (
      <div className="flex-1 overflow-y-auto discord-scroll flex items-center justify-center p-6 bg-[#d9dde4] text-[#101a1e]">
        <div className="w-full max-w-md bg-[#fefefe] rounded-[16px] shadow-[0_12px_36px_rgba(16,26,30,0.14)] border border-[#9da7ba] overflow-hidden">
          <div className="px-6 pt-6 pb-4 border-b border-[#9da7ba]">
            <div className="w-12 h-12 rounded-[16px] bg-[#4e8098] flex items-center justify-center text-[#fcf7f8] mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-[22px] font-extrabold text-[#101a1e] leading-tight">Panel Admin Redaksi</h1>
            <p className="text-sm text-[#475164] mt-1">
              Masukkan PIN pengurus redaksi untuk mengelola pendaftaran anggota, publikasi karya, dan asisten AI.
            </p>
          </div>

          <form onSubmit={handleLogin} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#101a1e] mb-1.5">PIN Pengurus Redaksi</label>
              <input
                type="password"
                required
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Masukkan PIN redaksi..."
                className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
              />
            </div>

            {loginErr && (
              <div className="p-2.5 rounded-[4px] bg-[#a31621] border border-[#81121b] text-xs font-medium text-[#fcf7f8]">
                {loginErr}
              </div>
            )}

            <button
              type="submit"
              disabled={loginBusy}
              className="w-full py-2.5 px-4 rounded-[4px] bg-[#4e8098] hover:bg-[#3e6779] disabled:opacity-60 text-[#fcf7f8] text-sm font-semibold transition-colors cursor-pointer"
            >
              {loginBusy ? 'Memverifikasi...' : 'Masuk ke Server Admin'}
            </button>

            <button
              type="button"
              onClick={onBackToPublic}
              className="w-full py-2 px-4 rounded-[4px] bg-[#eceef1] hover:bg-[#ced3dc] border border-[#9da7ba] text-[#101a1e] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#475164]" />
              Kembali ke Server Lensa Muda
            </button>
          </form>
        </div>
      </div>
    );
  }

  const menungguCount = pendaftar.filter((p) => (p.status || 'Menunggu') === 'Menunggu').length;
  const diterimaCount = pendaftar.filter((p) => p.status === 'Diterima').length;
  const ditolakCount = pendaftar.filter((p) => p.status === 'Ditolak').length;

  return (
    <div className="flex-1 overflow-y-auto discord-scroll p-6 sm:p-8 bg-[#d9dde4] text-[#101a1e]">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Toast Notification */}
        {toast && (
          <div
            className={`px-4 py-3 rounded-[8px] border flex items-center justify-between gap-3 text-sm font-medium ${
              toast.ok
                ? 'bg-[#d4e7f5] border-[#4e8098] text-[#0e293e]'
                : 'bg-[#a31621] border-[#81121b] text-[#fcf7f8]'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className={`text-xs underline cursor-pointer shrink-0 ${
                toast.ok ? 'text-[#0e293e] hover:text-[#101a1e]' : 'text-[#fcf7f8]/90 hover:text-[#fcf7f8]'
              }`}
            >
              Tutup
            </button>
          </div>
        )}

        {/* CHANNEL: #pendaftar-masuk */}
        {channel === 'pendaftar-masuk' && (
          <div className="space-y-6">
            <div className="bg-[#f5f6f8] rounded-[8px] border border-[#9da7ba] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-[20px] font-semibold text-[#101a1e] flex items-center gap-2">
                  <Hash className="w-5 h-5 text-[#a31621]" />
                  Daftar Calon Anggota Redaksi
                </h2>
                <p className="text-sm text-[#475164] mt-1">
                  Isi jabatan dan catatan surat pernyataan, lalu klik Terima atau Tolak untuk mengirim surat ke email
                  pendaftar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRefreshAll()}
                className="px-4 py-2 rounded-[4px] bg-[#4e8098] hover:bg-[#3e6779] text-[#fcf7f8] text-sm font-semibold flex items-center gap-2 shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh Data
              </button>
            </div>

            {/* Summary Row */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-[#fefefe] rounded-[8px] border border-[#9da7ba] p-4">
                <div className="text-xs text-[#475164] font-medium">Menunggu Seleksi</div>
                <div className="text-2xl font-bold text-[#4e8098] tabular-nums mt-1">{menungguCount}</div>
              </div>
              <div className="bg-[#fefefe] rounded-[8px] border border-[#9da7ba] p-4">
                <div className="text-xs text-[#475164] font-medium">Diterima</div>
                <div className="text-2xl font-bold text-[#2f4d5b] tabular-nums mt-1">{diterimaCount}</div>
              </div>
              <div className="bg-[#fefefe] rounded-[8px] border border-[#9da7ba] p-4">
                <div className="text-xs text-[#475164] font-medium">Ditolak</div>
                <div className="text-2xl font-bold text-[#a31621] tabular-nums mt-1">{ditolakCount}</div>
              </div>
            </div>

            {/* Applicant Cards */}
            {pendaftar.length === 0 ? (
              <div className="bg-[#fefefe] rounded-[8px] border border-[#9da7ba] p-8 text-center text-sm text-[#475164]">
                Belum ada pendaftar masuk saat ini.
              </div>
            ) : (
              <div className="space-y-4">
                {pendaftar.map((p) => {
                  const status = p.status || 'Menunggu';
                  const idKey = String(p.id);
                  const isPending = status === 'Menunggu';

                  return (
                    <div
                      key={idKey}
                      className="bg-[#fefefe] rounded-[8px] border border-[#9da7ba] p-5 space-y-4"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="text-[18px] font-semibold text-[#101a1e]">{p.nama}</h3>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-xs font-semibold ${
                                status === 'Diterima'
                                  ? 'bg-[#4e8098] text-[#fcf7f8]'
                                  : status === 'Ditolak'
                                  ? 'bg-[#a31621] text-[#fcf7f8]'
                                  : 'bg-[#d4e7f5] border border-[#90c2e7] text-[#0e293e]'
                              }`}
                            >
                              {status === 'Diterima' ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : status === 'Ditolak' ? (
                                <XCircle className="w-3.5 h-3.5" />
                              ) : (
                                <Clock className="w-3.5 h-3.5" />
                              )}
                              {status}
                            </span>
                          </div>
                          <p className="text-sm text-[#475164]">
                            Kelas: <strong className="text-[#101a1e]">{p.kelas}</strong> · Divisi:{' '}
                            <strong className="text-[#101a1e]">{p.divisi}</strong>
                          </p>
                          <p className="text-xs text-[#475164] tabular-nums">
                            Email: {p.email || '-'} · WA: {p.no_wa || '-'}
                          </p>
                          <p className="text-sm text-[#242932] italic pt-1">"{p.alasan || '-'}"</p>
                          {p.catatanAdmin && (
                            <p className="text-xs text-[#475164] pt-1">
                              <strong className="text-[#101a1e]">Catatan Terkirim:</strong> {p.catatanAdmin}
                            </p>
                          )}
                          {p.statusEmail && <p className="text-xs text-[#4e8098] font-medium">{p.statusEmail}</p>}
                        </div>

                        <button
                          type="button"
                          onClick={() => requestDeleteApplicant(p.id, p.nama)}
                          className="px-3 py-1.5 rounded-[4px] bg-[#a31621] hover:bg-[#81121b] text-[#fcf7f8] text-xs font-semibold flex items-center gap-1.5 self-start shrink-0 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </div>

                      {isPending && (
                        <div className="pt-4 border-t border-[#9da7ba]/60 grid sm:grid-cols-3 gap-3 items-end">
                          <div>
                            <label className="block text-xs font-semibold text-[#101a1e] mb-1">
                              Jabatan (jika diterima)
                            </label>
                            <input
                              type="text"
                              value={jabatanMap[idKey] ?? 'Anggota Muda'}
                              onChange={(e) => setJabatanMap({ ...jabatanMap, [idKey]: e.target.value })}
                              className="w-full px-3 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold text-[#101a1e] mb-1">
                              Pesan / Isi Surat Pernyataan untuk Email Pendaftar
                            </label>
                            <input
                              type="text"
                              value={catatanMap[idKey] ?? ''}
                              onChange={(e) => setCatatanMap({ ...catatanMap, [idKey]: e.target.value })}
                              placeholder="Contoh: Silakan datang ke Ruang Redaksi hari Rabu pukul 15.30 WIB..."
                              className="w-full px-3 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                            />
                          </div>
                          <div className="sm:col-span-3 flex flex-wrap gap-2 justify-end">
                            <button
                              type="button"
                              disabled={busyAction}
                              onClick={() => handleApplicantDecision(p.id, 'terima')}
                              className="px-4 py-2 rounded-[4px] bg-[#4e8098] hover:bg-[#3e6779] disabled:opacity-60 text-[#fcf7f8] text-sm font-semibold cursor-pointer"
                            >
                              Terima &amp; Kirim Surat ke Email
                            </button>
                            <button
                              type="button"
                              disabled={busyAction}
                              onClick={() => handleApplicantDecision(p.id, 'tolak')}
                              className="px-4 py-2 rounded-[4px] bg-[#a31621] hover:bg-[#81121b] disabled:opacity-60 text-[#fcf7f8] text-sm font-semibold cursor-pointer"
                            >
                              Tolak &amp; Kirim Surat ke Email
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* CHANNEL: #kelola-galeri */}
        {channel === 'kelola-galeri' && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-[#f5f6f8] rounded-[8px] border border-[#9da7ba] p-5 space-y-4">
              <h2 className="text-[20px] font-semibold text-[#101a1e]">Tambah Galeri Jurnal</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitAdminForm('/api/galeri', galeriForm, () =>
                    setGaleriForm({ judul: '', kategori: '', tanggal: '', penulis: '', gambar: '', ringkasan: '' })
                  );
                }}
                className="space-y-3"
              >
                <input
                  type="text"
                  required
                  placeholder="Judul berita / karya"
                  value={galeriForm.judul}
                  onChange={(e) => setGaleriForm({ ...galeriForm, judul: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
                <input
                  type="text"
                  required
                  placeholder="Kategori (misal: Berita Utama)"
                  value={galeriForm.kategori}
                  onChange={(e) => setGaleriForm({ ...galeriForm, kategori: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Penulis (opsional)"
                    value={galeriForm.penulis}
                    onChange={(e) => setGaleriForm({ ...galeriForm, penulis: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                  />
                  <input
                    type="text"
                    placeholder="Tanggal (opsional)"
                    value={galeriForm.tanggal}
                    onChange={(e) => setGaleriForm({ ...galeriForm, tanggal: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                  />
                </div>
                <input
                  type="text"
                  placeholder="URL / Path Gambar (opsional)"
                  value={galeriForm.gambar}
                  onChange={(e) => setGaleriForm({ ...galeriForm, gambar: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Ringkasan liputan atau karya..."
                  value={galeriForm.ringkasan}
                  onChange={(e) => setGaleriForm({ ...galeriForm, ringkasan: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
                <button
                  type="submit"
                  disabled={busyAction}
                  className="w-full py-2.5 rounded-[4px] bg-[#4e8098] hover:bg-[#3e6779] disabled:opacity-60 text-[#fcf7f8] text-sm font-semibold transition-colors cursor-pointer"
                >
                  Simpan Galeri
                </button>
              </form>
            </div>

            <div className="bg-[#f5f6f8] rounded-[8px] border border-[#9da7ba] p-5 space-y-3">
              <h3 className="text-[16px] font-semibold text-[#101a1e]">
                Galeri Tersimpan ({konten.galeri.length})
              </h3>
              <ul className="divide-y divide-[#9da7ba]/60 max-h-[420px] overflow-y-auto discord-scroll-thin">
                {konten.galeri.map((g, idx) => (
                  <li key={g.id ?? idx} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#101a1e] truncate">{g.judul}</p>
                      <p className="text-xs text-[#475164] truncate">
                        {g.kategori} · {g.tanggal}
                        {g.penulis ? ` · ${g.penulis}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditGaleri(g, idx)}
                        className="px-2.5 py-1 rounded-[4px] bg-[#4e8098] hover:bg-[#3e6779] text-[#fcf7f8] text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => requestDeleteContent('galeri', g.id ?? idx, g.judul)}
                        className="px-2.5 py-1 rounded-[4px] bg-[#a31621] hover:bg-[#81121b] text-[#fcf7f8] text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* CHANNEL: #kelola-event */}
        {channel === 'kelola-event' && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-[#f5f6f8] rounded-[8px] border border-[#9da7ba] p-5 space-y-4">
              <h2 className="text-[20px] font-semibold text-[#101a1e]">Tambah Event Jurnalistik</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitAdminForm('/api/events', eventForm, () =>
                    setEventForm({ nama: '', tanggal: '', lokasi: '', status: 'Akan Datang', deskripsi: '' })
                  );
                }}
                className="space-y-3"
              >
                <input
                  type="text"
                  required
                  placeholder="Nama event / workshop"
                  value={eventForm.nama}
                  onChange={(e) => setEventForm({ ...eventForm, nama: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
                <input
                  type="text"
                  required
                  placeholder="Tanggal pelaksanaan"
                  value={eventForm.tanggal}
                  onChange={(e) => setEventForm({ ...eventForm, tanggal: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
                <input
                  type="text"
                  required
                  placeholder="Lokasi kegiatan"
                  value={eventForm.lokasi}
                  onChange={(e) => setEventForm({ ...eventForm, lokasi: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
                <select
                  value={eventForm.status}
                  onChange={(e) => setEventForm({ ...eventForm, status: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                >
                  <option value="Akan Datang">Akan Datang</option>
                  <option value="Selesai">Selesai</option>
                </select>
                <textarea
                  rows={3}
                  placeholder="Deskripsi singkat event..."
                  value={eventForm.deskripsi}
                  onChange={(e) => setEventForm({ ...eventForm, deskripsi: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
                <button
                  type="submit"
                  disabled={busyAction}
                  className="w-full py-2.5 rounded-[4px] bg-[#4e8098] hover:bg-[#3e6779] disabled:opacity-60 text-[#fcf7f8] text-sm font-semibold transition-colors cursor-pointer"
                >
                  Simpan Event
                </button>
              </form>
            </div>

            <div className="bg-[#f5f6f8] rounded-[8px] border border-[#9da7ba] p-5 space-y-3">
              <h3 className="text-[16px] font-semibold text-[#101a1e]">
                Event Tersimpan ({konten.events.length})
              </h3>
              <ul className="divide-y divide-[#9da7ba]/60 max-h-[420px] overflow-y-auto discord-scroll-thin">
                {konten.events.map((ev, idx) => (
                  <li key={ev.id ?? idx} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#101a1e] truncate">{ev.nama}</p>
                      <p className="text-xs text-[#475164] truncate">
                        {ev.status} · {ev.tanggal} · {ev.lokasi}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => requestDeleteContent('events', ev.id ?? idx, ev.nama)}
                      className="px-2.5 py-1 rounded-[4px] bg-[#a31621] hover:bg-[#81121b] text-[#fcf7f8] text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                    >
                      Hapus
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* CHANNEL: #kelola-anggota */}
        {channel === 'kelola-anggota' && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-[#f5f6f8] rounded-[8px] border border-[#9da7ba] p-5 space-y-4">
              <h2 className="text-[20px] font-semibold text-[#101a1e]">Tambah Anggota Manual</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitAdminForm('/api/anggota', anggotaForm, () =>
                    setAnggotaForm({ nama: '', jabatan: '', divisi: '', kelas: '' })
                  );
                }}
                className="space-y-3"
              >
                <input
                  type="text"
                  required
                  placeholder="Nama anggota"
                  value={anggotaForm.nama}
                  onChange={(e) => setAnggotaForm({ ...anggotaForm, nama: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
                <input
                  type="text"
                  required
                  placeholder="Jabatan (misal: Reporter / Editor)"
                  value={anggotaForm.jabatan}
                  onChange={(e) => setAnggotaForm({ ...anggotaForm, jabatan: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
                <input
                  type="text"
                  required
                  placeholder="Divisi"
                  value={anggotaForm.divisi}
                  onChange={(e) => setAnggotaForm({ ...anggotaForm, divisi: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
                <input
                  type="text"
                  required
                  placeholder="Kelas (misal: XI IPA 1)"
                  value={anggotaForm.kelas}
                  onChange={(e) => setAnggotaForm({ ...anggotaForm, kelas: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
                <button
                  type="submit"
                  disabled={busyAction}
                  className="w-full py-2.5 rounded-[4px] bg-[#4e8098] hover:bg-[#3e6779] disabled:opacity-60 text-[#fcf7f8] text-sm font-semibold transition-colors cursor-pointer"
                >
                  Simpan Anggota
                </button>
              </form>
            </div>

            <div className="bg-[#f5f6f8] rounded-[8px] border border-[#9da7ba] p-5 space-y-3">
              <h3 className="text-[16px] font-semibold text-[#101a1e]">
                Anggota Terdaftar ({konten.anggota.length})
              </h3>
              <ul className="divide-y divide-[#9da7ba]/60 max-h-[420px] overflow-y-auto discord-scroll-thin">
                {konten.anggota.map((a, idx) => (
                  <li key={a.id ?? idx} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#101a1e] truncate">
                        {a.nama} ({a.jabatan})
                      </p>
                      <p className="text-xs text-[#475164] truncate">
                        Divisi {a.divisi} · {a.kelas}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => requestDeleteContent('anggota', a.id ?? idx, a.nama)}
                      className="px-2.5 py-1 rounded-[4px] bg-[#a31621] hover:bg-[#81121b] text-[#fcf7f8] text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                    >
                      Hapus
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* CHANNEL: #pengaturan-ai */}
        {channel === 'pengaturan-ai' && (
          <div className="bg-[#f5f6f8] rounded-[8px] border border-[#9da7ba] p-6 max-w-3xl space-y-5">
            <div className="border-b border-[#9da7ba] pb-3">
              <h2 className="text-[20px] font-semibold text-[#101a1e]">Pengaturan Chatbot &amp; Informasi Ekskul</h2>
              <p className="text-sm text-[#475164] mt-1">
                Atur gaya bahasa asisten AI, informasi tambahan, serta jadwal dan lokasi kegiatan redaksi.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitAdminForm('/api/admin/chatbot-config', cfgForm, () => {});
              }}
              className="space-y-4"
            >
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#101a1e] mb-1.5">Jadwal Rutin Ekskul</label>
                  <input
                    type="text"
                    value={cfgForm.jadwal}
                    onChange={(e) => setCfgForm({ ...cfgForm, jadwal: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101a1e] mb-1.5">Lokasi / Markas</label>
                  <input
                    type="text"
                    value={cfgForm.tempat}
                    onChange={(e) => setCfgForm({ ...cfgForm, tempat: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101a1e] mb-1.5">Gaya Bahasa Chatbot</label>
                <input
                  type="text"
                  value={cfgForm.gayaBahasa}
                  onChange={(e) => setCfgForm({ ...cfgForm, gayaBahasa: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101a1e] mb-1.5">
                  Pengetahuan / Info Tambahan untuk Chatbot
                </label>
                <textarea
                  rows={4}
                  value={cfgForm.infoTambahan}
                  onChange={(e) => setCfgForm({ ...cfgForm, infoTambahan: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
              </div>

              <button
                type="submit"
                disabled={busyAction}
                className="px-5 py-2.5 rounded-[4px] bg-[#4e8098] hover:bg-[#3e6779] disabled:opacity-60 text-[#fcf7f8] text-sm font-semibold transition-colors cursor-pointer"
              >
                Simpan Pengaturan
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Edit Postingan Jurnal Modal */}
      {editingGaleri && (
        <div
          className="fixed inset-0 z-50 bg-[#101a1e]/50 flex items-center justify-center p-4"
          onClick={() => setEditingGaleri(null)}
        >
          <div
            className="w-full max-w-lg bg-[#fefefe] rounded-[16px] shadow-[0_16px_48px_rgba(16,26,30,0.28)] border border-[#9da7ba] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#e2e5eb] border-b border-[#9da7ba]">
              <div className="flex items-center gap-2">
                <Pencil className="w-4 h-4 text-[#4e8098]" />
                <h3 className="text-[16px] font-bold text-[#101a1e]">Edit Postingan Jurnal</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingGaleri(null)}
                className="p-1.5 rounded-[4px] text-[#475164] hover:text-[#101a1e] hover:bg-[#ced3dc] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateGaleri} className="p-6 space-y-3.5 max-h-[80vh] overflow-y-auto discord-scroll">
              <div>
                <label className="block text-xs font-semibold text-[#101a1e] mb-1">Judul Berita / Karya *</label>
                <input
                  type="text"
                  required
                  value={editingGaleri.judul}
                  onChange={(e) => setEditingGaleri({ ...editingGaleri, judul: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#101a1e] mb-1">Kategori *</label>
                  <input
                    type="text"
                    required
                    value={editingGaleri.kategori}
                    onChange={(e) => setEditingGaleri({ ...editingGaleri, kategori: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101a1e] mb-1">Penulis</label>
                  <input
                    type="text"
                    value={editingGaleri.penulis}
                    onChange={(e) => setEditingGaleri({ ...editingGaleri, penulis: e.target.value })}
                    placeholder="Redaksi Lensa Muda"
                    className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#101a1e] mb-1">Tanggal Publikasi</label>
                  <input
                    type="text"
                    value={editingGaleri.tanggal}
                    onChange={(e) => setEditingGaleri({ ...editingGaleri, tanggal: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101a1e] mb-1">URL / Path Gambar</label>
                  <input
                    type="text"
                    value={editingGaleri.gambar}
                    onChange={(e) => setEditingGaleri({ ...editingGaleri, gambar: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101a1e] mb-1">Ringkasan Liputan *</label>
                <textarea
                  required
                  rows={4}
                  value={editingGaleri.ringkasan}
                  onChange={(e) => setEditingGaleri({ ...editingGaleri, ringkasan: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingGaleri(null)}
                  className="px-4 py-2 rounded-[4px] bg-[#eceef1] hover:bg-[#ced3dc] border border-[#9da7ba] text-[#101a1e] text-sm font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busyAction}
                  className="px-4 py-2 rounded-[4px] bg-[#4e8098] hover:bg-[#3e6779] disabled:opacity-60 text-[#fcf7f8] text-sm font-semibold cursor-pointer"
                >
                  {busyAction ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal && (
        <div
          className="fixed inset-0 z-50 bg-[#101a1e]/50 flex items-center justify-center p-4"
          onClick={() => setConfirmModal(null)}
        >
          <div
            className="w-full max-w-md bg-[#fefefe] rounded-[16px] shadow-[0_16px_48px_rgba(16,26,30,0.28)] border border-[#9da7ba] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 space-y-3">
              <div className="flex items-center gap-2.5 text-[#a31621]">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="text-[18px] font-bold text-[#101a1e]">{confirmModal.title}</h3>
              </div>
              <p className="text-sm text-[#475164] leading-relaxed">{confirmModal.description}</p>
            </div>
            <div className="px-6 py-4 bg-[#e2e5eb] border-t border-[#9da7ba] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 rounded-[4px] bg-[#eceef1] hover:bg-[#ced3dc] border border-[#9da7ba] text-[#101a1e] text-sm font-medium cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmModal.onConfirm;
                  setConfirmModal(null);
                  await fn();
                }}
                className="px-4 py-2 rounded-[4px] bg-[#a31621] hover:bg-[#81121b] text-[#fcf7f8] text-sm font-semibold cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
