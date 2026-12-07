import React from 'react';
import { Newspaper, Calendar, UserPlus, Bot, ShieldCheck } from 'lucide-react';
import type { PublicChannelId, ServerId } from '../types';

interface ServerSidebarProps {
  activeServer: ServerId;
  activePublicChannel: PublicChannelId;
  galeriBadge: number;
  eventBadge: number;
  pendingBadge: number;
  onSelectPublicChannel: (channel: PublicChannelId) => void;
  onSelectServer: (server: ServerId) => void;
}

export const ServerSidebar: React.FC<ServerSidebarProps> = ({
  activeServer,
  activePublicChannel,
  galeriBadge,
  eventBadge,
  pendingBadge,
  onSelectPublicChannel,
  onSelectServer,
}) => {
  const quickShortcuts: Array<{
    id: PublicChannelId;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'galeri-jurnal',
      label: 'Galeri Jurnal & Karya',
      icon: <Newspaper className="w-5 h-5" />,
      badge: galeriBadge,
    },
    {
      id: 'agenda-event',
      label: 'Agenda & Event Redaksi',
      icon: <Calendar className="w-5 h-5" />,
      badge: eventBadge,
    },
    {
      id: 'daftar-anggota',
      label: 'Pendaftaran Anggota',
      icon: <UserPlus className="w-5 h-5" />,
    },
    {
      id: 'tanya-redaksi',
      label: 'Asisten Redaksi AI',
      icon: <Bot className="w-5 h-5" />,
    },
  ];

  const isPublicHomeActive = activeServer === 'lensa-muda' && activePublicChannel === 'profil-redaksi';

  return (
    <aside
      aria-label="Daftar Server dan Pintasan"
      className="w-[72px] shrink-0 bg-[#27404c] border-r border-[#1f343e] flex flex-col items-center py-3.5 gap-2.5 select-none z-20"
    >
      {/* Main Server: Pers Sekolah - Lensa Muda (48px icon) */}
      <div className="relative group flex items-center justify-center w-full">
        <span
          className={`absolute left-0 w-1 bg-[#fcf7f8] rounded-r-full transition-all duration-150 ${
            activeServer === 'lensa-muda' && (isPublicHomeActive || activePublicChannel === 'tim-redaksi')
              ? 'h-9'
              : activeServer === 'lensa-muda'
              ? 'h-5'
              : 'h-0 group-hover:h-5'
          }`}
        />
        <button
          type="button"
          title="Pers Sekolah — Lensa Muda"
          onClick={() => {
            onSelectServer('lensa-muda');
            onSelectPublicChannel('profil-redaksi');
          }}
          className={`w-12 h-12 overflow-hidden flex items-center justify-center transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#90c2e7] ${
            activeServer === 'lensa-muda'
              ? 'rounded-[16px] ring-2 ring-[#90c2e7] shadow-sm'
              : 'rounded-full bg-[#395968] hover:rounded-[16px] hover:ring-2 hover:ring-[#90c2e7]'
          }`}
        >
          <img
            src="/src/assets/images/lensa_muda_emblem_1796445034515.jpg"
            alt="Logo Lensa Muda"
            referrerPolicy="no-referrer"
            className="w-12 h-12 object-cover"
          />
        </button>
      </div>

      {/* Divider */}
      <div className="w-8 h-[2px] bg-[#4e8098]/50 rounded-full my-0.5" />

      {/* Channel Shortcut Server Icons (48x48px) */}
      <div className="flex flex-col items-center gap-2.5 w-full">
        {quickShortcuts.map((item) => {
          const isActive = activeServer === 'lensa-muda' && activePublicChannel === item.id;
          return (
            <div key={item.id} className="relative group flex items-center justify-center w-full">
              <span
                className={`absolute left-0 w-1 bg-[#fcf7f8] rounded-r-full transition-all duration-150 ${
                  isActive ? 'h-9' : 'h-0 group-hover:h-5'
                }`}
              />
              <button
                type="button"
                title={item.label}
                aria-label={item.label}
                onClick={() => {
                  onSelectServer('lensa-muda');
                  onSelectPublicChannel(item.id);
                }}
                className={`w-12 h-12 flex items-center justify-center transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#90c2e7] ${
                  isActive
                    ? 'rounded-[16px] bg-[#4e8098] text-[#fcf7f8] shadow-sm'
                    : 'rounded-full bg-[#395968] text-[#dae6ec] hover:rounded-[16px] hover:bg-[#4e8098] hover:text-[#fcf7f8]'
                }`}
              >
                {item.icon}
              </button>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  aria-label={`${item.badge} item`}
                  className="pointer-events-none absolute -bottom-0.5 right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#a31621] text-[#fcf7f8] text-[11px] font-bold flex items-center justify-center border-2 border-[#27404c] tabular-nums"
                >
                  {item.badge}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex-1" />

      <div className="w-8 h-[2px] bg-[#4e8098]/50 rounded-full my-0.5" />

      {/* Bottom Server: Admin Redaksi (48px) */}
      <div className="relative group flex items-center justify-center w-full">
        <span
          className={`absolute left-0 w-1 bg-[#fcf7f8] rounded-r-full transition-all duration-150 ${
            activeServer === 'admin-redaksi' ? 'h-9' : 'h-0 group-hover:h-5'
          }`}
        />
        <button
          type="button"
          title="Panel Admin Redaksi"
          aria-label="Panel Admin Redaksi"
          onClick={() => onSelectServer('admin-redaksi')}
          className={`w-12 h-12 flex items-center justify-center transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#90c2e7] ${
            activeServer === 'admin-redaksi'
              ? 'rounded-[16px] bg-[#4e8098] hover:bg-[#3e6779] text-[#fcf7f8] shadow-sm'
              : 'rounded-full bg-[#395968] text-[#dae6ec] hover:rounded-[16px] hover:bg-[#4e8098] hover:text-[#fcf7f8]'
          }`}
        >
          <ShieldCheck className="w-5 h-5" />
        </button>
        {pendingBadge > 0 && (
          <span
            aria-label={`${pendingBadge} pendaftar menunggu`}
            className="pointer-events-none absolute -bottom-0.5 right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#a31621] text-[#fcf7f8] text-[11px] font-bold flex items-center justify-center border-2 border-[#27404c] tabular-nums"
          >
            {pendingBadge}
          </span>
        )}
      </div>
    </aside>
  );
};
