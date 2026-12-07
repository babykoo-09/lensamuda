import React, { useState } from 'react';
import { Newspaper } from 'lucide-react';

export function getRoleColor(role: string, surface: 'light' | 'dark' = 'light'): string {
  const lower = role.toLowerCase();
  if (surface === 'dark') {
    if (lower.includes('pemimpin')) return '#fcf7f8';
    if (lower.includes('redaktur')) return '#90c2e7';
    if (lower.includes('foto') || lower.includes('desain') || lower.includes('mading')) return '#d4e7f5';
    if (lower.includes('video') || lower.includes('siar')) return '#d4e7f5';
    if (lower.includes('bot') || lower.includes('asisten') || lower.includes('ai')) return '#90c2e7';
    return '#dae6ec';
  }
  if (lower.includes('pemimpin')) return '#a31621';
  if (lower.includes('redaktur')) return '#2f4d5b';
  if (lower.includes('foto') || lower.includes('desain') || lower.includes('mading')) return '#4e8098';
  if (lower.includes('video') || lower.includes('siar')) return '#0e293e';
  if (lower.includes('bot') || lower.includes('asisten') || lower.includes('ai')) return '#2f4d5b';
  return '#101a1e';
}

export function getAvatarBg(name: string): string {
  const palette = ['#2f4d5b', '#4e8098', '#a31621', '#3e6779', '#475164', '#0e293e'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'LM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export const ImageWithFallback: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
}> = ({ src, alt, className = '', aspectClass = 'aspect-[4/3]' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${aspectClass} w-full bg-[#e9f3fa] rounded-[8px] border border-[#9da7ba] flex flex-col items-center justify-center p-4 text-center ${className}`}
      >
        <Newspaper className="w-8 h-8 text-[#475164] mb-2" />
        <span className="text-xs font-medium text-[#475164] line-clamp-2 max-w-[220px]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${aspectClass} w-full object-cover rounded-[8px] bg-[#eceef1] ${className}`}
    />
  );
};

function renderInlineBold(text: string): React.ReactNode[] {
  const segments = text.split(/(\*\*[^*]+\*\*)/g);
  return segments.map((seg, idx) => {
    if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#101a1e]">
          {seg.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{seg}</React.Fragment>;
  });
}

export const FormattedMarkdown: React.FC<{ text: string }> = ({ text }) => {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`${keyPrefix}-ul`} className="list-disc pl-5 space-y-1 text-[#242932]">
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineBold(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      listItems.push(trimmed.slice(2));
    } else {
      flushList(`b-${index}`);
      if (trimmed !== '') {
        blocks.push(
          <p key={`p-${index}`} className="text-[#242932] leading-[1.5]">
            {renderInlineBold(trimmed)}
          </p>
        );
      }
    }
  });

  flushList('end');

  return <div className="space-y-2 text-[15px]">{blocks}</div>;
};
