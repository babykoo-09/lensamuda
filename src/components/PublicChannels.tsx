import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  Hash,
  Send,
  Sparkles,
  Users,
  X,
  ArrowRight,
  Search,
  Newspaper,
} from 'lucide-react';
import type {
  AnggotaItem,
  ChatHistoryTurn,
  EventItem,
  GaleriItem,
  InfoEkskul,
  PublicChannelId,
} from '../types';
import { MessageRow } from './MessageRow';
import { FormattedMarkdown, ImageWithFallback, getAvatarBg, getInitials, getRoleColor } from '../utils/roles';

interface PublicChannelsProps {
  channel: PublicChannelId;
  info: InfoEkskul;
  galeri: GaleriItem[];
  events: EventItem[];
  anggota: AnggotaItem[];
  searchKeyword: string;
  searchTarget: 'semua' | 'berita' | 'divisi';
  onResetSearch: () => void;
  onSelectChannel: (ch: PublicChannelId) => void;
  onToggleReaction: (tipe: 'galeri' | 'events', id: number | string, emoji: string) => void;
  userReactions: Record<string, string[]>;
}

interface ChatMsg {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  timestamp: string;
}

const DIVISI_OPTIONS = [
  'Kepenulisan & Berita',
  'Fotografi Jurnalistik',
  'Videografi & Penyiaran',
  'Desain Grafis & Mading',
];

export const PublicChannels: React.FC<PublicChannelsProps> = ({
  channel,
  info,
  galeri,
  events,
  anggota,
  searchKeyword,
  searchTarget,
  onResetSearch,
  onSelectChannel,
  onToggleReaction,
  userReactions,
}) => {
  const [selectedArticle, setSelectedArticle] = useState<GaleriItem | null>(null);

  // Registration form state
  const [regForm, setRegForm] = useState({
    nama: '',
    kelas: '',
    email: '',
    no_wa: '',
    divisi: '',
    alasan: '',
  });
  const [regSubmitting, setRegSubmitting] = useState(false);
  const [regFeedback, setRegFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Chatbot state
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([
    {
      id: 'welcome-bot',
      sender: 'bot',
      text: 'Halo! Saya **Asisten Redaksi AI** untuk Lensa Muda. Ada yang ingin ditanyakan seputar jadwal, divisi, agenda liputan, atau pendaftaran anggota baru?',
      timestamp: 'Hari ini pukul 15.30',
    },
  ]);
  const [chatHistory, setChatHistory] = useState<ChatHistoryTurn[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (channel === 'tanya-redaksi') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, chatLoading, channel]);

  const keyword = searchKeyword.trim().toLowerCase();

  const filteredGaleri =
    keyword && (searchTarget === 'semua' || searchTarget === 'berita')
      ? galeri.filter((g) =>
          `${g.judul} ${g.kategori} ${g.ringkasan} ${g.penulis || ''}`.toLowerCase().includes(keyword)
        )
      : galeri;

  const filteredAnggota =
    keyword && (searchTarget === 'semua' || searchTarget === 'divisi')
      ? anggota.filter((m) =>
          `${m.nama} ${m.jabatan} ${m.divisi} ${m.kelas}`.toLowerCase().includes(keyword)
        )
      : anggota;

  const filteredEvents =
    keyword && (searchTarget === 'semua' || searchTarget === 'berita')
      ? events.filter((ev) =>
          `${ev.nama} ${ev.lokasi} ${ev.deskripsi} ${ev.status}`.toLowerCase().includes(keyword)
        )
      : events;

  async function handleRegistrationSubmit(e: React.FormEvent) {
    e.preventDefault();
    setRegSubmitting(true);
    setRegFeedback(null);
    try {
      const res = await fetch('/api/daftar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(regForm),
      });
      const result = await res.json();
      setRegFeedback({ ok: Boolean(result.success), text: result.message || 'Selesai.' });
      if (result.success) {
        setRegForm({ nama: '', kelas: '', email: '', no_wa: '', divisi: '', alasan: '' });
      }
    } catch {
      setRegFeedback({ ok: false, text: 'Terjadi kesalahan koneksi ke server.' });
    } finally {
      setRegSubmitting(false);
    }
  }

  async function sendChatMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || chatLoading) return;

    const nowLabel = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMsg = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: `Hari ini pukul ${nowLabel}`,
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: chatHistory }),
      });
      const data = await res.json();
      const replyText = data.reply || 'Tidak ada balasan.';
      const replyTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

      setChatMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: replyText,
          timestamp: `Hari ini pukul ${replyTime}`,
        },
      ]);
      setChatHistory((prev) => [
        ...prev,
        { role: 'user', parts: [{ text }] },
        { role: 'model', parts: [{ text: replyText }] },
      ]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `b-err-${Date.now()}`,
          sender: 'bot',
          text: 'Maaf, gagal terhubung ke layanan Asisten Redaksi.',
          timestamp: `Hari ini pukul ${nowLabel}`,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  const renderChannelIntro = (title: string, subtitle: string) => (
    <div className="px-4 sm:px-6 pt-8 pb-5 border-b border-[#9da7ba] mb-4">
      <div className="w-12 h-12 rounded-full bg-[#f5f6f8] border border-[#9da7ba] flex items-center justify-center mb-3.5">
        <Hash className="w-6 h-6 text-[#a31621]" />
      </div>
      <h1 className="text-[26px] sm:text-[30px] font-extrabold leading-[1.2] text-[#101a1e] tracking-tight">
        {title}
      </h1>
      <p className="text-[15px] text-[#475164] mt-2 max-w-2xl leading-[1.5]">{subtitle}</p>
    </div>
  );

  // ==========================================
  // CHANNEL 1: #profil-redaksi
  // ==========================================
  if (channel === 'profil-redaksi') {
    const latestArticle = galeri[0];
    const nextEvent = events[0];

    return (
      <div className="flex-1 overflow-y-auto discord-scroll pb-10">
        <div className="max-w-4xl mx-auto">
          {renderChannelIntro(`Selamat datang di ${info.nama}!`, info.tagline)}

          <div className="space-y-6">
            <MessageRow
              author={anggota[0]?.nama || 'Alya Putri'}
              role={anggota[0]?.jabatan || 'Pemimpin Redaksi'}
              timestamp="Disematkan · Ruang Redaksi"
              badgeText="REDAKSI"
            >
              <p className="text-[#242932] mb-4 max-w-2xl">{info.deskripsi}</p>

              {/* 16:9 Newsroom Banner */}
              <div className="max-w-2xl mb-5">
                <ImageWithFallback
                  src="/src/assets/images/lensa_muda_newsroom_banner_1796445034579.jpg"
                  alt="Aktivitas Ruang Redaksi Lensa Muda"
                  aspectClass="aspect-[16/9]"
                />
              </div>

              {/* Clean Discord Embed: Informasi Kegiatan & Divisi */}
              <div className="bg-[#fefefe] rounded-[8px] border border-[#9da7ba] border-l-4 border-l-[#a31621] p-5 sm:p-6 max-w-2xl space-y-5">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#9da7ba]/60">
                  <h2 className="text-[18px] font-semibold text-[#101a1e]">Informasi Kegiatan &amp; Divisi</h2>
                  <span className="text-xs font-semibold text-[#0e293e] bg-[#d4e7f5] border border-[#90c2e7] px-2 py-0.5 rounded-[4px] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#4e8098]" />
                    Rekrutmen Terbuka
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-5">
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-[#475164] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#4e8098]" />
                      Jadwal Rutin
                    </div>
                    <p className="text-[15px] font-medium text-[#101a1e]">{info.jadwal}</p>
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-[#475164] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#4e8098]" />
                      Lokasi / Markas
                    </div>
                    <p className="text-[15px] font-medium text-[#101a1e]">{info.tempat}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#9da7ba]/60">
                  <div className="text-xs font-semibold text-[#475164] mb-2">Bidang Fokus Redaksi</div>
                  <p className="text-sm text-[#242932] leading-relaxed">
                    {DIVISI_OPTIONS.join('  ·  ')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onSelectChannel('daftar-anggota')}
                    className="px-4 py-2 rounded-[4px] bg-[#4e8098] hover:bg-[#3e6779] text-[#fcf7f8] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Gabung Redaksi
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectChannel('galeri-jurnal')}
                    className="px-4 py-2 rounded-[4px] bg-[#d4e7f5] hover:bg-[#90c2e7] border border-[#90c2e7] text-[#0e293e] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Baca Karya Jurnal
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectChannel('tanya-redaksi')}
                    className="px-3.5 py-2 rounded-[4px] text-[#4e8098] hover:text-[#3e6779] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Tanya Asisten AI
                  </button>
                </div>
              </div>
            </MessageRow>

            {/* Highlight Latest Story & Next Event */}
            <div className="px-4 sm:px-6 pt-2 grid md:grid-cols-2 gap-5 max-w-4xl">
              {latestArticle && (
                <div className="bg-[#f5f6f8] rounded-[8px] border border-[#9da7ba] p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#475164]">
                      <span className="font-semibold text-[#fcf7f8] bg-[#a31621] px-2 py-0.5 rounded-[4px]">
                        Terbitan Terbaru
                      </span>
                      <span className="tabular-nums">{latestArticle.tanggal}</span>
                    </div>
                    <h3 className="text-[18px] font-semibold text-[#101a1e] leading-snug">
                      {latestArticle.judul}
                    </h3>
                    <p className="text-sm text-[#475164] line-clamp-2">{latestArticle.ringkasan}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectChannel('galeri-jurnal')}
                    className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-[#4e8098] hover:text-[#3e6779] cursor-pointer"
                  >
                    Buka #galeri-jurnal
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {nextEvent && (
                <div className="bg-[#f5f6f8] rounded-[8px] border border-[#9da7ba] p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#475164]">
                      <span className="font-semibold text-[#0e293e] bg-[#d4e7f5] border border-[#90c2e7] px-2 py-0.5 rounded-[4px] flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#4e8098]" />
                        Agenda Terdekat
                      </span>
                      <span className="tabular-nums">{nextEvent.tanggal}</span>
                    </div>
                    <h3 className="text-[18px] font-semibold text-[#101a1e] leading-snug">{nextEvent.nama}</h3>
                    <p className="text-sm text-[#475164] line-clamp-2">
                      {nextEvent.lokasi} — {nextEvent.deskripsi}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectChannel('agenda-event')}
                    className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-[#4e8098] hover:text-[#3e6779] cursor-pointer"
                  >
                    Lihat #agenda-event
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // CHANNEL 2: #galeri-jurnal
  // ==========================================
  if (channel === 'galeri-jurnal') {
    return (
      <div className="flex-1 overflow-y-auto discord-scroll pb-10">
        <div className="max-w-4xl mx-auto">
          {renderChannelIntro(
            'Galeri Jurnal & Karya Redaksi',
            'Dokumentasi liputan berita, fotografi jurnalistik, dan karya tulis terbaik siswa Lensa Muda.'
          )}

          {keyword && (
            <div className="mx-4 sm:mx-6 mb-5 px-4 py-2.5 rounded-[8px] bg-[#d4e7f5] border border-[#90c2e7] flex items-center justify-between gap-3">
              <span className="text-sm text-[#0e293e] flex items-center gap-2">
                <Search className="w-4 h-4 text-[#4e8098]" />
                Menampilkan hasil untuk <strong className="text-[#101a1e]">"{searchKeyword}"</strong> (
                {filteredGaleri.length})
              </span>
              <button
                type="button"
                onClick={onResetSearch}
                className="text-xs font-semibold text-[#4e8098] hover:text-[#3e6779] hover:underline cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          )}

          {filteredGaleri.length === 0 ? (
            <div className="mx-4 sm:mx-6 p-10 rounded-[8px] bg-[#fefefe] border border-[#9da7ba] text-center space-y-3">
              <Newspaper className="w-10 h-10 text-[#475164] mx-auto" />
              <p className="text-[16px] font-semibold text-[#101a1e]">
                Berita atau karya jurnal yang dicari tidak ditemukan.
              </p>
              <button
                type="button"
                onClick={onResetSearch}
                className="px-4 py-2 rounded-[4px] bg-[#4e8098] hover:bg-[#3e6779] text-[#fcf7f8] text-sm font-semibold cursor-pointer"
              >
                Tampilkan Semua Karya
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredGaleri.map((item) => {
                const authorName = item.penulis || 'Redaksi Lensa Muda';
                const key = `galeri-${item.id}`;
                const isBeritaUtama = item.kategori.toLowerCase().includes('utama');
                return (
                  <MessageRow
                    key={item.id}
                    author={authorName}
                    role={
                      authorName === 'Alya Putri'
                        ? 'Pemimpin Redaksi'
                        : authorName === 'Raka Pratama'
                        ? 'Redaktur Pelaksana'
                        : 'Anggota Muda'
                    }
                    timestamp={item.tanggal}
                    badgeText="JURNAL"
                    reactions={item.reactions}
                    activeReactions={userReactions[key] || []}
                    onToggleReaction={(emoji) => onToggleReaction('galeri', item.id, emoji)}
                  >
                    <div className="bg-[#fefefe] rounded-[8px] border border-[#9da7ba] p-5 max-w-xl space-y-3 mt-1.5">
                      <div className="flex items-center gap-2 text-xs text-[#475164] tabular-nums">
                        <span
                          className={`px-2 py-0.5 rounded-[4px] font-semibold ${
                            isBeritaUtama
                              ? 'bg-[#a31621] text-[#fcf7f8]'
                              : 'bg-[#d4e7f5] text-[#0e293e] border border-[#90c2e7]'
                          }`}
                        >
                          {item.kategori}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.tanggal}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedArticle(item)}
                        className="text-left block group/title cursor-pointer"
                      >
                        <h3 className="text-[20px] font-semibold leading-[1.3] text-[#101a1e] group-hover/title:text-[#4e8098] transition-colors">
                          {item.judul}
                        </h3>
                      </button>

                      <p className="text-[15px] text-[#242932] leading-[1.5]">{item.ringkasan}</p>

                      <button
                        type="button"
                        onClick={() => setSelectedArticle(item)}
                        className="block w-full overflow-hidden rounded-[8px] cursor-pointer focus-visible:ring-2 focus-visible:ring-[#4e8098]"
                      >
                        <ImageWithFallback
                          src={item.gambar}
                          alt={item.judul}
                          aspectClass="aspect-[4/3]"
                          className="hover:opacity-95 transition-opacity"
                        />
                      </button>
                    </div>
                  </MessageRow>
                );
              })}
            </div>
          )}
        </div>

        {/* Article Reader Modal */}
        {selectedArticle && (
          <div
            className="fixed inset-0 z-50 bg-[#101a1e]/50 flex items-center justify-center p-4"
            onClick={() => setSelectedArticle(null)}
          >
            <div
              className="w-full max-w-2xl bg-[#fefefe] rounded-[16px] shadow-[0_16px_48px_rgba(16,26,30,0.28)] border border-[#9da7ba] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-6 py-4 bg-[#e2e5eb] border-b border-[#9da7ba]">
                <div className="flex items-center gap-2 text-xs text-[#475164]">
                  <span className="px-2 py-0.5 rounded-[4px] bg-[#a31621] text-[#fcf7f8] font-semibold">
                    {selectedArticle.kategori}
                  </span>
                  <span>·</span>
                  <span className="tabular-nums">{selectedArticle.tanggal}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedArticle(null)}
                  className="p-1.5 rounded-[4px] text-[#475164] hover:text-[#101a1e] hover:bg-[#ced3dc] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto discord-scroll">
                <h2 className="text-[24px] font-bold text-[#101a1e] leading-tight">{selectedArticle.judul}</h2>
                <ImageWithFallback
                  src={selectedArticle.gambar}
                  alt={selectedArticle.judul}
                  aspectClass="aspect-[16/9]"
                />
                <p className="text-[16px] leading-[1.6] text-[#242932]">{selectedArticle.ringkasan}</p>
                <div className="pt-3 border-t border-[#9da7ba]/60 flex items-center justify-between text-xs text-[#475164]">
                  <span>Ditulis oleh {selectedArticle.penulis || 'Redaksi Lensa Muda'}</span>
                  <span>Pers Sekolah — Lensa Muda</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // CHANNEL 3: #agenda-event
  // ==========================================
  if (channel === 'agenda-event') {
    return (
      <div className="flex-1 overflow-y-auto discord-scroll pb-10">
        <div className="max-w-4xl mx-auto">
          {renderChannelIntro(
            'Kalender & Agenda Redaksi',
            'Jadwal pelatihan jurnalistik, liputan khusus, dan workshop terbuka untuk seluruh anggota.'
          )}

          {filteredEvents.length === 0 ? (
            <div className="mx-4 sm:mx-6 p-10 rounded-[8px] bg-[#fefefe] border border-[#9da7ba] text-center space-y-2">
              <Calendar className="w-10 h-10 text-[#475164] mx-auto" />
              <p className="text-[16px] font-semibold text-[#101a1e]">Belum ada agenda jurnalistik yang cocok.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredEvents.map((ev) => {
                const isSelesai = ev.status.toLowerCase() === 'selesai';
                const key = `events-${ev.id}`;
                return (
                  <MessageRow
                    key={ev.id}
                    author="Kalender Redaksi"
                    role="Redaktur Pelaksana"
                    timestamp={ev.tanggal}
                    badgeText="EVENT"
                    reactions={ev.reactions}
                    activeReactions={userReactions[key] || []}
                    onToggleReaction={(emoji) => onToggleReaction('events', ev.id, emoji)}
                  >
                    <div className="bg-[#fefefe] rounded-[8px] border border-[#9da7ba] p-5 max-w-2xl space-y-3 mt-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] text-xs font-semibold ${
                            isSelesai
                              ? 'bg-[#eceef1] text-[#475164] border border-[#9da7ba]'
                              : 'bg-[#d4e7f5] text-[#0e293e] border border-[#90c2e7]'
                          }`}
                        >
                          {isSelesai ? (
                            <Clock className="w-3.5 h-3.5" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#4e8098]" />
                          )}
                          {ev.status}
                        </span>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-[#475164] tabular-nums">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#4e8098]" />
                            {ev.tanggal}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#a31621]" />
                            {ev.lokasi}
                          </span>
                        </div>
                      </div>

                      <h3 className="text-[20px] font-semibold text-[#101a1e] leading-[1.3]">{ev.nama}</h3>
                      <p className="text-[15px] text-[#242932] leading-[1.5]">{ev.deskripsi}</p>
                    </div>
                  </MessageRow>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==========================================
  // CHANNEL 4: #tim-redaksi
  // ==========================================
  if (channel === 'tim-redaksi') {
    return (
      <div className="flex-1 overflow-y-auto discord-scroll pb-10">
        <div className="max-w-4xl mx-auto">
          {renderChannelIntro(
            'Pengurus & Anggota Redaksi',
            'Susunan tim redaksi aktif di balik setiap liputan, fotografi, penyiaran, dan mading sekolah.'
          )}

          {keyword && (
            <div className="mx-4 sm:mx-6 mb-5 px-4 py-2.5 rounded-[8px] bg-[#d4e7f5] border border-[#90c2e7] flex items-center justify-between gap-3">
              <span className="text-sm text-[#0e293e]">
                Filter anggota/divisi: <strong className="text-[#101a1e]">"{searchKeyword}"</strong> (
                {filteredAnggota.length})
              </span>
              <button
                type="button"
                onClick={onResetSearch}
                className="text-xs font-semibold text-[#4e8098] hover:text-[#3e6779] hover:underline cursor-pointer"
              >
                Reset
              </button>
            </div>
          )}

          {filteredAnggota.length === 0 ? (
            <div className="mx-4 sm:mx-6 p-10 rounded-[8px] bg-[#fefefe] border border-[#9da7ba] text-center space-y-3">
              <Users className="w-10 h-10 text-[#475164] mx-auto" />
              <p className="text-[16px] font-semibold text-[#101a1e]">
                Divisi atau anggota redaksi yang dicari tidak ditemukan.
              </p>
              <button
                type="button"
                onClick={onResetSearch}
                className="px-4 py-2 rounded-[4px] bg-[#4e8098] hover:bg-[#3e6779] text-[#fcf7f8] text-sm font-semibold cursor-pointer"
              >
                Tampilkan Semua Anggota
              </button>
            </div>
          ) : (
            <div className="px-4 sm:px-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAnggota.map((member) => {
                const roleColor = getRoleColor(member.jabatan, 'light');
                return (
                  <div
                    key={member.id}
                    className="bg-[#fefefe] rounded-[8px] border border-[#9da7ba] p-4 flex flex-col justify-between gap-3.5 hover:bg-[#e9f3fa] transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="relative shrink-0">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-[#fcf7f8]"
                          style={{ backgroundColor: getAvatarBg(member.nama) }}
                        >
                          {getInitials(member.nama)}
                        </div>
                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#4e8098] border-2 border-[#fefefe]" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[16px] font-semibold truncate" style={{ color: roleColor }}>
                          {member.nama}
                        </h3>
                        <p className="text-xs font-medium text-[#475164] truncate">{member.jabatan}</p>
                      </div>
                    </div>
                    <div className="pt-2.5 border-t border-[#9da7ba]/60 flex items-center justify-between text-xs text-[#475164]">
                      <span className="truncate">Divisi {member.divisi}</span>
                      <span className="shrink-0 font-mono text-[#0e293e] bg-[#d4e7f5] px-1.5 py-0.5 rounded-[4px]">
                        {member.kelas}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==========================================
  // CHANNEL 5: #daftar-anggota
  // ==========================================
  if (channel === 'daftar-anggota') {
    return (
      <div className="flex-1 overflow-y-auto discord-scroll pb-10">
        <div className="max-w-4xl mx-auto">
          {renderChannelIntro(
            'Rekrutmen Anggota Baru',
            'Lengkapi formulir di bawah ini untuk bergabung menjadi bagian dari Pers Sekolah — Lensa Muda.'
          )}

          <div className="space-y-4">
            <MessageRow
              author={anggota[1]?.nama || 'Raka Pratama'}
              role={anggota[1]?.jabatan || 'Redaktur Pelaksana'}
              timestamp="Panduan Pendaftaran"
              badgeText="REKRUTMEN"
            >
              <p className="text-[#242932] mb-4 max-w-2xl">
                Pengurus redaksi akan meninjau formulir pendaftaranmu melalui panel admin dan mengirimkan surat
                keputusan resmi melalui email.
              </p>

              <form
                onSubmit={handleRegistrationSubmit}
                className="bg-[#fefefe] rounded-[8px] border border-[#9da7ba] p-5 sm:p-6 max-w-2xl space-y-4"
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#101a1e] mb-1.5">Nama Lengkap *</label>
                    <input
                      type="text"
                      required
                      value={regForm.nama}
                      onChange={(e) => setRegForm({ ...regForm, nama: e.target.value })}
                      placeholder="Contoh: Bima Sakti"
                      className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#101a1e] mb-1.5">Kelas *</label>
                    <input
                      type="text"
                      required
                      value={regForm.kelas}
                      onChange={(e) => setRegForm({ ...regForm, kelas: e.target.value })}
                      placeholder="Contoh: X IPA 3"
                      className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#101a1e] mb-1.5">Email</label>
                    <input
                      type="email"
                      value={regForm.email}
                      onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                      placeholder="nama@sekolah.sch.id"
                      className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#101a1e] mb-1.5">No. WhatsApp</label>
                    <input
                      type="text"
                      value={regForm.no_wa}
                      onChange={(e) => setRegForm({ ...regForm, no_wa: e.target.value })}
                      placeholder="08xxxxxxxxxx"
                      className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#101a1e] mb-1.5">Pilihan Divisi *</label>
                  <select
                    required
                    value={regForm.divisi}
                    onChange={(e) => setRegForm({ ...regForm, divisi: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] text-sm outline-none focus:ring-2 focus:ring-[#4e8098] cursor-pointer"
                  >
                    <option value="">-- Pilih Divisi --</option>
                    {DIVISI_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#101a1e] mb-1.5">
                    Alasan Bergabung &amp; Pengalaman Singkat
                  </label>
                  <textarea
                    rows={3}
                    value={regForm.alasan}
                    onChange={(e) => setRegForm({ ...regForm, alasan: e.target.value })}
                    placeholder="Ceritakan ketertarikanmu di dunia jurnalistik..."
                    className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#e9f3fa] border border-[#9da7ba] text-[#101a1e] placeholder-[#475164] text-sm outline-none focus:ring-2 focus:ring-[#4e8098]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={regSubmitting}
                  className="w-full py-2.5 px-4 rounded-[4px] bg-[#4e8098] hover:bg-[#3e6779] disabled:opacity-60 text-[#fcf7f8] text-sm font-semibold transition-colors cursor-pointer"
                >
                  {regSubmitting ? 'Mengirim Pendaftaran...' : 'Kirim Pendaftaran'}
                </button>

                {regFeedback && (
                  <div
                    className={`p-3 rounded-[4px] text-sm font-medium border ${
                      regFeedback.ok
                        ? 'bg-[#d4e7f5] border-[#4e8098] text-[#0e293e]'
                        : 'bg-[#a31621] border-[#81121b] text-[#fcf7f8]'
                    }`}
                  >
                    {regFeedback.text}
                  </div>
                )}
              </form>
            </MessageRow>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // CHANNEL 6: #tanya-redaksi (AI CHAT)
  // ==========================================
  const quickPrompts = [
    { label: 'Jadwal & Lokasi', prompt: 'Kapan jadwal pertemuan dan di mana lokasi ekskul ini?' },
    { label: 'Daftar Divisi', prompt: 'Ada divisi apa saja di ekskul jurnalistik ini?' },
    { label: 'Event Terbaru', prompt: 'Event jurnalistik apa saja yang tersedia?' },
    { label: 'Cara Mendaftar', prompt: 'Bagaimana cara mendaftar menjadi anggota baru?' },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 overflow-y-auto discord-scroll pb-4">
        <div className="max-w-4xl mx-auto">
          {renderChannelIntro(
            'Channel Asisten Redaksi AI',
            'Tanyakan jadwal latihan, informasi divisi, liputan terbaru, atau cara pendaftaran langsung di sini.'
          )}

          <div className="space-y-3">
            {chatMessages.map((msg) => (
              <MessageRow
                key={msg.id}
                author={msg.sender === 'bot' ? 'Asisten Redaksi' : 'Pelajar Tamu'}
                role={msg.sender === 'bot' ? 'Asisten AI' : 'Anggota Muda'}
                timestamp={msg.timestamp}
                badgeText={msg.sender === 'bot' ? 'BOT' : undefined}
              >
                {msg.sender === 'bot' ? (
                  <FormattedMarkdown text={msg.text} />
                ) : (
                  <p className="text-[#242932] whitespace-pre-line">{msg.text}</p>
                )}
              </MessageRow>
            ))}

            {chatLoading && (
              <MessageRow
                author="Asisten Redaksi"
                role="Asisten AI"
                timestamp="Mengetik..."
                badgeText="BOT"
              >
                <p className="text-sm text-[#475164] italic">Asisten sedang memeriksa data redaksi...</p>
              </MessageRow>
            )}
            <div ref={chatEndRef} />
          </div>
        </div>
      </div>

      {/* Quick Prompts + Discord Composer */}
      <div className="px-4 sm:px-6 pb-4 pt-3 border-t border-[#9da7ba] bg-[#ced3dc] shrink-0">
        <div className="max-w-4xl mx-auto space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {quickPrompts.map((qp) => (
              <button
                key={qp.label}
                type="button"
                disabled={chatLoading}
                onClick={() => sendChatMessage(qp.prompt)}
                className="px-3 py-1 rounded-[4px] bg-[#d4e7f5] hover:bg-[#90c2e7] border border-[#90c2e7] text-xs font-medium text-[#0e293e] transition-colors cursor-pointer whitespace-nowrap"
              >
                {qp.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendChatMessage(chatInput);
            }}
            className="flex items-center gap-2 bg-[#e9f3fa] border border-[#9da7ba] rounded-[8px] px-3.5 py-2"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Kirim pertanyaan ke #tanya-redaksi..."
              className="flex-1 bg-transparent text-[#101a1e] placeholder-[#475164] text-[15px] outline-none min-w-0"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              className="px-3.5 py-1.5 rounded-[4px] bg-[#4e8098] hover:bg-[#3e6779] disabled:opacity-50 text-[#fcf7f8] text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              Kirim
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
