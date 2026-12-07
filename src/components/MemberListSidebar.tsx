import React from 'react';
import { Bot } from 'lucide-react';
import type { AnggotaItem } from '../types';
import { getAvatarBg, getInitials, getRoleColor } from '../utils/roles';

interface MemberListSidebarProps {
  anggota: AnggotaItem[];
  onSelectMember?: (nama: string) => void;
}

export const MemberListSidebar: React.FC<MemberListSidebarProps> = ({ anggota, onSelectMember }) => {
  const pengurus = anggota.filter((a) => !a.jabatan.toLowerCase().includes('muda'));
  const anggotaMuda = anggota.filter((a) => a.jabatan.toLowerCase().includes('muda'));

  const renderMemberRow = (m: AnggotaItem, status: 'online' | 'idle') => (
    <button
      key={m.id}
      type="button"
      onClick={() => onSelectMember?.(m.nama)}
      className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-[4px] hover:bg-[#d4e7f5] transition-colors text-left cursor-pointer group"
    >
      <div className="relative shrink-0">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-[#fcf7f8]"
          style={{ backgroundColor: getAvatarBg(m.nama) }}
        >
          {getInitials(m.nama)}
        </div>
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#e2e5eb] ${
            status === 'online' ? 'bg-[#4e8098]' : 'bg-[#9da7ba]'
          }`}
        />
      </div>
      <div className="min-w-0 flex-1">
        <div
          className="text-[14px] font-medium truncate leading-tight"
          style={{ color: getRoleColor(m.jabatan, 'light') }}
        >
          {m.nama}
        </div>
        <div className="text-[11px] text-[#475164] truncate leading-tight">
          {m.jabatan} · {m.kelas}
        </div>
      </div>
    </button>
  );

  return (
    <aside className="w-[240px] shrink-0 bg-[#e2e5eb] border-l border-[#9da7ba] p-3.5 overflow-y-auto discord-scroll-thin space-y-5 select-none">
      {/* Bot Section */}
      <div className="space-y-1">
        <div className="px-2 text-[11px] font-bold tracking-wider text-[#475164] uppercase">
          ASISTEN BOT — 1
        </div>
        <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-[4px] hover:bg-[#d4e7f5] transition-colors">
          <div className="relative shrink-0">
            <div className="w-8 h-8 rounded-full bg-[#4e8098] flex items-center justify-center text-[#fcf7f8]">
              <Bot className="w-4 h-4" />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#4e8098] border-2 border-[#e2e5eb]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] font-medium text-[#2f4d5b] truncate">Asisten Redaksi</span>
              <span className="px-1 py-0.5 rounded-[4px] bg-[#d4e7f5] text-[#0e293e] border border-[#90c2e7] text-[9px] font-bold leading-none">
                BOT
              </span>
            </div>
            <div className="text-[11px] text-[#475164] truncate">Siap jawab info ekskul</div>
          </div>
        </div>
      </div>

      {/* Pengurus Inti */}
      {pengurus.length > 0 && (
        <div className="space-y-1">
          <div className="px-2 text-[11px] font-bold tracking-wider text-[#475164] uppercase tabular-nums">
            PENGURUS REDAKSI — {pengurus.length}
          </div>
          {pengurus.map((m, i) => renderMemberRow(m, i === 0 ? 'online' : 'idle'))}
        </div>
      )}

      {/* Anggota Muda */}
      {anggotaMuda.length > 0 && (
        <div className="space-y-1">
          <div className="px-2 text-[11px] font-bold tracking-wider text-[#475164] uppercase tabular-nums">
            ANGGOTA REDAKSI — {anggotaMuda.length}
          </div>
          {anggotaMuda.map((m) => renderMemberRow(m, 'online'))}
        </div>
      )}
    </aside>
  );
};
