import React, { useEffect, useState } from 'react';
import { ArrowLeft, BadgeCheck, X } from 'lucide-react';
import type { Player, Tier } from '../types';
import { TIER_STYLES, winRate } from '../utils/format';
import { navigate } from '../utils/router';

export const BrandMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <rect width="36" height="36" rx="9" className="fill-[#0e172a] dark:fill-[#d4ff33]" />
    <path
      d="M8.5 27.5L10.5 8.5H14L12 27.5H8.5Z"
      className="fill-[#34d399] dark:fill-[#198744]"
    />
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M15 8.5H21.6C25.2 8.5 27.4 10.4 27.1 13.4C26.9 15.4 25.4 16.9 23.4 17.5C26 18.1 27.6 19.9 27.3 22.8C27 25.9 24.6 27.5 20.6 27.5H13L15 8.5ZM17.2 11.8L16.8 15.9H20.6C22.1 15.9 23.1 15.1 23.2 13.8C23.3 12.6 22.4 11.8 20.9 11.8H17.2ZM16.4 19.4L15.9 24.1H20.1C21.8 24.1 22.9 23.2 23 21.8C23.1 20.3 22.1 19.4 20.3 19.4H16.4Z"
      className="fill-[#d4ff33] dark:fill-[#0e172a]"
    />
  </svg>
);

export const Avatar: React.FC<{
  initials: string;
  accent?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}> = ({ initials, accent = 'bg-slate-700', size = 'md' }) => {
  const sizes = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-20 h-20 text-2xl',
  };
  return (
    <span
      className={`${sizes[size]} ${accent} inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold tracking-wide text-white select-none`}
      aria-hidden="true"
    >
      {initials.slice(0, 2).toUpperCase()}
    </span>
  );
};

export const SafeImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}> = ({ src, alt, className = 'w-full h-full object-cover', fallbackLabel }) => {
  const [failed, setFailed] = useState(false);
  if (failed || !src) {
    return (
      <div
        className={`${className} flex items-center justify-center bg-gradient-to-br from-[#0f233c] to-[#163826] text-white/80 text-xs font-medium px-4 text-center`}
        role="img"
        aria-label={alt}
      >
        {fallbackLabel ?? alt}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const TierText: React.FC<{ tier: Tier; className?: string }> = ({ tier, className = '' }) => (
  <span className={`font-semibold ${TIER_STYLES[tier].text} ${className}`}>{tier}</span>
);

export const VerifiedIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <BadgeCheck
    className={`${className} inline-block shrink-0 text-amber-500 dark:text-amber-400`}
    aria-label="Terverifikasi"
  />
);

export const BackLink: React.FC<{ to: string; label?: string; inverted?: boolean }> = ({
  to,
  label = 'Kembali',
  inverted = false,
}) => (
  <button
    type="button"
    onClick={() => navigate(to)}
    className={`inline-flex items-center gap-1.5 min-h-[40px] pr-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
      inverted
        ? 'text-white/85 hover:text-white'
        : 'text-[#526077] hover:text-[#131b2c] dark:text-[#94a3b8] dark:hover:text-white'
    }`}
  >
    <ArrowLeft className="w-4 h-4" />
    <span>{label}</span>
  </button>
);

export const StatBar: React.FC<{ label: string; value: number; max?: number; tone?: 'court' | 'lime' | 'padel' }> = ({
  label,
  value,
  max = 100,
  tone = 'court',
}) => {
  const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  const fillClass =
    tone === 'lime'
      ? 'fill-[#d4ff33]'
      : tone === 'padel'
      ? 'fill-[#1d5fd6] dark:fill-sky-400'
      : 'fill-[#198744] dark:fill-[#d4ff33]';
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#526077] dark:text-[#94a3b8]">{label}</span>
        <span className="font-mono font-semibold tabular-nums">{value}</span>
      </div>
      <svg viewBox="0 0 100 5" preserveAspectRatio="none" className="w-full h-1.5 rounded-full overflow-hidden">
        <rect x="0" y="0" width="100" height="5" className="fill-[#e2e8f0] dark:fill-[#1f2b3e]" />
        <rect x="0" y="0" width={pct} height="5" className={fillClass} />
      </svg>
    </div>
  );
};

export const PlayerCard: React.FC<{
  player: Player;
  compact?: boolean;
  onClick?: () => void;
}> = ({ player, compact = false, onClick }) => {
  const style = TIER_STYLES[player.tier];
  const wr = winRate(player.wins, player.losses);
  const overall = Math.round(
    (player.stats.power +
      player.stats.speed +
      player.stats.defense +
      player.stats.net +
      player.stats.stamina +
      player.stats.control) /
      6
  );

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`relative overflow-hidden rounded-2xl border ${style.cardEdge} bg-gradient-to-br ${style.cardBg} text-white ${
        compact ? 'p-4' : 'p-6'
      } ${onClick ? 'transition-transform duration-150 hover:-translate-y-0.5' : ''}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-display italic font-extrabold text-4xl leading-none tracking-tight text-[#d4ff33] tabular-nums">
            {overall}
          </p>
          <p className="mt-1 text-xs font-semibold text-white/80">
            {player.tier} · Grade {player.grade}
          </p>
          <p className="mt-0.5 text-xs text-white/60">
            {player.sport === 'padel' ? 'Padel' : 'Badminton'}
          </p>
        </div>
        <Avatar initials={player.initials} accent={player.accentColor} size={compact ? 'lg' : 'xl'} />
      </div>

      <div className="mt-5 border-t border-white/15 pt-4">
        <div className="flex items-center gap-1.5">
          <h3 className="font-display font-extrabold text-xl tracking-tight truncate">{player.name}</h3>
          {player.verified && <VerifiedIcon className="w-4 h-4 text-amber-400" />}
        </div>
        <p className="text-xs text-white/65 mt-0.5 truncate">
          @{player.handle} · {player.city} · {player.playStyle}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-3 text-left border-t border-white/10 pt-3">
          <div>
            <p className="text-[11px] text-white/55">ELO</p>
            <p className="font-mono text-sm font-bold tabular-nums text-white">{player.elo}</p>
          </div>
          <div>
            <p className="text-[11px] text-white/55">Menang</p>
            <p className="font-mono text-sm font-bold tabular-nums text-white">{wr}%</p>
          </div>
          <div>
            <p className="text-[11px] text-white/55">Mabar</p>
            <p className="font-mono text-sm font-bold tabular-nums text-white">{player.mabarCount}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] px-6 py-12 text-center">
    <h3 className="text-base font-semibold text-[#131b2c] dark:text-white">{title}</h3>
    <p className="mt-1.5 text-sm text-[#526077] dark:text-[#94a3b8] max-w-md mx-auto">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 inline-flex items-center justify-center min-h-[42px] px-5 py-2 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-sm font-semibold transition-colors whitespace-nowrap"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}> = ({ open, title, onClose, maxWidthClass = 'sm:max-w-lg', children }) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-6`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#dde4ee] dark:border-[#1f2b3e]">
          <h2 className="text-lg font-bold text-[#131b2c] dark:text-white truncate">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-[#526077] hover:bg-[#ebf0f6] dark:text-[#94a3b8] dark:hover:bg-[#161f31] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
};
