import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Eraser,
  ExternalLink,
  KeyRound,
  Lock,
  Package,
  PauseCircle,
  Plus,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  X,
} from 'lucide-react';
import {
  AdminFormModal,
  AdminPackageRestrictionModal,
  DeleteAdminModal,
} from '../components/AdminCmsModals';
import { CommunityFormModal, DeleteCommunityModal } from '../components/CommunityModals';
import {
  CleanupConfirmModal,
  type CleanupActionScope,
  DeletePlayerModal,
  PlayerFormModal,
} from '../components/PlayerAdminModals';
import { Avatar, BackLink, EmptyState, TierText, VerifiedIcon } from '../components/Shared';
import { ASSETS } from '../data/assets';
import { useApp } from '../store/AppContext';
import type {
  AdminPermissionKey,
  AdminRole,
  AdminStatus,
  Community,
  CommunityAdminAccount,
  Player,
} from '../types';
import {
  ADMIN_ROLES,
  type CommunityFormInput,
  PACKAGE_PLANS,
  PERMISSION_LIST,
  RESTRICTED_FEATURES_META,
  canActorAccessCms,
  canActorCreateCommunity,
  canActorCreateSubAdmin,
  canActorDeleteCommunity,
  canActorEditCommunity,
  canActorManagePackages,
  canActorManagePlayers,
  canActorManageTarget,
  canDeleteOrDeactivateAdmin,
  canDeletePlayer,
  countGrantedPermissions,
  filterAdminAccounts,
  getActorAdminAccounts,
  getDefaultPermissionsForRole,
  getEffectivePackage,
  getEffectiveRestrictions,
  getManageableCommunityIds,
  getRoleLabel,
  isActorAppOwner,
} from '../utils/adminCms';
import { formatMoney, makeId } from '../utils/format';
import { APP_OWNER_PLAYER_ID } from '../utils/ownerAuth';
import { navigate } from '../utils/router';

interface AdminCmsViewProps {
  initialCommunityId?: string;
}

const StatusDisplay: React.FC<{ status: AdminStatus }> = ({ status }) => {
  if (status === 'aktif') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#198744] dark:text-[#d4ff33] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Aktif</span>
      </span>
    );
  }
  if (status === 'menunggu') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>Menunggu</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 whitespace-nowrap">
      <PauseCircle className="w-3.5 h-3.5 shrink-0" />
      <span>Nonaktif</span>
    </span>
  );
};

export const AdminCmsView: React.FC<AdminCmsViewProps> = ({ initialCommunityId }) => {
  const {
    state,
    currentUser,
    notify,
    createAdminAccount,
    updateAdminAccount,
    updateAdminPermissions,
    updateAdminPackageAndRestrictions,
    toggleAdminStatus,
    deleteAdminAccount,
    createCommunity,
    updateCommunityDetails,
    deleteCommunity,
    createPlayerByAdmin,
    updatePlayerByAdmin,
    deletePlayerByAdmin,
    approveCommunityJoinRequest,
    rejectCommunityJoinRequest,
    clearStandingsAndHistory,
    clearAllChats,
    clearOperationalData,
    updateOwnerPassword,
  } = useApp();

  const [tab, setTab] = useState<
    'accounts' | 'communities' | 'players' | 'packages' | 'matrix' | 'audit'
  >('accounts');
  const [query, setQuery] = useState('');
  const [commQuery, setCommQuery] = useState('');
  const [playerQuery, setPlayerQuery] = useState('');
  const [communityFilter, setCommunityFilter] = useState<string>(initialCommunityId || 'all');
  const [roleFilter, setRoleFilter] = useState<'all' | AdminRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AdminStatus>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<CommunityAdminAccount | null>(null);
  const [packageTarget, setPackageTarget] = useState<CommunityAdminAccount | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CommunityAdminAccount | null>(null);

  const [commFormOpen, setCommFormOpen] = useState(false);
  const [editingCommunity, setEditingCommunity] = useState<Community | null>(null);
  const [deleteCommTarget, setDeleteCommTarget] = useState<Community | null>(null);

  const [playerFormOpen, setPlayerFormOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [deletePlayerTarget, setDeletePlayerTarget] = useState<Player | null>(null);
  const [cleanupScope, setCleanupScope] = useState<CleanupActionScope | null>(null);

  // Owner password update state
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaved, setPwSaved] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);

  const actorId = currentUser?.id ?? null;
  const hasCmsAccess = canActorAccessCms(actorId, state.adminAccounts);
  const actorAdminRecords = useMemo(
    () => getActorAdminAccounts(actorId, state.adminAccounts),
    [actorId, state.adminAccounts]
  );
  const actorIsOwner = isActorAppOwner(actorId, state.adminAccounts);
  const isPlatformAdmin = actorAdminRecords.some(
    (a) => a.isAppOwner || (a.isPlatformSuperAdmin && a.permissions.manageAdmins)
  );
  const actorCanManagePackages = canActorManagePackages(actorId, state.adminAccounts);
  const actorCanManagePlayers = canActorManagePlayers(actorId, state.adminAccounts);
  const manageableCommunityIds = useMemo(
    () => getManageableCommunityIds(actorId, state.adminAccounts, state.communities),
    [actorId, state.adminAccounts, state.communities]
  );
  const canCreateAnyAdmin =
    actorIsOwner || isPlatformAdmin || manageableCommunityIds.length > 0;
  const createCommunityCheck = useMemo(
    () => canActorCreateCommunity(actorId, state.adminAccounts),
    [actorId, state.adminAccounts]
  );

  const selectedCommunityQuota = useMemo(() => {
    if (communityFilter === 'all') return { allowed: true as const };
    return canActorCreateSubAdmin(actorId, communityFilter, state.adminAccounts, state.communities);
  }, [actorId, communityFilter, state.adminAccounts, state.communities]);

  const communityMap = useMemo(
    () => new Map(state.communities.map((c) => [c.id, c])),
    [state.communities]
  );

  const getCommName = (cid: string) =>
    cid === 'platform' ? 'Siap Buka Komunitas' : communityMap.get(cid)?.name ?? cid;

  const visibleAccounts = useMemo(() => {
    if (actorIsOwner || isPlatformAdmin) return state.adminAccounts;
    const actorCommIds = new Set(actorAdminRecords.map((a) => a.communityId));
    return state.adminAccounts.filter((a) => actorCommIds.has(a.communityId));
  }, [actorAdminRecords, actorIsOwner, isPlatformAdmin, state.adminAccounts]);

  const filteredAccounts = useMemo(
    () =>
      filterAdminAccounts(visibleAccounts, state.communities, {
        query,
        communityId: communityFilter,
        role: roleFilter,
        status: statusFilter,
      }),
    [communityFilter, query, roleFilter, state.communities, statusFilter, visibleAccounts]
  );

  const manageableCommunities = useMemo(() => {
    if (actorIsOwner || isPlatformAdmin) return state.communities;
    const allowedSet = new Set(actorAdminRecords.map((a) => a.communityId));
    return state.communities.filter((c) => allowedSet.has(c.id));
  }, [actorAdminRecords, actorIsOwner, isPlatformAdmin, state.communities]);

  const filteredCommunities = useMemo(() => {
    const q = commQuery.trim().toLowerCase();
    if (!q) return manageableCommunities;
    return manageableCommunities.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.venue.toLowerCase().includes(q)
    );
  }, [commQuery, manageableCommunities]);

  const pendingJoinRequests = useMemo(() => {
    return manageableCommunities.flatMap((c) =>
      c.joinRequests.map((req) => ({ community: c, req }))
    );
  }, [manageableCommunities]);

  const filteredPlayers = useMemo(() => {
    const q = playerQuery.trim().toLowerCase();
    const list = [...state.players].sort((a, b) => b.elo - a.elo);
    if (!q) return list;
    return list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.handle.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.tier.toLowerCase().includes(q)
    );
  }, [playerQuery, state.players]);

  const filteredAuditLogs = useMemo(() => {
    if (communityFilter === 'all') return state.adminAuditLogs;
    return state.adminAuditLogs.filter((l) => l.communityId === communityFilter);
  }, [communityFilter, state.adminAuditLogs]);

  const activeCount = visibleAccounts.filter((a) => a.status === 'aktif').length;
  const inactiveOrPendingCount = visibleAccounts.length - activeCount;
  const managedCommunitiesCount = manageableCommunities.length;

  const deleteGuard = useMemo(() => {
    if (!deleteTarget) return undefined;
    const check = canDeleteOrDeactivateAdmin(deleteTarget, state.adminAccounts, 'delete');
    return check.allowed ? undefined : check.reason;
  }, [deleteTarget, state.adminAccounts]);

  const deleteCommGuard = useMemo(() => {
    if (!deleteCommTarget) return undefined;
    const check = canActorDeleteCommunity(actorId, deleteCommTarget, state.adminAccounts);
    return check.allowed ? undefined : check.reason;
  }, [actorId, deleteCommTarget, state.adminAccounts]);

  if (!currentUser || !hasCmsAccess) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <BackLink to="/saya" label="Saya & Pengaturan" />
        <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#ebf0f6] dark:bg-[#161f31] inline-flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6 text-[#526077] dark:text-[#94a3b8]" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display italic font-extrabold text-2xl text-[#131b2c] dark:text-white">
              Akses Panel CMS Admin Dibatasi
            </h1>
            <p className="text-sm text-[#526077] dark:text-[#94a3b8] max-w-md mx-auto">
              {currentUser
                ? `Akun ${currentUser.name} belum terdaftar sebagai admin komunitas aktif atau masa berlakunya sudah berakhir. Masuk sebagai Super Admin atau hubungi pemilik aplikasi.`
                : 'Kamu sedang berada di mode tamu. Masuk sebagai Super Admin Aplikasi atau admin komunitas untuk mengelola pengurus dan hak akses.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/masuk')}
              className="h-10 px-5 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs font-bold whitespace-nowrap"
            >
              Masuk Akun Admin / Super Admin
            </button>
            <button
              type="button"
              onClick={() => navigate('/saya')}
              className="h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold whitespace-nowrap"
            >
              Kembali ke Profil
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleOpenCreate = () => {
    if (!selectedCommunityQuota.allowed) {
      notify(selectedCommunityQuota.reason ?? 'Kuota sub-admin komunitas tercapai.', 'err');
      return;
    }
    setEditingAccount(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (account: CommunityAdminAccount) => {
    setEditingAccount(account);
    setFormOpen(true);
  };

  const handleSaveForm = (
    input: Parameters<typeof createAdminAccount>[0],
    editingId?: string
  ) => {
    if (editingId) {
      return updateAdminAccount(editingId, input);
    }
    return createAdminAccount(input);
  };

  const handleMatrixToggle = (account: CommunityAdminAccount, key: AdminPermissionKey) => {
    const nextPerms = {
      ...account.permissions,
      [key]: !account.permissions[key],
    };
    const res = updateAdminPermissions(account.id, nextPerms);
    if (!res.ok && res.error) {
      notify(res.error, 'err');
    }
  };

  const handleApplyRoleTemplate = (account: CommunityAdminAccount, nextRole: AdminRole) => {
    if (nextRole === 'custom') return;
    const nextPerms = getDefaultPermissionsForRole(nextRole);
    const res = updateAdminPermissions(account.id, nextPerms);
    if (!res.ok && res.error) {
      notify(res.error, 'err');
    }
  };

  const handleSaveCommunity = (input: CommunityFormInput, editingId?: string) => {
    if (editingId) {
      return updateCommunityDetails(editingId, input);
    }
    const id = makeId('c');
    const uid = currentUser.id;
    return createCommunity({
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
      verified: Boolean((actorIsOwner || isPlatformAdmin) && input.verified),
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
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSaved(false);
    if (newPw !== confirmPw) {
      setPwError('Konfirmasi password baru tidak cocok.');
      return;
    }
    setPwLoading(true);
    const res = await updateOwnerPassword(curPw, newPw);
    setPwLoading(false);
    if (!res.ok) {
      setPwError(res.error ?? 'Gagal memperbarui password.');
      return;
    }
    setCurPw('');
    setNewPw('');
    setConfirmPw('');
    setPwSaved(true);
  };

  const handleCleanupConfirm = (scope: CleanupActionScope) => {
    if (scope === 'standings') {
      clearStandingsAndHistory();
    } else if (scope === 'chats') {
      clearAllChats();
    } else {
      clearOperationalData(scope);
    }
    setCleanupScope(null);
  };

  const tabItems: Array<{ key: typeof tab; label: string }> = [
    { key: 'accounts', label: `Akun Admin (${visibleAccounts.length})` },
    {
      key: 'communities',
      label: `Komunitas (${manageableCommunities.length})${
        pendingJoinRequests.length > 0 ? ` · ${pendingJoinRequests.length} pendaftar` : ''
      }`,
    },
    ...(actorCanManagePlayers
      ? [{ key: 'players' as const, label: `Pemain (${state.players.length})` }]
      : []),
    ...(actorCanManagePackages
      ? [{ key: 'packages' as const, label: 'Paket & Batasan' }]
      : []),
    { key: 'matrix', label: 'Matriks Izin' },
    { key: 'audit', label: `Log Aktivitas (${state.adminAuditLogs.length})` },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <BackLink to="/saya" label="Saya & Pengaturan" />
          <h1 className="font-display italic font-extrabold text-3xl text-[#131b2c] dark:text-white mt-1">
            {actorIsOwner ? 'Pusat Kendali Super Admin B-SCORE' : 'Panel CMS Admin Komunitas'}
          </h1>
          <p className="text-sm text-[#526077] dark:text-[#94a3b8] mt-1">
            {actorIsOwner
              ? 'Kendali menyeluruh atas seluruh komunitas, admin, pemain, klasemen, percakapan, kuota paket, dan pembatasan aplikasi.'
              : 'Kelola akun pengurus komunitas, peran jabatan, pendaftaran member, dan matriks hak akses.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {tab === 'communities' && createCommunityCheck.allowed && (
            <button
              type="button"
              onClick={() => {
                setEditingCommunity(null);
                setCommFormOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-5 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-sm font-bold whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Komunitas</span>
            </button>
          )}
          {tab === 'players' && actorCanManagePlayers && (
            <button
              type="button"
              onClick={() => {
                setEditingPlayer(null);
                setPlayerFormOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-5 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-sm font-bold whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>Tambah Pemain</span>
            </button>
          )}
          {tab !== 'communities' && tab !== 'players' && canCreateAnyAdmin && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-5 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-sm font-bold whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Admin Baru</span>
            </button>
          )}
        </div>
      </div>

      {/* Owner Banner */}
      {actorIsOwner && (
        <div className="rounded-2xl border border-[#198744]/35 dark:border-[#d4ff33]/35 bg-[#f4fbf6] dark:bg-[#111e18] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start sm:items-center gap-2.5 text-[#136d36] dark:text-[#d4ff33]">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
            <span>
              Masuk sebagai <strong>Super Admin Pemilik Aplikasi</strong> ({state.ownerEmail}) ·{' '}
              Paket <strong>Brand Komunitas</strong> · Kendali penuh komunitas, paket &amp; pembatasan admin.
            </span>
          </div>
          {tab !== 'packages' && (
            <button
              type="button"
              onClick={() => setTab('packages')}
              className="h-8 px-3 rounded-lg bg-[#198744] dark:bg-[#d4ff33] text-white dark:text-[#0e172a] font-bold whitespace-nowrap self-start sm:self-auto"
            >
              Kelola Paket &amp; Batasan
            </button>
          )}
        </div>
      )}

      {/* Scope notice for non-manager admins (e.g. Bendahara / Koordinator) */}
      {!canCreateAnyAdmin && (
        <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] px-5 py-4 flex items-center gap-3 text-xs text-[#526077] dark:text-[#94a3b8]">
          <KeyRound className="w-4 h-4 text-[#198744] dark:text-[#d4ff33] shrink-0" />
          <span>
            Mode lihat: akunmu berperan sebagai{' '}
            <strong className="text-[#131b2c] dark:text-white">
              {actorAdminRecords.map((a) => getRoleLabel(a.role)).join(', ')}
            </strong>{' '}
            tanpa izin <em>Kelola Akun Admin</em>. Hubungi Super Admin untuk menambah atau mengubah akun pengurus.
          </span>
        </div>
      )}

      {/* 4-column flat KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] divide-y sm:divide-y-0 sm:divide-x divide-[#ebf0f6] dark:divide-[#1f2b3e]">
        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#526077] dark:text-[#94a3b8]">Total Akun Admin</p>
          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#131b2c] dark:text-white tabular-nums mt-1">
            {visibleAccounts.length}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#526077] dark:text-[#94a3b8]">Admin Aktif</p>
          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#198744] dark:text-[#d4ff33] tabular-nums mt-1">
            {activeCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#526077] dark:text-[#94a3b8]">Komunitas Terkelola</p>
          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#131b2c] dark:text-white tabular-nums mt-1">
            {managedCommunitiesCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#526077] dark:text-[#94a3b8]">Menunggu / Nonaktif</p>
          <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#131b2c] dark:text-white tabular-nums mt-1">
            {inactiveOrPendingCount}
          </p>
        </div>
      </section>

      {/* Workspace Tabs */}
      <div
        role="tablist"
        aria-label="Bagian CMS Admin"
        className="inline-flex p-1 rounded-xl bg-[#ebf0f6] dark:bg-[#161f31] overflow-x-auto max-w-full no-scrollbar"
      >
        {tabItems.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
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

      {/* Filters Toolbar (Accounts & Audit) */}
      {(tab === 'accounts' || tab === 'audit') && (
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {tab === 'accounts' && (
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#7b8799] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Cari akun admin"
                placeholder="Cari nama, email, handle, atau komunitas..."
                className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-sm"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter komunitas"
              value={communityFilter}
              onChange={(e) => setCommunityFilter(e.target.value)}
              className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold"
            >
              <option value="all" className="bg-white dark:bg-[#0f1623]">Semua Komunitas</option>
              {(actorIsOwner || isPlatformAdmin) && (
                <option value="platform" className="bg-white dark:bg-[#0f1623]">Siap Buka Komunitas</option>
              )}
              {state.communities.map((c) => (
                <option key={c.id} value={c.id} className="bg-white dark:bg-[#0f1623]">
                  {c.name}
                </option>
              ))}
            </select>

            {tab === 'accounts' && (
              <>
                <select
                  aria-label="Filter peran admin"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as 'all' | AdminRole)}
                  className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold"
                >
                  <option value="all" className="bg-white dark:bg-[#0f1623]">Semua Peran</option>
                  {ADMIN_ROLES.map((r) => (
                    <option key={r.id} value={r.id} className="bg-white dark:bg-[#0f1623]">
                      {r.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter status admin"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | AdminStatus)}
                  className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold"
                >
                  <option value="all" className="bg-white dark:bg-[#0f1623]">Semua Status</option>
                  <option value="aktif" className="bg-white dark:bg-[#0f1623]">Aktif</option>
                  <option value="menunggu" className="bg-white dark:bg-[#0f1623]">Menunggu</option>
                  <option value="nonaktif" className="bg-white dark:bg-[#0f1623]">Nonaktif</option>
                </select>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: Akun Admin */}
      {tab === 'accounts' && (
        <>
          {filteredAccounts.length === 0 ? (
            <EmptyState
              title="Belum ada akun admin yang cocok"
              description="Ubah kata kunci atau filter di atas, atau tambahkan akun admin komunitas baru."
              actionLabel={canCreateAnyAdmin ? 'Tambah Admin Baru' : undefined}
              onAction={canCreateAnyAdmin ? handleOpenCreate : undefined}
            />
          ) : (
            <section
              data-testid="admin-accounts-list"
              className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] overflow-hidden"
            >
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#ebf0f6] dark:border-[#1f2b3e] text-xs font-semibold text-[#526077] dark:text-[#94a3b8]">
                      <th className="py-3.5 px-5">Admin &amp; Kontak</th>
                      <th className="py-3.5 px-4">Komunitas</th>
                      <th className="py-3.5 px-4">Peran &amp; Paket</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
                    {filteredAccounts.map((acc) => {
                      const comm = communityMap.get(acc.communityId);
                      const permCount = countGrantedPermissions(acc.permissions);
                      const effPkg = getEffectivePackage(acc);
                      const effRestr = getEffectiveRestrictions(acc);
                      const editable = canActorManageTarget(
                        actorId,
                        acc,
                        state.adminAccounts,
                        state.communities
                      );
                      return (
                        <tr
                          key={acc.id}
                          className="hover:bg-[#f8fafd] dark:hover:bg-[#131c2c] transition-colors"
                        >
                          <td className="py-4 px-5">
                            <div className="flex items-center gap-3 min-w-0">
                              <Avatar initials={acc.initials} accent={acc.accentColor} size="md" />
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[#131b2c] dark:text-white truncate flex items-center gap-1.5">
                                  <span>{acc.name}</span>
                                  {(acc.isAppOwner || acc.isPlatformSuperAdmin) && (
                                    <ShieldCheck
                                      className="w-4 h-4 text-[#198744] dark:text-[#d4ff33] shrink-0"
                                      aria-label={
                                        acc.isAppOwner
                                          ? 'Pemilik Aplikasi Super Admin'
                                          : 'Super Admin Lintas Komunitas'
                                      }
                                    />
                                  )}
                                </p>
                                <p className="text-xs text-[#526077] dark:text-[#94a3b8] truncate">
                                  {acc.email} · @{acc.handle}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <p className="text-sm font-semibold text-[#131b2c] dark:text-white whitespace-nowrap">
                              {getCommName(acc.communityId)}
                            </p>
                            <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                              {acc.isAppOwner
                                ? 'Pemilik Aplikasi · Semua Komunitas'
                                : acc.isPlatformSuperAdmin
                                ? 'Lintas semua komunitas'
                                : comm?.city ?? (acc.communityId === 'platform' ? 'Menunggu buat komunitas' : 'Komunitas')}
                            </p>
                          </td>

                          <td className="py-4 px-4">
                            <p className="text-sm font-semibold text-[#131b2c] dark:text-white whitespace-nowrap">
                              {getRoleLabel(acc.role)} · <span className="text-[#198744] dark:text-[#d4ff33]">{effPkg}</span>
                            </p>
                            <p className="font-mono text-xs text-[#526077] dark:text-[#94a3b8] tabular-nums">
                              {permCount}/10 izin · Maks {effRestr.maxSubAdmins} sub-admin
                              {effRestr.blockedFeatures.length > 0
                                ? ` · ${effRestr.blockedFeatures.length} batas`
                                : ''}
                            </p>
                          </td>

                          <td className="py-4 px-4">
                            <StatusDisplay status={acc.status} />
                          </td>

                          <td className="py-4 px-5 text-right">
                            {editable ? (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {actorCanManagePackages && !acc.isAppOwner && (
                                  <button
                                    type="button"
                                    onClick={() => setPackageTarget(acc)}
                                    aria-label={`Atur paket ${acc.name}`}
                                    className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold hover:border-[#198744] dark:hover:border-[#d4ff33] whitespace-nowrap"
                                  >
                                    <SlidersHorizontal className="w-3.5 h-3.5" />
                                    <span>Paket</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(acc)}
                                  aria-label={`Edit admin ${acc.name}`}
                                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold hover:border-[#198744] dark:hover:border-[#d4ff33] whitespace-nowrap"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                                {!acc.isAppOwner && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => toggleAdminStatus(acc.id)}
                                      aria-label={`${acc.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'} admin ${acc.name}`}
                                      title={acc.status === 'aktif' ? 'Nonaktifkan akun' : 'Aktifkan akun'}
                                      className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-[#526077] dark:text-[#94a3b8] hover:text-[#131b2c] dark:hover:text-white"
                                    >
                                      {acc.status === 'aktif' ? (
                                        <UserX className="w-4 h-4" />
                                      ) : (
                                        <UserCheck className="w-4 h-4" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteTarget(acc)}
                                      aria-label={`Hapus admin ${acc.name}`}
                                      title="Hapus akun admin"
                                      className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-[#526077] hover:text-red-600 dark:hover:text-red-400"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-[#7b8799]">Dilindungi</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Rows */}
              <div className="md:hidden divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
                {filteredAccounts.map((acc) => {
                  const comm = communityMap.get(acc.communityId);
                  const permCount = countGrantedPermissions(acc.permissions);
                  const effPkg = getEffectivePackage(acc);
                  const effRestr = getEffectiveRestrictions(acc);
                  const editable = canActorManageTarget(
                    actorId,
                    acc,
                    state.adminAccounts,
                    state.communities
                  );
                  return (
                    <div key={acc.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar initials={acc.initials} accent={acc.accentColor} size="md" />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#131b2c] dark:text-white truncate">
                              {acc.name}
                            </p>
                            <p className="text-xs text-[#526077] dark:text-[#94a3b8] truncate">
                              {acc.email}
                            </p>
                          </div>
                        </div>
                        <StatusDisplay status={acc.status} />
                      </div>

                      <div className="text-xs text-[#526077] dark:text-[#94a3b8] space-y-0.5">
                        <p className="font-semibold text-[#131b2c] dark:text-white">
                          {getRoleLabel(acc.role)} · {effPkg} · {getCommName(acc.communityId)}
                        </p>
                        <p className="font-mono tabular-nums">
                          @{acc.handle} · {permCount}/10 izin · Maks {effRestr.maxSubAdmins} sub-admin
                        </p>
                      </div>

                      {editable && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(acc)}
                            aria-label={`Edit admin ${acc.name}`}
                            className="flex-1 h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          {actorCanManagePackages && !acc.isAppOwner && (
                            <button
                              type="button"
                              onClick={() => setPackageTarget(acc)}
                              aria-label={`Atur paket ${acc.name}`}
                              className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold inline-flex items-center gap-1.5"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                              <span>Paket</span>
                            </button>
                          )}
                          {!acc.isAppOwner && (
                            <>
                              <button
                                type="button"
                                onClick={() => toggleAdminStatus(acc.id)}
                                aria-label={`${acc.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'} admin ${acc.name}`}
                                className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
                              >
                                {acc.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(acc)}
                                aria-label={`Hapus admin ${acc.name}`}
                                className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-red-600 dark:text-red-400"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {/* TAB 2: Komunitas */}
      {tab === 'communities' && (
        <div className="space-y-4">
          {pendingJoinRequests.length > 0 && (
            <section className="rounded-2xl border border-amber-400/50 bg-amber-50/60 dark:bg-amber-950/20 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#131b2c] dark:text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Pendaftaran Member Menunggu ({pendingJoinRequests.length})</span>
                </h2>
              </div>
              <div className="divide-y divide-amber-200/60 dark:divide-amber-900/40">
                {pendingJoinRequests.map(({ community, req }) => (
                  <div
                    key={`${community.id}-${req.id}`}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#131b2c] dark:text-white">
                        {req.playerName}{' '}
                        <span className="font-normal text-xs text-[#526077] dark:text-[#94a3b8]">
                          → {community.name}
                        </span>
                      </p>
                      <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                        {req.city} · {req.level} · {req.createdAt}
                      </p>
                      <p className="text-xs mt-1 text-[#131b2c] dark:text-[#e2e8f0]">{req.note}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => approveCommunityJoinRequest(community.id, req.id)}
                        className="inline-flex items-center gap-1 h-9 px-3.5 rounded-lg bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs font-bold"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Terima</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => rejectCommunityJoinRequest(community.id, req.id)}
                        className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold"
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

          <div className="relative">
            <Search className="w-4 h-4 text-[#7b8799] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={commQuery}
              onChange={(e) => setCommQuery(e.target.value)}
              aria-label="Cari komunitas terkelola"
              placeholder="Cari nama komunitas, kota, atau GOR..."
              className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-sm"
            />
          </div>

          {filteredCommunities.length === 0 ? (
            <EmptyState
              title="Belum ada komunitas"
              description="Tambahkan komunitas baru atau ubah kata kunci pencarianmu."
              actionLabel={createCommunityCheck.allowed ? 'Tambah Komunitas' : undefined}
              onAction={
                createCommunityCheck.allowed
                  ? () => {
                      setEditingCommunity(null);
                      setCommFormOpen(true);
                    }
                  : undefined
              }
            />
          ) : (
            <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] overflow-hidden">
              <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
                {filteredCommunities.map((comm) => {
                  const canEdit = canActorEditCommunity(actorId, comm, state.adminAccounts);
                  const canDelete = canActorDeleteCommunity(actorId, comm, state.adminAccounts).allowed;
                  const commAdminsCount = state.adminAccounts.filter(
                    (a) => a.communityId === comm.id && a.status === 'aktif'
                  ).length;
                  const commMabarsCount = state.mabars.filter((m) => m.communityId === comm.id).length;

                  return (
                    <div
                      key={comm.id}
                      className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#f8fafd] dark:hover:bg-[#131c2c]"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h2 className="text-base font-bold text-[#131b2c] dark:text-white truncate">
                            {comm.name}
                          </h2>
                          {comm.verified && <VerifiedIcon className="w-4 h-4 text-amber-400" />}
                        </div>
                        <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                          {comm.sport === 'padel' ? 'Padel' : 'Badminton'} · {comm.venue}, {comm.city} ·{' '}
                          {comm.scheduleDays.join(', ')} ({comm.scheduleTime})
                        </p>
                        <p className="font-mono text-xs text-[#526077] dark:text-[#94a3b8] tabular-nums">
                          {comm.memberIds.length} anggota · {commAdminsCount} admin · {commMabarsCount} mabar ·{' '}
                          {formatMoney(comm.monthlyFee, comm.currency)}/bln
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => navigate(`/komunitas/${comm.id}`)}
                          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold hover:border-[#198744] dark:hover:border-[#d4ff33]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Buka</span>
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCommunity(comm);
                              setCommFormOpen(true);
                            }}
                            aria-label={`Edit komunitas ${comm.name}`}
                            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold hover:border-[#198744] dark:hover:border-[#d4ff33]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteCommTarget(comm)}
                            aria-label={`Hapus komunitas ${comm.name}`}
                            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 3: Paket & Batasan (Super Admin Owner & Authorized Platform Admins) */}
      {tab === 'packages' && actorCanManagePackages && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PACKAGE_PLANS.map((plan) => {
              const count = state.adminAccounts.filter(
                (a) => getEffectivePackage(a) === plan.id
              ).length;
              return (
                <div
                  key={plan.id}
                  className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-[#131b2c] dark:text-white flex items-center gap-1.5">
                      <Package className="w-4 h-4 text-[#198744] dark:text-[#d4ff33]" />
                      <span>{plan.id}</span>
                    </h2>
                    <span className="font-mono text-xs font-bold text-[#198744] dark:text-[#d4ff33] tabular-nums">
                      {count} admin
                    </span>
                  </div>
                  <p className="font-mono text-lg font-extrabold text-[#131b2c] dark:text-white">
                    {plan.priceLabel}
                  </p>
                  <p className="text-xs text-[#526077] dark:text-[#94a3b8] leading-relaxed">
                    {plan.summary}
                  </p>
                </div>
              );
            })}
          </section>

          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] overflow-hidden">
            <div className="p-5 border-b border-[#ebf0f6] dark:border-[#1f2b3e]">
              <h2 className="text-base font-bold text-[#131b2c] dark:text-white">
                Pengelolaan Paket &amp; Pembatasan Per Admin
              </h2>
              <p className="text-xs text-[#526077] dark:text-[#94a3b8] mt-0.5">
                Atur tingkat paket, kuota sub-admin, sesi mabar, menit siaran, izin buat/hapus komunitas, dan fitur yang dibatasi.
              </p>
            </div>
            <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
              {state.adminAccounts.map((acc) => {
                const comm = communityMap.get(acc.communityId);
                const effPkg = getEffectivePackage(acc);
                const effRestr = getEffectiveRestrictions(acc);
                const blockedLabels = effRestr.blockedFeatures
                  .map(
                    (fk) =>
                      RESTRICTED_FEATURES_META.find((m) => m.key === fk)?.label.replace('Batasi ', '') ??
                      fk
                  )
                  .join(', ');

                return (
                  <div
                    key={acc.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#131b2c] dark:text-white">
                          {acc.name}
                        </p>
                        <span className="text-xs font-semibold text-[#198744] dark:text-[#d4ff33]">
                          · Paket {effPkg}
                        </span>
                        {acc.isAppOwner && (
                          <span className="text-xs font-semibold text-[#526077] dark:text-[#94a3b8]">
                            · Pemilik Aplikasi
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                        {acc.email} · {getRoleLabel(acc.role)} · {getCommName(acc.communityId)}
                      </p>
                      <p className="font-mono text-xs text-[#526077] dark:text-[#94a3b8] tabular-nums">
                        Kuota: {effRestr.maxSubAdmins} sub-admin · {effRestr.maxMabarPerMonth} mabar/bln ·{' '}
                        {acc.broadcastQuotaMinutes ?? 60} mnt siaran · Komunitas:{' '}
                        {effRestr.canCreateCommunity ? 'Buat OK' : 'Buat Diblokir'} /{' '}
                        {effRestr.canDeleteCommunity ? 'Hapus OK' : 'Hapus Diblokir'}
                        {effRestr.expiryDate ? ` · s.d. ${effRestr.expiryDate}` : ''}
                      </p>
                      {blockedLabels && (
                        <p className="text-xs text-amber-700 dark:text-amber-400 font-medium inline-flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                          <span>Dibatasi: {blockedLabels}</span>
                        </p>
                      )}
                    </div>

                    <div className="shrink-0">
                      {acc.isAppOwner ? (
                        <span className="text-xs font-semibold text-[#198744] dark:text-[#d4ff33]">
                          Kendali Penuh Pemilik
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPackageTarget(acc)}
                          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#0e172a] dark:bg-[#d4ff33] text-white dark:text-[#0e172a] text-xs font-bold whitespace-nowrap"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>Atur Paket &amp; Batas</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {actorIsOwner && (
            <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#131b2c] dark:text-white">
                  Keamanan Super Admin Aplikasi ({state.ownerEmail})
                </h2>
                <p className="text-xs text-[#526077] dark:text-[#94a3b8] mt-0.5">
                  Perbarui kata sandi masuk Super Admin aplikasi kapan saja. Password disimpan dalam bentuk hash terenkripsi di browser.
                </p>
              </div>

              {pwError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{pwError}</span>
                </div>
              )}

              {pwSaved && (
                <div className="flex items-start gap-2 rounded-xl border border-[#198744]/40 bg-[#f4fbf6] dark:bg-[#111e18] p-3 text-xs text-[#136d36] dark:text-[#d4ff33]">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Password Super Admin berhasil diperbarui.</span>
                </div>
              )}

              <form onSubmit={handlePasswordChange} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="password"
                  required
                  value={curPw}
                  onChange={(e) => setCurPw(e.target.value)}
                  placeholder="Password saat ini"
                  aria-label="Password saat ini"
                  className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="Password baru (min. 8 karakter)"
                  aria-label="Password baru"
                  className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder="Ulangi password baru"
                  aria-label="Konfirmasi password baru"
                  className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
                />
                <div className="sm:col-span-3 flex justify-end">
                  <button
                    type="submit"
                    disabled={pwLoading}
                    className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs font-bold disabled:opacity-60"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{pwLoading ? 'Memproses...' : 'Perbarui Password Super Admin'}</span>
                  </button>
                </div>
              </form>
            </section>
          )}

          {actorCanManagePlayers && (
            <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#131b2c] dark:text-white flex items-center gap-2">
                  <Eraser className="w-4 h-4 text-red-600 dark:text-red-400" />
                  <span>Pembersihan Data &amp; Reset Sistem</span>
                </h2>
                <p className="text-xs text-[#526077] dark:text-[#94a3b8] mt-0.5">
                  Bersihkan klasemen, percakapan pesan &amp; grup, jadwal mabar, atau kembalikan seluruh aplikasi ke kondisi bersih dari 0.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setCleanupScope('standings')}
                  className="p-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] hover:border-red-400 text-left space-y-1 transition-colors"
                >
                  <p className="text-xs font-bold text-[#131b2c] dark:text-white">
                    Bersihkan Klasemen &amp; Riwayat Laga
                  </p>
                  <p className="text-[11px] text-[#526077] dark:text-[#94a3b8]">
                    Reset ELO ke 1200 &amp; menang/kalah ke 0 ({state.matchHistory.length} laga tersimpan).
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setCleanupScope('chats')}
                  className="p-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] hover:border-red-400 text-left space-y-1 transition-colors"
                >
                  <p className="text-xs font-bold text-[#131b2c] dark:text-white">
                    Bersihkan Pesan &amp; Grup
                  </p>
                  <p className="text-[11px] text-[#526077] dark:text-[#94a3b8]">
                    Hapus seluruh percakapan di pesan &amp; grup ({state.chats.length} ruang chat).
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setCleanupScope('mabars_rotasi')}
                  className="p-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] hover:border-red-400 text-left space-y-1 transition-colors"
                >
                  <p className="text-xs font-bold text-[#131b2c] dark:text-white">
                    Bersihkan Mabar, Rotasi &amp; Padel
                  </p>
                  <p className="text-[11px] text-[#526077] dark:text-[#94a3b8]">
                    Kosongkan semua jadwal mabar ({state.mabars.length} sesi) &amp; papan rotasi.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setCleanupScope('social_media')}
                  className="p-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] hover:border-red-400 text-left space-y-1 transition-colors"
                >
                  <p className="text-xs font-bold text-[#131b2c] dark:text-white">
                    Bersihkan Beranda, Coach, Reli &amp; Notif
                  </p>
                  <p className="text-[11px] text-[#526077] dark:text-[#94a3b8]">
                    Kosongkan kiriman feed, kelas latihan, klip 3D, dan notifikasi.
                  </p>
                </button>

                {actorIsOwner && (
                  <button
                    type="button"
                    onClick={() => setCleanupScope('all_zero')}
                    className="p-4 rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/20 hover:bg-red-100/70 dark:hover:bg-red-950/40 text-left space-y-1 transition-colors sm:col-span-2 lg:col-span-2"
                  >
                    <p className="text-xs font-bold text-red-700 dark:text-red-300 flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Bersih Total dari 0</span>
                    </p>
                    <p className="text-[11px] text-red-700/80 dark:text-red-300/80">
                      Hapus semua komunitas, admin tambahan, pemain lain, mabar, klasemen, dan pesan. Sisakan hanya akun Super Admin Pemilik.
                    </p>
                  </button>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB: Daftar Pemain (Super Admin) */}
      {tab === 'players' && actorCanManagePlayers && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#7b8799] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={playerQuery}
                onChange={(e) => setPlayerQuery(e.target.value)}
                aria-label="Cari pemain"
                placeholder="Cari nama, @handle, kota, atau tier pemain..."
                className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => setCleanupScope('standings')}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-red-300 dark:border-red-900/60 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Bersihkan Klasemen</span>
            </button>
          </div>

          {filteredPlayers.length === 0 ? (
            <EmptyState
              title="Pemain tidak ditemukan"
              description="Ubah kata kunci pencarian atau tambahkan pemain baru."
              actionLabel="Tambah Pemain"
              onAction={() => {
                setEditingPlayer(null);
                setPlayerFormOpen(true);
              }}
            />
          ) : (
            <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] overflow-hidden">
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#ebf0f6] dark:border-[#1f2b3e] text-xs font-semibold text-[#526077] dark:text-[#94a3b8]">
                      <th className="py-3.5 px-5">Pemain</th>
                      <th className="py-3.5 px-4">Cabang &amp; Kota</th>
                      <th className="py-3.5 px-4">Tier &amp; Rekor</th>
                      <th className="py-3.5 px-4">ELO</th>
                      <th className="py-3.5 px-5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
                    {filteredPlayers.map((pl) => {
                      const canDel = canDeletePlayer(pl.id, APP_OWNER_PLAYER_ID).allowed;
                      return (
                        <tr key={pl.id} className="hover:bg-[#f8fafd] dark:hover:bg-[#131c2c]">
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3 min-w-0">
                              <Avatar initials={pl.initials} accent={pl.accentColor} size="sm" />
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[#131b2c] dark:text-white truncate flex items-center gap-1.5">
                                  <span>{pl.name}</span>
                                  {pl.verified && <VerifiedIcon className="w-3.5 h-3.5" />}
                                </p>
                                <p className="text-xs text-[#526077] dark:text-[#94a3b8]">@{pl.handle}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#526077] dark:text-[#94a3b8]">
                            {pl.sport === 'padel' ? 'Padel' : 'Badminton'} · {pl.city}
                          </td>
                          <td className="py-3.5 px-4 text-xs">
                            <TierText tier={pl.tier} /> · Grade {pl.grade} · {pl.wins}M–{pl.losses}K
                          </td>
                          <td className="py-3.5 px-4 font-mono text-sm font-bold tabular-nums">
                            {pl.elo}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => navigate(`/pemain/${pl.id}`)}
                                className="h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold hover:border-[#198744] dark:hover:border-[#d4ff33]"
                              >
                                Profil
                              </button>
                              <button
                                type="button"
                                aria-label={`Edit pemain ${pl.name}`}
                                onClick={() => {
                                  setEditingPlayer(pl);
                                  setPlayerFormOpen(true);
                                }}
                                className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold hover:border-[#198744] dark:hover:border-[#d4ff33]"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              {canDel ? (
                                <button
                                  type="button"
                                  aria-label={`Hapus pemain ${pl.name}`}
                                  onClick={() => setDeletePlayerTarget(pl)}
                                  className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-[#526077] hover:text-red-600 dark:hover:text-red-400"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              ) : (
                                <span className="text-[11px] font-semibold text-[#198744] dark:text-[#d4ff33] px-2">
                                  Owner
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
                {filteredPlayers.map((pl) => {
                  const canDel = canDeletePlayer(pl.id, APP_OWNER_PLAYER_ID).allowed;
                  return (
                    <div key={pl.id} className="p-4 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar initials={pl.initials} accent={pl.accentColor} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#131b2c] dark:text-white truncate">
                              {pl.name}
                            </p>
                            <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                              @{pl.handle} · {pl.city} · ELO {pl.elo}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-semibold">
                          <TierText tier={pl.tier} />
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPlayer(pl);
                            setPlayerFormOpen(true);
                          }}
                          className="flex-1 h-9 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold inline-flex items-center justify-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        {canDel && (
                          <button
                            type="button"
                            onClick={() => setDeletePlayerTarget(pl)}
                            aria-label={`Hapus pemain ${pl.name}`}
                            className="h-9 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold text-red-600 dark:text-red-400 inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 4: Matriks Hak Akses */}
      {tab === 'matrix' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#131b2c] dark:text-white">
                Templat Peran Pengurus Komunitas
              </h2>
              <p className="text-xs text-[#526077] dark:text-[#94a3b8] mt-0.5">
                Pilih peran standar saat membuat admin atau ubah centang pada matriks di bawah untuk izin khusus.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {ADMIN_ROLES.filter((r) => r.id !== 'custom').map((r) => {
                const count = countGrantedPermissions(getDefaultPermissionsForRole(r.id));
                return (
                  <div
                    key={r.id}
                    className="rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#131b2c] dark:text-white">{r.label}</p>
                      <span className="font-mono text-[11px] font-bold text-[#198744] dark:text-[#d4ff33] tabular-nums">
                        {count}/10
                      </span>
                    </div>
                    <p className="text-[11px] text-[#526077] dark:text-[#94a3b8] leading-relaxed">
                      {r.summary}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] overflow-hidden">
            <div className="p-5 border-b border-[#ebf0f6] dark:border-[#1f2b3e] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#131b2c] dark:text-white">
                  Matriks Izin Aktif per Akun Admin
                </h2>
                <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                  Centang atau hapus centang hak akses secara langsung untuk memperbarui wewenang akun.
                </p>
              </div>
              <select
                aria-label="Filter komunitas di matriks"
                value={communityFilter}
                onChange={(e) => setCommunityFilter(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs font-semibold"
              >
                <option value="all" className="bg-white dark:bg-[#0f1623]">Semua Komunitas</option>
                {state.communities.map((c) => (
                  <option key={c.id} value={c.id} className="bg-white dark:bg-[#0f1623]">
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#ebf0f6] dark:border-[#1f2b3e] text-[11px] font-semibold text-[#526077] dark:text-[#94a3b8]">
                    <th className="sticky left-0 z-10 bg-white dark:bg-[#0f1623] py-3 pl-4 pr-3 min-w-[168px]">
                      Admin &amp; Komunitas
                    </th>
                    <th className="py-3 px-2.5 min-w-[132px]">Templat Peran</th>
                    {PERMISSION_LIST.map((p) => (
                      <th
                        key={p.key}
                        className="py-3 px-1.5 text-center min-w-[74px] leading-tight"
                        title={p.description}
                      >
                        {p.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
                  {visibleAccounts
                    .filter((a) => communityFilter === 'all' || a.communityId === communityFilter)
                    .map((acc) => {
                      const comm = communityMap.get(acc.communityId);
                      const editable =
                        !acc.isAppOwner &&
                        canActorManageTarget(
                          actorId,
                          acc,
                          state.adminAccounts,
                          state.communities
                        );
                      return (
                        <tr key={acc.id} className="group hover:bg-[#f8fafd] dark:hover:bg-[#131c2c]">
                          <td className="sticky left-0 z-10 bg-white dark:bg-[#0f1623] group-hover:bg-[#f8fafd] dark:group-hover:bg-[#131c2c] py-3.5 pl-4 pr-3">
                            <p className="text-xs font-bold text-[#131b2c] dark:text-white">{acc.name}</p>
                            <p className="text-[11px] text-[#526077] dark:text-[#94a3b8]">
                              {comm?.shortName ?? getCommName(acc.communityId)} · {acc.status}
                            </p>
                          </td>
                          <td className="py-3.5 px-2.5">
                            <select
                              aria-label={`Ubah peran ${acc.name}`}
                              disabled={!editable}
                              value={acc.role}
                              onChange={(e) => handleApplyRoleTemplate(acc, e.target.value as AdminRole)}
                              className="h-8 px-2 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs font-semibold disabled:opacity-50"
                            >
                              {ADMIN_ROLES.map((r) => (
                                <option key={r.id} value={r.id} className="bg-white dark:bg-[#0f1623]">
                                  {r.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          {PERMISSION_LIST.map((p) => (
                            <td key={p.key} className="py-3.5 px-1.5 text-center">
                              <input
                                type="checkbox"
                                checked={acc.permissions[p.key]}
                                disabled={!editable}
                                onChange={() => handleMatrixToggle(acc, p.key)}
                                aria-label={`${p.label} untuk ${acc.name}`}
                                className="w-4 h-4 accent-[#198744] disabled:opacity-45 cursor-pointer"
                              />
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: Log Aktivitas */}
      {tab === 'audit' && (
        <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
          {filteredAuditLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#526077] dark:text-[#94a3b8]">
              Belum ada catatan aktivitas admin untuk filter ini.
            </div>
          ) : (
            filteredAuditLogs.map((log) => (
              <div key={log.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#131b2c] dark:text-white">
                    {log.actorName}{' '}
                    <span className="font-normal text-[#526077] dark:text-[#94a3b8]">
                      → {log.targetName} · {log.communityName}
                    </span>
                  </p>
                  <p className="text-xs text-[#526077] dark:text-[#94a3b8]">{log.detail}</p>
                </div>
                <span className="font-mono text-xs text-[#7b8799] tabular-nums shrink-0">
                  {log.timestamp}
                </span>
              </div>
            ))
          )}
        </section>
      )}

      {/* Modals */}
      <AdminFormModal
        open={formOpen}
        editingAccount={editingAccount}
        communities={state.communities}
        manageableCommunityIds={manageableCommunityIds}
        existingAccounts={state.adminAccounts}
        players={state.players}
        isActorPlatformAdmin={actorIsOwner || isPlatformAdmin}
        actorCanManagePackages={actorCanManagePackages}
        defaultCommunityId={communityFilter !== 'all' ? communityFilter : undefined}
        onClose={() => {
          setFormOpen(false);
          setEditingAccount(null);
        }}
        onSave={handleSaveForm}
      />

      <AdminPackageRestrictionModal
        target={packageTarget}
        communityName={packageTarget ? getCommName(packageTarget.communityId) : ''}
        onClose={() => setPackageTarget(null)}
        onSave={(adminId, pkg, restrictions, quota) =>
          updateAdminPackageAndRestrictions(adminId, pkg, restrictions, quota)
        }
      />

      <DeleteAdminModal
        target={deleteTarget}
        communityName={deleteTarget ? getCommName(deleteTarget.communityId) : ''}
        guardReason={deleteGuard}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = deleteAdminAccount(deleteTarget.id);
          if (res.ok) setDeleteTarget(null);
        }}
      />

      <CommunityFormModal
        open={commFormOpen}
        editingCommunity={editingCommunity}
        canToggleVerified={actorIsOwner || isPlatformAdmin}
        onClose={() => {
          setCommFormOpen(false);
          setEditingCommunity(null);
        }}
        onSave={handleSaveCommunity}
      />

      <DeleteCommunityModal
        target={deleteCommTarget}
        mabarCount={
          deleteCommTarget
            ? state.mabars.filter((m) => m.communityId === deleteCommTarget.id).length
            : 0
        }
        guardReason={deleteCommGuard}
        onClose={() => setDeleteCommTarget(null)}
        onConfirm={() => {
          if (!deleteCommTarget) return;
          const res = deleteCommunity(deleteCommTarget.id);
          if (res.ok) setDeleteCommTarget(null);
        }}
      />

      <PlayerFormModal
        open={playerFormOpen}
        editingPlayer={editingPlayer}
        existingPlayers={state.players}
        onClose={() => {
          setPlayerFormOpen(false);
          setEditingPlayer(null);
        }}
        onSave={(input, editingId) =>
          editingId ? updatePlayerByAdmin(editingId, input) : createPlayerByAdmin(input)
        }
      />

      <DeletePlayerModal
        target={deletePlayerTarget}
        onClose={() => setDeletePlayerTarget(null)}
        onConfirm={() => {
          if (!deletePlayerTarget) return;
          const res = deletePlayerByAdmin(deletePlayerTarget.id);
          if (res.ok) setDeletePlayerTarget(null);
        }}
      />

      <CleanupConfirmModal
        scope={cleanupScope}
        onClose={() => setCleanupScope(null)}
        onConfirm={handleCleanupConfirm}
      />
    </div>
  );
};

