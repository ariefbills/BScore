import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Mic,
  MicOff,
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Settings2,
  Sun,
  Tv,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BackLink, Modal } from '../components/Shared';
import { useApp } from '../store/AppContext';
import type { MatchFixture, ScoringFormat } from '../types';
import { formatDuration } from '../utils/format';
import {
  FORMAT_SPECS,
  applyRallyPoint,
  getServiceBox,
  getSetsWon,
  padelPointLabel,
  parseVoiceCommand,
  speakAnnouncement,
} from '../utils/scoring';

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const ScoreboardView: React.FC<{ fixtureId?: string }> = ({ fixtureId }) => {
  const { state, getFixtureById, updateFixture, setInstantMatch, saveMatchToHistory, toggleTheme, notify } =
    useApp();

  const source = fixtureId ? getFixtureById(fixtureId) ?? state.instantMatch : state.instantMatch;
  const isInstant = !fixtureId || source.id === state.instantMatch.id;

  const [historyStack, setHistoryStack] = useState<MatchFixture[]>([]);
  const [voiceTts, setVoiceTts] = useState(true);
  const [micActive, setMicActive] = useState(false);
  const [lastHeard, setLastHeard] = useState('');
  const [clockRunning, setClockRunning] = useState(source.status === 'live');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [leftInput, setLeftInput] = useState(source.teamLeftNames.join(' / '));
  const [rightInput, setRightInput] = useState(source.teamRightNames.join(' / '));
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const sourceRef = useRef(source);
  sourceRef.current = source;

  const commit = useCallback(
    (next: MatchFixture, pushUndo = true) => {
      if (pushUndo) {
        setHistoryStack((prev) => [...prev.slice(-30), sourceRef.current]);
      }
      if (isInstant) {
        setInstantMatch(next);
      } else {
        updateFixture(next, true);
      }
    },
    [isInstant, setInstantMatch, updateFixture]
  );

  // Elapsed clock timer
  useEffect(() => {
    if (!clockRunning || source.status === 'selesai') return;
    const id = window.setInterval(() => {
      const cur = sourceRef.current;
      const next = { ...cur, elapsedSec: cur.elapsedSec + 1 };
      if (isInstant) setInstantMatch(next);
      else updateFixture(next);
    }, 1000);
    return () => window.clearInterval(id);
  }, [clockRunning, isInstant, setInstantMatch, source.status, updateFixture]);

  const handlePoint = useCallback(
    (side: 'left' | 'right') => {
      const cur = sourceRef.current;
      if (cur.status === 'selesai') return;
      const { next, announcement } = applyRallyPoint(cur, side);
      commit(next, true);
      setClockRunning(next.status === 'live');
      speakAnnouncement(announcement, state.language, voiceTts);
      setLastHeard(announcement);
    },
    [commit, state.language, voiceTts]
  );

  const handleUndo = useCallback(() => {
    setHistoryStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      if (isInstant) setInstantMatch(last);
      else updateFixture(last);
      return prev.slice(0, -1);
    });
    setLastHeard('Poin dibatalkan');
  }, [isInstant, setInstantMatch, updateFixture]);

  const handleSwap = useCallback(() => {
    const cur = sourceRef.current;
    commit({
      ...cur,
      teamLeftNames: [...cur.teamRightNames],
      teamRightNames: [...cur.teamLeftNames],
      teamLeftIds: [...cur.teamRightIds],
      teamRightIds: [...cur.teamLeftIds],
      scoreLeft: cur.scoreRight,
      scoreRight: cur.scoreLeft,
      sets: cur.sets.map((s) => ({ left: s.right, right: s.left })),
      serverSide: cur.serverSide === 'left' ? 'right' : 'left',
      winner: cur.winner ? (cur.winner === 'left' ? 'right' : 'left') : undefined,
    });
    setLastHeard('Sisi ditukar');
  }, [commit]);

  const handleShuttle = useCallback(
    (delta: 1 | -1) => {
      const cur = sourceRef.current;
      commit({ ...cur, shuttlesUsed: Math.max(0, cur.shuttlesUsed + delta) }, false);
    },
    [commit]
  );

  const handleReset = useCallback(() => {
    const cur = sourceRef.current;
    commit({
      ...cur,
      scoreLeft: 0,
      scoreRight: 0,
      sets: [],
      serverSide: 'left',
      serverHand: 1,
      status: 'belum',
      winner: undefined,
      elapsedSec: 0,
    });
    setClockRunning(false);
    setLastHeard('Skor diulang ke 0–0');
  }, [commit]);

  const handleFinish = useCallback(() => {
    const cur = sourceRef.current;
    const finalized: MatchFixture = {
      ...cur,
      status: 'selesai',
      winner: cur.scoreLeft >= cur.scoreRight ? 'left' : 'right',
      sets:
        cur.sets.length > 0 && cur.scoreLeft === 0 && cur.scoreRight === 0
          ? cur.sets
          : [...cur.sets, { left: cur.scoreLeft, right: cur.scoreRight }],
      completedAt: new Date().toISOString(),
    };
    commit(finalized);
    setClockRunning(false);
    speakAnnouncement('Pertandingan selesai', state.language, voiceTts);
  }, [commit, state.language, voiceTts]);

  const runVoiceTranscript = useCallback(
    (transcript: string) => {
      const cur = sourceRef.current;
      const cmd = parseVoiceCommand(transcript, cur.teamLeftNames, cur.teamRightNames);
      if (!cmd) return;
      if (cmd.type === 'point') handlePoint(cmd.side);
      else if (cmd.type === 'undo') handleUndo();
      else if (cmd.type === 'swap') handleSwap();
      else if (cmd.type === 'shuttle') handleShuttle(cmd.delta);
      else if (cmd.type === 'finish') handleFinish();
      else if (cmd.type === 'reset') handleReset();
      else if (cmd.type === 'mic-off') {
        recognitionRef.current?.stop();
        setMicActive(false);
      }
    },
    [handleFinish, handlePoint, handleReset, handleShuttle, handleSwap, handleUndo]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || settingsOpen) return;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') handlePoint('left');
      else if (e.key === 'l' || e.key === 'L' || e.key === 'ArrowRight') handlePoint('right');
      else if (e.key === 'z' || e.key === 'Z') handleUndo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handlePoint, handleUndo, settingsOpen]);

  // Toggle Web Speech Recognition
  const toggleMic = () => {
    if (micActive) {
      recognitionRef.current?.stop();
      setMicActive(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      notify('Browser tidak mendukung pengenalan suara. Gunakan tombol perintah suara cepat di bawah.', 'info');
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = state.language === 'id' ? 'id-ID' : 'en-US';
      rec.continuous = true;
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const last = ev.results[ev.results.length - 1];
        if (last?.isFinal) {
          const text = last[0]?.transcript ?? '';
          setLastHeard(`"${text.trim()}"`);
          runVoiceTranscript(text);
        }
      };
      rec.onerror = () => {
        setMicActive(false);
        notify('Mikrofon tidak dapat diakses. Gunakan tombol perintah cepat.', 'info');
      };
      rec.onend = () => setMicActive(false);
      rec.start();
      recognitionRef.current = rec;
      setMicActive(true);
      notify('Mendengarkan perintah suara (mis. "poin kiri", "poin kanan", "batal").');
    } catch {
      notify('Gagal mengaktifkan mikrofon.', 'err');
    }
  };

  useEffect(() => () => recognitionRef.current?.stop(), []);

  const spec = FORMAT_SPECS[source.format];
  const setsWon = getSetsWon(source);
  const serviceBox = getServiceBox(source);
  const displayLeft = spec.isTennisStyle
    ? padelPointLabel(source.scoreLeft, source.scoreRight, spec.goldenPoint)
    : String(source.scoreLeft);
  const displayRight = spec.isTennisStyle
    ? padelPointLabel(source.scoreRight, source.scoreLeft, spec.goldenPoint)
    : String(source.scoreRight);

  const openSettings = () => {
    setLeftInput(source.teamLeftNames.join(' / '));
    setRightInput(source.teamRightNames.join(' / '));
    setSettingsOpen(true);
  };

  const applyNames = () => {
    const ln = leftInput
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
    const rn = rightInput
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
    commit({
      ...source,
      teamLeftNames: ln.length ? ln : ['Tim Kiri'],
      teamRightNames: rn.length ? rn : ['Tim Kanan'],
    });
    setSettingsOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <BackLink to={source.mabarId ? `/mabar/${source.mabarId}` : '/'} label={source.mabarId ? 'Mabar' : 'Beranda'} />
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-[#131b2c] dark:text-white truncate">
              {source.communityName || 'Skor Instan'} · {source.label}
            </h1>
            <p className="text-xs text-[#526077] dark:text-[#94a3b8] truncate">
              {spec.label} · Best of {source.bestOf} · {source.deuce ? 'Deuce aktif' : 'Tanpa deuce'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setVoiceTts((v) => !v)}
            aria-label={voiceTts ? 'Matikan suara wasit' : 'Nyalakan suara wasit'}
            className="w-10 h-10 inline-flex items-center justify-center rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623]"
          >
            {voiceTts ? <Volume2 className="w-4 h-4 text-[#198744] dark:text-[#d4ff33]" /> : <VolumeX className="w-4 h-4 text-[#7b8799]" />}
          </button>
          <button
            type="button"
            onClick={toggleMic}
            aria-label={micActive ? 'Matikan mikrofon' : 'Tambah poin lewat suara'}
            className={`inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border text-xs font-semibold whitespace-nowrap ${
              micActive
                ? 'border-red-500 bg-red-600 text-white'
                : 'border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623]'
            }`}
          >
            {micActive ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            <span>{micActive ? 'Mendengar' : 'Suara'}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Ganti tema gelap atau terang"
            className="w-10 h-10 inline-flex items-center justify-center rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623]"
          >
            {state.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={openSettings}
            className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold whitespace-nowrap"
          >
            <Settings2 className="w-4 h-4" />
            <span>Atur</span>
          </button>
          <a
            href={`#/tayang/${source.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#0e172a] dark:bg-[#d4ff33] text-white dark:text-[#0e172a] text-xs font-bold whitespace-nowrap"
          >
            <Tv className="w-4 h-4" />
            <span>Layar TV</span>
          </a>
        </div>
      </div>

      {/* Match status ribbon */}
      <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] px-5 py-3 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setClockRunning((r) => !r)}
            className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#131b2c] dark:text-white tabular-nums"
          >
            {clockRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{formatDuration(source.elapsedSec)}</span>
          </button>
          <span aria-hidden="true" className="text-[#cbd5e1] dark:text-[#334155]">·</span>
          <span className="font-semibold text-[#198744] dark:text-[#d4ff33]">
            Servis: {source.serverSide === 'left' ? source.teamLeftNames.join(' / ') : source.teamRightNames.join(' / ')}
            {spec.serviceOver ? ` (Servis ${source.serverHand})` : ''}
            {source.sport === 'badminton' ? ` — ${serviceBox}` : ''}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {source.sets.length > 0 && (
            <span className="font-mono font-semibold text-[#526077] dark:text-[#94a3b8] tabular-nums">
              Game: {source.sets.map((s) => `${s.left}-${s.right}`).join(' · ')}
            </span>
          )}
          <span className="font-mono font-bold text-[#131b2c] dark:text-white tabular-nums">
            Set {setsWon.left} – {setsWon.right}
          </span>
        </div>
      </div>

      {/* Main Giant Score Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(
          [
            {
              side: 'left' as const,
              names: source.teamLeftNames,
              display: displayLeft,
              sets: setsWon.left,
              isServing: source.serverSide === 'left',
              isWinner: source.winner === 'left',
              panelBg: 'bg-[#0e172a] dark:bg-[#101c30] text-white',
              numColor: 'text-[#d4ff33]',
              hintKey: 'Tombol A / Panah Kiri',
            },
            {
              side: 'right' as const,
              names: source.teamRightNames,
              display: displayRight,
              sets: setsWon.right,
              isServing: source.serverSide === 'right',
              isWinner: source.winner === 'right',
              panelBg: 'bg-white dark:bg-[#131b2b] text-[#0e172a] dark:text-white border border-[#dde4ee] dark:border-[#1f2b3e]',
              numColor: 'text-[#0e172a] dark:text-white',
              hintKey: 'Tombol L / Panah Kanan',
            },
          ] as const
        ).map((side) => (
          <button
            key={side.side}
            type="button"
            disabled={source.status === 'selesai'}
            onClick={() => handlePoint(side.side)}
            className={`group relative rounded-3xl ${side.panelBg} min-h-[250px] sm:min-h-[340px] p-6 sm:p-8 flex flex-col items-center justify-between text-center transition-transform duration-100 active:scale-[0.99] disabled:opacity-90`}
          >
            <div className="w-full flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold opacity-75">
                {side.isServing
                  ? `SERVIS${spec.serviceOver ? ` ${source.serverHand}` : ''}`
                  : side.side === 'left'
                  ? 'SISI KIRI'
                  : 'SISI KANAN'}
              </span>
              <span className="font-mono font-bold tabular-nums opacity-75">
                {side.sets} {spec.isTennisStyle ? 'set' : 'game'}
              </span>
            </div>

            <div className="my-2">
              <p className="text-lg sm:text-2xl font-bold tracking-tight">
                {side.names.join(' / ')}
              </p>
              <p className={`mt-2 font-display font-extrabold text-[110px] sm:text-[156px] leading-none tracking-tight tabular-nums ${side.numColor}`}>
                {side.display}
              </p>
            </div>

            <p className="text-xs opacity-60">
              {side.isWinner
                ? 'Pemenang pertandingan'
                : source.status === 'selesai'
                ? 'Pertandingan selesai'
                : `Ketuk untuk +1 poin · ${side.hintKey}`}
            </p>
          </button>
        ))}
      </div>

      {/* Finished Banner */}
      {source.status === 'selesai' && (
        <div className="rounded-2xl border border-[#198744]/40 bg-[#e7f6ec] dark:bg-[#112018] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-[#198744] dark:text-[#d4ff33] shrink-0" />
            <div>
              <p className="text-sm font-bold text-[#0e172a] dark:text-white">
                Pemenang:{' '}
                {source.winner === 'left'
                  ? source.teamLeftNames.join(' / ')
                  : source.teamRightNames.join(' / ')}
              </p>
              <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                Skor akhir: {source.sets.map((s) => `${s.left}-${s.right}`).join(', ')} · Kok terpakai: {source.shuttlesUsed}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => saveMatchToHistory(source)}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#d4ff33] text-[#0e172a] text-xs font-bold whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              <span>Simpan ke riwayat</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold whitespace-nowrap"
            >
              Main lagi
            </button>
          </div>
        </div>
      )}

      {/* Action Controls Bar */}
      <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyStack.length === 0}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold disabled:opacity-40 whitespace-nowrap"
          >
            <Undo2 className="w-4 h-4" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={handleSwap}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold whitespace-nowrap"
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>Tukar sisi</span>
          </button>
          <div className="inline-flex items-center rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] overflow-hidden">
            <button
              type="button"
              aria-label="Kurangi bola"
              onClick={() => handleShuttle(-1)}
              className="w-9 h-10 inline-flex items-center justify-center hover:bg-[#ebf0f6] dark:hover:bg-[#1a2538]"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-3 font-mono text-xs font-bold tabular-nums">
              {source.shuttlesUsed} bola
            </span>
            <button
              type="button"
              aria-label="Tambah bola"
              onClick={() => handleShuttle(1)}
              className="w-9 h-10 inline-flex items-center justify-center hover:bg-[#ebf0f6] dark:hover:bg-[#1a2538]"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Ulang</span>
          </button>
          {source.status !== 'selesai' && (
            <button
              type="button"
              onClick={handleFinish}
              className="h-10 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold whitespace-nowrap"
            >
              Akhiri laga
            </button>
          )}
        </div>
      </div>

      {/* Quick voice command strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526077] dark:text-[#94a3b8]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span>Uji perintah suara:</span>
          {['poin kiri', 'poin kanan', 'batal', 'tukar sisi', 'tambah bola'].map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => runVoiceTranscript(phrase)}
              className="px-2.5 py-1 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-[#131b2c] dark:text-white font-mono text-[11px] hover:border-[#198744] dark:hover:border-[#d4ff33]"
            >
              &ldquo;{phrase}&rdquo;
            </button>
          ))}
        </div>
        {lastHeard && <span className="font-mono text-[11px]">Terakhir: {lastHeard}</span>}
      </div>

      {/* Settings Modal */}
      <Modal open={settingsOpen} title="Pengaturan papan skor" onClose={() => setSettingsOpen(false)}>
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
                Tim Kiri (pisahkan / untuk ganda)
              </label>
              <input
                type="text"
                value={leftInput}
                onChange={(e) => setLeftInput(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
                Tim Kanan
              </label>
              <input
                type="text"
                value={rightInput}
                onChange={(e) => setRightInput(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Format poin
            </label>
            <select
              value={source.format}
              onChange={(e) => {
                const fmt = e.target.value as ScoringFormat;
                const sp = FORMAT_SPECS[fmt];
                commit(
                  {
                    ...source,
                    format: fmt,
                    sport: sp.sport,
                    deuce: sp.defaultDeuce,
                    maxPoint: sp.maxPoint,
                    scoreLeft: 0,
                    scoreRight: 0,
                    sets: [],
                    serverHand: 1,
                    status: 'belum',
                    winner: undefined,
                  },
                  false
                );
              }}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            >
              {Object.values(FORMAT_SPECS).map((sp) => (
                <option key={sp.id} value={sp.id} className="bg-white dark:bg-[#0f1623]">
                  {sp.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
                Jumlah game / set
              </label>
              <select
                value={source.bestOf}
                onChange={(e) => commit({ ...source, bestOf: Number(e.target.value) as 1 | 3 | 5 }, false)}
                className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
              >
                <option value={1} className="bg-white dark:bg-[#0f1623]">1 Game</option>
                <option value={3} className="bg-white dark:bg-[#0f1623]">Best of 3</option>
                <option value={5} className="bg-white dark:bg-[#0f1623]">Best of 5</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
                Poin per set (Target)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={source.maxPoint}
                onChange={(e) => commit({ ...source, maxPoint: Number(e.target.value) || 21 }, false)}
                className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          {source.format === 'custom' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8]">
                Preset Cepat Target Poin Custom:
              </label>
              <div className="flex flex-wrap gap-2">
                {[12, 15, 21, 24, 30].map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => commit({ ...source, maxPoint: pt }, false)}
                    className={`h-8 px-3 rounded-lg border text-xs font-mono font-semibold ${
                      source.maxPoint === pt
                        ? 'border-[#198744] dark:border-[#d4ff33] bg-[#f4fbf6] dark:bg-[#111e18] text-[#136d36] dark:text-[#d4ff33]'
                        : 'border-[#dde4ee] dark:border-[#1f2b3e] hover:border-[#198744]'
                    }`}
                  >
                    {pt} Poin
                  </button>
                ))}
              </div>
            </div>
          )}

          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={source.deuce}
              onChange={(e) => commit({ ...source, deuce: e.target.checked }, false)}
              className="w-4 h-4 accent-[#198744]"
            />
            <span>Aktifkan Deuce (selisih 2 poin)</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={applyNames}
              className="h-10 px-5 rounded-xl bg-[#d4ff33] text-[#0e172a] text-xs font-bold"
            >
              Simpan nama
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
