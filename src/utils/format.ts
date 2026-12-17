import type { Currency, Tier } from '../types';

export function formatMoney(amount: number, currency: Currency = 'IDR'): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  const locales: Record<Currency, string> = {
    IDR: 'id-ID',
    MYR: 'ms-MY',
    SGD: 'en-SG',
    USD: 'en-US',
  };
  return new Intl.NumberFormat(locales[currency], {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'IDR' ? 0 : 2,
  }).format(safe);
}

export function formatDateShort(isoDate: string): string {
  try {
    const d = new Date(`${isoDate}T00:00:00`);
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(d);
  } catch {
    return isoDate;
  }
}

export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function tierFromElo(elo: number): Tier {
  if (elo >= 1800) return 'Master';
  if (elo >= 1650) return 'Diamond';
  if (elo >= 1520) return 'Platinum';
  if (elo >= 1400) return 'Gold';
  if (elo >= 1280) return 'Silver';
  if (elo >= 1160) return 'Bronze';
  return 'Rookie';
}

export const TIER_STYLES: Record<
  Tier,
  { text: string; bar: string; cardBg: string; cardEdge: string }
> = {
  Rookie: {
    text: 'text-slate-600 dark:text-slate-300',
    bar: 'bg-slate-400',
    cardBg: 'from-slate-800 via-slate-900 to-slate-950',
    cardEdge: 'border-slate-600/60',
  },
  Bronze: {
    text: 'text-amber-800 dark:text-amber-400',
    bar: 'bg-amber-600',
    cardBg: 'from-stone-900 via-[#2c1e16] to-stone-950',
    cardEdge: 'border-amber-600/60',
  },
  Silver: {
    text: 'text-slate-700 dark:text-slate-200',
    bar: 'bg-slate-300',
    cardBg: 'from-slate-800 via-zinc-900 to-slate-950',
    cardEdge: 'border-slate-400/70',
  },
  Gold: {
    text: 'text-yellow-700 dark:text-yellow-300',
    bar: 'bg-yellow-400',
    cardBg: 'from-[#26200f] via-[#171822] to-[#0b0f18]',
    cardEdge: 'border-yellow-400/70',
  },
  Platinum: {
    text: 'text-teal-700 dark:text-teal-300',
    bar: 'bg-teal-400',
    cardBg: 'from-[#0f2629] via-[#111b2a] to-[#080d16]',
    cardEdge: 'border-teal-400/70',
  },
  Diamond: {
    text: 'text-indigo-700 dark:text-indigo-300',
    bar: 'bg-indigo-400',
    cardBg: 'from-[#171c3a] via-[#11152b] to-[#080b16]',
    cardEdge: 'border-indigo-400/75',
  },
  Master: {
    text: 'text-rose-700 dark:text-rose-300',
    bar: 'bg-rose-400',
    cardBg: 'from-[#2f1326] via-[#161326] to-[#090913]',
    cardEdge: 'border-rose-400/75',
  },
};

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'VS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.className = 'fixed -top-96 left-0 opacity-0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function winRate(wins: number, losses: number): number {
  const total = wins + losses;
  if (total === 0) return 0;
  return Math.round((wins / total) * 100);
}
