import React from 'react';
import { getAvatarBg, getInitials, getRoleColor } from '../utils/roles';

export interface ReactionEntry {
  emoji: string;
  count: number;
}

interface MessageRowProps {
  author: string;
  role: string;
  timestamp: string;
  badgeText?: string;
  children: React.ReactNode;
  reactions?: Record<string, number>;
  activeReactions?: string[];
  onToggleReaction?: (emoji: string) => void;
}

export const MessageRow: React.FC<MessageRowProps> = ({
  author,
  role,
  timestamp,
  badgeText,
  children,
  reactions,
  activeReactions = [],
  onToggleReaction,
}) => {
  const roleColor = getRoleColor(role, 'light');
  const avatarBg = getAvatarBg(author);
  const reactionEntries = reactions ? Object.entries(reactions).filter(([, c]) => c > 0) : [];
  const isEditorialBadge = badgeText === 'REDAKSI' || badgeText === 'JURNAL';

  return (
    <div className="group flex items-start gap-3.5 px-4 sm:px-6 py-3 hover:bg-[#ced3dc]/55 transition-colors rounded-[8px]">
      {/* 40px Circular Avatar */}
      <div
        className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-sm font-bold text-[#fcf7f8] mt-0.5 select-none"
        style={{ backgroundColor: avatarBg }}
      >
        {getInitials(author)}
      </div>

      <div className="flex-1 min-w-0 space-y-1.5">
        {/* Username (role-colored) + Badge + Timestamp */}
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="font-semibold text-[16px] leading-tight" style={{ color: roleColor }}>
            {author}
          </span>
          {badgeText && (
            <span
              className={`px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold uppercase tracking-wide leading-none ${
                isEditorialBadge
                  ? 'bg-[#a31621] text-[#fcf7f8]'
                  : 'bg-[#d4e7f5] text-[#0e293e] border border-[#90c2e7]'
              }`}
            >
              {badgeText}
            </span>
          )}
          <span className="text-[12px] text-[#475164] tabular-nums">{timestamp}</span>
        </div>

        {/* Message content & attachments */}
        <div className="text-[15px] leading-[1.5] text-[#242932]">{children}</div>

        {/* Interactive Reaction Row */}
        {reactionEntries.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
            {reactionEntries.map(([emoji, count]) => {
              const isReacted = activeReactions.includes(emoji);
              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onToggleReaction?.(emoji)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] text-xs font-medium tabular-nums border transition-colors cursor-pointer ${
                    isReacted
                      ? 'bg-[#4e8098] border-[#4e8098] text-[#fcf7f8]'
                      : 'bg-[#f5f6f8] border-[#9da7ba] hover:border-[#4e8098] text-[#242932]'
                  }`}
                >
                  <span>{emoji}</span>
                  <span>{count}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
