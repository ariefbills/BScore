import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  CalendarPlus,
  GraduationCap,
  Lock,
  MapPin,
  Newspaper,
  Radio,
  Repeat,
  Search,
  Swords,
  Trophy,
  Tv,
  Wallet,
} from 'lucide-react';
import { Avatar, EmptyState, SafeImage, TierText, VerifiedIcon } from '../components/Shared';
import { ASSETS } from '../data/assets';
import { HELP_ARTICLES } from '../data/helpData';
import { t } from '../i18n';
import { useApp } from '../store/AppContext';
import type { Sport } from '../types';
import { formatDateShort, formatMoney } from '../utils/format';
import { navigate } from '../utils/router';

export const MabarHomeView: React.FC = () => {
  const { state, currentUser, toggleJoinMabar } = useApp();
  const lang = state.language;
  const [query, setQuery] = useState('');
  const [sportFilter, setSportFilter] = useState<'all' | Sport>('all');

  const liveMatches = useMemo(
    () => state.mabars.flatMap((m) => m.fixtures).filter((f) => f.status === 'live'),
    [state.mabars]
  );

  const filteredMabars = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.mabars.filter((m) => {
      if (sportFilter !== 'all' && m.sport !== sportFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.venue.toLowerCase().includes(q) ||
        m.city.toLowerCase().includes(q) ||
        m.communityName.toLowerCase().includes(q)
      );
    });
  }, [query, sportFilter, state.mabars]);

  const topPlayers = useMemo(
    () => [...state.players].sort((a, b) => b.elo - a.elo).slice(0, 5),
    [state.players]
  );

  const popularGuides = useMemo(() => HELP_ARTICLES.filter((a) => a.popular).slice(0, 5), []);

  const shortcuts = [
    { label: t(lang, 'createMabar'), route: '/buat-mabar', icon: CalendarPlus },
    { label: t(lang, 'padelMatch'), route: '/padel', icon: Swords },
    { label: t(lang, 'rotationBoard'), route: '/rotasi', icon: Repeat },
    { label: t(lang, 'rallyAnalysis'), route: '/analisis', icon: Activity },
    { label: t(lang, 'bigScreen'), route: '/tayang', icon: Tv },
    { label: t(lang, 'standings'), route: '/klasemen', icon: Trophy },
    { label: t(lang, 'coach'), route: '/coach', icon: GraduationCap },
    { label: t(lang, 'broadcast'), route: '/siaran', icon: Radio },
    { label: t(lang, 'feed'), route: '/beranda', icon: Newspaper },
    { label: t(lang, 'dues'), route: '/iuran', icon: Wallet },
  ];

  return (
    <div className="space-y-8">
      {/* Compact Editorial Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-[#0c1626] min-h-[240px] md:min-h-[290px] flex items-end">
        <SafeImage
          src={ASSETS.heroBadminton}
          alt="Lapangan bulu tangkis komunitas saat mabar malam"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070d18]/92 via-[#070d18]/72 to-[#070d18]/25" />
        <div className="relative z-10 w-full p-6 md:p-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs md:text-sm font-semibold text-[#d4ff33]">
              Badminton · Padel · Komunitas
            </p>
            <h1 className="mt-2 font-display italic font-extrabold text-3xl sm:text-4xl md:text-5xl leading-[1.04] tracking-tight text-white">
              Atur mabar, catat skor, naik klasemen.
            </h1>
            <p className="mt-3 text-sm md:text-base text-white/80 max-w-xl leading-relaxed">
              Satu tempat untuk jadwal main bareng, drawing otomatis, papan skor bersuara, layar tayang TV, iuran kas, hingga analisis reli 3D.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/buat-mabar')}
                className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-sm font-bold transition-colors whitespace-nowrap"
              >
                {t(lang, 'createMabar')}
              </button>
              <button
                type="button"
                onClick={() => navigate('/bantuan')}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold backdrop-blur-xs transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                <span>{t(lang, 'helpCenter')}</span>
              </button>
            </div>
          </div>

          <div className="hidden lg:grid grid-cols-3 gap-6 border-t border-white/15 pt-4 text-white shrink-0">
            <div>
              <p className="font-mono text-2xl font-bold tabular-nums">{state.mabars.length}</p>
              <p className="text-xs text-white/70">Jadwal aktif</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold tabular-nums">{liveMatches.length}</p>
              <p className="text-xs text-white/70">Laga live</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold tabular-nums">{state.communities.length}</p>
              <p className="text-xs text-white/70">Komunitas</p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Tools Grid */}
      <section aria-label="Menu cepat fitur">
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => navigate(item.route)}
                className="group flex flex-col items-center justify-center gap-2 min-h-[78px] px-2 py-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] hover:border-[#198744] dark:hover:border-[#d4ff33] transition-colors text-center"
              >
                <Icon className="w-5 h-5 text-[#198744] dark:text-[#d4ff33] shrink-0" />
                <span className="text-xs font-semibold text-[#131b2c] dark:text-white leading-tight line-clamp-2">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Live + Mabar Terbuka */}
        <div className="lg:col-span-8 space-y-8">
          {/* Active Live Matches */}
          {liveMatches.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-lg font-bold text-[#131b2c] dark:text-white">
                  Skor sedang berlangsung
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/tayang')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#198744] dark:text-[#d4ff33] hover:underline whitespace-nowrap"
                >
                  <Tv className="w-3.5 h-3.5" />
                  <span>Buka Layar Tayang</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {liveMatches.map((fx) => (
                  <div
                    key={fx.id}
                    className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[#526077] dark:text-[#94a3b8]">
                      <span className="truncate">
                        {fx.communityName} · Lap {fx.court}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-red-600 dark:text-red-400 shrink-0">
                        <Radio className="w-3.5 h-3.5" />
                        LIVE
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-semibold text-sm text-[#131b2c] dark:text-white truncate">
                          {fx.teamLeftNames.join(' / ')}
                          {fx.serverSide === 'left' ? ' · Servis' : ''}
                        </p>
                        <div className="flex items-center gap-3 font-mono tabular-nums">
                          {fx.sets.map((s, idx) => (
                            <span key={idx} className="text-xs text-[#526077] dark:text-[#94a3b8]">
                              {s.left}
                            </span>
                          ))}
                          <span className="font-display font-extrabold text-2xl text-[#0e172a] dark:text-[#d4ff33] w-8 text-right">
                            {fx.scoreLeft}
                          </span>
                        </div>
                      </div>
                      <div className="h-px bg-[#ebf0f6] dark:bg-[#1f2b3e]" />
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-semibold text-sm text-[#131b2c] dark:text-white truncate">
                          {fx.teamRightNames.join(' / ')}
                          {fx.serverSide === 'right' ? ' · Servis' : ''}
                        </p>
                        <div className="flex items-center gap-3 font-mono tabular-nums">
                          {fx.sets.map((s, idx) => (
                            <span key={idx} className="text-xs text-[#526077] dark:text-[#94a3b8]">
                              {s.right}
                            </span>
                          ))}
                          <span className="font-display font-extrabold text-2xl text-[#0e172a] dark:text-white w-8 text-right">
                            {fx.scoreRight}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#ebf0f6] dark:border-[#1f2b3e]">
                      <span className="text-xs text-[#526077] dark:text-[#94a3b8]">
                        Kok: {fx.shuttlesUsed} · Best of {fx.bestOf}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/live/${fx.id}`)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#131b2c] dark:text-white hover:text-[#198744] dark:hover:text-[#d4ff33] whitespace-nowrap"
                      >
                        <span>Buka papan</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Mabar Terbuka */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-[#131b2c] dark:text-white">
                {t(lang, 'openPlay')}
              </h2>
              <div className="inline-flex items-center p-1 rounded-xl bg-[#ebf0f6] dark:bg-[#161f31] self-start">
                {(
                  [
                    ['all', t(lang, 'all')],
                    ['badminton', 'Badminton'],
                    ['padel', 'Padel'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setSportFilter(val)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                      sportFilter === val
                        ? 'bg-white dark:bg-[#0f1623] text-[#0e172a] dark:text-white'
                        : 'text-[#526077] dark:text-[#94a3b8] hover:text-[#131b2c] dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#526077] dark:text-[#94a3b8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(lang, 'searchPlaceholder')}
                className="w-full h-11 pl-11 pr-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-sm text-[#131b2c] dark:text-white placeholder:text-[#7b8799]"
              />
            </div>

            {filteredMabars.length === 0 ? (
              <EmptyState
                title="Jadwal mabar tidak ditemukan"
                description="Coba ubah kata kunci pencarian atau buat jadwal main bareng baru untuk komunitasmu."
                actionLabel="Buat Mabar"
                onAction={() => navigate('/buat-mabar')}
              />
            ) : (
              <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
                {filteredMabars.map((m) => {
                  const activeCount = m.participants.filter((pt) => pt.status === 'ikut').length;
                  const waitlistCount = m.participants.filter((pt) => pt.status === 'cadangan').length;
                  const myEntry = currentUser
                    ? m.participants.find((pt) => pt.playerId === currentUser.id)
                    : undefined;
                  const isFull = activeCount >= m.maxSlots;
                  const statusText =
                    m.status === 'berlangsung'
                      ? 'Sedang main'
                      : m.status === 'selesai'
                      ? 'Selesai'
                      : isFull
                      ? 'Slot penuh'
                      : 'Terbuka';
                  const statusClass =
                    m.status === 'berlangsung'
                      ? 'text-red-600 dark:text-red-400 font-semibold'
                      : m.status === 'selesai'
                      ? 'text-[#526077] dark:text-[#94a3b8]'
                      : 'text-[#198744] dark:text-[#d4ff33] font-semibold';

                  return (
                    <article
                      key={m.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#f8fafd] dark:hover:bg-[#131c2c] transition-colors"
                    >
                      <div
                        className="min-w-0 flex-1 space-y-1.5 cursor-pointer"
                        onClick={() => navigate(`/mabar/${m.id}`)}
                      >
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#526077] dark:text-[#94a3b8]">
                          <span className="font-semibold text-[#131b2c] dark:text-white">
                            {m.sport === 'padel' ? 'Padel' : 'Badminton'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{m.communityName}</span>
                          <span aria-hidden="true">·</span>
                          <span className={statusClass}>{statusText}</span>
                          {m.lockSlotPrepay && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                                <Lock className="w-3 h-3" />
                                Kunci slot
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-[#131b2c] dark:text-white truncate">
                          {m.title}
                        </h3>
                        <p className="text-xs text-[#526077] dark:text-[#94a3b8] flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            {m.venue}, {m.city}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {formatDateShort(m.date)}, {m.startTime}–{m.endTime}
                          </span>
                        </p>
                        <p className="text-xs text-[#526077] dark:text-[#94a3b8] tabular-nums">
                          {activeCount}/{m.maxSlots} pemain
                          {waitlistCount > 0 ? ` (+${waitlistCount} cadangan)` : ''}
                          {' · '}
                          {m.levelLabel}
                          {' · '}
                          {m.splitMode === 'bagi-rata'
                            ? 'Bagi rata'
                            : formatMoney(m.feePerPlayer)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => navigate(`/mabar/${m.id}`)}
                          className="min-h-[40px] px-4 py-2 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold text-[#131b2c] dark:text-white hover:bg-[#ebf0f6] dark:hover:bg-[#1a2538] transition-colors whitespace-nowrap"
                        >
                          {m.hostId === currentUser?.id ? t(lang, 'manage') : 'Detail'}
                        </button>
                        {m.status !== 'selesai' && (
                          <button
                            type="button"
                            onClick={() => toggleJoinMabar(m.id)}
                            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                              myEntry
                                ? 'bg-[#ebf0f6] dark:bg-[#1b273b] text-[#131b2c] dark:text-white hover:bg-red-100 dark:hover:bg-red-950/60 hover:text-red-700 dark:hover:text-red-300'
                                : 'bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a]'
                            }`}
                          >
                            {myEntry
                              ? myEntry.status === 'cadangan'
                                ? 'Batal cadangan'
                                : t(lang, 'leave')
                              : isFull
                              ? t(lang, 'full')
                              : t(lang, 'join')}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Rail: Standings + Highlight + Help Center */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Top 5 Standings */}
          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#ebf0f6] dark:border-[#1f2b3e]">
              <h2 className="text-base font-bold text-[#131b2c] dark:text-white">Klasemen teratas</h2>
              <button
                type="button"
                onClick={() => navigate('/klasemen')}
                className="text-xs font-semibold text-[#198744] dark:text-[#d4ff33] hover:underline whitespace-nowrap"
              >
                {t(lang, 'viewAll')}
              </button>
            </div>
            <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
              {topPlayers.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => navigate(`/pemain/${p.id}`)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:opacity-85 transition-opacity"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 font-mono text-xs font-bold text-[#526077] dark:text-[#94a3b8] tabular-nums">
                      {idx + 1}
                    </span>
                    <Avatar initials={p.initials} accent={p.accentColor} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#131b2c] dark:text-white truncate flex items-center gap-1">
                        <span className="truncate">{p.name}</span>
                        {p.verified && <VerifiedIcon className="w-3.5 h-3.5" />}
                      </p>
                      <p className="text-xs text-[#526077] dark:text-[#94a3b8] truncate">
                        <TierText tier={p.tier} /> · {p.wins}M-{p.losses}K
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-[#131b2c] dark:text-white tabular-nums shrink-0">
                    {p.elo}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Latest Rally Spotlight */}
          <section className="overflow-hidden rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623]">
            <div className="aspect-video relative bg-[#0c1626]">
              <SafeImage src={state.rallies[0]?.poster ?? ASSETS.rallyFrame} alt="Analisis reli 3D badminton" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <p className="text-xs font-semibold text-[#d4ff33]">Analisis Reli · 3D &amp; VAR</p>
                <p className="font-bold text-sm mt-0.5">
                  {state.rallies[0]
                    ? state.rallies[0].title
                    : 'Unggah video mabar & putar sudut kamera 3D'}
                </p>
              </div>
            </div>
            <div className="p-4 flex items-center justify-between gap-3">
              <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                Putar kamera 3D, edit pukulan, dan cek garis masuk/keluar.
              </p>
              <button
                type="button"
                onClick={() => navigate('/analisis')}
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#0e172a] dark:bg-[#d4ff33] text-white dark:text-[#0e172a] text-xs font-bold whitespace-nowrap shrink-0"
              >
                Buka 3D
              </button>
            </div>
          </section>

          {/* Help Center Quick Box */}
          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#ebf0f6] dark:border-[#1f2b3e]">
              <h2 className="text-base font-bold text-[#131b2c] dark:text-white">Pusat bantuan</h2>
              <button
                type="button"
                onClick={() => navigate('/bantuan')}
                className="text-xs font-semibold text-[#198744] dark:text-[#d4ff33] hover:underline whitespace-nowrap"
              >
                Semua panduan
              </button>
            </div>
            <ul className="mt-2 divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
              {popularGuides.map((guide) => (
                <li key={guide.slug}>
                  <button
                    type="button"
                    onClick={() => navigate(`/bantuan/${guide.slug}`)}
                    className="w-full py-2.5 flex items-center justify-between gap-2 text-left text-xs font-medium text-[#131b2c] dark:text-[#e2e8f0] hover:text-[#198744] dark:hover:text-[#d4ff33]"
                  >
                    <span className="truncate">{guide.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[#7b8799]" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
};
