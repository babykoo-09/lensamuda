import React, { useCallback, useEffect, useState } from 'react';
import { Hash, Menu, Search, Users, X } from 'lucide-react';
import type { AdminChannelId, KontenData, PendaftarItem, PublicChannelId, ServerId } from './types';
import { ServerSidebar } from './components/ServerSidebar';
import { ChannelSidebar } from './components/ChannelSidebar';
import { PublicChannels } from './components/PublicChannels';
import { MemberListSidebar } from './components/MemberListSidebar';
import { AdminServerView } from './components/AdminServerView';

const DEFAULT_KONTEN: KontenData = {
  info: {
    nama: 'Pers Sekolah - Lensa Muda',
    tagline: 'Suara Kritis, Kreatif, dan Inspiratif Pelajar',
    deskripsi:
      'Ekstrakurikuler Jurnalistik adalah wadah bagi siswa yang memiliki minat di bidang kepenulisan berita, fotografi jurnalistik, videografi, desain majalah dinding (mading), dan penyiaran sekolah.',
    jadwal: 'Setiap Rabu & Jumat, Pukul 15.30 - 17.00 WIB',
    tempat: 'Ruang Redaksi / Perpustakaan Lt. 2',
  },
  anggota: [],
  galeri: [],
  events: [],
  chatbotConfig: {
    gayaBahasa: 'Ramah, informatif, ringkas, dan profesional ala pelajar jurnalistik.',
    infoTambahan: '',
  },
};

const PUBLIC_CHANNEL_TOPICS: Record<PublicChannelId, string> = {
  'profil-redaksi': 'Profil ekstrakurikuler, jadwal latihan, markas redaksi, dan divisi utama.',
  'galeri-jurnal': 'Dokumentasi liputan berita, fotografi jurnalistik, dan karya tulis siswa.',
  'agenda-event': 'Jadwal workshop, pelatihan wawancara, dan agenda redaksi mendatang.',
  'tim-redaksi': 'Pengurus inti dan anggota muda aktif di setiap divisi Lensa Muda.',
  'daftar-anggota': 'Formulir pendaftaran calon anggota baru Pers Sekolah Lensa Muda.',
  'tanya-redaksi': 'Tanya Asisten Redaksi AI seputar jadwal, divisi, event, dan pendaftaran.',
};

const ADMIN_CHANNEL_TOPICS: Record<AdminChannelId, string> = {
  'pendaftar-masuk': 'Verifikasi calon anggota dan kirim surat keputusan resmi melalui email.',
  'kelola-galeri': 'Terbitkan, sunting, atau hapus arsip postingan galeri jurnal.',
  'kelola-event': 'Kelola jadwal workshop dan agenda kegiatan redaksi.',
  'kelola-anggota': 'Tambahkan atau perbarui daftar pengurus dan anggota redaksi.',
  'pengaturan-ai': 'Konfigurasi gaya bahasa asisten AI, jadwal rutin, dan markas redaksi.',
};

export default function App() {
  const initialIsAdminPath =
    typeof window !== 'undefined' &&
    (window.location.pathname.includes('admin') || window.location.hash.includes('admin'));

  const [activeServer, setActiveServer] = useState<ServerId>(initialIsAdminPath ? 'admin-redaksi' : 'lensa-muda');
  const [activePublicChannel, setActivePublicChannel] = useState<PublicChannelId>('profil-redaksi');
  const [activeAdminChannel, setActiveAdminChannel] = useState<AdminChannelId>('pendaftar-masuk');

  const [konten, setKonten] = useState<KontenData>(DEFAULT_KONTEN);
  const [pendaftar, setPendaftar] = useState<PendaftarItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Admin auth
  const [adminPin, setAdminPin] = useState<string>(() => sessionStorage.getItem('adminPin') || '');
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);

  // Search & UI drawers
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchTarget, setSearchTarget] = useState<'semua' | 'berita' | 'divisi'>('semua');
  const [showMemberList, setShowMemberList] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Reaction tracking per browser session
  const [userReactions, setUserReactions] = useState<Record<string, string[]>>({});

  // Read/unread notification tracking so opened channels clear their unread badges
  const [seenCounts, setSeenCounts] = useState<{
    galeri: number;
    events: number;
    pending: number;
  }>(() => {
    try {
      const saved = localStorage.getItem('lensa_muda_seen_counts');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          galeri: Number(parsed.galeri) || 0,
          events: Number(parsed.events) || 0,
          pending: Number(parsed.pending) || 0,
        };
      }
    } catch {
      // ignore storage errors
    }
    return { galeri: 0, events: 0, pending: 0 };
  });

  const updateSeenCounts = useCallback(
    (updater: (prev: { galeri: number; events: number; pending: number }) => { galeri: number; events: number; pending: number }) => {
      setSeenCounts((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem('lensa_muda_seen_counts', JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
    },
    []
  );

  const loadContent = useCallback(async () => {
    try {
      const res = await fetch(`/api/content?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setKonten(data);
      }
    } catch (err) {
      console.error('Gagal memuat konten:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPendaftar = useCallback(
    async (pinOverride?: string) => {
      const activePin = pinOverride ?? adminPin;
      if (!activePin) return;
      try {
        const res = await fetch(`/api/admin/pendaftar?t=${Date.now()}`, {
          headers: { 'Content-Type': 'application/json', 'x-admin-pin': activePin },
          cache: 'no-store',
        });
        if (res.ok) {
          const result = await res.json();
          if (result.success && Array.isArray(result.data)) {
            setPendaftar(result.data);
          }
        }
      } catch (err) {
        console.error('Gagal memuat pendaftar:', err);
      }
    },
    [adminPin]
  );

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  useEffect(() => {
    if (!adminPin) return;
    fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: adminPin }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setAdminAuthenticated(true);
          loadPendaftar(adminPin);
        } else {
          sessionStorage.removeItem('adminPin');
          setAdminPin('');
          setAdminAuthenticated(false);
        }
      })
      .catch(() => {});
  }, [adminPin, loadPendaftar]);

  const pendingCount = adminAuthenticated
    ? pendaftar.filter((p) => (p.status || 'Menunggu') === 'Menunggu').length
    : 0;

  // Automatically mark channel notifications as read once opened
  useEffect(() => {
    if (loading) return;
    updateSeenCounts((prev) => {
      let nextGaleri = Math.min(prev.galeri, konten.galeri.length);
      let nextEvents = Math.min(prev.events, konten.events.length);
      let nextPending = Math.min(prev.pending, pendingCount);

      if (activeServer === 'lensa-muda') {
        if (activePublicChannel === 'galeri-jurnal') nextGaleri = konten.galeri.length;
        if (activePublicChannel === 'agenda-event') nextEvents = konten.events.length;
      } else if (activeServer === 'admin-redaksi' && adminAuthenticated) {
        if (activeAdminChannel === 'pendaftar-masuk') nextPending = pendingCount;
      }

      if (nextGaleri === prev.galeri && nextEvents === prev.events && nextPending === prev.pending) {
        return prev;
      }
      return { galeri: nextGaleri, events: nextEvents, pending: nextPending };
    });
  }, [
    loading,
    activeServer,
    activePublicChannel,
    activeAdminChannel,
    adminAuthenticated,
    konten.galeri.length,
    konten.events.length,
    pendingCount,
    updateSeenCounts,
  ]);

  function handleAdminLoginSuccess(pin: string) {
    sessionStorage.setItem('adminPin', pin);
    setAdminPin(pin);
    setAdminAuthenticated(true);
    loadPendaftar(pin);
  }

  function handleAdminLogout() {
    sessionStorage.removeItem('adminPin');
    setAdminPin('');
    setAdminAuthenticated(false);
    setPendaftar([]);
    setActiveServer('lensa-muda');
  }

  async function handleRefreshAll() {
    await Promise.all([loadContent(), loadPendaftar()]);
  }

  async function handleToggleReaction(tipe: 'galeri' | 'events', id: number | string, emoji: string) {
    const key = `${tipe}-${id}`;
    const current = userReactions[key] || [];
    const alreadyReacted = current.includes(emoji);
    const delta = alreadyReacted ? -1 : 1;

    setUserReactions((prev) => ({
      ...prev,
      [key]: alreadyReacted ? current.filter((e) => e !== emoji) : [...current, emoji],
    }));

    setKonten((prev) => ({
      ...prev,
      [tipe]: prev[tipe].map((item) => {
        if (String(item.id) !== String(id)) return item;
        const nextReactions = { ...(item.reactions || {}) };
        nextReactions[emoji] = Math.max(0, (nextReactions[emoji] || 0) + delta);
        return { ...item, reactions: nextReactions };
      }),
    }));

    try {
      await fetch(`/api/react/${tipe}/${encodeURIComponent(String(id))}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emoji, delta }),
      });
    } catch {
      // ignore transient reaction sync error
    }
  }

  function handleSearchChange(val: string) {
    setSearchKeyword(val);
    if (val.trim() && activeServer === 'lensa-muda') {
      if (searchTarget === 'divisi' && activePublicChannel !== 'tim-redaksi') {
        setActivePublicChannel('tim-redaksi');
      } else if (
        searchTarget === 'berita' &&
        activePublicChannel !== 'galeri-jurnal' &&
        activePublicChannel !== 'agenda-event'
      ) {
        setActivePublicChannel('galeri-jurnal');
      }
    }
  }

  const unreadGaleriBadge =
    activeServer === 'lensa-muda' && activePublicChannel === 'galeri-jurnal'
      ? 0
      : Math.max(0, konten.galeri.length - seenCounts.galeri);

  const unreadEventBadge =
    activeServer === 'lensa-muda' && activePublicChannel === 'agenda-event'
      ? 0
      : Math.max(0, konten.events.length - seenCounts.events);

  const unreadPendingBadge =
    !adminAuthenticated || (activeServer === 'admin-redaksi' && activeAdminChannel === 'pendaftar-masuk')
      ? 0
      : Math.max(0, pendingCount - seenCounts.pending);

  const currentChannelName =
    activeServer === 'lensa-muda' ? activePublicChannel : activeAdminChannel;
  const currentChannelTopic =
    activeServer === 'lensa-muda'
      ? PUBLIC_CHANNEL_TOPICS[activePublicChannel]
      : ADMIN_CHANNEL_TOPICS[activeAdminChannel];

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#d9dde4] text-[#101a1e]">
      {/* Desktop Left Navigation: 72px Server Rail + 240px Channel Sidebar */}
      <div className="hidden md:flex h-full shrink-0">
        <ServerSidebar
          activeServer={activeServer}
          activePublicChannel={activePublicChannel}
          galeriBadge={unreadGaleriBadge}
          eventBadge={unreadEventBadge}
          pendingBadge={unreadPendingBadge}
          onSelectPublicChannel={(ch) => setActivePublicChannel(ch)}
          onSelectServer={(srv) => setActiveServer(srv)}
        />
        <ChannelSidebar
          activeServer={activeServer}
          activePublicChannel={activePublicChannel}
          activeAdminChannel={activeAdminChannel}
          info={konten.info}
          anggota={konten.anggota}
          galeriBadge={unreadGaleriBadge}
          eventBadge={unreadEventBadge}
          pendingBadge={unreadPendingBadge}
          adminAuthenticated={adminAuthenticated}
          onSelectPublicChannel={(ch) => setActivePublicChannel(ch)}
          onSelectAdminChannel={(ch) => setActiveAdminChannel(ch)}
          onSelectServer={(srv) => setActiveServer(srv)}
          onSelectMember={(nama) => {
            setSearchTarget('divisi');
            setSearchKeyword(nama);
            setActivePublicChannel('tim-redaksi');
          }}
          onAdminLogout={handleAdminLogout}
        />
      </div>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#101a1e]/45 flex md:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <div className="flex h-full" onClick={(e) => e.stopPropagation()}>
            <ServerSidebar
              activeServer={activeServer}
              activePublicChannel={activePublicChannel}
              galeriBadge={unreadGaleriBadge}
              eventBadge={unreadEventBadge}
              pendingBadge={unreadPendingBadge}
              onSelectPublicChannel={(ch) => {
                setActivePublicChannel(ch);
                setMobileNavOpen(false);
              }}
              onSelectServer={(srv) => {
                setActiveServer(srv);
              }}
            />
            <ChannelSidebar
              activeServer={activeServer}
              activePublicChannel={activePublicChannel}
              activeAdminChannel={activeAdminChannel}
              info={konten.info}
              anggota={konten.anggota}
              galeriBadge={unreadGaleriBadge}
              eventBadge={unreadEventBadge}
              pendingBadge={unreadPendingBadge}
              adminAuthenticated={adminAuthenticated}
              onSelectPublicChannel={(ch) => {
                setActivePublicChannel(ch);
                setMobileNavOpen(false);
              }}
              onSelectAdminChannel={(ch) => {
                setActiveAdminChannel(ch);
                setMobileNavOpen(false);
              }}
              onSelectServer={(srv) => setActiveServer(srv)}
              onSelectMember={(nama) => {
                setSearchTarget('divisi');
                setSearchKeyword(nama);
                setActivePublicChannel('tim-redaksi');
                setMobileNavOpen(false);
              }}
              onAdminLogout={() => {
                handleAdminLogout();
                setMobileNavOpen(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full bg-[#d9dde4]">
        {/* Channel Top Header (48px height) */}
        <header className="h-12 px-4 sm:px-6 flex items-center justify-between gap-3 border-b border-[#9da7ba] shrink-0 bg-[#e2e5eb]">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Buka Menu Channel"
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden p-1.5 -ml-1.5 rounded-[4px] text-[#475164] hover:text-[#101a1e] hover:bg-[#ced3dc] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Hash className="w-5 h-5 text-[#4e8098] shrink-0" />
            <h2 className="font-bold text-[15px] text-[#101a1e] whitespace-nowrap shrink-0">
              {currentChannelName}
            </h2>
            <span className="hidden lg:inline-block w-[1px] h-4 bg-[#9da7ba] mx-1.5 shrink-0" />
            <p className="hidden lg:block text-[13px] text-[#475164] truncate">{currentChannelTopic}</p>
          </div>

          {/* Search & Member List Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            {activeServer === 'lensa-muda' && (
              <div className="hidden sm:flex items-center bg-[#e9f3fa] rounded-[4px] px-2.5 py-1 gap-1.5 border border-[#9da7ba]">
                <select
                  aria-label="Filter target pencarian"
                  value={searchTarget}
                  onChange={(e) => {
                    const next = e.target.value as 'semua' | 'berita' | 'divisi';
                    setSearchTarget(next);
                    if (next === 'berita') setActivePublicChannel('galeri-jurnal');
                    if (next === 'divisi') setActivePublicChannel('tim-redaksi');
                  }}
                  className="bg-transparent text-xs font-medium text-[#101a1e] outline-none cursor-pointer"
                >
                  <option value="semua" className="bg-[#fefefe] text-[#101a1e]">
                    Semua
                  </option>
                  <option value="berita" className="bg-[#fefefe] text-[#101a1e]">
                    Berita
                  </option>
                  <option value="divisi" className="bg-[#fefefe] text-[#101a1e]">
                    Divisi
                  </option>
                </select>
                <span className="w-[1px] h-3.5 bg-[#9da7ba]" />
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && searchKeyword.trim()) {
                      if (searchTarget === 'divisi') {
                        setActivePublicChannel('tim-redaksi');
                      } else {
                        setActivePublicChannel('galeri-jurnal');
                      }
                    }
                  }}
                  placeholder="Cari berita atau divisi..."
                  className="w-36 lg:w-48 bg-transparent text-xs text-[#101a1e] placeholder-[#475164] outline-none"
                />
                {searchKeyword ? (
                  <button
                    type="button"
                    aria-label="Reset pencarian"
                    onClick={() => setSearchKeyword('')}
                    className="text-[#475164] hover:text-[#101a1e] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <Search className="w-3.5 h-3.5 text-[#475164]" />
                )}
              </div>
            )}

            {activeServer === 'lensa-muda' && (
              <button
                type="button"
                title={showMemberList ? 'Sembunyikan Daftar Anggota' : 'Tampilkan Daftar Anggota'}
                onClick={() => setShowMemberList((v) => !v)}
                className={`p-1.5 rounded-[4px] transition-colors cursor-pointer ${
                  showMemberList
                    ? 'text-[#fcf7f8] bg-[#4e8098]'
                    : 'text-[#475164] hover:text-[#101a1e] hover:bg-[#ced3dc]'
                }`}
              >
                <Users className="w-5 h-5" />
              </button>
            )}
          </div>
        </header>

        {/* Body Viewport + Optional Member List Sidebar */}
        <div className="flex-1 flex min-h-0">
          {loading ? (
            <div className="flex-1 flex items-center justify-center text-sm text-[#475164]">
              Memuat ruang redaksi Lensa Muda...
            </div>
          ) : activeServer === 'lensa-muda' ? (
            <>
              <PublicChannels
                channel={activePublicChannel}
                info={konten.info}
                galeri={konten.galeri}
                events={konten.events}
                anggota={konten.anggota}
                searchKeyword={searchKeyword}
                searchTarget={searchTarget}
                onResetSearch={() => {
                  setSearchKeyword('');
                  setSearchTarget('semua');
                }}
                onSelectChannel={(ch) => setActivePublicChannel(ch)}
                onToggleReaction={handleToggleReaction}
                userReactions={userReactions}
              />
              {showMemberList && (
                <div className="hidden lg:flex h-full">
                  <MemberListSidebar
                    anggota={konten.anggota}
                    onSelectMember={(nama) => {
                      setSearchTarget('divisi');
                      setSearchKeyword(nama);
                      setActivePublicChannel('tim-redaksi');
                    }}
                  />
                </div>
              )}
            </>
          ) : (
            <AdminServerView
              channel={activeAdminChannel}
              authenticated={adminAuthenticated}
              adminPin={adminPin}
              konten={konten}
              pendaftar={pendaftar}
              onLoginSuccess={handleAdminLoginSuccess}
              onRefreshAll={handleRefreshAll}
              onBackToPublic={() => setActiveServer('lensa-muda')}
            />
          )}
        </div>
      </div>
    </div>
  );
}
