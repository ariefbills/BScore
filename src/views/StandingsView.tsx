import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Eraser, Search } from 'lucide-react';
import { CleanupConfirmModal } from '../components/PlayerAdminModals';
import { Avatar, BackLink, EmptyState, TierText, VerifiedIcon } from '../components/Shared';
import { useApp } from '../store/AppContext';
import type { Sport } from '../types';
import { canActorManagePlayers } from '../utils/adminCms';
import { winRate } from '../utils/format';
import { navigate } from '../utils/router';

type SortKey = 'elo' | 'wins' | 'wr' | 'diff' | 'mabar';

export const StandingsView: React.FC = () => {
  const { state, currentUser, clearStandingsAndHistory } = useApp();
  const [query, setQuery] = useState('');
  const [sport, setSport] = useState<'all' | Sport>('all');
  const [communityId, setCommunityId] = useState('all');
  const [sortBy, setSortBy] = useState<SortKey>('elo');
  const [sortAsc, setSortAsc] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);

  const canManagePlayers = canActorManagePlayers(currentUser?.id ?? null, state.adminAccounts);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = state.players.filter((p) => {
      if (sport !== 'all' && p.sport !== sport) return false;
      if (communityId !== 'all' && !p.communityIds.includes(communityId)) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.city.toLowerCase().includes(q);
    });
    return [...list].sort((a, b) => {
      const val = (p: typeof a) => {
        if (sortBy === 'elo') return p.elo;
        if (sortBy === 'wins') return p.wins;
        if (sortBy === 'wr') return winRate(p.wins, p.losses);
        if (sortBy === 'diff') return p.pointsDiff;
        return p.mabarCount;
      };
      return sortAsc ? val(a) - val(b) : val(b) - val(a);
    });
  }, [communityId, query, sortAsc, sortBy, sport, state.players]);

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) setSortAsc((v) => !v);
    else {
      setSortBy(key);
      setSortAsc(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <BackLink to="/" label="Mabar" />
          <h1 className="font-display italic font-extrabold text-3xl text-[#131b2c] dark:text-white mt-1">
            Klasemen &amp; Peringkat
          </h1>
          <p className="text-sm text-[#526077] dark:text-[#94a3b8] mt-1">
            Dihitung otomatis dari hasil pertandingan mabar menggunakan sistem poin ELO dan selisih poin.
          </p>
        </div>

        {canManagePlayers && (
          <button
            type="button"
            onClick={() => setClearOpen(true)}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-red-300 dark:border-red-900/60 bg-white dark:bg-[#0f1623] text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap shrink-0"
          >
            <Eraser className="w-4 h-4" />
            <span>Bersihkan Klasemen</span>
          </button>
        )}
      </div>

      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#7b8799] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama pemain atau kota..."
            className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-sm"
          />
        </div>
        <select
          aria-label="Filter komunitas"
          value={communityId}
          onChange={(e) => setCommunityId(e.target.value)}
          className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold"
        >
          <option value="all" className="bg-white dark:bg-[#0f1623]">Semua komunitas</option>
          {state.communities.map((c) => (
            <option key={c.id} value={c.id} className="bg-white dark:bg-[#0f1623]">
              {c.name}
            </option>
          ))}
        </select>
        <div className="inline-flex p-1 rounded-xl bg-[#ebf0f6] dark:bg-[#161f31] self-start">
          {(
            [
              ['all', 'Semua'],
              ['badminton', 'Badminton'],
              ['padel', 'Padel'],
            ] as const
          ).map(([v, l]) => (
            <button
              key={v}
              type="button"
              onClick={() => setSport(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                sport === v ? 'bg-white dark:bg-[#0f1623] text-[#0e172a] dark:text-white' : 'text-[#526077] dark:text-[#94a3b8]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="Belum ada data klasemen"
          description="Klasemen akan terisi setelah pemain terdaftar dan pertandingan mabar selesai."
        />
      ) : (
        <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] overflow-x-auto">
          <table className="w-full text-sm min-w-[700px]">
            <thead>
              <tr className="border-b border-[#ebf0f6] dark:border-[#1f2b3e] text-xs text-[#526077] dark:text-[#94a3b8]">
                <th className="py-3 px-4 text-left font-semibold w-12">#</th>
                <th className="py-3 px-4 text-left font-semibold">Pemain</th>
                <th className="py-3 px-3 text-left font-semibold">Tier</th>
                <th className="py-3 px-3 text-right font-semibold">
                  <button type="button" onClick={() => toggleSort('wins')} className="inline-flex items-center gap-1 hover:text-[#131b2c] dark:hover:text-white">
                    M-K <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3 text-right font-semibold">
                  <button type="button" onClick={() => toggleSort('wr')} className="inline-flex items-center gap-1 hover:text-[#131b2c] dark:hover:text-white">
                    Win % <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3 text-right font-semibold">
                  <button type="button" onClick={() => toggleSort('diff')} className="inline-flex items-center gap-1 hover:text-[#131b2c] dark:hover:text-white">
                    Selisih <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3 text-right font-semibold">
                  <button type="button" onClick={() => toggleSort('mabar')} className="inline-flex items-center gap-1 hover:text-[#131b2c] dark:hover:text-white">
                    Mabar <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3 text-center font-semibold">5 Laga</th>
                <th className="py-3 px-4 text-right font-semibold">
                  <button type="button" onClick={() => toggleSort('elo')} className="inline-flex items-center gap-1 hover:text-[#131b2c] dark:hover:text-white">
                    ELO <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
              {rows.map((p, idx) => (
                <tr
                  key={p.id}
                  onClick={() => navigate(`/pemain/${p.id}`)}
                  className="cursor-pointer hover:bg-[#f8fafd] dark:hover:bg-[#131c2c] transition-colors"
                >
                  <td className="py-3 px-4 font-mono text-xs font-bold text-[#526077] dark:text-[#94a3b8] tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <Avatar initials={p.initials} accent={p.accentColor} size="sm" />
                      <div className="min-w-0">
                        <p className="font-semibold text-[#131b2c] dark:text-white flex items-center gap-1">
                          <span>{p.name}</span>
                          {p.verified && <VerifiedIcon className="w-3.5 h-3.5" />}
                        </p>
                        <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                          {p.city} · {p.sport === 'padel' ? 'Padel' : 'Badminton'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs">
                    <TierText tier={p.tier} /> <span className="text-[#7b8799]">· {p.grade}</span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                    {p.wins}–{p.losses}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                    {winRate(p.wins, p.losses)}%
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-mono text-xs font-semibold tabular-nums ${
                      p.pointsDiff >= 0 ? 'text-[#198744] dark:text-[#d4ff33]' : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {p.pointsDiff > 0 ? `+${p.pointsDiff}` : p.pointsDiff}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">{p.mabarCount}</td>
                  <td className="py-3 px-3 text-center font-mono text-xs font-bold tracking-wider">
                    {p.recentForm.length === 0 ? (
                      <span className="text-[#7b8799] font-normal">—</span>
                    ) : (
                      p.recentForm.map((f, i) => (
                        <span
                          key={i}
                          className={f === 'M' ? 'text-[#198744] dark:text-[#d4ff33] mx-0.5' : 'text-red-600 dark:text-red-400 mx-0.5'}
                        >
                          {f}
                        </span>
                      ))
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-[#131b2c] dark:text-white tabular-nums">
                    {p.elo}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CleanupConfirmModal
        scope={clearOpen ? 'standings' : null}
        onClose={() => setClearOpen(false)}
        onConfirm={() => {
          clearStandingsAndHistory();
          setClearOpen(false);
        }}
      />
    </div>
  );
};
