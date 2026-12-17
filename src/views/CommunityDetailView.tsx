import React, { useMemo, useState } from 'react';
import { Check, Copy, Edit3, Lock, Plus, ShieldCheck, Shirt, Trash2, UserMinus, UserPlus, X } from 'lucide-react';
import { CommunityFormModal, DeleteCommunityModal } from '../components/CommunityModals';
import { Avatar, BackLink, EmptyState, Modal, SafeImage, TierText, VerifiedIcon } from '../components/Shared';
import { useApp } from '../store/AppContext';
import type { Currency } from '../types';
import {
  canActorDeleteCommunity,
  canActorEditCommunity,
  isActorAppOwner,
  isFeatureBlockedForActor,
} from '../utils/adminCms';
import { copyToClipboard, formatDateShort, formatMoney, initialsOf, makeId } from '../utils/format';
import { APP_OWNER_PLAYER_ID } from '../utils/ownerAuth';
import { navigate } from '../utils/router';

const JerseySvg: React.FC<{ primary: string; secondary: string }> = ({ primary, secondary }) => (
  <svg viewBox="0 0 120 120" className="w-24 h-24 mx-auto" aria-hidden="true">
    <path
      d="M36 18 L12 34 L22 54 L34 46 L34 104 L86 104 L86 46 L98 54 L108 34 L84 18 L72 28 C66 32 54 32 48 28 Z"
      fill={primary}
      stroke="#475569"
      strokeWidth="2"
    />
    <path d="M44 22 L60 36 L76 22" fill="none" stroke={secondary} strokeWidth="4" />
    <path d="M34 58 L86 46 L86 58 L34 70 Z" fill={secondary} opacity="0.92" />
  </svg>
);

export const CommunityDetailView: React.FC<{ communityId: string }> = ({ communityId }) => {
  const {
    state,
    currentUser,
    updateCommunity,
    updateCommunityDetails,
    deleteCommunity,
    approveCommunityJoinRequest,
    rejectCommunityJoinRequest,
    removeCommunityMember,
    updateState,
    setCommunityCurrency,
    notify,
  } = useApp();
  const comm = state.communities.find((c) => c.id === communityId);

  const [tab, setTab] = useState<'tentang' | 'anggota' | 'jadwal' | 'kas' | 'jersey'>('tentang');
  const [joinOpen, setJoinOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestCity, setGuestCity] = useState('');
  const [joinNote, setJoinNote] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [kasTitle, setKasTitle] = useState('');
  const [kasAmount, setKasAmount] = useState(150000);
  const [kasType, setKasType] = useState<'masuk' | 'keluar'>('masuk');
  const [lightbox, setLightbox] = useState<{ src: string; caption: string } | null>(null);

  const members = useMemo(
    () => (comm ? state.players.filter((p) => comm.memberIds.includes(p.id)) : []),
    [comm, state.players]
  );

  const schedules = useMemo(
    () => (comm ? state.mabars.filter((m) => m.communityId === comm.id) : []),
    [comm, state.mabars]
  );

  if (!comm) {
    return (
      <div className="space-y-4">
        <BackLink to="/komunitas" label="Komunitas" />
        <EmptyState
          title="Komunitas tidak ditemukan"
          description="Tautan komunitas tidak valid atau sudah dihapus."
          actionLabel="Lihat semua komunitas"
          onAction={() => navigate('/komunitas')}
        />
      </div>
    );
  }

  const actorId = currentUser?.id ?? null;
  const isMember = currentUser ? comm.memberIds.includes(currentUser.id) : false;
  const actorIsOwner = isActorAppOwner(actorId, state.adminAccounts);
  const canEdit = canActorEditCommunity(actorId, comm, state.adminAccounts);
  const deleteCheck = canActorDeleteCommunity(actorId, comm, state.adminAccounts);
  const canToggleVerified =
    actorIsOwner ||
    state.adminAccounts.some(
      (a) => a.playerId === actorId && a.status === 'aktif' && a.isPlatformSuperAdmin
    );
  const canManageMembers =
    actorIsOwner ||
    (actorId ? comm.adminIds.includes(actorId) : false) ||
    state.adminAccounts.some(
      (a) =>
        a.playerId === actorId &&
        a.status === 'aktif' &&
        (a.isPlatformSuperAdmin ||
          (a.communityId === comm.id && (a.permissions.manageMembers || a.permissions.manageJoinRequests)))
    );
  const canOpenAdminCms =
    actorIsOwner ||
    (actorId ? comm.adminIds.includes(actorId) : false) ||
    state.adminAccounts.some(
      (a) =>
        a.playerId === actorId &&
        a.status === 'aktif' &&
        (a.isPlatformSuperAdmin || (a.communityId === comm.id && a.permissions.manageAdmins))
    );
  const hasPendingReq = currentUser
    ? comm.joinRequests.some((r) => r.playerId === currentUser.id)
    : false;
  const financeGate = isFeatureBlockedForActor(actorId, 'finance', state.adminAccounts, comm.id);
  const kasBalance = comm.kas.reduce((acc, k) => acc + (k.type === 'masuk' ? k.amount : -k.amount), 0);

  const submitJoinRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser && guestName.trim().length < 2) {
      notify('Masukkan nama lengkap untuk mendaftar.', 'err');
      return;
    }
    const applicant = currentUser?.name ?? guestName.trim();
    const applicantCity = currentUser?.city ?? (guestCity.trim() || comm.city);
    updateCommunity(comm.id, (c) => ({
      ...c,
      joinRequests: [
        {
          id: makeId('jr'),
          playerId: currentUser?.id,
          playerName: applicant,
          city: applicantCity,
          sport: currentUser?.sport ?? comm.sport,
          level: currentUser ? `${currentUser.tier} (Grade ${currentUser.grade})` : 'Menengah',
          note: joinNote.trim() || 'Ingin bergabung main rutin bersama komunitas.',
          createdAt: 'Baru saja',
        },
        ...c.joinRequests,
      ],
    }));
    setGuestName('');
    setGuestCity('');
    setJoinNote('');
    setJoinOpen(false);
    notify('Formulir pendaftaran member dikirim ke admin komunitas.');
  };

  const addManualMember = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newMemberName.trim();
    if (!clean) return;
    const newPid = makeId('p');
    updateState((prev) => ({
      ...prev,
      players: [
        ...prev.players,
        {
          id: newPid,
          name: clean,
          handle: clean.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'anggota',
          initials: initialsOf(clean),
          accentColor: 'bg-slate-700',
          city: comm.city,
          sport: comm.sport,
          tier: 'Rookie',
          grade: 'E',
          elo: 1120,
          wins: 0,
          losses: 0,
          pointsDiff: 0,
          mabarCount: 0,
          streakWeeks: 1,
          hand: 'Kanan',
          playStyle: 'All-Rounder',
          bio: `Profil dibuatkan oleh admin ${comm.name}.`,
          isMonthlyMemberOf: [],
          communityIds: [comm.id],
          followers: [],
          following: [],
          recentForm: [],
          stats: { power: 60, speed: 60, defense: 60, net: 60, stamina: 60, control: 60 },
        },
      ],
      communities: prev.communities.map((c) =>
        c.id === comm.id ? { ...c, memberIds: [...c.memberIds, newPid] } : c
      ),
    }));
    setNewMemberName('');
    notify(`Profil ${clean} ditambahkan ke komunitas.`);
  };

  const addKasRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = kasTitle.trim();
    if (!clean || kasAmount <= 0) return;
    updateCommunity(comm.id, (c) => ({
      ...c,
      kas: [
        {
          id: makeId('k'),
          date: new Date().toISOString().slice(0, 10),
          type: kasType,
          title: clean,
          amount: Number(kasAmount),
          category: kasType === 'masuk' ? 'Pemasukan' : 'Operasional',
        },
        ...c.kas,
      ],
    }));
    setKasTitle('');
    notify('Catatan kas tersimpan.');
  };

  const voteJersey = (optionId: string) => {
    const uid = currentUser?.id ?? 'guest';
    updateCommunity(comm.id, (c) => ({
      ...c,
      jerseyOptions: c.jerseyOptions.map((opt) => ({
        ...opt,
        votes:
          opt.id === optionId
            ? opt.votes.includes(uid)
              ? opt.votes
              : [...opt.votes, uid]
            : opt.votes.filter((id) => id !== uid),
      })),
    }));
    notify('Suara desain jersey dicatat.');
  };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-[#0c1626] min-h-[210px] flex items-end">
        <SafeImage src={comm.banner} alt={comm.name} className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060c17]/94 via-[#060c17]/65 to-transparent" />
        <div className="relative z-10 w-full p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
          <div>
            <BackLink to="/komunitas" label="Komunitas" inverted />
            <h1 className="font-display italic font-extrabold text-3xl md:text-4xl mt-1 flex items-center gap-2">
              <span>{comm.name}</span>
              {comm.verified && <VerifiedIcon className="w-6 h-6 text-amber-400" />}
            </h1>
            <p className="text-xs sm:text-sm text-white/80 mt-1">
              {comm.sport === 'padel' ? 'Padel' : 'Badminton'} · {comm.venue}, {comm.city} · {members.length} anggota
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                await copyToClipboard(`${window.location.origin}${window.location.pathname}#/komunitas/${comm.id}`);
                notify('Tautan undangan komunitas disalin.');
              }}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 text-xs font-semibold whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Ajak lewat link</span>
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 text-xs font-semibold whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Komunitas</span>
              </button>
            )}
            {deleteCheck.allowed && (
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-red-400/50 bg-red-950/60 hover:bg-red-900/80 text-red-100 text-xs font-semibold whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            )}
            {!isMember && (
              <button
                type="button"
                disabled={hasPendingReq}
                onClick={() => setJoinOpen(true)}
                className="h-10 px-4 rounded-xl bg-[#d4ff33] text-[#0e172a] text-xs font-bold whitespace-nowrap disabled:opacity-65"
              >
                {hasPendingReq ? 'Menunggu ACC Admin' : 'Ajukan gabung'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#ebf0f6] dark:bg-[#161f31] overflow-x-auto no-scrollbar">
        {(
          [
            ['tentang', 'Tentang & Galeri'],
            ['anggota', `Anggota (${members.length})`],
            ['jadwal', `Jadwal (${schedules.length})`],
            ['kas', 'Iuran & Kas'],
            ['jersey', 'Vote Jersey'],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 ${
              tab === k ? 'bg-white dark:bg-[#0f1623] text-[#0e172a] dark:text-white' : 'text-[#526077] dark:text-[#94a3b8]'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {tab === 'tentang' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-6 space-y-5">
            <h2 className="text-base font-bold">Tentang {comm.name}</h2>
            <p className="text-sm text-[#526077] dark:text-[#94a3b8] leading-relaxed">{comm.about}</p>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#ebf0f6] dark:border-[#1f2b3e] text-sm">
              <div>
                <dt className="text-xs text-[#526077] dark:text-[#94a3b8]">Hari main rutin</dt>
                <dd className="font-semibold mt-0.5">{comm.scheduleDays.join(', ')}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#526077] dark:text-[#94a3b8]">Jam main</dt>
                <dd className="font-semibold mt-0.5 font-mono tabular-nums">{comm.scheduleTime}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#526077] dark:text-[#94a3b8]">Level</dt>
                <dd className="font-semibold mt-0.5">{comm.levelLabel}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#526077] dark:text-[#94a3b8]">Iuran member bulanan</dt>
                <dd className="font-semibold mt-0.5 font-mono tabular-nums">
                  {formatMoney(comm.monthlyFee, comm.currency)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="lg:col-span-5 rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-6 space-y-4">
            <h2 className="text-base font-bold">Galeri foto ({comm.gallery.length})</h2>
            {comm.gallery.length === 0 ? (
              <p className="text-xs text-[#7b8799]">Belum ada foto dokumentasi.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {comm.gallery.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setLightbox(g)}
                    className="group aspect-video overflow-hidden rounded-xl relative bg-[#0c1626]"
                  >
                    <SafeImage
                      src={g.src}
                      alt={g.caption}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'anggota' && (
        <div className="space-y-5">
          {canManageMembers && comm.joinRequests.length > 0 && (
            <section className="rounded-2xl border border-amber-400/50 bg-amber-50/60 dark:bg-amber-950/20 p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#131b2c] dark:text-white">
                Permintaan gabung ({comm.joinRequests.length})
              </h2>
              <div className="divide-y divide-amber-200/60 dark:divide-amber-900/40">
                {comm.joinRequests.map((req) => (
                  <div key={req.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold">{req.playerName}</p>
                      <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                        {req.city} · {req.level} · {req.createdAt}
                      </p>
                      <p className="text-xs mt-1">{req.note}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => approveCommunityJoinRequest(comm.id, req.id)}
                        className="inline-flex items-center gap-1 h-9 px-3.5 rounded-lg bg-[#d4ff33] text-[#0e172a] text-xs font-bold"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Terima</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => rejectCommunityJoinRequest(comm.id, req.id)}
                        className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Tolak</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-4">
            {(canManageMembers || canOpenAdminCms) && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {canManageMembers ? (
                  <form onSubmit={addManualMember} className="flex items-center gap-2 flex-1 max-w-md">
                    <input
                      type="text"
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      placeholder="Buatkan profil anggota baru..."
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
                ) : (
                  <div />
                )}
                {canOpenAdminCms && (
                  <button
                    type="button"
                    onClick={() => navigate(`/admin?komunitas=${comm.id}`)}
                    className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold hover:border-[#198744] dark:hover:border-[#d4ff33] whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#198744] dark:text-[#d4ff33]" />
                    <span>Kelola Admin &amp; Hak Akses</span>
                  </button>
                )}
              </div>
            )}

            <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
              {members.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/pemain/${p.id}`)}
                    className="flex-1 min-w-0 flex items-center gap-3 text-left hover:opacity-85"
                  >
                    <Avatar initials={p.initials} accent={p.accentColor} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold flex items-center gap-1">
                        <span className="truncate">{p.name}</span>
                        {p.verified && <VerifiedIcon className="w-3.5 h-3.5" />}
                      </p>
                      <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                        {comm.adminIds.includes(p.id) ? 'Admin' : 'Anggota'} · <TierText tier={p.tier} />
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-sm font-bold tabular-nums">{p.elo}</span>
                    {canManageMembers && p.id !== APP_OWNER_PLAYER_ID && p.id !== currentUser?.id && (
                      <button
                        type="button"
                        aria-label={`Keluarkan ${p.name}`}
                        title="Keluarkan dari komunitas"
                        onClick={() => removeCommunityMember(comm.id, p.id)}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-[#7b8799] hover:text-red-600 dark:hover:text-red-400"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'jadwal' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => navigate('/buat-mabar')}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#d4ff33] text-[#0e172a] text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              <span>Buat mabar klub</span>
            </button>
          </div>
          {schedules.length === 0 ? (
            <EmptyState
              title="Belum ada jadwal aktif"
              description="Buat jadwal main bareng pertama untuk komunitas ini."
              actionLabel="Buat mabar"
              onAction={() => navigate('/buat-mabar')}
            />
          ) : (
            <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
              {schedules.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => navigate(`/mabar/${m.id}`)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-[#f8fafd] dark:hover:bg-[#131c2c]"
                >
                  <div>
                    <p className="font-bold text-sm text-[#131b2c] dark:text-white">{m.title}</p>
                    <p className="text-xs text-[#526077] dark:text-[#94a3b8] mt-0.5">
                      {formatDateShort(m.date)}, {m.startTime}–{m.endTime} · {m.venue}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums shrink-0">
                    {m.participants.filter((p) => p.status === 'ikut').length}/{m.maxSlots}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'kas' && (
        financeGate.blocked ? (
          <div className="rounded-2xl border border-amber-300/70 dark:border-amber-900/50 bg-white dark:bg-[#0f1623] p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 inline-flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <h2 className="text-lg font-bold text-[#131b2c] dark:text-white">Akses Kas &amp; Mata Uang Dibatasi</h2>
            <p className="text-sm text-[#526077] dark:text-[#94a3b8] max-w-md mx-auto">
              {financeGate.reason}
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#ebf0f6] dark:border-[#1f2b3e]">
              <div>
                <p className="text-xs text-[#526077] dark:text-[#94a3b8]">Saldo kas komunitas</p>
                <p className="font-display font-extrabold text-3xl text-[#198744] dark:text-[#d4ff33] tabular-nums">
                  {formatMoney(kasBalance, comm.currency)}
                </p>
              </div>
              <select
                aria-label="Mata uang komunitas"
                value={comm.currency}
                onChange={(e) => setCommunityCurrency(comm.id, e.target.value as Currency)}
                className="h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent font-mono text-xs font-bold"
              >
                {(['IDR', 'MYR', 'SGD', 'USD'] as const).map((cur) => (
                  <option key={cur} value={cur} className="bg-white dark:bg-[#0f1623]">
                    Mata uang: {cur}
                  </option>
                ))}
              </select>
            </div>

            <form onSubmit={addKasRecord} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <select
                value={kasType}
                onChange={(e) => setKasType(e.target.value as 'masuk' | 'keluar')}
                className="sm:col-span-3 h-10 px-2.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs font-semibold"
              >
                <option value="masuk" className="bg-white dark:bg-[#0f1623]">Pemasukan</option>
                <option value="keluar" className="bg-white dark:bg-[#0f1623]">Pengeluaran</option>
              </select>
              <input
                type="text"
                value={kasTitle}
                onChange={(e) => setKasTitle(e.target.value)}
                placeholder="Keterangan (mis. Beli 2 slop kok)"
                className="sm:col-span-4 h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs"
              />
              <input
                type="number"
                min={1}
                value={kasAmount}
                onChange={(e) => setKasAmount(Number(e.target.value))}
                className="sm:col-span-3 h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs font-mono tabular-nums"
              />
              <button
                type="submit"
                className="sm:col-span-2 h-10 rounded-xl bg-[#d4ff33] text-[#0e172a] text-xs font-bold"
              >
                Catat
              </button>
            </form>

            <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
              {comm.kas.length === 0 ? (
                <p className="text-xs text-[#7b8799] py-4">Belum ada catatan transaksi kas.</p>
              ) : (
                comm.kas.map((k) => (
                  <div key={k.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <p className="font-semibold">{k.title}</p>
                      <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                        {k.date} · {k.category}
                      </p>
                    </div>
                    <span
                      className={`font-mono font-bold tabular-nums shrink-0 ${
                        k.type === 'masuk' ? 'text-[#198744] dark:text-[#d4ff33]' : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {k.type === 'masuk' ? '+' : '−'}
                      {formatMoney(k.amount, comm.currency)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="lg:col-span-5 rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-4">
            <h2 className="text-base font-bold">Iuran member bulanan</h2>
            {comm.memberDues.length === 0 ? (
              <p className="text-xs text-[#7b8799]">Belum ada daftar iuran bulanan.</p>
            ) : (
              <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
                {comm.memberDues.map((d) => {
                  const pl = state.players.find((p) => p.id === d.playerId);
                  return (
                    <div key={`${d.playerId}-${d.month}`} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold">{pl?.name ?? d.playerId}</p>
                        <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                          {d.month} · {formatMoney(d.amount, comm.currency)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateCommunity(comm.id, (c) => ({
                            ...c,
                            memberDues: c.memberDues.map((x) =>
                              x.playerId === d.playerId && x.month === d.month
                                ? { ...x, paid: !x.paid, paidAt: !x.paid ? 'Hari ini' : undefined }
                                : x
                            ),
                          }))
                        }
                        className={`h-8 px-3 rounded-lg text-xs font-semibold ${
                          d.paid
                            ? 'bg-[#e7f6ec] dark:bg-emerald-950/60 text-[#136d36] dark:text-emerald-300'
                            : 'border border-[#dde4ee] dark:border-[#1f2b3e]'
                        }`}
                      >
                        {d.paid ? 'Lunas' : 'Belum'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
        )
      )}

      {tab === 'jersey' && (
        <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Shirt className="w-5 h-5 text-[#198744] dark:text-[#d4ff33]" />
            <h2 className="text-base font-bold">Vote desain jersey {comm.name}</h2>
          </div>
          {comm.jerseyOptions.length === 0 ? (
            <p className="text-sm text-[#7b8799]">Belum ada jajak pendapat desain jersey aktif.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {comm.jerseyOptions.map((opt) => {
                const totalVotes = comm.jerseyOptions.reduce((a, b) => a + b.votes.length, 0) || 1;
                const pct = Math.round((opt.votes.length / totalVotes) * 100);
                const voted = opt.votes.includes(currentUser?.id ?? 'guest');
                return (
                  <div
                    key={opt.id}
                    className={`rounded-2xl border p-5 text-center space-y-3 ${
                      voted
                        ? 'border-[#198744] dark:border-[#d4ff33] bg-[#f4fbf6] dark:bg-[#111e18]'
                        : 'border-[#dde4ee] dark:border-[#1f2b3e]'
                    }`}
                  >
                    <JerseySvg primary={opt.primary} secondary={opt.secondary} />
                    <div>
                      <p className="font-bold text-sm">{opt.name}</p>
                      <p className="font-mono text-xs text-[#526077] dark:text-[#94a3b8] tabular-nums mt-0.5">
                        {opt.votes.length} suara · {pct}%
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => voteJersey(opt.id)}
                      className={`w-full h-9 rounded-xl text-xs font-bold ${
                        voted
                          ? 'bg-[#198744] dark:bg-[#d4ff33] text-white dark:text-[#0e172a]'
                          : 'border border-[#dde4ee] dark:border-[#1f2b3e]'
                      }`}
                    >
                      {voted ? 'Pilihanmu' : 'Pilih desain ini'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      <Modal open={joinOpen} title={`Gabung ${comm.name}`} onClose={() => setJoinOpen(false)}>
        <form onSubmit={submitJoinRequest} className="space-y-4">
          <p className="text-sm text-[#526077] dark:text-[#94a3b8]">
            Kirim perkenalan singkat ke admin komunitas. Admin akan menerima pendaftaranmu di tab Anggota atau Panel CMS.
          </p>
          {!currentUser && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Nama lengkapmu *"
                className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
              />
              <input
                type="text"
                value={guestCity}
                onChange={(e) => setGuestCity(e.target.value)}
                placeholder={`Kota (mis. ${comm.city})`}
                className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
              />
            </div>
          )}
          <textarea
            rows={3}
            value={joinNote}
            onChange={(e) => setJoinNote(e.target.value)}
            placeholder="Perkenalan singkat, pengalaman main, dan hari yang biasa kosong..."
            className="w-full p-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setJoinOpen(false)} className="h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold">
              Batal
            </button>
            <button type="submit" className="h-10 px-5 rounded-xl bg-[#d4ff33] text-[#0e172a] text-xs font-bold">
              Kirim formulir
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={!!lightbox} title={lightbox?.caption ?? 'Galeri'} onClose={() => setLightbox(null)}>
        {lightbox && (
          <div className="space-y-3">
            <SafeImage src={lightbox.src} alt={lightbox.caption} className="w-full rounded-xl object-cover" />
            <p className="text-xs text-[#526077] dark:text-[#94a3b8]">{lightbox.caption}</p>
          </div>
        )}
      </Modal>

      <CommunityFormModal
        open={editOpen}
        editingCommunity={comm}
        canToggleVerified={canToggleVerified}
        onClose={() => setEditOpen(false)}
        onSave={(input) => updateCommunityDetails(comm.id, input)}
      />

      <DeleteCommunityModal
        target={deleteOpen ? comm : null}
        mabarCount={schedules.length}
        guardReason={deleteCheck.allowed ? undefined : deleteCheck.reason}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          const res = deleteCommunity(comm.id);
          if (res.ok) {
            setDeleteOpen(false);
            navigate('/komunitas');
          }
        }}
      />
    </div>
  );
};
