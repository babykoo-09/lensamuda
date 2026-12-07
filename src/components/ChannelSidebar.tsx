import React from 'react';
import {
  Hash,
  ShieldCheck,
  ChevronDown,
  ArrowLeft,
  Sparkles,
  LogOut,
} from 'lucide-react';
import type { AdminChannelId, AnggotaItem, InfoEkskul, PublicChannelId, ServerId } from '../types';
import { getAvatarBg, getInitials, getRoleColor } from '../utils/roles';

interface ChannelSidebarProps {
  activeServer: ServerId;
  activePublicChannel: PublicChannelId;
  activeAdminChannel: AdminChannelId;
  info: InfoEkskul;
  anggota: AnggotaItem[];
  galeriBadge: number;
  eventBadge: number;
  pendingBadge: number;
  adminAuthenticated: boolean;
  onSelectPublicChannel: (ch: PublicChannelId) => void;
  onSelectAdminChannel: (ch: AdminChannelId) => void;
  onSelectServer: (srv: ServerId) => void;
  onSelectMember?: (nama: string) => void;
  onAdminLogout: () => void;
}

export const ChannelSidebar: React.FC<ChannelSidebarProps> = ({
  activeServer,
  activePublicChannel,
  activeAdminChannel,
  info,
  anggota,
  galeriBadge,
  eventBadge,
  pendingBadge,
  adminAuthenticated,
  onSelectPublicChannel,
  onSelectAdminChannel,
  onSelectServer,
  onSelectMember,
  onAdminLogout,
}) => {
  const publicGroups: Array<{
    title: string;
    channels: Array<{ id: PublicChannelId; label: string; badge?: number; isAi?: boolean }>;
  }> = [
    {
      title: 'INFORMASI REDAKSI',
      channels: [
        { id: 'profil-redaksi', label: 'profil-redaksi' },
        { id: 'galeri-jurnal', label: 'galeri-jurnal', badge: galeriBadge },
        { id: 'agenda-event', label: 'agenda-event', badge: eventBadge },
      ],
    },
    {
      title: 'KOMUNITAS & REKRUTMEN',
      channels: [
        { id: 'tim-redaksi', label: 'tim-redaksi' },
        { id: 'daftar-anggota', label: 'daftar-anggota' },
      ],
    },
    {
      title: 'ASISTEN REDAKSI AI',
      channels: [{ id: 'tanya-redaksi', label: 'tanya-redaksi', isAi: true }],
    },
  ];

  const adminGroups: Array<{
    title: string;
    channels: Array<{ id: AdminChannelId; label: string; badge?: number }>;
  }> = [
    {
      title: 'SELEKSI ANGGOTA',
      channels: [{ id: 'pendaftar-masuk', label: 'pendaftar-masuk', badge: pendingBadge }],
    },
    {
      title: 'KELOLA KONTEN',
      channels: [
        { id: 'kelola-galeri', label: 'kelola-galeri' },
        { id: 'kelola-event', label: 'kelola-event' },
        { id: 'kelola-anggota', label: 'kelola-anggota' },
      ],
    },
    {
      title: 'KONFIGURASI REDAKSI',
      channels: [{ id: 'pengaturan-ai', label: 'pengaturan-ai' }],
    },
  ];

  const pengurus = anggota.filter((a) => !a.jabatan.toLowerCase().includes('muda'));
  const anggotaMuda = anggota.filter((a) => a.jabatan.toLowerCase().includes('muda'));

  const renderSidebarMemberRow = (m: AnggotaItem, online: boolean) => (
    <button
      key={m.id}
      type="button"
      onClick={() => onSelectMember?.(m.nama)}
      className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-[4px] hover:bg-[#395968] transition-colors text-left cursor-pointer group"
    >
      <div className="relative shrink-0">
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-[#fcf7f8]"
          style={{ backgroundColor: getAvatarBg(m.nama) }}
        >
          {getInitials(m.nama)}
        </div>
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#2f4d5b] ${
            online ? 'bg-[#90c2e7]' : 'bg-[#dae6ec]/70'
          }`}
        />
      </div>
      <div className="min-w-0 flex-1">
        <div
          className="text-[13px] font-medium truncate leading-tight"
          style={{ color: getRoleColor(m.jabatan, 'dark') }}
        >
          {m.nama}
        </div>
        <div className="text-[11px] text-[#dae6ec]/80 truncate leading-tight">
          {m.jabatan} · {m.kelas}
        </div>
      </div>
    </button>
  );

  return (
    <aside className="w-[240px] shrink-0 bg-[#2f4d5b] border-r border-[#233a45] flex flex-col justify-between select-none">
      {/* Top Server Header */}
      <div className="flex flex-col flex-1 min-h-0">
        <button
          type="button"
          onClick={() => {
            if (activeServer === 'lensa-muda') {
              onSelectPublicChannel('profil-redaksi');
            } else {
              onSelectAdminChannel('pendaftar-masuk');
            }
          }}
          className="h-12 px-4 flex items-center justify-between border-b border-[#233a45] hover:bg-[#375867] transition-colors cursor-pointer shrink-0"
        >
          <span className="font-bold text-[15px] text-[#fcf7f8] truncate">
            {activeServer === 'lensa-muda' ? 'Lensa Muda' : 'Admin Redaksi'}
          </span>
          <ChevronDown className="w-4 h-4 text-[#dae6ec] shrink-0" />
        </button>

        {/* Scrollable Channels List */}
        <div className="flex-1 overflow-y-auto discord-scroll-thin px-2.5 py-4 space-y-5">
          {activeServer === 'lensa-muda' ? (
            <>
              <div className="px-2 pb-2 border-b border-[#4e8098]/40">
                <p className="text-xs font-medium text-[#dae6ec] truncate">{info.nama}</p>
              </div>
              {publicGroups.map((group) => (
                <div key={group.title} className="space-y-1">
                  <div className="px-2 pb-1 text-[11px] font-bold tracking-wider text-[#90c2e7] uppercase">
                    {group.title}
                  </div>
                  {group.channels.map((ch) => {
                    const active = activePublicChannel === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => onSelectPublicChannel(ch.id)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[4px] text-[14px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#4e8098] hover:bg-[#3e6779] text-[#fcf7f8]'
                            : 'text-[#dae6ec] hover:bg-[#395968] hover:text-[#fcf7f8]'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <Hash className={`w-4 h-4 shrink-0 ${active ? 'text-[#fcf7f8]' : 'text-[#90c2e7]'}`} />
                          <span className="truncate">{ch.label}</span>
                        </span>
                        {ch.isAi && (
                          <span
                            className={`ml-1.5 px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold flex items-center gap-0.5 shrink-0 ${
                              active ? 'bg-[#fcf7f8] text-[#2f4d5b]' : 'bg-[#d4e7f5] text-[#0e293e]'
                            }`}
                          >
                            <Sparkles className="w-2.5 h-2.5" />
                            AI
                          </span>
                        )}
                        {typeof ch.badge === 'number' && ch.badge > 0 && (
                          <span className="ml-1.5 min-w-[18px] h-[18px] px-1 rounded-[4px] bg-[#a31621] text-[#fcf7f8] text-[11px] font-bold flex items-center justify-center tabular-nums shrink-0">
                            {ch.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}

              {/* Pengurus dan Anggota — hanya pada sidebar kiri halaman pengguna */}
              {anggota.length > 0 && (
                <div className="pt-3 border-t border-[#4e8098]/40 space-y-4">
                  {pengurus.length > 0 && (
                    <div className="space-y-1">
                      <div className="px-2 pb-0.5 text-[11px] font-bold tracking-wider text-[#90c2e7] uppercase tabular-nums">
                        PENGURUS — {pengurus.length}
                      </div>
                      {pengurus.map((m, i) => renderSidebarMemberRow(m, i === 0))}
                    </div>
                  )}

                  {anggotaMuda.length > 0 && (
                    <div className="space-y-1">
                      <div className="px-2 pb-0.5 text-[11px] font-bold tracking-wider text-[#90c2e7] uppercase tabular-nums">
                        ANGGOTA — {anggotaMuda.length}
                      </div>
                      {anggotaMuda.map((m) => renderSidebarMemberRow(m, true))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onSelectServer('lensa-muda')}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-[4px] text-xs font-semibold text-[#fcf7f8] bg-[#395968] hover:bg-[#4e8098] border border-[#4e8098]/50 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#90c2e7]" />
                Kembali ke Server Publik
              </button>

              {adminAuthenticated ? (
                adminGroups.map((group) => (
                  <div key={group.title} className="space-y-1">
                    <div className="px-2 pb-1 text-[11px] font-bold tracking-wider text-[#90c2e7] uppercase">
                      {group.title}
                    </div>
                    {group.channels.map((ch) => {
                      const active = activeAdminChannel === ch.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => onSelectAdminChannel(ch.id)}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[4px] text-[14px] font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#4e8098] hover:bg-[#3e6779] text-[#fcf7f8]'
                              : 'text-[#dae6ec] hover:bg-[#395968] hover:text-[#fcf7f8]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <Hash className={`w-4 h-4 shrink-0 ${active ? 'text-[#fcf7f8]' : 'text-[#90c2e7]'}`} />
                            <span className="truncate">{ch.label}</span>
                          </span>
                          {typeof ch.badge === 'number' && ch.badge > 0 && (
                            <span className="ml-1.5 min-w-[18px] h-[18px] px-1 rounded-[4px] bg-[#a31621] text-[#fcf7f8] text-[11px] font-bold flex items-center justify-center tabular-nums shrink-0">
                              {ch.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))
              ) : (
                <div className="px-2 py-3 text-xs text-[#dae6ec] leading-relaxed">
                  Masukkan PIN Pengurus Redaksi pada area utama untuk membuka channel manajemen.
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Bottom User Panel */}
      <div className="h-[52px] bg-[#263f4b] px-2.5 flex items-center justify-between gap-1 shrink-0 border-t border-[#233a45]">
        <div className="flex items-center gap-2.5 min-w-0 px-1 py-1 rounded-[4px]">
          <div className="relative shrink-0">
            <div className="w-8 h-8 rounded-full bg-[#4e8098] flex items-center justify-center text-xs font-bold text-[#fcf7f8]">
              {adminAuthenticated ? 'AD' : 'LM'}
            </div>
            <span
              title="Online"
              className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#90c2e7] border-2 border-[#263f4b]"
            />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-[#fcf7f8] truncate leading-tight">
              {adminAuthenticated ? 'Pengurus Redaksi' : 'Pelajar Tamu'}
            </div>
            <div className="text-[11px] text-[#dae6ec] truncate leading-tight">
              {adminAuthenticated ? 'Mode Admin' : 'Online'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {adminAuthenticated ? (
            <button
              type="button"
              title="Keluar Mode Admin"
              onClick={onAdminLogout}
              className="w-8 h-8 rounded-[4px] flex items-center justify-center text-[#dae6ec] hover:text-[#fcf7f8] hover:bg-[#a31621] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              title="Buka Panel Admin"
              onClick={() => onSelectServer('admin-redaksi')}
              className="w-8 h-8 rounded-[4px] flex items-center justify-center text-[#dae6ec] hover:text-[#fcf7f8] hover:bg-[#4e8098] transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
