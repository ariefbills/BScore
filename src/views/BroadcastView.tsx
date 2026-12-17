import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, CameraOff, Copy, ExternalLink, Lock, Radio, Video } from 'lucide-react';
import { BackLink, BrandMark, SafeImage } from '../components/Shared';
import { ASSETS } from '../data/assets';
import { useApp } from '../store/AppContext';
import type { BroadcastConfig, MatchFixture } from '../types';
import { isFeatureBlockedForActor } from '../utils/adminCms';
import { copyToClipboard, formatDuration } from '../utils/format';

export const ScoreOverlayBug: React.FC<{
  fixture: MatchFixture;
  config: BroadcastConfig;
}> = ({ fixture, config }) => {
  const title = config.titleOverride || fixture.communityName || 'B-SCORE LIVE';

  if (config.template === 'minimal') {
    return (
      <div className="inline-flex flex-col rounded-xl overflow-hidden bg-[#0a111f]/90 text-white border border-white/15 backdrop-blur-sm min-w-[220px]">
        <div className="px-3 py-1 bg-[#d4ff33] text-[#0e172a] text-[10px] font-extrabold tracking-wide flex justify-between gap-4">
          <span>{title}</span>
          {config.showClock && <span className="font-mono tabular-nums">{formatDuration(fixture.elapsedSec)}</span>}
        </div>
        <div className="px-3 py-2 space-y-1 text-xs font-bold">
          <div className="flex justify-between gap-6">
            <span>{fixture.teamLeftNames.join(' / ')}</span>
            <span className="font-mono text-[#d4ff33] text-sm tabular-nums">{fixture.scoreLeft}</span>
          </div>
          <div className="flex justify-between gap-6">
            <span>{fixture.teamRightNames.join(' / ')}</span>
            <span className="font-mono text-sm tabular-nums">{fixture.scoreRight}</span>
          </div>
        </div>
      </div>
    );
  }

  if (config.template === 'top-strip') {
    return (
      <div className="w-full bg-[#0a111f]/92 text-white border-b border-white/15 px-5 py-2.5 flex items-center justify-between gap-4 text-xs sm:text-sm font-bold">
        <span className="font-display italic font-extrabold text-[#d4ff33]">{title}</span>
        <div className="flex items-center gap-4">
          <span>{fixture.teamLeftNames.join(' / ')}</span>
          <span className="font-mono text-lg sm:text-xl text-[#d4ff33] tabular-nums">{fixture.scoreLeft}</span>
          <span className="text-white/40">–</span>
          <span className="font-mono text-lg sm:text-xl text-white tabular-nums">{fixture.scoreRight}</span>
          <span>{fixture.teamRightNames.join(' / ')}</span>
        </div>
        <span className="font-mono text-xs text-white/75 tabular-nums">
          {config.showClock ? formatDuration(fixture.elapsedSec) : config.sponsorText}
        </span>
      </div>
    );
  }

  // dark-bar & chroma
  return (
    <div className="inline-flex items-stretch rounded-xl overflow-hidden bg-[#0a111f]/95 text-white border border-white/20">
      <div className="bg-[#d4ff33] text-[#0e172a] px-3.5 py-2 flex flex-col justify-center items-center">
        <BrandMark className="w-5 h-5" />
        <span className="text-[9px] font-extrabold mt-0.5 whitespace-nowrap">LAP {fixture.court}</span>
      </div>
      <div className="px-4 py-2 space-y-1 text-xs sm:text-sm font-bold min-w-[190px]">
        <div className="flex items-center justify-between gap-4">
          <span className="truncate">{fixture.teamLeftNames.join(' / ')}</span>
          <span className="flex items-center gap-2 font-mono tabular-nums">
            {fixture.sets.map((s, i) => (
              <span key={i} className="text-white/55 text-xs">{s.left}</span>
            ))}
            <span className="w-7 text-center bg-[#d4ff33] text-[#0e172a] rounded font-extrabold">
              {fixture.scoreLeft}
            </span>
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="truncate">{fixture.teamRightNames.join(' / ')}</span>
          <span className="flex items-center gap-2 font-mono tabular-nums">
            {fixture.sets.map((s, i) => (
              <span key={i} className="text-white/55 text-xs">{s.right}</span>
            ))}
            <span className="w-7 text-center bg-white text-[#0e172a] rounded font-extrabold">
              {fixture.scoreRight}
            </span>
          </span>
        </div>
      </div>
      <div className="border-l border-white/15 px-3 py-2 flex flex-col justify-center text-[10px] font-mono text-white/75 tabular-nums">
        <span className="font-bold text-white">{config.sponsorText || title}</span>
        {config.showClock && <span>{formatDuration(fixture.elapsedSec)}</span>}
        {config.showShuttles && <span>Kok: {fixture.shuttlesUsed}</span>}
      </div>
    </div>
  );
};

export const OverlayStandaloneView: React.FC<{ fixtureId?: string }> = ({ fixtureId }) => {
  const { state, getFixtureById } = useApp();
  const fixture = getFixtureById(fixtureId || state.broadcast.matchId) ?? state.instantMatch;
  const cfg = state.broadcast;

  return (
    <div
      className={`min-h-screen w-full relative overflow-hidden ${
        cfg.template === 'chroma' ? 'bg-[#00ff00]' : 'bg-transparent'
      }`}
    >
      <div className={cfg.template === 'top-strip' ? 'w-full' : 'p-6'}>
        <ScoreOverlayBug fixture={fixture} config={cfg} />
      </div>
      {cfg.showTicker && cfg.tickerText && (
        <div className="fixed bottom-0 left-0 right-0 bg-[#0a111f]/95 text-white text-xs font-semibold py-2 overflow-hidden border-t border-[#d4ff33]/40">
          <div className="animate-marquee px-4">{cfg.tickerText}</div>
        </div>
      )}
    </div>
  );
};

export const BroadcastView: React.FC = () => {
  const { state, currentUser, getAllFixtures, updateBroadcast, addBroadcastCredits, notify } = useApp();
  const cfg = state.broadcast;
  const fixtures = useMemo(() => getAllFixtures(), [getAllFixtures]);
  const activeFixture = fixtures.find((f) => f.id === cfg.matchId) ?? fixtures[0] ?? state.instantMatch;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [camOn, setCamOn] = useState(false);

  const toggleCamera = async () => {
    if (camOn) {
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
      setCamOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCamOn(true);
    } catch {
      notify('Kamera tidak tersedia. Menggunakan latar pratinjau lapangan.', 'info');
    }
  };

  useEffect(() => {
    return () => {
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const broadcastGate = isFeatureBlockedForActor(
    currentUser?.id ?? null,
    'broadcast',
    state.adminAccounts
  );

  if (broadcastGate.blocked) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <BackLink to="/" label="Mabar" />
        <div className="rounded-2xl border border-amber-300/70 dark:border-amber-900/50 bg-white dark:bg-[#0f1623] p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 inline-flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <h1 className="font-display italic font-extrabold text-2xl text-[#131b2c] dark:text-white">
            Studio Siaran &amp; OBS Dibatasi
          </h1>
          <p className="text-sm text-[#526077] dark:text-[#94a3b8] max-w-md mx-auto">
            {broadcastGate.reason}
          </p>
        </div>
      </div>
    );
  }

  const overlayUrl = `${window.location.origin}${window.location.pathname}#/overlay/${activeFixture.id}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <BackLink to="/" label="Mabar" />
          <h1 className="font-display italic font-extrabold text-3xl text-[#131b2c] dark:text-white mt-1">
            Studio Siaran &amp; Overlay OBS
          </h1>
          <p className="text-sm text-[#526077] dark:text-[#94a3b8] mt-1">
            Siarkan langsung ke YouTube, OBS Studio, atau PRISM Live dengan papan skor yang tersinkron otomatis.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#526077] dark:text-[#94a3b8] font-mono tabular-nums">
            Kredit siar: <strong className="text-[#131b2c] dark:text-white">{cfg.credits} mnt</strong>
          </span>
          <button
            type="button"
            onClick={() => addBroadcastCredits(60)}
            className="h-9 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold whitespace-nowrap"
          >
            +60 mnt
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live 16:9 Preview */}
        <div className="lg:col-span-8 space-y-4">
          <div
            className={`relative aspect-video rounded-2xl overflow-hidden border border-[#dde4ee] dark:border-[#1f2b3e] ${
              cfg.template === 'chroma' ? 'bg-[#00d800]' : 'bg-[#09111f]'
            }`}
          >
            {cfg.template !== 'chroma' && (
              <>
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  className={`absolute inset-0 w-full h-full object-cover ${camOn ? 'block' : 'hidden'}`}
                />
                {!camOn && (
                  <SafeImage
                    src={ASSETS.rallyFrame}
                    alt="Pratinjau kamera lapangan siaran langsung"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}
              </>
            )}

            <div className={`relative z-10 ${cfg.template === 'top-strip' ? 'w-full' : 'p-4'}`}>
              <ScoreOverlayBug fixture={activeFixture} config={cfg} />
            </div>

            {cfg.isLive && (
              <div className="absolute top-4 right-4 z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-mono font-bold">
                <Radio className="w-3.5 h-3.5" />
                ON AIR
              </div>
            )}

            {cfg.showTicker && cfg.tickerText && (
              <div className="absolute bottom-0 left-0 right-0 z-10 bg-[#0a111f]/92 text-white text-xs font-semibold py-2 overflow-hidden border-t border-[#d4ff33]/40">
                <div className="animate-marquee px-4">{cfg.tickerText}</div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleCamera}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold whitespace-nowrap"
              >
                {camOn ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                <span>{camOn ? 'Matikan kamera' : 'Pratinjau kamera'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  updateBroadcast({ isLive: !cfg.isLive });
                  notify(!cfg.isLive ? 'Mode pratinjau siaran aktif.' : 'Siaran dihentikan.');
                }}
                className={`inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-xs font-bold whitespace-nowrap ${
                  cfg.isLive ? 'bg-red-600 text-white' : 'bg-[#d4ff33] text-[#0e172a]'
                }`}
              >
                <Radio className="w-4 h-4" />
                <span>{cfg.isLive ? 'Hentikan siaran' : 'Mulai siaran'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  updateBroadcast({ isRecording: !cfg.isRecording });
                  notify(!cfg.isRecording ? 'Perekaman lokal dimulai.' : 'Perekaman berhenti.');
                }}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold whitespace-nowrap"
              >
                <Video className="w-4 h-4" />
                <span>{cfg.isRecording ? 'Stop rekam' : 'Rekam'}</span>
              </button>
            </div>

            <a
              href={`#/overlay/${activeFixture.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#198744] dark:text-[#d4ff33] hover:underline whitespace-nowrap"
            >
              <span>Buka overlay penuh</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-4 space-y-2">
            <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8]">
              URL Browser Source untuk OBS / PRISM Live (1920×1080)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={overlayUrl}
                className="flex-1 h-10 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] bg-[#f4f7fb] dark:bg-[#0b111c] font-mono text-xs truncate"
              />
              <button
                type="button"
                onClick={async () => {
                  await copyToClipboard(overlayUrl);
                  notify('URL Browser Source OBS disalin.');
                }}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-[#0e172a] dark:bg-[#d4ff33] text-white dark:text-[#0e172a] text-xs font-bold whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Salin URL</span>
              </button>
            </div>
          </div>
        </div>

        {/* Config Sidebar */}
        <aside className="lg:col-span-4 rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-4">
          <h2 className="text-base font-bold text-[#131b2c] dark:text-white">Tampilan overlay</h2>
          <div>
            <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Sumber skor pertandingan
            </label>
            <select
              value={cfg.matchId}
              onChange={(e) => updateBroadcast({ matchId: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs font-semibold"
            >
              {fixtures.map((f) => (
                <option key={f.id} value={f.id} className="bg-white dark:bg-[#0f1623]">
                  {f.label}: {f.teamLeftNames.join('/')} vs {f.teamRightNames.join('/')} ({f.scoreLeft}-{f.scoreRight})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Gaya papan skor
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['dark-bar', 'Bilah Gelap'],
                  ['minimal', 'Minimal'],
                  ['top-strip', 'Strip Atas'],
                  ['chroma', 'Chroma Hijau'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateBroadcast({ template: id })}
                  className={`h-9 rounded-lg border text-xs font-semibold ${
                    cfg.template === id
                      ? 'border-[#198744] dark:border-[#d4ff33] bg-[#e7f6ec] dark:bg-[#d4ff33]/15 text-[#0e172a] dark:text-white'
                      : 'border-[#dde4ee] dark:border-[#1f2b3e] text-[#526077] dark:text-[#94a3b8]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Label klub / sponsor
            </label>
            <input
              type="text"
              value={cfg.sponsorText}
              onChange={(e) => updateBroadcast({ sponsorText: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Teks berjalan bawah
            </label>
            <textarea
              rows={2}
              value={cfg.tickerText}
              onChange={(e) => updateBroadcast({ tickerText: e.target.value })}
              className="w-full p-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs"
            />
          </div>

          <div className="space-y-2 pt-1 text-xs">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.showTicker}
                onChange={(e) => updateBroadcast({ showTicker: e.target.checked })}
                className="accent-[#198744]"
              />
              <span>Tampilkan teks berjalan</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.showClock}
                onChange={(e) => updateBroadcast({ showClock: e.target.checked })}
                className="accent-[#198744]"
              />
              <span>Tampilkan waktu laga</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.showShuttles}
                onChange={(e) => updateBroadcast({ showShuttles: e.target.checked })}
                className="accent-[#198744]"
              />
              <span>Tampilkan hitungan kok</span>
            </label>
          </div>
        </aside>
      </div>
    </div>
  );
};
