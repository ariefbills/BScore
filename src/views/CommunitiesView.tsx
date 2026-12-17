import React, { useMemo, useState } from 'react';
import { Edit3, Lock, MapPin, Plus, Search, Trash2, Users } from 'lucide-react';
import { CommunityFormModal, DeleteCommunityModal } from '../components/CommunityModals';
import { EmptyState, SafeImage, VerifiedIcon } from '../components/Shared';
import { ASSETS } from '../data/assets';
import { useApp } from '../store/AppContext';
import type { Community, Sport } from '../types';
import {
  type CommunityFormInput,
  canActorCreateCommunity,
  canActorDeleteCommunity,
  canActorEditCommunity,
  isActorAppOwner,
} from '../utils/adminCms';
import { formatMoney, makeId } from '../utils/format';
import { navigate } from '../utils/router';

export const CommunitiesView: React.FC = () => {
  const {
    state,
    currentUser,
    notify,
    createCommunity,
    updateCommunityDetails,
    deleteCommunity,
  } = useApp();
  const [query, setQuery] = useState('');
  const [sport, setSport] = useState<'all' | Sport>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingCommunity, setEditingCommunity] = useState<Community | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Community | null>(null);

  const actorId = currentUser?.id ?? null;
  const createCheck = useMemo(
    () => canActorCreateCommunity(actorId, state.adminAccounts),
    [actorId, state.adminAccounts]
  );
  const canToggleVerified = useMemo(
    () =>
      isActorAppOwner(actorId, state.adminAccounts) ||
      state.adminAccounts.some(
        (a) => a.playerId === actorId && a.status === 'aktif' && a.isPlatformSuperAdmin
      ),
    [actorId, state.adminAccounts]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.communities.filter((c) => {
      if (sport !== 'all' && c.sport !== sport) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.venue.toLowerCase().includes(q)
      );
    });
  }, [query, sport, state.communities]);

  const handleOpenCreate = () => {
    if (!currentUser) {
      notify('Masuk atau daftar akun terlebih dahulu untuk membuka komunitas baru.', 'info');
      navigate('/masuk');
      return;
    }
    if (!createCheck.allowed) {
      notify(createCheck.reason ?? 'Pembuatan komunitas baru dibatasi oleh Super Admin.', 'err');
      return;
    }
    setEditingCommunity(null);
    setFormOpen(true);
  };

  const handleSaveCommunity = (input: CommunityFormInput, editingId?: string) => {
    if (editingId) {
      return updateCommunityDetails(editingId, input);
    }
    const id = makeId('c');
    const uid = currentUser?.id ?? 'p-arief';
    const res = createCommunity({
      id,
      name: input.name.trim(),
      shortName: input.shortName?.trim() || input.name.trim().split(' ').slice(0, 2).join(' '),
      sport: input.sport,
      city: input.city.trim(),
      venue: input.venue.trim(),
      scheduleDays: input.scheduleDays.length ? input.scheduleDays : ['Rabu', 'Jumat'],
      scheduleTime: input.scheduleTime,
      levelLabel: input.levelLabel || 'Semua Level',
      about: input.about,
      banner: input.sport === 'padel' ? ASSETS.padelArena : ASSETS.communityBanner,
      verified: Boolean(canToggleVerified && input.verified),
      currency: input.currency,
      monthlyFee: Math.max(0, Number(input.monthlyFee) || 0),
      adminIds: [uid],
      memberIds: [uid],
      joinRequests: [],
      kas: [],
      memberDues: [],
      jerseyOptions: [],
      gallery: [],
    });
    if (res.ok) {
      navigate(`/komunitas/${id}`);
    }
    return res;
  };

  const deleteGuard = useMemo(() => {
    if (!deleteTarget) return undefined;
    const check = canActorDeleteCommunity(actorId, deleteTarget, state.adminAccounts);
    return check.allowed ? undefined : check.reason;
  }, [actorId, deleteTarget, state.adminAccounts]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display italic font-extrabold text-3xl text-[#131b2c] dark:text-white">
            Komunitas &amp; Klub
          </h1>
          <p className="text-sm text-[#526077] dark:text-[#94a3b8] mt-1">
            Temukan PB badminton atau klub padel rutin di kotamu, atau kelola rumah digital untuk klubmu sendiri.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          className={`inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl text-sm font-bold whitespace-nowrap shrink-0 ${
            createCheck.allowed
              ? 'bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a]'
              : 'border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-[#7b8799]'
          }`}
        >
          {createCheck.allowed ? <Plus className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          <span>Bikin komunitas</span>
        </button>
      </div>

      {!createCheck.allowed && (
        <div className="rounded-2xl border border-amber-300/70 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 px-4 py-3 flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <Lock className="w-4 h-4 shrink-0" />
          <span>{createCheck.reason}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#7b8799] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari komunitas, kota, atau GOR..."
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
                sport === v ? 'bg-white dark:bg-[#0f1623] text-[#0e172a] dark:text-white' : 'text-[#526077] dark:text-[#94a3b8]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={state.communities.length === 0 ? 'Belum ada komunitas yang dibuka' : 'Komunitas belum ditemukan'}
          description={
            state.communities.length === 0
              ? 'Super Admin atau admin yang diberi izin dapat membuka komunitas pertama agar member bisa mendaftar.'
              : 'Coba kata kunci lain atau buat komunitas baru sekarang.'
          }
          actionLabel={createCheck.allowed ? 'Bikin komunitas' : undefined}
          onAction={createCheck.allowed ? handleOpenCreate : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((c) => {
            const canEdit = canActorEditCommunity(actorId, c, state.adminAccounts);
            const canDelete = canActorDeleteCommunity(actorId, c, state.adminAccounts).allowed;

            return (
              <article
                key={c.id}
                onClick={() => navigate(`/komunitas/${c.id}`)}
                className="group cursor-pointer overflow-hidden rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] hover:border-[#198744] dark:hover:border-[#d4ff33] transition-colors flex flex-col"
              >
                <div className="aspect-[16/8] relative bg-[#0c1626] overflow-hidden">
                  <SafeImage
                    src={c.banner}
                    alt={c.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <p className="text-xs text-white/80">
                      {c.sport === 'padel' ? 'Padel' : 'Badminton'} · {c.city}
                    </p>
                    <h2 className="font-display font-extrabold text-2xl leading-tight flex items-center gap-1.5">
                      <span className="truncate">{c.name}</span>
                      {c.verified && <VerifiedIcon className="w-4 h-4 text-amber-400" />}
                    </h2>
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <p className="text-sm text-[#526077] dark:text-[#94a3b8] line-clamp-2">{c.about}</p>
                  <div className="pt-3 border-t border-[#ebf0f6] dark:border-[#1f2b3e] flex flex-wrap items-center justify-between gap-2 text-xs text-[#526077] dark:text-[#94a3b8]">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{c.venue}</span>
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <Users className="w-3.5 h-3.5" />
                        {c.memberIds.length} · {formatMoney(c.monthlyFee, c.currency)}/bln
                      </span>
                      {(canEdit || canDelete) && (
                        <div className="inline-flex items-center gap-1 pl-2 border-l border-[#ebf0f6] dark:border-[#1f2b3e]">
                          {canEdit && (
                            <button
                              type="button"
                              aria-label={`Edit komunitas ${c.name}`}
                              title="Edit komunitas"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingCommunity(c);
                                setFormOpen(true);
                              }}
                              className="h-8 px-2.5 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-[#131b2c] dark:text-white hover:border-[#198744] dark:hover:border-[#d4ff33] inline-flex items-center gap-1 font-semibold"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              aria-label={`Hapus komunitas ${c.name}`}
                              title="Hapus komunitas"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget(c);
                              }}
                              className="h-8 w-8 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-[#526077] hover:text-red-600 dark:hover:text-red-400 inline-flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <CommunityFormModal
        open={formOpen}
        editingCommunity={editingCommunity}
        canToggleVerified={canToggleVerified}
        onClose={() => {
          setFormOpen(false);
          setEditingCommunity(null);
        }}
        onSave={handleSaveCommunity}
      />

      <DeleteCommunityModal
        target={deleteTarget}
        mabarCount={
          deleteTarget ? state.mabars.filter((m) => m.communityId === deleteTarget.id).length : 0
        }
        guardReason={deleteGuard}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = deleteCommunity(deleteTarget.id);
          if (res.ok) setDeleteTarget(null);
        }}
      />
    </div>
  );
};

