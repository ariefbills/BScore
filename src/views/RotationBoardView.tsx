import React, { useMemo, useState } from 'react';
import { Coffee, Copy, Plus, RefreshCw, Shuffle, UserCheck } from 'lucide-react';
import { BackLink } from '../components/Shared';
import { useApp } from '../store/AppContext';
import type { RotationPlayer } from '../types';
import { copyToClipboard, makeId } from '../utils/format';

function syncQueueStatuses(
  players: RotationPlayer[],
  courts: Array<{ court: number; teamA: [string, string] | null; teamB: [string, string] | null }>
): RotationPlayer[] {
  const playingMap = new Map<string, number>();
  courts.forEach((c) => {
    [...(c.teamA ?? []), ...(c.teamB ?? [])].forEach((n) => playingMap.set(n, c.court));
  });
  const waiting = players
    .filter((p) => !playingMap.has(p.name) && !p.resting)
    .sort((a, b) => a.gamesPlayed - b.gamesPlayed || a.waitOrder - b.waitOrder);
  const readySet = new Set(waiting.slice(0, 4).map((p) => p.id));

  return players.map((p) => {
    const activeCourt = playingMap.get(p.name);
    if (activeCourt) return { ...p, status: 'main', court: activeCourt };
    if (p.resting) return { ...p, status: 'istirahat', court: undefined };
    if (readySet.has(p.id)) return { ...p, status: 'bersiap', court: undefined };
    return { ...p, status: 'antre', court: undefined };
  });
}

export const RotationBoardView: React.FC = () => {
  const { state, setRotationBoard, notify } = useApp();
  const board = state.rotationBoard;
  const [newName, setNewName] = useState('');

  const me = board.players.find((p) => p.id === board.myPlayerId);

  const readyPlayers = useMemo(
    () =>
      board.players
        .filter((p) => p.status === 'bersiap')
        .sort((a, b) => a.gamesPlayed - b.gamesPlayed || a.waitOrder - b.waitOrder),
    [board.players]
  );

  const queuePlayers = useMemo(
    () =>
      board.players
        .filter((p) => p.status === 'antre')
        .sort((a, b) => a.gamesPlayed - b.gamesPlayed || a.waitOrder - b.waitOrder),
    [board.players]
  );

  const restingPlayers = useMemo(
    () => board.players.filter((p) => p.status === 'istirahat'),
    [board.players]
  );

  const finishAndRotate = (courtNum: number) => {
    const targetCourt = board.courts.find((c) => c.court === courtNum);
    if (!targetCourt) return;
    const finishedNames = new Set([...(targetCourt.teamA ?? []), ...(targetCourt.teamB ?? [])]);
    const winnerNames = new Set(
      targetCourt.scoreA >= targetCourt.scoreB ? targetCourt.teamA ?? [] : targetCourt.teamB ?? []
    );
    const maxOrder = board.players.reduce((m, p) => Math.max(m, p.waitOrder), 0);

    let step = 1;
    let updatedPlayers = board.players.map((p) => {
      if (!finishedNames.has(p.name)) return p;
      const order = maxOrder + step;
      step += 1;
      return {
        ...p,
        gamesPlayed: p.gamesPlayed + 1,
        wins: winnerNames.has(p.name) ? p.wins + 1 : p.wins,
        waitOrder: order,
        status: p.resting ? ('istirahat' as const) : ('antre' as const),
        court: undefined,
      };
    });

    // Pick next 4 fairest available
    const currentlyPlaying = new Set<string>();
    board.courts
      .filter((c) => c.court !== courtNum)
      .forEach((c) => [...(c.teamA ?? []), ...(c.teamB ?? [])].forEach((n) => currentlyPlaying.add(n)));

    const eligible = updatedPlayers
      .filter((p) => !p.resting && !currentlyPlaying.has(p.name) && !finishedNames.has(p.name))
      .sort((a, b) => a.gamesPlayed - b.gamesPlayed || a.waitOrder - b.waitOrder);

    const pick = eligible.length >= 4 ? eligible.slice(0, 4) : [];
    const updatedCourts = board.courts.map((c) =>
      c.court === courtNum
        ? {
            ...c,
            teamA: pick.length === 4 ? ([pick[0].name, pick[1].name] as [string, string]) : null,
            teamB: pick.length === 4 ? ([pick[2].name, pick[3].name] as [string, string]) : null,
            scoreA: 0,
            scoreB: 0,
            startedAt: pick.length === 4 ? Date.now() : null,
          }
        : c
    );

    updatedPlayers = syncQueueStatuses(updatedPlayers, updatedCourts);
    setRotationBoard({ ...board, players: updatedPlayers, courts: updatedCourts });
    notify(
      pick.length === 4
        ? `Lapangan ${courtNum} selesai. Giliran berikutnya: ${pick.map((p) => p.name).join(', ')}.`
        : `Lapangan ${courtNum} dikosongkan. Pemain antre belum cukup 4 orang.`
    );
  };

  const autoFillEmptyCourts = () => {
    const playing = new Set<string>();
    board.courts.forEach((c) => [...(c.teamA ?? []), ...(c.teamB ?? [])].forEach((n) => playing.add(n)));
    const pool = board.players
      .filter((p) => !p.resting && !playing.has(p.name))
      .sort((a, b) => a.gamesPlayed - b.gamesPlayed || a.waitOrder - b.waitOrder);

    let cursor = 0;
    const nextCourts = board.courts.map((c) => {
      if (c.teamA && c.teamB) return c;
      const slice = pool.slice(cursor, cursor + 4);
      if (slice.length < 4) return c;
      cursor += 4;
      return {
        ...c,
        teamA: [slice[0].name, slice[1].name] as [string, string],
        teamB: [slice[2].name, slice[3].name] as [string, string],
        scoreA: 0,
        scoreB: 0,
        startedAt: Date.now(),
      };
    });
    const nextPlayers = syncQueueStatuses(board.players, nextCourts);
    setRotationBoard({ ...board, players: nextPlayers, courts: nextCourts });
    notify(cursor > 0 ? 'Lapangan kosong terisi otomatis.' : 'Semua lapangan sudah terisi atau antrean kurang dari 4.');
  };

  const toggleRest = (playerId: string) => {
    const nextPlayers = board.players.map((p) =>
      p.id === playerId ? { ...p, resting: !p.resting } : p
    );
    setRotationBoard({ ...board, players: syncQueueStatuses(nextPlayers, board.courts) });
  };

  const addPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) return;
    const maxOrder = board.players.reduce((m, p) => Math.max(m, p.waitOrder), 0);
    const nextPlayers = [
      ...board.players,
      {
        id: makeId('rp'),
        name: clean,
        gamesPlayed: 0,
        wins: 0,
        waitOrder: maxOrder + 1,
        resting: false,
        status: 'antre' as const,
      },
    ];
    setRotationBoard({ ...board, players: syncQueueStatuses(nextPlayers, board.courts) });
    setNewName('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <BackLink to="/" label="Mabar" />
          <h1 className="font-display italic font-extrabold text-3xl text-[#131b2c] dark:text-white mt-1">
            Papan Rotasi
          </h1>
          <p className="text-sm text-[#526077] dark:text-[#94a3b8] mt-1">
            {board.title} · {board.players.length} pemain terdaftar
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={async () => {
              await copyToClipboard(board.code);
              notify(`Kode papan ${board.code} disalin.`);
            }}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] font-mono text-xs font-bold whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Kode: {board.code}</span>
          </button>
          <button
            type="button"
            onClick={autoFillEmptyCourts}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs font-bold whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Tarik otomatis</span>
          </button>
        </div>
      </div>

      {/* My status banner */}
      {me && (
        <div className="rounded-2xl border border-[#198744]/35 dark:border-[#d4ff33]/40 bg-[#e7f6ec] dark:bg-[#111d16] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#136d36] dark:text-[#d4ff33]">
              Status kamu ({me.name})
            </p>
            <p className="text-base font-bold text-[#0e172a] dark:text-white mt-0.5">
              {me.status === 'main'
                ? `Giliran kamu · Sedang main di Lapangan ${me.court}`
                : me.status === 'bersiap'
                ? 'Bersiap · Kamu masuk di rotasi berikutnya'
                : me.status === 'istirahat'
                ? 'Sedang istirahat · Dilewati sementara'
                : 'Dalam antrean · Menunggu giliran'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggleRest(me.id)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white dark:bg-[#0f1623] border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
          >
            <Coffee className="w-3.5 h-3.5" />
            <span>{me.resting ? 'Siap main lagi' : 'Minta istirahat'}</span>
          </button>
        </div>
      )}

      {/* Active Courts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {board.courts.map((c) => (
          <section
            key={c.court}
            className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-extrabold text-xl text-[#131b2c] dark:text-white">
                Lapangan {c.court}
              </h2>
              <span className="text-xs font-semibold text-[#198744] dark:text-[#d4ff33]">
                {c.teamA ? 'Sedang bermain' : 'Kosong'}
              </span>
            </div>

            {c.teamA && c.teamB ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-base">{c.teamA.join(' / ')}</span>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    aria-label={`Skor A Lapangan ${c.court}`}
                    value={c.scoreA}
                    onChange={(e) =>
                      setRotationBoard({
                        ...board,
                        courts: board.courts.map((x) =>
                          x.court === c.court ? { ...x, scoreA: Number(e.target.value) } : x
                        ),
                      })
                    }
                    className="w-16 h-10 text-center font-mono text-xl font-bold rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent tabular-nums"
                  />
                </div>
                <div className="h-px bg-[#ebf0f6] dark:bg-[#1f2b3e]" />
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-base">{c.teamB.join(' / ')}</span>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    aria-label={`Skor B Lapangan ${c.court}`}
                    value={c.scoreB}
                    onChange={(e) =>
                      setRotationBoard({
                        ...board,
                        courts: board.courts.map((x) =>
                          x.court === c.court ? { ...x, scoreB: Number(e.target.value) } : x
                        ),
                      })
                    }
                    className="w-16 h-10 text-center font-mono text-xl font-bold rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => finishAndRotate(c.court)}
                  className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-[#0e172a] dark:bg-[#d4ff33] text-white dark:text-[#0e172a] text-xs font-bold"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Selesai &amp; Rotasi</span>
                </button>
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-[#526077] dark:text-[#94a3b8]">
                Lapangan belum terisi. Klik Tarik otomatis untuk memasukkan 4 pemain berikutnya.
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Queues & Add Player */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#131b2c] dark:text-white">
            Bersiap ({readyPlayers.length}/4)
          </h2>
          <ul className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
            {readyPlayers.map((p) => (
              <li key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold">{p.name}</span>
                <div className="flex items-center gap-2 text-xs text-[#526077] dark:text-[#94a3b8]">
                  <span className="font-mono tabular-nums">{p.gamesPlayed}x main</span>
                  <button
                    type="button"
                    onClick={() => setRotationBoard({ ...board, myPlayerId: p.id })}
                    className="hover:text-[#198744] dark:hover:text-[#d4ff33]"
                    title="Tandai ini saya"
                  >
                    <UserCheck className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleRest(p.id)}
                    className="hover:text-amber-600"
                    title="Istirahat"
                  >
                    <Coffee className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#131b2c] dark:text-white">
            Antrean ({queuePlayers.length})
          </h2>
          {queuePlayers.length === 0 ? (
            <p className="text-xs text-[#7b8799]">Semua pemain antre sudah masuk kelompok Bersiap.</p>
          ) : (
            <ul className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
              {queuePlayers.map((p) => (
                <li key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <span>{p.name}</span>
                  <span className="font-mono text-xs text-[#526077] dark:text-[#94a3b8] tabular-nums">
                    {p.gamesPlayed}x main
                  </span>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={addPlayer} className="pt-3 border-t border-[#ebf0f6] dark:border-[#1f2b3e] flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Tambah nama pemain..."
              className="flex-1 h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 h-9 px-3 rounded-lg bg-[#d4ff33] text-[#0e172a] text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah</span>
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#131b2c] dark:text-white">
            Istirahat ({restingPlayers.length})
          </h2>
          {restingPlayers.length === 0 ? (
            <p className="text-xs text-[#7b8799]">Tidak ada pemain yang sedang istirahat.</p>
          ) : (
            <ul className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
              {restingPlayers.map((p) => (
                <li key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <span className="text-[#526077] dark:text-[#94a3b8]">{p.name}</span>
                  <button
                    type="button"
                    onClick={() => toggleRest(p.id)}
                    className="text-xs font-semibold text-[#198744] dark:text-[#d4ff33]"
                  >
                    Aktifkan lagi
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
