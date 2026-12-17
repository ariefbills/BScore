import React, { useMemo, useState } from 'react';
import {
  Edit3,
  MessageCircle,
  Search,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { DeletePlayerModal, PlayerFormModal } from '../components/PlayerAdminModals';
import { BackLink, EmptyState, PlayerCard, StatBar } from '../components/Shared';
import { useApp } from '../store/AppContext';
import type { Player, Sport } from '../types';
import { canActorManagePlayers, canDeletePlayer } from '../utils/adminCms';
import { winRate } from '../utils/format';
import { APP_OWNER_PLAYER_ID } from '../utils/ownerAuth';
import { navigate } from '../utils/router';

export const PlayersDirectoryView: React.FC = () => {
  const { state, currentUser, createPlayerByAdmin, updatePlayerByAdmin, deletePlayerByAdmin } =
    useApp();
  const [query, setQuery] = useState('');
  const [sport, setSport] = useState<'all' | Sport>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Player | null>(null);

  const canManagePlayers = canActorManagePlayers(currentUser?.id ?? null, state.adminAccounts);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...state.players]
      .filter((p) => {
        if (sport !== 'all' && p.sport !== sport) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q) ||
          p.tier.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.elo - a.elo);
  }, [query, sport, state.players]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display italic font-extrabold text-3xl text-[#131b2c] dark:text-white">
            Pemain &amp; Kartu
          </h1>
          <p className="text-sm text-[#526077] dark:text-[#94a3b8] mt-1">
            Jelajahi kartu pemain, cek statistik, ikuti rekan main, atau lihat peringkat lengkap.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canManagePlayers && (
            <button
              type="button"
              onClick={() => {
                setEditingPlayer(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs font-bold whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>Tambah Pemain</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/klasemen')}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#0e172a] dark:bg-[#1a2538] text-white text-xs font-bold whitespace-nowrap"
          >
            <Trophy className="w-4 h-4" />
            <span>Buka Klasemen</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#7b8799] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, kota, atau tier (Gold, Platinum, Diamond)..."
            className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-sm"
          />
        </div>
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
                sport === v
                  ? 'bg-white dark:bg-[#0f1623] text-[#0e172a] dark:text-white'
                  : 'text-[#526077] dark:text-[#94a3b8]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState
          title="Pemain tidak ditemukan"
          description="Coba ubah kata kunci pencarianmu atau tambahkan pemain baru."
          actionLabel={canManagePlayers ? 'Tambah Pemain' : undefined}
          onAction={
            canManagePlayers
              ? () => {
                  setEditingPlayer(null);
                  setFormOpen(true);
                }
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {list.map((p) => {
            const canDel = canDeletePlayer(p.id, APP_OWNER_PLAYER_ID).allowed;
            return (
              <div key={p.id} className="space-y-2">
                <PlayerCard
                  player={p}
                  compact
                  onClick={() => navigate(`/pemain/${p.id}`)}
                />
                {canManagePlayers && (
                  <div className="flex items-center justify-end gap-2 px-1">
                    <button
                      type="button"
                      aria-label={`Edit pemain ${p.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingPlayer(p);
                        setFormOpen(true);
                      }}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold hover:border-[#198744] dark:hover:border-[#d4ff33]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    {canDel && (
                      <button
                        type="button"
                        aria-label={`Hapus pemain ${p.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(p);
                        }}
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <PlayerFormModal
        open={formOpen}
        editingPlayer={editingPlayer}
        existingPlayers={state.players}
        onClose={() => {
          setFormOpen(false);
          setEditingPlayer(null);
        }}
        onSave={(input, editingId) =>
          editingId ? updatePlayerByAdmin(editingId, input) : createPlayerByAdmin(input)
        }
      />

      <DeletePlayerModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = deletePlayerByAdmin(deleteTarget.id);
          if (res.ok) setDeleteTarget(null);
        }}
      />
    </div>
  );
};

export const PlayerDetailView: React.FC<{ playerId: string }> = ({ playerId }) => {
  const {
    state,
    currentUser,
    toggleFollow,
    openOrCreateDm,
    updatePlayerByAdmin,
    deletePlayerByAdmin,
  } = useApp();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const player = state.players.find((p) => p.id === playerId);
  const canManagePlayers = canActorManagePlayers(currentUser?.id ?? null, state.adminAccounts);

  if (!player) {
    return (
      <div className="space-y-4">
        <BackLink to="/pemain" label="Pemain" />
        <EmptyState title="Profil tidak ditemukan" description="Pemain yang dicari tidak tersedia." />
      </div>
    );
  }

  const isMe = currentUser?.id === player.id;
  const isFollowing = currentUser ? currentUser.following.includes(player.id) : false;
  const clubs = state.communities.filter((c) => player.communityIds.includes(c.id));
  const recentMatches = state.matchHistory.filter(
    (m) => m.teamLeftIds.includes(player.id) || m.teamRightIds.includes(player.id)
  );
  const canDel = canDeletePlayer(player.id, APP_OWNER_PLAYER_ID).allowed;

  // Head-to-head
  let h2hWins = 0;
  let h2hLosses = 0;
  if (currentUser && !isMe) {
    for (const m of state.matchHistory) {
      const meLeft = m.teamLeftIds.includes(currentUser.id);
      const meRight = m.teamRightIds.includes(currentUser.id);
      const himLeft = m.teamLeftIds.includes(player.id);
      const himRight = m.teamRightIds.includes(player.id);
      if ((meLeft && himRight) || (meRight && himLeft)) {
        const iWon = (meLeft && m.winner === 'left') || (meRight && m.winner === 'right');
        if (iWon) h2hWins += 1;
        else h2hLosses += 1;
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackLink to="/pemain" label="Semua pemain" />
        {canManagePlayers && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold hover:border-[#198744] dark:hover:border-[#d4ff33]"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Pemain</span>
            </button>
            {canDel && (
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-red-300 dark:border-red-900/60 bg-white dark:bg-[#0f1623] text-xs font-semibold text-red-600 dark:text-red-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-4">
          <PlayerCard player={player} />
          {!isMe && currentUser && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => toggleFollow(player.id)}
                className={`inline-flex items-center justify-center gap-1.5 h-11 rounded-xl text-xs font-bold ${
                  isFollowing
                    ? 'border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623]'
                    : 'bg-[#d4ff33] text-[#0e172a]'
                }`}
              >
                {isFollowing ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                <span>{isFollowing ? 'Mengikuti' : 'Ikuti'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const tid = openOrCreateDm(player);
                  navigate(`/chat?id=${tid}`);
                }}
                className="inline-flex items-center justify-center gap-1.5 h-11 rounded-xl bg-[#0e172a] dark:bg-[#1a2538] text-white text-xs font-bold"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Kirim pesan</span>
              </button>
            </div>
          )}
          <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 grid grid-cols-3 text-center">
            <div>
              <p className="font-mono font-bold text-lg tabular-nums">{player.followers.length}</p>
              <p className="text-xs text-[#526077] dark:text-[#94a3b8]">Pengikut</p>
            </div>
            <div>
              <p className="font-mono font-bold text-lg tabular-nums">{player.following.length}</p>
              <p className="text-xs text-[#526077] dark:text-[#94a3b8]">Mengikuti</p>
            </div>
            <div>
              <p className="font-mono font-bold text-lg tabular-nums">{player.streakWeeks} mg</p>
              <p className="text-xs text-[#526077] dark:text-[#94a3b8]">Streak</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-5">
          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-6 space-y-4">
            <h2 className="text-base font-bold">Tentang &amp; atribut</h2>
            <p className="text-sm text-[#526077] dark:text-[#94a3b8] leading-relaxed">{player.bio}</p>
            <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
              Tangan: {player.hand} · Gaya: {player.playStyle} · Rekor: {player.wins}M–{player.losses}K ({winRate(player.wins, player.losses)}%) · Selisih poin: {player.pointsDiff > 0 ? `+${player.pointsDiff}` : player.pointsDiff}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <StatBar label="Tenaga Smes" value={player.stats.power} />
              <StatBar label="Kecepatan" value={player.stats.speed} />
              <StatBar label="Pertahanan" value={player.stats.defense} />
              <StatBar label="Permainan Net" value={player.stats.net} />
              <StatBar label="Stamina" value={player.stats.stamina} />
              <StatBar label="Kontrol & Akurasi" value={player.stats.control} />
            </div>
          </section>

          {!isMe && currentUser && (
            <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold">Head-to-Head vs Kamu</h2>
                <p className="text-xs text-[#526077] dark:text-[#94a3b8]">Rekor pertemuan tercatat di riwayat laga.</p>
              </div>
              <p className="font-display font-extrabold text-3xl font-mono tabular-nums">
                {h2hWins} – {h2hLosses}
              </p>
            </section>
          )}

          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-3">
            <h2 className="text-base font-bold">Komunitas ({clubs.length})</h2>
            {clubs.length === 0 ? (
              <p className="text-xs text-[#7b8799]">Belum tergabung di komunitas mana pun.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {clubs.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => navigate(`/komunitas/${c.id}`)}
                    className="h-9 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold hover:border-[#198744] dark:hover:border-[#d4ff33]"
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-3">
            <h2 className="text-base font-bold">Riwayat laga terakhir</h2>
            {recentMatches.length === 0 ? (
              <p className="text-xs text-[#7b8799]">Belum ada laga yang tersimpan di riwayat.</p>
            ) : (
              <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
                {recentMatches.slice(0, 6).map((m) => (
                  <div key={m.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <p className="font-semibold">
                        {m.teamLeftNames.join(' / ')} vs {m.teamRightNames.join(' / ')}
                      </p>
                      <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                        {m.communityName} · {m.label}
                      </p>
                    </div>
                    <span className="font-mono font-bold tabular-nums shrink-0">
                      {m.sets.map((s) => `${s.left}-${s.right}`).join(', ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <PlayerFormModal
        open={editOpen}
        editingPlayer={player}
        existingPlayers={state.players}
        onClose={() => setEditOpen(false)}
        onSave={(input) => updatePlayerByAdmin(player.id, input)}
      />

      <DeletePlayerModal
        target={deleteOpen ? player : null}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          const res = deletePlayerByAdmin(player.id);
          if (res.ok) {
            setDeleteOpen(false);
            navigate('/pemain');
          }
        }}
      />
    </div>
  );
};
