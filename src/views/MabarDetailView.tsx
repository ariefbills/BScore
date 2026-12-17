import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Flag,
  Lock,
  Play,
  Share2,
  Shuffle,
  Trash2,
  Tv,
  UserPlus,
} from 'lucide-react';
import { BackLink, EmptyState, Modal } from '../components/Shared';
import { useApp } from '../store/AppContext';
import type { MatchFixture, ScoringFormat } from '../types';
import { copyToClipboard, formatDateShort, formatMoney, makeId } from '../utils/format';
import { navigate } from '../utils/router';
import { generateFixtures } from '../utils/scoring';

export const MabarDetailView: React.FC<{ mabarId: string }> = ({ mabarId }) => {
  const { state, currentUser, toggleJoinMabar, updateMabar, endMabarAndApplyStandings, notify } = useApp();
  const mabar = state.mabars.find((m) => m.id === mabarId);

  const [tab, setTab] = useState<'peserta' | 'laga' | 'iuran' | 'rekap'>('peserta');
  const [guestName, setGuestName] = useState('');
  const [drawFormat, setDrawFormat] = useState<'ganda' | 'tunggal'>('ganda');
  const [drawMode, setDrawMode] = useState<'acak' | 'seimbang' | 'putar'>('seimbang');
  const [drawCount, setDrawCount] = useState(4);
  const [drawScoring, setDrawScoring] = useState<ScoringFormat>(
    mabar?.sport === 'padel' ? 'padel-americano' : 'badminton-21'
  );
  const [quickScoreFixture, setQuickScoreFixture] = useState<MatchFixture | null>(null);
  const [qsLeft, setQsLeft] = useState(21);
  const [qsRight, setQsRight] = useState(17);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);

  const community = state.communities.find((c) => c.id === mabar?.communityId);
  const currency = community?.currency ?? 'IDR';

  const activeParticipants = useMemo(
    () => (mabar ? mabar.participants.filter((p) => p.status === 'ikut') : []),
    [mabar]
  );
  const presentParticipants = useMemo(
    () => activeParticipants.filter((p) => p.present),
    [activeParticipants]
  );
  const totalShuttles = useMemo(
    () => (mabar ? mabar.fixtures.reduce((acc, f) => acc + (f.shuttlesUsed || 0), 0) : 0),
    [mabar]
  );

  if (!mabar) {
    return (
      <div className="space-y-4">
        <BackLink to="/" label="Kembali ke Mabar" />
        <EmptyState
          title="Jadwal mabar tidak ditemukan"
          description="Sesi yang kamu cari mungkin sudah dihapus atau tautannya salah."
          actionLabel="Lihat semua mabar"
          onAction={() => navigate('/')}
        />
      </div>
    );
  }

  const myEntry = currentUser
    ? mabar.participants.find((p) => p.playerId === currentUser.id)
    : undefined;

  const billableCount = Math.max(
    1,
    (presentParticipants.length > 0 ? presentParticipants : activeParticipants).filter((p) => !p.isMemberWaived).length
  );
  const totalSessionCost = mabar.courtTotalCost + totalShuttles * mabar.shuttleCostEach;
  const splitPerPerson = Math.ceil(totalSessionCost / billableCount / 1000) * 1000;

  const amountForParticipant = (pt: (typeof mabar.participants)[number]) => {
    if (pt.isMemberWaived) return 0;
    if (typeof pt.customAmount === 'number') return pt.customAmount;
    return mabar.splitMode === 'bagi-rata' ? splitPerPerson : mabar.feePerPlayer;
  };

  const handleAddGuest = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = guestName.trim();
    if (!clean) return;
    updateMabar(mabar.id, (m) => {
      const isFull = m.participants.filter((p) => p.status === 'ikut').length >= m.maxSlots;
      return {
        ...m,
        participants: [
          ...m.participants,
          {
            playerId: makeId('guest'),
            name: `${clean} (Tamu)`,
            isGuest: true,
            status: isFull ? 'cadangan' : 'ikut',
            present: !isFull,
            paid: false,
          },
        ],
      };
    });
    setGuestName('');
    notify(`${clean} ditambahkan ke daftar.`);
  };

  const handleGenerateDrawing = () => {
    const poolSource = presentParticipants.length >= (drawFormat === 'ganda' ? 4 : 2)
      ? presentParticipants
      : activeParticipants;
    const pool = poolSource.map((pt) => {
      const found = state.players.find((p) => p.id === pt.playerId);
      return { id: pt.playerId, name: pt.name.replace(' (Tamu)', ''), elo: found?.elo ?? 1300 };
    });
    const minNeed = drawFormat === 'ganda' ? 4 : 2;
    if (pool.length < minNeed) {
      notify(`Minimal butuh ${minNeed} pemain untuk format ${drawFormat}.`, 'err');
      return;
    }
    const created = generateFixtures(pool, {
      format: drawFormat,
      mode: drawMode,
      count: drawCount,
      courts: mabar.courts,
      sport: mabar.sport,
      scoringFormat: drawScoring,
      mabarId: mabar.id,
      venue: mabar.venue,
      communityName: mabar.communityName,
      startIndex: mabar.fixtures.length,
    });
    updateMabar(mabar.id, (m) => ({
      ...m,
      status: m.status === 'terbuka' ? 'berlangsung' : m.status,
      fixtures: [...m.fixtures, ...created],
    }));
    notify(`${created.length} laga berhasil disusun (${drawMode}).`);
  };

  const moveFixture = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= mabar.fixtures.length) return;
    updateMabar(mabar.id, (m) => {
      const next = [...m.fixtures];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return { ...m, fixtures: next };
    });
  };

  const saveQuickScore = () => {
    if (!quickScoreFixture) return;
    const l = Math.max(0, Number(qsLeft) || 0);
    const r = Math.max(0, Number(qsRight) || 0);
    updateMabar(mabar.id, (m) => ({
      ...m,
      fixtures: m.fixtures.map((f) =>
        f.id === quickScoreFixture.id
          ? {
              ...f,
              scoreLeft: l,
              scoreRight: r,
              sets: [{ left: l, right: r }],
              status: 'selesai',
              winner: l >= r ? 'left' : 'right',
              completedAt: new Date().toISOString(),
            }
          : f
      ),
    }));
    setQuickScoreFixture(null);
    notify('Hasil laga disimpan.');
  };

  const copyGroupWa = async () => {
    const lines = [
      `*Rekap Iuran · ${mabar.title}*`,
      `${formatDateShort(mabar.date)} · ${mabar.venue}`,
      `Total kok: ${totalShuttles} · Skema: ${mabar.splitMode === 'bagi-rata' ? 'Bagi rata' : 'Tarif tetap'}`,
      '',
      ...activeParticipants.map((pt, i) => {
        const amt = amountForParticipant(pt);
        const tag = pt.isMemberWaived ? 'Member bulanan' : pt.paid ? 'LUNAS' : 'Belum';
        return `${i + 1}. ${pt.name} — ${amt === 0 ? 'Rp0' : formatMoney(amt, currency)} (${tag})`;
      }),
    ];
    await copyToClipboard(lines.join('\n'));
    notify('Rekap iuran WhatsApp disalin.');
  };

  const copyShareMabar = async () => {
    const text = `Yuk ikut mabar! *${mabar.title}*\n${formatDateShort(mabar.date)}, ${mabar.startTime}–${mabar.endTime}\nLokasi: ${mabar.venue}, ${mabar.city}\nSlot: ${activeParticipants.length}/${mabar.maxSlots} · ${mabar.levelLabel}`;
    await copyToClipboard(text);
    notify('Undangan mabar disalin ke clipboard.');
  };

  // Recap stats
  const finishedFixtures = mabar.fixtures.filter((f) => f.status === 'selesai');
  const winTally = new Map<string, number>();
  finishedFixtures.forEach((f) => {
    const winners = f.winner === 'left' ? f.teamLeftNames : f.teamRightNames;
    winners.forEach((n) => winTally.set(n, (winTally.get(n) ?? 0) + 1));
  });
  const mvpList = [...winTally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const collected = activeParticipants
    .filter((p) => p.paid && !p.isMemberWaived)
    .reduce((acc, p) => acc + amountForParticipant(p), 0);
  const expected = activeParticipants
    .filter((p) => !p.isMemberWaived)
    .reduce((acc, p) => acc + amountForParticipant(p), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <BackLink to="/" label="Kembali ke Mabar" />
          <p className="mt-1 text-xs font-semibold text-[#526077] dark:text-[#94a3b8]">
            {mabar.sport === 'padel' ? 'Padel' : 'Badminton'} · {mabar.communityName} ·{' '}
            {mabar.status === 'berlangsung'
              ? 'Sedang berlangsung'
              : mabar.status === 'selesai'
              ? 'Selesai'
              : 'Terbuka'}
            {mabar.lockSlotPrepay ? ' · Kunci slot' : ''}
          </p>
          <h1 className="mt-1 font-display italic font-extrabold text-3xl text-[#131b2c] dark:text-white">
            {mabar.title}
          </h1>
          <p className="mt-1 text-sm text-[#526077] dark:text-[#94a3b8]">
            {formatDateShort(mabar.date)}, {mabar.startTime}–{mabar.endTime} · {mabar.venue}, {mabar.city}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={copyShareMabar}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Bagikan</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/tayang')}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold whitespace-nowrap"
          >
            <Tv className="w-3.5 h-3.5" />
            <span>Layar Tayang</span>
          </button>
          {mabar.status !== 'selesai' && (
            <button
              type="button"
              onClick={() => toggleJoinMabar(mabar.id)}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-bold whitespace-nowrap ${
                myEntry
                  ? 'bg-[#ebf0f6] dark:bg-[#1b273b] text-[#131b2c] dark:text-white'
                  : 'bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a]'
              }`}
            >
              {myEntry ? 'Keluar sesi' : 'Gabung sesi'}
            </button>
          )}
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Slot terisi', value: `${activeParticipants.length}/${mabar.maxSlots}` },
          { label: 'Sudah hadir', value: `${presentParticipants.length} orang` },
          { label: 'Laga / Kok', value: `${mabar.fixtures.length} laga · ${totalShuttles} kok` },
          { label: 'Iuran masuk', value: formatMoney(collected, currency) },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] px-4 py-3"
          >
            <p className="text-xs text-[#526077] dark:text-[#94a3b8]">{kpi.label}</p>
            <p className="mt-1 font-mono text-base font-bold text-[#131b2c] dark:text-white tabular-nums">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Section tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#ebf0f6] dark:bg-[#161f31] overflow-x-auto no-scrollbar">
        {(
          [
            ['peserta', `Peserta & Hadir (${mabar.participants.length})`],
            ['laga', `Drawing & Laga (${mabar.fixtures.length})`],
            ['iuran', 'Iuran & Kas'],
            ['rekap', 'Rekap & Info'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              tab === key
                ? 'bg-white dark:bg-[#0f1623] text-[#0e172a] dark:text-white'
                : 'text-[#526077] dark:text-[#94a3b8] hover:text-[#131b2c] dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: Peserta & Hadir */}
      {tab === 'peserta' && (
        <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <form onSubmit={handleAddGuest} className="flex items-center gap-2 flex-1 max-w-md">
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Tambah teman / tamu dadakan..."
                className="flex-1 h-10 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#0e172a] dark:bg-[#d4ff33] text-white dark:text-[#0e172a] text-xs font-bold whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </button>
            </form>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  updateMabar(mabar.id, (m) => ({
                    ...m,
                    participants: m.participants.map((p) => (p.status === 'ikut' ? { ...p, present: true } : p)),
                  }))
                }
                className="h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold whitespace-nowrap"
              >
                Hadirkan semua
              </button>
              <button
                type="button"
                onClick={() =>
                  updateMabar(mabar.id, (m) => ({
                    ...m,
                    participants: m.participants.map((p) => ({ ...p, present: false })),
                  }))
                }
                className="h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold text-[#526077] dark:text-[#94a3b8] whitespace-nowrap"
              >
                Kosongkan hadir
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
            {mabar.participants.map((pt, idx) => (
              <div key={pt.playerId} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 font-mono text-xs text-[#526077] dark:text-[#94a3b8] tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#131b2c] dark:text-white truncate">
                      {pt.name}
                    </p>
                    <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                      {pt.status === 'cadangan' ? 'Cadangan' : 'Slot utama'}
                      {pt.isMemberWaived ? ' · Member bulanan' : ''}
                      {pt.isGuest ? ' · Tamu' : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {pt.status === 'cadangan' ? (
                    <button
                      type="button"
                      onClick={() =>
                        updateMabar(mabar.id, (m) => ({
                          ...m,
                          participants: m.participants.map((p) =>
                            p.playerId === pt.playerId ? { ...p, status: 'ikut', present: true } : p
                          ),
                        }))
                      }
                      className="h-9 px-3 rounded-lg bg-[#d4ff33] text-[#0e172a] text-xs font-bold whitespace-nowrap"
                    >
                      Naikkan slot
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        updateMabar(mabar.id, (m) => ({
                          ...m,
                          participants: m.participants.map((p) =>
                            p.playerId === pt.playerId ? { ...p, present: !p.present } : p
                          ),
                        }))
                      }
                      className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        pt.present
                          ? 'bg-[#e7f6ec] dark:bg-emerald-950/60 text-[#136d36] dark:text-emerald-300'
                          : 'border border-[#dde4ee] dark:border-[#1f2b3e] text-[#526077] dark:text-[#94a3b8]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{pt.present ? 'Hadir' : 'Tandai hadir'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Hapus ${pt.name}`}
                    onClick={() =>
                      updateMabar(mabar.id, (m) => ({
                        ...m,
                        participants: m.participants.filter((p) => p.playerId !== pt.playerId),
                      }))
                    }
                    className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#7b8799] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab 2: Drawing & Laga */}
      {tab === 'laga' && (
        <div className="space-y-5">
          {mabar.status !== 'selesai' && (
            <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#131b2c] dark:text-white">
                  Drawing otomatis
                </h2>
                <span className="text-xs text-[#526077] dark:text-[#94a3b8]">
                  Menggunakan {presentParticipants.length >= 2 ? `${presentParticipants.length} pemain hadir` : `${activeParticipants.length} slot utama`}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <select
                  aria-label="Format"
                  value={drawFormat}
                  onChange={(e) => setDrawFormat(e.target.value as 'ganda' | 'tunggal')}
                  className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs font-semibold"
                >
                  <option value="ganda" className="bg-white dark:bg-[#0f1623]">Ganda (2 vs 2)</option>
                  <option value="tunggal" className="bg-white dark:bg-[#0f1623]">Tunggal (1 vs 1)</option>
                </select>
                <select
                  aria-label="Mode pasangan"
                  value={drawMode}
                  onChange={(e) => setDrawMode(e.target.value as 'acak' | 'seimbang' | 'putar')}
                  className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs font-semibold"
                >
                  <option value="seimbang" className="bg-white dark:bg-[#0f1623]">Seimbang (ELO)</option>
                  <option value="putar" className="bg-white dark:bg-[#0f1623]">Putar pasangan</option>
                  <option value="acak" className="bg-white dark:bg-[#0f1623]">Acak</option>
                </select>
                <select
                  aria-label="Sistem poin"
                  value={drawScoring}
                  onChange={(e) => setDrawScoring(e.target.value as ScoringFormat)}
                  className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs font-semibold"
                >
                  <option value="badminton-21" className="bg-white dark:bg-[#0f1623]">Reli 21</option>
                  <option value="badminton-15" className="bg-white dark:bg-[#0f1623]">Reli 15</option>
                  <option value="badminton-30" className="bg-white dark:bg-[#0f1623]">Reli 30</option>
                  <option value="badminton-pindah-15" className="bg-white dark:bg-[#0f1623]">Pindah bola 15</option>
                  <option value="padel-americano" className="bg-white dark:bg-[#0f1623]">Americano 24</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={16}
                  aria-label="Jumlah laga"
                  value={drawCount}
                  onChange={(e) => setDrawCount(Number(e.target.value))}
                  className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs font-mono font-semibold tabular-nums"
                />
                <button
                  type="button"
                  onClick={handleGenerateDrawing}
                  className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs font-bold whitespace-nowrap"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Buat Drawing</span>
                </button>
              </div>
            </section>
          )}

          {mabar.fixtures.length === 0 ? (
            <EmptyState
              title="Belum ada daftar laga"
              description="Centang pemain yang hadir lalu klik Buat Drawing di atas untuk menyusun pasangan dan lawan secara otomatis."
            />
          ) : (
            <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
              {mabar.fixtures.map((fx, idx) => (
                <div
                  key={fx.id}
                  className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                      {fx.label} · Lapangan {fx.court} ·{' '}
                      <span
                        className={
                          fx.status === 'live'
                            ? 'text-red-600 dark:text-red-400 font-semibold'
                            : fx.status === 'selesai'
                            ? 'text-[#198744] dark:text-[#d4ff33] font-semibold'
                            : ''
                        }
                      >
                        {fx.status === 'live' ? 'LIVE' : fx.status === 'selesai' ? 'Selesai' : 'Menunggu'}
                      </span>
                      {' · '}Kok {fx.shuttlesUsed}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:text-base font-bold text-[#131b2c] dark:text-white">
                      <span className={fx.winner === 'left' ? 'text-[#198744] dark:text-[#d4ff33]' : ''}>
                        {fx.teamLeftNames.join(' / ')}
                      </span>
                      <span className="font-mono text-lg tabular-nums">
                        {fx.sets.length > 0 && fx.status === 'selesai'
                          ? fx.sets.map((s) => `${s.left}-${s.right}`).join(', ')
                          : `${fx.scoreLeft} – ${fx.scoreRight}`}
                      </span>
                      <span className={fx.winner === 'right' ? 'text-[#198744] dark:text-[#d4ff33]' : ''}>
                        {fx.teamRightNames.join(' / ')}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate(`/live/${fx.id}`)}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs font-bold whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{fx.status === 'live' ? 'Lanjut skor' : fx.status === 'selesai' ? 'Buka' : 'Mulai skor'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickScoreFixture(fx);
                        setQsLeft(fx.scoreLeft || 21);
                        setQsRight(fx.scoreRight || 17);
                      }}
                      className="h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold whitespace-nowrap"
                    >
                      {fx.status === 'selesai' ? 'Koreksi' : 'Isi skor'}
                    </button>
                    <button
                      type="button"
                      aria-label="Pindah ke atas"
                      onClick={() => moveFixture(idx, -1)}
                      className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e]"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Pindah ke bawah"
                      onClick={() => moveFixture(idx, 1)}
                      className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e]"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Hapus laga"
                      onClick={() =>
                        updateMabar(mabar.id, (m) => ({
                          ...m,
                          fixtures: m.fixtures.filter((f) => f.id !== fx.id),
                        }))
                      }
                      className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#7b8799] hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Iuran & Kas */}
      {tab === 'iuran' && (
        <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#ebf0f6] dark:border-[#1f2b3e]">
            <div>
              <p className="text-sm font-bold text-[#131b2c] dark:text-white">
                Terkumpul {formatMoney(collected, currency)} dari {formatMoney(expected, currency)}
              </p>
              <p className="text-xs text-[#526077] dark:text-[#94a3b8] mt-0.5">
                {mabar.splitMode === 'bagi-rata'
                  ? `Bagi rata: lapangan ${formatMoney(mabar.courtTotalCost, currency)} + ${totalShuttles} kok (${formatMoney(totalShuttles * mabar.shuttleCostEach, currency)}) ÷ ${billableCount} peserta.`
                  : `Tarif tetap ${formatMoney(mabar.feePerPlayer, currency)} per peserta non-member.`}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  updateMabar(mabar.id, (m) => ({
                    ...m,
                    splitMode: m.splitMode === 'flat' ? 'bagi-rata' : 'flat',
                  }))
                }
                className="h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold whitespace-nowrap"
              >
                Ganti ke {mabar.splitMode === 'flat' ? 'Bagi rata' : 'Tarif tetap'}
              </button>
              <button
                type="button"
                onClick={copyGroupWa}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#d4ff33] text-[#0e172a] text-xs font-bold whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Salin rekap WA</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
            {activeParticipants.map((pt) => {
              const amt = amountForParticipant(pt);
              return (
                <div key={pt.playerId} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#131b2c] dark:text-white flex items-center gap-1.5">
                      <span>{pt.name}</span>
                      {pt.lockedAmount && <Lock className="w-3 h-3 text-[#7b8799]" />}
                    </p>
                    <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                      {pt.isMemberWaived ? 'Gratis sesi (Member bulanan)' : pt.paid ? 'Sudah lunas' : 'Menunggu pembayaran'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-sm font-bold tabular-nums w-28 text-right">
                      {formatMoney(amt, currency)}
                    </span>
                    {!pt.isMemberWaived && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            updateMabar(mabar.id, (m) => ({
                              ...m,
                              participants: m.participants.map((p) =>
                                p.playerId === pt.playerId ? { ...p, paid: !p.paid } : p
                              ),
                            }))
                          }
                          className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                            pt.paid
                              ? 'bg-[#e7f6ec] dark:bg-emerald-950/60 text-[#136d36] dark:text-emerald-300'
                              : 'border border-[#dde4ee] dark:border-[#1f2b3e] text-[#131b2c] dark:text-white'
                          }`}
                        >
                          {pt.paid ? 'Lunas' : 'Tandai lunas'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Salin tagihan ${pt.name}`}
                          onClick={async () => {
                            await copyToClipboard(
                              `Halo ${pt.name}, pengingat iuran ${mabar.title} (${formatDateShort(mabar.date)}) sebesar ${formatMoney(amt, currency)}. Terima kasih!`
                            );
                            notify(`Pesan tagihan untuk ${pt.name} disalin.`);
                          }}
                          className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e]"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Tab 4: Rekap & Info */}
      {tab === 'rekap' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-4">
            <h2 className="text-base font-bold text-[#131b2c] dark:text-white">Rekap sesudah main</h2>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[#526077] dark:text-[#94a3b8]">Laga tuntas</dt>
                <dd className="font-mono font-bold text-lg tabular-nums">{finishedFixtures.length}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#526077] dark:text-[#94a3b8]">Total kok terpakai</dt>
                <dd className="font-mono font-bold text-lg tabular-nums">{totalShuttles}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#526077] dark:text-[#94a3b8]">Peserta hadir</dt>
                <dd className="font-mono font-bold text-lg tabular-nums">{presentParticipants.length}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#526077] dark:text-[#94a3b8]">Iuran terkumpul</dt>
                <dd className="font-mono font-bold text-lg tabular-nums">{formatMoney(collected, currency)}</dd>
              </div>
            </dl>
            <div className="pt-3 border-t border-[#ebf0f6] dark:border-[#1f2b3e]">
              <h3 className="text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-2">
                Kemenangan terbanyak sesi ini
              </h3>
              {mvpList.length === 0 ? (
                <p className="text-xs text-[#7b8799]">Belum ada laga yang diselesaikan.</p>
              ) : (
                <ul className="space-y-1.5 text-sm">
                  {mvpList.map(([name, wins], i) => (
                    <li key={name} className="flex items-center justify-between">
                      <span>
                        {i + 1}. {name}
                      </span>
                      <span className="font-mono font-bold tabular-nums">{wins} menang</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-4">
            <h2 className="text-base font-bold text-[#131b2c] dark:text-white">Info &amp; kontrol sesi</h2>
            <p className="text-sm text-[#526077] dark:text-[#94a3b8] leading-relaxed">
              {mabar.notes || 'Belum ada catatan tambahan untuk sesi ini.'}
            </p>
            <dl className="space-y-2 text-xs text-[#526077] dark:text-[#94a3b8] pt-2 border-t border-[#ebf0f6] dark:border-[#1f2b3e]">
              <div className="flex justify-between">
                <dt>Level</dt>
                <dd className="font-semibold text-[#131b2c] dark:text-white">{mabar.levelLabel}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Cara main</dt>
                <dd className="font-semibold text-[#131b2c] dark:text-white">
                  {mabar.playMode === 'lengkap' ? 'Lengkap' : 'Hitung skor saja'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Lapangan</dt>
                <dd className="font-semibold text-[#131b2c] dark:text-white">{mabar.courts} lapangan</dd>
              </div>
            </dl>
            <div className="pt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate('/chat')}
                className="min-h-[40px] px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
              >
                Buka chat mabar
              </button>
              {mabar.status !== 'selesai' && (
                <button
                  type="button"
                  onClick={() => setConfirmEndOpen(true)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Akhiri permainan</span>
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Quick manual score modal */}
      <Modal
        open={!!quickScoreFixture}
        title="Isi skor pertandingan"
        onClose={() => setQuickScoreFixture(null)}
      >
        {quickScoreFixture && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5 truncate">
                  {quickScoreFixture.teamLeftNames.join(' / ')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={qsLeft}
                  onChange={(e) => setQsLeft(Number(e.target.value))}
                  className="w-full h-14 text-center font-mono text-3xl font-bold rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5 truncate">
                  {quickScoreFixture.teamRightNames.join(' / ')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={qsRight}
                  onChange={(e) => setQsRight(Number(e.target.value))}
                  className="w-full h-14 text-center font-mono text-3xl font-bold rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent tabular-nums"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuickScoreFixture(null)}
                className="min-h-[40px] px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={saveQuickScore}
                className="min-h-[40px] px-5 rounded-xl bg-[#d4ff33] text-[#0e172a] text-xs font-bold"
              >
                Simpan hasil
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm end mabar modal */}
      <Modal
        open={confirmEndOpen}
        title="Akhiri sesi mabar?"
        onClose={() => setConfirmEndOpen(false)}
      >
        <p className="text-sm text-[#526077] dark:text-[#94a3b8] leading-relaxed">
          Semua laga yang berstatus selesai ({finishedFixtures.length} laga) akan masuk ke riwayat dan memperbarui poin ELO klasemen pemain.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmEndOpen(false)}
            className="min-h-[40px] px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              endMabarAndApplyStandings(mabar.id);
              setConfirmEndOpen(false);
            }}
            className="min-h-[40px] px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
          >
            Ya, akhiri sesi
          </button>
        </div>
      </Modal>
    </div>
  );
};
