import React, { useMemo, useState } from 'react';
import { ArrowLeft, Maximize2, Minimize2, Radio } from 'lucide-react';
import { BrandMark } from '../components/Shared';
import { useApp } from '../store/AppContext';
import { formatDuration } from '../utils/format';
import { navigate } from '../utils/router';
import { FORMAT_SPECS, getSetsWon, padelPointLabel } from '../utils/scoring';

export const BigScreenView: React.FC<{ fixtureId?: string }> = ({ fixtureId }) => {
  const { state, getFixtureById } = useApp();
  const [layout, setLayout] = useState<'single' | 'multi'>(fixtureId ? 'single' : 'multi');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const liveList = useMemo(() => {
    const all = state.mabars.flatMap((m) => m.fixtures).filter((f) => f.status === 'live');
    return all.length > 0 ? all : [state.instantMatch];
  }, [state.instantMatch, state.mabars]);

  const upcomingList = useMemo(
    () => state.mabars.flatMap((m) => m.fixtures).filter((f) => f.status === 'belum').slice(0, 4),
    [state.mabars]
  );

  const [selectedId, setSelectedId] = useState(fixtureId || liveList[0]?.id || state.instantMatch.id);
  const featured = getFixtureById(selectedId) ?? liveList[0] ?? state.instantMatch;

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore if blocked by iframe sandbox
    }
  };

  const spec = FORMAT_SPECS[featured.format];
  const setsWon = getSetsWon(featured);
  const dispL = spec.isTennisStyle
    ? padelPointLabel(featured.scoreLeft, featured.scoreRight, spec.goldenPoint)
    : featured.scoreLeft;
  const dispR = spec.isTennisStyle
    ? padelPointLabel(featured.scoreRight, featured.scoreLeft, spec.goldenPoint)
    : featured.scoreRight;

  return (
    <div className="min-h-screen bg-[#05080f] text-white flex flex-col justify-between p-5 md:p-8 select-none">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-white/15 text-xs font-semibold text-white/80 hover:text-white hover:bg-white/10"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Keluar TV</span>
          </button>
          <div className="flex items-center gap-2">
            <BrandMark className="w-6 h-6" />
            <span className="font-display italic font-extrabold text-xl tracking-tight">B-SCORE</span>
            <span className="text-xs text-white/55 ml-2">
              {featured.communityName || 'Layar Tayang'} · {featured.venue || 'Arena'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded-lg bg-white/10 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLayout('single')}
              className={`px-3 py-1 rounded-md ${layout === 'single' ? 'bg-[#d4ff33] text-[#0e172a]' : 'text-white/75'}`}
            >
              1 Lapangan
            </button>
            <button
              type="button"
              onClick={() => setLayout('multi')}
              className={`px-3 py-1 rounded-md ${layout === 'multi' ? 'bg-[#d4ff33] text-[#0e172a]' : 'text-white/75'}`}
            >
              Multi-Lapangan
            </button>
          </div>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Toggle layar penuh"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-white/15 hover:bg-white/10"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Body */}
      {layout === 'single' ? (
        <main className="flex-1 flex flex-col justify-center py-8 gap-6 max-w-6xl w-full mx-auto">
          <div className="flex items-center justify-between text-sm text-white/70">
            <span className="font-semibold">
              {featured.label} · Lapangan {featured.court} · {spec.shortLabel}
            </span>
            <span className="inline-flex items-center gap-2 font-mono font-bold text-red-400">
              <Radio className="w-4 h-4" />
              {featured.status === 'selesai' ? 'SELESAI' : 'LIVE'} · {formatDuration(featured.elapsedSec)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-3xl border border-[#d4ff33]/40 bg-[#0d1729] p-8 md:p-12 flex flex-col items-center text-center">
              <p className="text-xs font-mono text-[#d4ff33] h-4">
                {featured.serverSide === 'left' ? 'SERVIS' : ''}
              </p>
              <h2 className="mt-2 font-display font-extrabold text-3xl md:text-5xl tracking-tight">
                {featured.teamLeftNames.join(' / ')}
              </h2>
              <p className="mt-4 font-display font-extrabold text-[150px] md:text-[230px] leading-none text-[#d4ff33] tabular-nums">
                {dispL}
              </p>
              <p className="mt-3 font-mono text-lg text-white/70 tabular-nums">
                Game: {setsWon.left}
              </p>
            </div>

            <div className="rounded-3xl border border-white/15 bg-[#0d1522] p-8 md:p-12 flex flex-col items-center text-center">
              <p className="text-xs font-mono text-sky-300 h-4">
                {featured.serverSide === 'right' ? 'SERVIS' : ''}
              </p>
              <h2 className="mt-2 font-display font-extrabold text-3xl md:text-5xl tracking-tight">
                {featured.teamRightNames.join(' / ')}
              </h2>
              <p className="mt-4 font-display font-extrabold text-[150px] md:text-[230px] leading-none text-white tabular-nums">
                {dispR}
              </p>
              <p className="mt-3 font-mono text-lg text-white/70 tabular-nums">
                Game: {setsWon.right}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-sm font-mono text-white/70 tabular-nums">
            <span>
              Riwayat set: {featured.sets.length ? featured.sets.map((s) => `${s.left}-${s.right}`).join('  |  ') : 'Set pertama'}
            </span>
            <span>·</span>
            <span>Kok terpakai: {featured.shuttlesUsed}</span>
          </div>
        </main>
      ) : (
        <main className="flex-1 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start max-w-7xl w-full mx-auto">
          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-5">
            {liveList.map((fx) => (
              <button
                key={fx.id}
                type="button"
                onClick={() => {
                  setSelectedId(fx.id);
                  setLayout('single');
                }}
                className="text-left rounded-3xl border border-white/15 bg-[#0d1626] hover:border-[#d4ff33]/60 p-6 space-y-5 transition-colors"
              >
                <div className="flex items-center justify-between text-xs text-white/65">
                  <span className="font-semibold">Lapangan {fx.court} · {fx.label}</span>
                  <span className="font-mono font-bold text-red-400">LIVE · {formatDuration(fx.elapsedSec)}</span>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-display font-bold text-2xl truncate">
                      {fx.teamLeftNames.join(' / ')}
                      {fx.serverSide === 'left' ? ' •' : ''}
                    </span>
                    <span className="font-display font-extrabold text-6xl text-[#d4ff33] tabular-nums">
                      {fx.scoreLeft}
                    </span>
                  </div>
                  <div className="h-px bg-white/10" />
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-display font-bold text-2xl truncate">
                      {fx.teamRightNames.join(' / ')}
                      {fx.serverSide === 'right' ? ' •' : ''}
                    </span>
                    <span className="font-display font-extrabold text-6xl text-white tabular-nums">
                      {fx.scoreRight}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-white/50 font-mono tabular-nums">
                  {fx.sets.length ? `Set: ${fx.sets.map((s) => `${s.left}-${s.right}`).join(', ')}` : 'Game 1'} · Kok {fx.shuttlesUsed}
                </p>
              </button>
            ))}
          </div>

          <aside className="lg:col-span-4 rounded-3xl border border-white/15 bg-[#0b1220] p-6 space-y-5">
            <div>
              <h2 className="text-sm font-bold text-[#d4ff33]">Berikutnya di lapangan</h2>
              {upcomingList.length === 0 ? (
                <p className="mt-2 text-xs text-white/55">Belum ada antrean laga berikutnya.</p>
              ) : (
                <ul className="mt-3 divide-y divide-white/10 text-sm">
                  {upcomingList.map((fx) => (
                    <li key={fx.id} className="py-3">
                      <p className="text-xs text-white/55">Lap {fx.court} · {fx.label}</p>
                      <p className="font-semibold mt-0.5">
                        {fx.teamLeftNames.join(' / ')} vs {fx.teamRightNames.join(' / ')}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="pt-4 border-t border-white/10">
              <h2 className="text-sm font-bold text-white/80">Bersiap (Papan Rotasi)</h2>
              <p className="mt-2 text-sm text-white">
                {state.rotationBoard.players
                  .filter((p) => p.status === 'bersiap')
                  .map((p) => p.name)
                  .join(' · ') || '—'}
              </p>
              <p className="mt-2 font-mono text-xs text-white/50">
                Kode rotasi: {state.rotationBoard.code}
              </p>
            </div>
          </aside>
        </main>
      )}

      {/* Footer sync note */}
      <footer className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-white/50">
        <span>Sinkron otomatis dengan tab Catat Skor (BroadcastChannel)</span>
        <span>Kode papan rotasi: {state.rotationBoard.code}</span>
      </footer>
    </div>
  );
};
