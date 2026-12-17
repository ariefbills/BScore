import React, { useMemo, useState } from 'react';
import { Copy, Plus, RotateCcw, Tv } from 'lucide-react';
import { BackLink, SafeImage } from '../components/Shared';
import { ASSETS } from '../data/assets';
import { useApp } from '../store/AppContext';
import type { PadelMatch, PadelMode, PadelPlayer } from '../types';
import { copyToClipboard, makeId } from '../utils/format';
import { navigate } from '../utils/router';

const MODES: Array<{ id: PadelMode; label: string; desc: string }> = [
  { id: 'americano', label: 'Americano', desc: 'Pasangan diputar adil setiap ronde.' },
  { id: 'mexicano', label: 'Mexicano', desc: 'Ronde baru disusun otomatis dari klasemen (1+4 vs 2+3).' },
  { id: 'raja-lapangan', label: 'Raja Lapangan', desc: 'Pemenang bertahan naik lapangan, yang kalah rotasi.' },
  { id: 'duel-klub', label: 'Duel Klub', desc: 'Adu akumulasi poin antar dua klub.' },
  { id: 'turnamen', label: 'Turnamen', desc: 'Bagan gugur dari Semifinal hingga Final.' },
];

function recomputeStandings(players: PadelPlayer[], matches: PadelMatch[]): PadelPlayer[] {
  const map = new Map<string, PadelPlayer>();
  players.forEach((p) => map.set(p.name, { ...p, points: 0, played: 0, wins: 0 }));
  for (const m of matches) {
    if (!m.done) continue;
    const aWon = m.scoreA > m.scoreB;
    const bWon = m.scoreB > m.scoreA;
    for (const name of m.teamA) {
      const p = map.get(name);
      if (p) {
        p.points += m.scoreA;
        p.played += 1;
        if (aWon) p.wins += 1;
      }
    }
    for (const name of m.teamB) {
      const p = map.get(name);
      if (p) {
        p.points += m.scoreB;
        p.played += 1;
        if (bWon) p.wins += 1;
      }
    }
  }
  return [...map.values()].sort((a, b) => b.points - a.points || b.wins - a.wins);
}

export const PadelView: React.FC = () => {
  const { state, setPadelEvent, notify } = useApp();
  const ev = state.padelEvent;
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerClub, setNewPlayerClub] = useState('Kemang');

  const standings = useMemo(
    () => recomputeStandings(ev.players, ev.matches),
    [ev.players, ev.matches]
  );

  const clubTotals = useMemo(() => {
    const totals = new Map<string, number>();
    standings.forEach((p) => {
      const c = p.club || 'Umum';
      totals.set(c, (totals.get(c) ?? 0) + p.points);
    });
    return [...totals.entries()].sort((a, b) => b[1] - a[1]);
  }, [standings]);

  const updateMatchScore = (matchId: string, side: 'A' | 'B', raw: number) => {
    const val = Math.max(0, Math.min(ev.targetPoints, Number(raw) || 0));
    const matches = ev.matches.map((m) => {
      if (m.id !== matchId) return m;
      const other = Math.max(0, ev.targetPoints - val);
      const scoreA = side === 'A' ? val : other;
      const scoreB = side === 'B' ? val : other;
      return { ...m, scoreA, scoreB, done: scoreA + scoreB > 0 };
    });
    setPadelEvent({ ...ev, matches, players: recomputeStandings(ev.players, matches) });
  };

  const generateNextRound = () => {
    if (ev.players.length < 4) {
      notify('Minimal 4 pemain untuk membuat ronde padel.', 'err');
      return;
    }
    const nextRound = ev.matches.reduce((max, m) => Math.max(max, m.round), 0) + 1;
    const ordered =
      ev.mode === 'mexicano'
        ? standings
        : [...ev.players].sort((a, b) => {
            const ia = (ev.players.indexOf(a) + nextRound * 3) % ev.players.length;
            const ib = (ev.players.indexOf(b) + nextRound * 3) % ev.players.length;
            return ia - ib;
          });

    const created: PadelMatch[] = [];
    if (ev.mode === 'turnamen') {
      const sf1: PadelMatch = {
        id: makeId('pm'),
        round: nextRound,
        court: 1,
        label: 'Semifinal 1',
        teamA: [ordered[0].name, ordered[1].name],
        teamB: [ordered[2].name, ordered[3].name],
        scoreA: 0,
        scoreB: 0,
        done: false,
      };
      created.push(sf1);
      if (ordered.length >= 8) {
        created.push({
          id: makeId('pm'),
          round: nextRound,
          court: 2,
          label: 'Semifinal 2',
          teamA: [ordered[4].name, ordered[5].name],
          teamB: [ordered[6].name, ordered[7].name],
          scoreA: 0,
          scoreB: 0,
          done: false,
        });
      }
    } else if (ev.mode === 'duel-klub') {
      const clubA = ev.players.filter((p) => (p.club || 'Kemang') === 'Kemang');
      const clubB = ev.players.filter((p) => (p.club || 'Kemang') !== 'Kemang');
      const pairs = Math.min(Math.floor(clubA.length / 2), Math.floor(clubB.length / 2), ev.courts);
      for (let i = 0; i < Math.max(1, pairs); i += 1) {
        if (!clubA[i * 2 + 1] || !clubB[i * 2 + 1]) break;
        created.push({
          id: makeId('pm'),
          round: nextRound,
          court: i + 1,
          label: `Duel ${i + 1}`,
          teamA: [clubA[i * 2].name, clubA[i * 2 + 1].name],
          teamB: [clubB[i * 2].name, clubB[i * 2 + 1].name],
          scoreA: 0,
          scoreB: 0,
          done: false,
        });
      }
    } else {
      const courtPairs = Math.min(ev.courts, Math.floor(ordered.length / 4));
      for (let c = 0; c < courtPairs; c += 1) {
        const g = ordered.slice(c * 4, c * 4 + 4);
        created.push({
          id: makeId('pm'),
          round: nextRound,
          court: c + 1,
          label: ev.mode === 'raja-lapangan' && c === 0 ? 'Court Raja' : undefined,
          teamA: ev.mode === 'mexicano' ? [g[0].name, g[3].name] : [g[0].name, g[1].name],
          teamB: ev.mode === 'mexicano' ? [g[1].name, g[2].name] : [g[2].name, g[3].name],
          scoreA: 0,
          scoreB: 0,
          done: false,
        });
      }
    }

    if (created.length === 0) {
      notify('Komposisi pemain belum cukup untuk ronde baru.', 'info');
      return;
    }
    setPadelEvent({ ...ev, matches: [...ev.matches, ...created] });
    notify(`Ronde ${nextRound} (${MODES.find((x) => x.id === ev.mode)?.label}) dibuat.`);
  };

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPlayerName.trim();
    if (!clean || ev.players.some((p) => p.name.toLowerCase() === clean.toLowerCase())) return;
    setPadelEvent({
      ...ev,
      players: [...ev.players, { id: makeId('pp'), name: clean, club: newPlayerClub, points: 0, played: 0, wins: 0 }],
    });
    setNewPlayerName('');
  };

  const copyRecapWa = async () => {
    const lines = [
      `*${ev.title}* (${MODES.find((m) => m.id === ev.mode)?.label} · ${ev.targetPoints} poin)`,
      '',
      ...standings.map((p, i) => `${i + 1}. ${p.name} — ${p.points} poin (${p.wins}M / ${p.played} laga)`),
    ];
    await copyToClipboard(lines.join('\n'));
    notify('Klasemen Laga Padel disalin untuk WA.');
  };

  const rounds = useMemo(() => {
    const nums = Array.from(new Set(ev.matches.map((m) => m.round))).sort((a, b) => b - a);
    return nums;
  }, [ev.matches]);

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-[#0b172e]">
        <SafeImage src={ASSETS.padelArena} alt="Lapangan padel malam hari" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#071024]/92 via-[#071024]/75 to-[#071024]/30" />
        <div className="relative z-10 p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4 text-white">
          <div>
            <BackLink to="/" label="Mabar" inverted />
            <h1 className="font-display italic font-extrabold text-3xl md:text-4xl mt-1">
              {ev.title}
            </h1>
            <p className="text-sm text-white/80 mt-1 max-w-xl">
              {MODES.find((m) => m.id === ev.mode)?.desc}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={copyRecapWa}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 text-xs font-semibold whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Salin WA</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/tayang')}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#d4ff33] text-[#0e172a] text-xs font-bold whitespace-nowrap"
            >
              <Tv className="w-3.5 h-3.5" />
              <span>Layar TV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mode selector & points */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#ebf0f6] dark:bg-[#161f31] overflow-x-auto no-scrollbar">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setPadelEvent({ ...ev, mode: m.id })}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                ev.mode === m.id
                  ? 'bg-white dark:bg-[#0f1623] text-[#0e172a] dark:text-white'
                  : 'text-[#526077] dark:text-[#94a3b8]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Target poin per ronde"
            value={ev.targetPoints}
            onChange={(e) => setPadelEvent({ ...ev, targetPoints: Number(e.target.value) })}
            className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold"
          >
            {[16, 21, 24, 32].map((pt) => (
              <option key={pt} value={pt} className="bg-white dark:bg-[#0f1623]">
                {pt} poin / ronde
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={generateNextRound}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs font-bold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Ronde berikutnya</span>
          </button>
          <button
            type="button"
            aria-label="Ulang ronde"
            onClick={() => {
              setPadelEvent({
                ...ev,
                matches: [],
                players: ev.players.map((p) => ({ ...p, points: 0, played: 0, wins: 0 })),
              });
              notify('Semua ronde padel dikosongkan.');
            }}
            className="w-10 h-10 inline-flex items-center justify-center rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623]"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {ev.mode === 'duel-klub' && (
        <div className="grid grid-cols-2 gap-4">
          {clubTotals.slice(0, 2).map(([club, pts]) => (
            <div
              key={club}
              className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 flex items-center justify-between"
            >
              <div>
                <p className="text-xs text-[#526077] dark:text-[#94a3b8]">Total Klub</p>
                <p className="text-lg font-bold text-[#131b2c] dark:text-white">{club}</p>
              </div>
              <p className="font-display font-extrabold text-4xl text-[#1d5fd6] dark:text-[#d4ff33] tabular-nums">
                {pts}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Rounds */}
        <div className="lg:col-span-7 space-y-4">
          {rounds.length === 0 ? (
            <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-8 text-center">
              <p className="text-sm font-semibold">Belum ada ronde aktif</p>
              <p className="text-xs text-[#526077] dark:text-[#94a3b8] mt-1">
                Klik Ronde berikutnya untuk membuat jadwal otomatis sesuai format terpilih.
              </p>
            </div>
          ) : (
            rounds.map((r) => (
              <section
                key={r}
                className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-3"
              >
                <h2 className="text-sm font-bold text-[#131b2c] dark:text-white">Ronde {r}</h2>
                <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
                  {ev.matches
                    .filter((m) => m.round === r)
                    .map((m) => (
                      <div key={m.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                            {m.label ?? `Court ${m.court}`} · {m.done ? 'Tersimpan' : 'Belum diisi'}
                          </p>
                          <p className="text-sm font-semibold text-[#131b2c] dark:text-white mt-0.5">
                            {m.teamA.join(' & ')} <span className="text-[#7b8799] font-normal">vs</span>{' '}
                            {m.teamB.join(' & ')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="number"
                            min={0}
                            max={ev.targetPoints}
                            aria-label={`Skor ${m.teamA.join(' dan ')}`}
                            value={m.scoreA}
                            onChange={(e) => updateMatchScore(m.id, 'A', Number(e.target.value))}
                            className="w-16 h-11 text-center font-mono text-lg font-bold rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent tabular-nums"
                          />
                          <span className="text-xs text-[#7b8799]">–</span>
                          <input
                            type="number"
                            min={0}
                            max={ev.targetPoints}
                            aria-label={`Skor ${m.teamB.join(' dan ')}`}
                            value={m.scoreB}
                            onChange={(e) => updateMatchScore(m.id, 'B', Number(e.target.value))}
                            className="w-16 h-11 text-center font-mono text-lg font-bold rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent tabular-nums"
                          />
                        </div>
                      </div>
                    ))}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Live Standings & Add Player */}
        <aside className="lg:col-span-5 space-y-4">
          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5">
            <h2 className="text-base font-bold text-[#131b2c] dark:text-white pb-3 border-b border-[#ebf0f6] dark:border-[#1f2b3e]">
              Klasemen sementara
            </h2>
            <table className="w-full text-sm mt-2">
              <thead>
                <tr className="text-xs text-[#526077] dark:text-[#94a3b8] text-left">
                  <th className="py-2 font-semibold w-8">#</th>
                  <th className="py-2 font-semibold">Pemain</th>
                  <th className="py-2 font-semibold text-right">Main</th>
                  <th className="py-2 font-semibold text-right">M</th>
                  <th className="py-2 font-semibold text-right">Poin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
                {standings.map((p, idx) => (
                  <tr key={p.id}>
                    <td className="py-2.5 font-mono text-xs text-[#526077] dark:text-[#94a3b8] tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 font-semibold text-[#131b2c] dark:text-white">
                      {p.name}
                      {p.club && (
                        <span className="ml-1.5 text-xs font-normal text-[#7b8799]">{p.club}</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right font-mono text-xs tabular-nums">{p.played}</td>
                    <td className="py-2.5 text-right font-mono text-xs tabular-nums">{p.wins}</td>
                    <td className="py-2.5 text-right font-mono font-bold text-[#198744] dark:text-[#d4ff33] tabular-nums">
                      {p.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <form onSubmit={handleAddPlayer} className="mt-4 pt-4 border-t border-[#ebf0f6] dark:border-[#1f2b3e] flex items-center gap-2">
              <input
                type="text"
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                placeholder="Tambah pemain..."
                className="flex-1 h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs"
              />
              <input
                type="text"
                value={newPlayerClub}
                onChange={(e) => setNewPlayerClub(e.target.value)}
                placeholder="Klub"
                className="w-24 h-10 px-2.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs"
              />
              <button
                type="submit"
                className="h-10 px-3.5 rounded-xl bg-[#0e172a] dark:bg-[#d4ff33] text-white dark:text-[#0e172a] text-xs font-bold whitespace-nowrap"
              >
                Tambah
              </button>
            </form>
          </section>
        </aside>
      </div>
    </div>
  );
};
