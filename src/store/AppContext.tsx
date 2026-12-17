import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createSeedState } from '../data/seed';
import type {
  AdminAuditEntry,
  AdminPermissions,
  AdminRestrictions,
  AppState,
  BroadcastConfig,
  CoachClass,
  Community,
  CommunityAdminAccount,
  Currency,
  Language,
  MabarSession,
  MatchFixture,
  NotificationPrefs,
  PackageTier,
  PadelEvent,
  Player,
  PrivacySettings,
  RallyClip,
  RotationBoard,
  ThemeMode,
} from '../types';
import {
  type AdminFormInput,
  ALL_PERMISSIONS,
  type CommunityFormInput,
  type PlayerFormInput,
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
  getDefaultPackageForRole,
  getDefaultRestrictionsForPackage,
  getEffectivePackage,
  getEffectiveRestrictions,
  getPackagePlan,
  getRoleLabel,
  isActorAppOwner,
  pruneDeletedPlayerFromCommunities,
  pruneDeletedPlayerFromMabars,
  resetPlayerStatsToZero,
  resolveRoleForPermissions,
  syncCommunitiesAdminIds,
  validateAdminInput,
  validateCommunityInput,
  validatePlayerInput,
} from '../utils/adminCms';
import { initialsOf, makeId, tierFromElo } from '../utils/format';
import {
  APP_OWNER_ADMIN_ID,
  APP_OWNER_EMAIL,
  APP_OWNER_PLAYER_ID,
  DEFAULT_OWNER_PASSWORD_HASH,
  hashOwnerPassword,
  verifyOwnerCredentials,
} from '../utils/ownerAuth';

const STORAGE_KEY = 'bscore-state-v2';
const LEGACY_STORAGE_KEY = 'vskor-state-v1';
const CHANNEL_NAME = 'vskor-live-sync';

export interface ToastItem {
  id: string;
  text: string;
  kind: 'ok' | 'info' | 'err';
}

interface AppContextValue {
  state: AppState;
  currentUser: Player | null;
  toasts: ToastItem[];
  notify: (text: string, kind?: ToastItem['kind']) => void;
  dismissToast: (id: string) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setLanguage: (lang: Language) => void;
  updateState: (updater: (prev: AppState) => AppState) => void;
  updateFixture: (fixture: MatchFixture, pushHistoryIfDone?: boolean) => void;
  setInstantMatch: (fixture: MatchFixture) => void;
  saveMatchToHistory: (fixture: MatchFixture) => void;
  getAllFixtures: () => MatchFixture[];
  getFixtureById: (id: string) => MatchFixture | undefined;
  toggleJoinMabar: (mabarId: string) => void;
  createMabar: (mabar: MabarSession) => void;
  updateMabar: (mabarId: string, updater: (m: MabarSession) => MabarSession) => void;
  endMabarAndApplyStandings: (mabarId: string) => void;
  updateCommunity: (communityId: string, updater: (c: Community) => Community) => void;
  createCommunity: (community: Community) => { ok: boolean; error?: string };
  updateCommunityDetails: (
    communityId: string,
    input: CommunityFormInput
  ) => { ok: boolean; error?: string };
  deleteCommunity: (communityId: string) => { ok: boolean; error?: string };
  setCommunityCurrency: (communityId: string, currency: Currency) => void;
  setPadelEvent: (event: PadelEvent) => void;
  setRotationBoard: (board: RotationBoard) => void;
  enrollCoachClass: (classId: string) => void;
  createCoachClass: (cls: CoachClass) => void;
  updateCoachClass: (classId: string, updater: (c: CoachClass) => CoachClass) => void;
  updateRally: (clip: RallyClip) => void;
  addRally: (clip: RallyClip) => void;
  addFeedPost: (post: Omit<AppState['feed'][number], 'id' | 'likes' | 'comments' | 'createdAt'>) => void;
  toggleFeedLike: (postId: string) => void;
  addFeedComment: (postId: string, text: string) => void;
  sendChatMessage: (threadId: string, text: string) => void;
  openOrCreateDm: (player: Player) => string;
  markThreadRead: (threadId: string) => void;
  updateBroadcast: (patch: Partial<BroadcastConfig>) => void;
  toggleFollow: (targetPlayerId: string) => void;
  updateCurrentUser: (patch: Partial<Player>) => void;
  registerAccount: (
    name: string,
    city: string,
    sport: 'badminton' | 'padel',
    hand: 'Kanan' | 'Kiri',
    joinCommunityId?: string
  ) => void;
  switchAccount: (playerId: string | null) => void;
  loginAsOwner: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  updateOwnerPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  markAllNotificationsRead: () => void;
  updatePrivacy: (patch: Partial<PrivacySettings>) => void;
  updateNotifPrefs: (patch: Partial<NotificationPrefs>) => void;
  setPlanTier: (tier: AppState['planTier']) => void;
  addBroadcastCredits: (amount: number) => void;
  createAdminAccount: (
    input: AdminFormInput & { playerId?: string }
  ) => { ok: boolean; error?: string; account?: CommunityAdminAccount };
  updateAdminAccount: (
    adminId: string,
    input: AdminFormInput
  ) => { ok: boolean; error?: string };
  updateAdminPermissions: (
    adminId: string,
    permissions: AdminPermissions
  ) => { ok: boolean; error?: string };
  updateAdminPackageAndRestrictions: (
    adminId: string,
    packageTier: PackageTier,
    restrictions: AdminRestrictions,
    broadcastQuotaMinutes: number
  ) => { ok: boolean; error?: string };
  toggleAdminStatus: (adminId: string) => { ok: boolean; error?: string };
  deleteAdminAccount: (adminId: string) => { ok: boolean; error?: string };
  createPlayerByAdmin: (
    input: PlayerFormInput
  ) => { ok: boolean; error?: string; player?: Player };
  updatePlayerByAdmin: (
    playerId: string,
    input: PlayerFormInput
  ) => { ok: boolean; error?: string };
  deletePlayerByAdmin: (playerId: string) => { ok: boolean; error?: string };
  approveCommunityJoinRequest: (
    communityId: string,
    reqId: string
  ) => { ok: boolean; error?: string };
  rejectCommunityJoinRequest: (
    communityId: string,
    reqId: string
  ) => { ok: boolean; error?: string };
  removeCommunityMember: (
    communityId: string,
    playerId: string
  ) => { ok: boolean; error?: string };
  clearStandingsAndHistory: () => { ok: boolean; error?: string };
  clearAllChats: () => { ok: boolean; error?: string };
  deleteChatThread: (threadId: string) => { ok: boolean; error?: string };
  clearOperationalData: (
    scope: 'mabars_rotasi' | 'social_media' | 'all_zero'
  ) => { ok: boolean; error?: string };
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function normalizeAdminAccounts(accounts: CommunityAdminAccount[]): CommunityAdminAccount[] {
  let ownerSeen = false;
  const normalized: CommunityAdminAccount[] = [];
  for (const acc of accounts) {
    const isPrimaryOwner = acc.id === APP_OWNER_ADMIN_ID || acc.playerId === APP_OWNER_PLAYER_ID || Boolean(acc.isAppOwner);
    if (isPrimaryOwner) {
      if (ownerSeen && acc.id !== APP_OWNER_ADMIN_ID) {
        continue;
      }
      ownerSeen = true;
    }
    const pkg = isPrimaryOwner ? 'Brand Komunitas' : acc.packageTier ?? getDefaultPackageForRole(acc.role, false);
    const plan = getPackagePlan(pkg);
    normalized.push({
      ...acc,
      email: isPrimaryOwner ? APP_OWNER_EMAIL : acc.email,
      isAppOwner: isPrimaryOwner ? true : acc.isAppOwner,
      isPlatformSuperAdmin: isPrimaryOwner ? true : acc.isPlatformSuperAdmin,
      permissions: isPrimaryOwner ? { ...ALL_PERMISSIONS } : acc.permissions,
      packageTier: pkg,
      broadcastQuotaMinutes: acc.broadcastQuotaMinutes ?? plan.broadcastQuotaMinutes,
      restrictions: acc.restrictions ?? getDefaultRestrictionsForPackage(pkg, isPrimaryOwner),
    });
  }
  return normalized;
}

function loadInitialState(): AppState {
  const seed = createSeedState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const savedTheme = localStorage.getItem('vskor-theme');
      if (savedTheme === 'dark' || savedTheme === 'light') {
        seed.theme = savedTheme;
      }
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        try {
          const legacyParsed = JSON.parse(legacyRaw) as Partial<AppState>;
          if (legacyParsed.ownerPasswordHash) {
            seed.ownerPasswordHash = legacyParsed.ownerPasswordHash;
          }
          if (legacyParsed.language === 'en' || legacyParsed.language === 'id') {
            seed.language = legacyParsed.language;
          }
        } catch {
          // Ignore invalid legacy JSON
        }
      }
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...seed,
      ...parsed,
      ownerEmail: parsed.ownerEmail ?? APP_OWNER_EMAIL,
      ownerPasswordHash: parsed.ownerPasswordHash ?? DEFAULT_OWNER_PASSWORD_HASH,
      broadcast: { ...seed.broadcast, ...(parsed.broadcast ?? {}) },
      privacy: { ...seed.privacy, ...(parsed.privacy ?? {}) },
      notifPrefs: { ...seed.notifPrefs, ...(parsed.notifPrefs ?? {}) },
      adminAccounts: normalizeAdminAccounts(parsed.adminAccounts ?? seed.adminAccounts),
      adminAuditLogs: parsed.adminAuditLogs ?? seed.adminAuditLogs,
    };
  } catch {
    return seed;
  }
}

function applyEloForMatch(players: Player[], fixture: MatchFixture): Player[] {
  if (!fixture.winner) return players;
  const winIds = fixture.winner === 'left' ? fixture.teamLeftIds : fixture.teamRightIds;
  const loseIds = fixture.winner === 'left' ? fixture.teamRightIds : fixture.teamLeftIds;
  const avgElo = (ids: string[]) => {
    const found = ids.map((id) => players.find((p) => p.id === id)?.elo ?? 1350);
    return found.length ? found.reduce((a, b) => a + b, 0) / found.length : 1350;
  };
  const winAvg = avgElo(winIds);
  const loseAvg = avgElo(loseIds);
  const expected = 1 / (1 + Math.pow(10, (loseAvg - winAvg) / 400));
  const delta = Math.max(6, Math.round(28 * (1 - expected)));

  let totalL = 0;
  let totalR = 0;
  if (fixture.sets.length > 0) {
    for (const s of fixture.sets) {
      totalL += s.left;
      totalR += s.right;
    }
  } else {
    totalL = fixture.scoreLeft;
    totalR = fixture.scoreRight;
  }
  const margin = Math.abs(totalL - totalR);

  return players.map((p) => {
    if (winIds.includes(p.id)) {
      const nextElo = p.elo + delta;
      return {
        ...p,
        elo: nextElo,
        tier: tierFromElo(nextElo),
        wins: p.wins + 1,
        pointsDiff: p.pointsDiff + margin,
        recentForm: [...p.recentForm.slice(-4), 'M'],
      };
    }
    if (loseIds.includes(p.id)) {
      const nextElo = Math.max(900, p.elo - delta);
      return {
        ...p,
        elo: nextElo,
        tier: tierFromElo(nextElo),
        losses: p.losses + 1,
        pointsDiff: p.pointsDiff - margin,
        recentForm: [...p.recentForm.slice(-4), 'K'],
      };
    }
    return p;
  });
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const ignoreBroadcastRef = useRef(false);

  // Sync theme to document root
  useEffect(() => {
    const isDark = state.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.setAttribute('data-theme', state.theme);
    try {
      localStorage.setItem('vskor-theme', state.theme);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', isDark ? '#070a10' : '#f4f7fb');
    } catch {
      // Ignore storage errors
    }
  }, [state.theme]);

  // Persist to localStorage & broadcast live score updates to TV / Overlay tabs
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
    if (!ignoreBroadcastRef.current && channelRef.current) {
      try {
        channelRef.current.postMessage({ type: 'SYNC_STATE', state });
      } catch {
        // Ignore clone issues
      }
    }
    ignoreBroadcastRef.current = false;
  }, [state]);

  // Listen to cross-tab BroadcastChannel & storage events
  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = ch;
      ch.onmessage = (ev) => {
        if (ev.data?.type === 'SYNC_STATE' && ev.data.state) {
          ignoreBroadcastRef.current = true;
          setState(ev.data.state as AppState);
        }
      };
      return () => {
        ch.close();
        channelRef.current = null;
      };
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          ignoreBroadcastRef.current = true;
          setState(JSON.parse(e.newValue) as AppState);
        } catch {
          // Ignore malformed JSON
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const notify = useCallback((text: string, kind: ToastItem['kind'] = 'ok') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, text, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setState(updater);
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const setLanguage = useCallback((language: Language) => {
    setState((prev) => ({ ...prev, language }));
  }, []);

  const getAllFixtures = useCallback((): MatchFixture[] => {
    const fromMabars = state.mabars.flatMap((m) => m.fixtures);
    return [state.instantMatch, ...fromMabars, ...state.matchHistory];
  }, [state.instantMatch, state.mabars, state.matchHistory]);

  const getFixtureById = useCallback(
    (id: string): MatchFixture | undefined => {
      if (state.instantMatch.id === id) return state.instantMatch;
      for (const m of state.mabars) {
        const hit = m.fixtures.find((f) => f.id === id);
        if (hit) return hit;
      }
      return state.matchHistory.find((f) => f.id === id);
    },
    [state.instantMatch, state.mabars, state.matchHistory]
  );

  const setInstantMatch = useCallback((fixture: MatchFixture) => {
    setState((prev) => ({ ...prev, instantMatch: fixture }));
  }, []);

  const updateFixture = useCallback((fixture: MatchFixture, pushHistoryIfDone = false) => {
    setState((prev) => {
      if (fixture.id === prev.instantMatch.id) {
        return { ...prev, instantMatch: fixture };
      }
      let matched = false;
      const mabars = prev.mabars.map((m) => {
        if (!m.fixtures.some((f) => f.id === fixture.id)) return m;
        matched = true;
        return {
          ...m,
          status: fixture.status === 'live' && m.status === 'terbuka' ? 'berlangsung' : m.status,
          fixtures: m.fixtures.map((f) => (f.id === fixture.id ? fixture : f)),
        };
      });
      if (!matched) return prev;
      let matchHistory = prev.matchHistory;
      if (pushHistoryIfDone && fixture.status === 'selesai' && !matchHistory.some((h) => h.id === fixture.id)) {
        matchHistory = [fixture, ...matchHistory];
      }
      return { ...prev, mabars, matchHistory };
    });
  }, []);

  const saveMatchToHistory = useCallback(
    (fixture: MatchFixture) => {
      const finalized: MatchFixture = {
        ...fixture,
        id: fixture.id === state.instantMatch.id ? makeId('hist') : fixture.id,
        status: 'selesai',
        winner:
          fixture.winner ??
          (fixture.scoreLeft >= fixture.scoreRight ? 'left' : 'right'),
        completedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        players: applyEloForMatch(prev.players, finalized),
        matchHistory: [finalized, ...prev.matchHistory.filter((h) => h.id !== finalized.id)],
      }));
      notify('Skor disimpan ke riwayat & poin diperbarui.');
    },
    [notify, state.instantMatch.id]
  );

  const toggleJoinMabar = useCallback(
    (mabarId: string) => {
      const uid = state.currentUserId;
      if (!uid) {
        notify('Masuk atau buat akun dulu untuk ikut mabar.', 'info');
        return;
      }
      const user = state.players.find((p) => p.id === uid);
      if (!user) return;

      let message = '';
      setState((prev) => ({
        ...prev,
        mabars: prev.mabars.map((m) => {
          if (m.id !== mabarId) return m;
          const exists = m.participants.find((pt) => pt.playerId === uid);
          if (exists) {
            message = `Kamu keluar dari ${m.title}.`;
            const remaining = m.participants.filter((pt) => pt.playerId !== uid);
            // Promote first waitlist if spot opened
            const activeCount = remaining.filter((pt) => pt.status === 'ikut').length;
            if (activeCount < m.maxSlots) {
              const idx = remaining.findIndex((pt) => pt.status === 'cadangan');
              if (idx >= 0) remaining[idx] = { ...remaining[idx], status: 'ikut' };
            }
            return { ...m, participants: remaining };
          }
          const activeCount = m.participants.filter((pt) => pt.status === 'ikut').length;
          const isWaitlist = activeCount >= m.maxSlots;
          const isWaived = user.isMonthlyMemberOf.includes(m.communityId);
          message = isWaitlist
            ? `Slot penuh. Kamu masuk daftar cadangan.`
            : `Berhasil bergabung ke ${m.title}.`;
          return {
            ...m,
            participants: [
              ...m.participants,
              {
                playerId: user.id,
                name: user.name,
                status: isWaitlist ? 'cadangan' : 'ikut',
                present: m.status === 'berlangsung' && !isWaitlist,
                paid: isWaived,
                isMemberWaived: isWaived,
              },
            ],
          };
        }),
      }));
      if (message) notify(message);
    },
    [notify, state.currentUserId, state.players]
  );

  const createMabar = useCallback(
    (mabar: MabarSession) => {
      setState((prev) => ({
        ...prev,
        mabars: [mabar, ...prev.mabars],
        chats: [
          {
            id: makeId('ch'),
            type: 'mabar',
            title: mabar.title,
            subtitle: `${mabar.participants.length} peserta · Chat sesi`,
            initials: initialsOf(mabar.title),
            accent: mabar.sport === 'padel' ? 'bg-blue-700' : 'bg-emerald-700',
            unread: 0,
            messages: [
              {
                id: makeId('cm'),
                senderId: 'system',
                senderName: 'Info Sesi',
                text: `Jadwal dibuat: ${mabar.venue}, ${mabar.date} pukul ${mabar.startTime}.`,
                time: 'Baru saja',
              },
            ],
          },
          ...prev.chats,
        ],
      }));
      notify('Jadwal Main Bareng berhasil dibuat.');
    },
    [notify]
  );

  const updateMabar = useCallback((mabarId: string, updater: (m: MabarSession) => MabarSession) => {
    setState((prev) => ({
      ...prev,
      mabars: prev.mabars.map((m) => (m.id === mabarId ? updater(m) : m)),
    }));
  }, []);

  const endMabarAndApplyStandings = useCallback(
    (mabarId: string) => {
      setState((prev) => {
        const target = prev.mabars.find((m) => m.id === mabarId);
        if (!target || target.status === 'selesai') return prev;
        let players = [...prev.players];
        const newHistory = [...prev.matchHistory];
        for (const fx of target.fixtures) {
          if (fx.status === 'selesai' && !newHistory.some((h) => h.id === fx.id)) {
            players = applyEloForMatch(players, fx);
            newHistory.unshift(fx);
          }
        }
        const presentIds = new Set(target.participants.filter((pt) => pt.present).map((pt) => pt.playerId));
        players = players.map((p) => (presentIds.has(p.id) ? { ...p, mabarCount: p.mabarCount + 1 } : p));
        return {
          ...prev,
          players,
          matchHistory: newHistory,
          mabars: prev.mabars.map((m) => (m.id === mabarId ? { ...m, status: 'selesai' } : m)),
        };
      });
      notify('Sesi mabar diakhiri. Klasemen dan riwayat telah diperbarui.');
    },
    [notify]
  );

  const updateCommunity = useCallback((communityId: string, updater: (c: Community) => Community) => {
    setState((prev) => ({
      ...prev,
      communities: prev.communities.map((c) => (c.id === communityId ? updater(c) : c)),
    }));
  }, []);

  const createCommunity = useCallback(
    (community: Community) => {
      const createCheck = canActorCreateCommunity(state.currentUserId, state.adminAccounts);
      if (!createCheck.allowed) {
        notify(createCheck.reason ?? 'Izin membuat komunitas dibatasi.', 'err');
        return { ok: false, error: createCheck.reason };
      }

      setState((prev) => {
        const creator = prev.players.find((p) => p.id === prev.currentUserId);
        const creatorHasCrossCommunityAccess = prev.adminAccounts.some(
          (a) =>
            a.playerId === prev.currentUserId &&
            a.status === 'aktif' &&
            (a.isAppOwner || a.isPlatformSuperAdmin)
        );
        const pendingPlatformAdmin = prev.adminAccounts.find(
          (a) =>
            a.playerId === prev.currentUserId &&
            a.status === 'aktif' &&
            a.communityId === 'platform' &&
            !a.isAppOwner
        );

        let nextAccounts = prev.adminAccounts;
        if (!creatorHasCrossCommunityAccess && creator) {
          if (pendingPlatformAdmin) {
            nextAccounts = prev.adminAccounts.map((a) =>
              a.id === pendingPlatformAdmin.id
                ? {
                    ...a,
                    communityId: community.id,
                    role: 'super_admin' as const,
                    permissions: { ...ALL_PERMISSIONS },
                    notes: a.notes || `Pendiri & admin ${community.name}.`,
                  }
                : a
            );
          } else {
            const creatorAdmin: CommunityAdminAccount = {
              id: makeId('adm'),
              playerId: creator.id,
              name: creator.name,
              email: `${creator.handle}@bscore.id`,
              handle: creator.handle,
              initials: creator.initials,
              accentColor: creator.accentColor,
              communityId: community.id,
              role: 'super_admin',
              status: 'aktif',
              isPlatformSuperAdmin: false,
              isAppOwner: false,
              packageTier: 'Pro Pemain',
              broadcastQuotaMinutes: getPackagePlan('Pro Pemain').broadcastQuotaMinutes,
              restrictions: getDefaultRestrictionsForPackage('Pro Pemain', false),
              permissions: { ...ALL_PERMISSIONS },
              notes: 'Pendiri komunitas.',
              lastActiveAt: 'Baru saja',
              createdAt: new Date().toISOString().slice(0, 10),
              createdBy: creator.name,
            };
            nextAccounts = [creatorAdmin, ...prev.adminAccounts];
          }
        }

        const auditEntry: AdminAuditEntry = {
          id: makeId('aud'),
          action: 'komunitas',
          actorName: creator?.name ?? 'Admin',
          targetName: community.name,
          communityId: community.id,
          communityName: community.name,
          detail: `Membuat komunitas baru (${community.sport === 'padel' ? 'Padel' : 'Badminton'} · ${community.city}).`,
          timestamp: formatAuditTimestamp(),
        };

        const nextCommunities = syncCommunitiesAdminIds(
          [community, ...prev.communities],
          nextAccounts
        );

        return {
          ...prev,
          communities: nextCommunities,
          adminAccounts: nextAccounts,
          adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
          players: prev.players.map((p) =>
            p.id === prev.currentUserId
              ? { ...p, communityIds: Array.from(new Set([...p.communityIds, community.id])) }
              : p
          ),
          chats: [
            {
              id: makeId('ch'),
              type: 'komunitas',
              title: community.name,
              subtitle: `${community.memberIds.length} anggota · Grup komunitas`,
              initials: initialsOf(community.name),
              accent: community.sport === 'padel' ? 'bg-blue-700' : 'bg-emerald-700',
              unread: 0,
              messages: [
                {
                  id: makeId('cm'),
                  senderId: 'system',
                  senderName: 'Info Klub',
                  text: `Selamat datang di grup resmi ${community.name}.`,
                  time: 'Baru saja',
                },
              ],
            },
            ...prev.chats,
          ],
        };
      });
      notify(`Komunitas ${community.name} berhasil dibuat.`);
      return { ok: true };
    },
    [notify, state.adminAccounts, state.currentUserId]
  );

  const updateCommunityDetails = useCallback(
    (communityId: string, input: CommunityFormInput) => {
      const comm = state.communities.find((c) => c.id === communityId);
      if (!comm) return { ok: false, error: 'Komunitas tidak ditemukan.' };
      if (!canActorEditCommunity(state.currentUserId, comm, state.adminAccounts)) {
        const err = 'Kamu tidak memiliki izin untuk mengedit komunitas ini.';
        notify(err, 'err');
        return { ok: false, error: err };
      }

      const check = validateCommunityInput(input);
      if (!check.valid) {
        const firstErr = Object.values(check.errors)[0] ?? 'Data komunitas belum valid.';
        return { ok: false, error: firstErr };
      }

      const actor = state.players.find((p) => p.id === state.currentUserId);
      const actorIsOwnerOrPlatform =
        isActorAppOwner(state.currentUserId, state.adminAccounts) ||
        state.adminAccounts.some(
          (a) => a.playerId === state.currentUserId && a.status === 'aktif' && a.isPlatformSuperAdmin
        );

      const cleanName = input.name.trim();
      const cleanShort =
        input.shortName?.trim() || cleanName.split(' ').slice(0, 2).join(' ');

      const auditEntry: AdminAuditEntry = {
        id: makeId('aud'),
        action: 'komunitas',
        actorName: actor?.name ?? 'Admin',
        targetName: cleanName,
        communityId,
        communityName: cleanName,
        detail: `Memperbarui profil komunitas (${input.city} · ${input.venue}).`,
        timestamp: formatAuditTimestamp(),
      };

      setState((prev) => ({
        ...prev,
        communities: prev.communities.map((c) =>
          c.id === communityId
            ? {
                ...c,
                name: cleanName,
                shortName: cleanShort,
                sport: input.sport,
                city: input.city.trim(),
                venue: input.venue.trim(),
                scheduleDays: input.scheduleDays.filter(Boolean),
                scheduleTime: input.scheduleTime.trim() || c.scheduleTime,
                levelLabel: input.levelLabel.trim() || c.levelLabel,
                about: input.about.trim() || c.about,
                currency: input.currency,
                monthlyFee: Math.max(0, Number(input.monthlyFee) || 0),
                verified: actorIsOwnerOrPlatform && input.verified !== undefined ? input.verified : c.verified,
              }
            : c
        ),
        mabars: prev.mabars.map((m) =>
          m.communityId === communityId ? { ...m, communityName: cleanName } : m
        ),
        adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
      }));

      notify(`Komunitas ${cleanName} berhasil diperbarui.`);
      return { ok: true };
    },
    [notify, state.adminAccounts, state.communities, state.currentUserId, state.players]
  );

  const deleteCommunity = useCallback(
    (communityId: string) => {
      const comm = state.communities.find((c) => c.id === communityId);
      if (!comm) return { ok: false, error: 'Komunitas tidak ditemukan.' };

      const guard = canActorDeleteCommunity(state.currentUserId, comm, state.adminAccounts);
      if (!guard.allowed) {
        notify(guard.reason ?? 'Penghapusan komunitas dibatasi.', 'err');
        return { ok: false, error: guard.reason };
      }

      const actor = state.players.find((p) => p.id === state.currentUserId);
      const auditEntry: AdminAuditEntry = {
        id: makeId('aud'),
        action: 'komunitas',
        actorName: actor?.name ?? 'Super Admin',
        targetName: comm.name,
        communityId,
        communityName: comm.name,
        detail: `Menghapus komunitas ${comm.name} beserta jadwal dan pengaturan pengurusnya.`,
        timestamp: formatAuditTimestamp(),
      };

      setState((prev) => {
        const remainingCommunities = prev.communities.filter((c) => c.id !== communityId);
        const fallbackCommId = remainingCommunities[0]?.id ?? 'platform';
        const nextAccounts = prev.adminAccounts
          .filter((a) => a.communityId !== communityId || Boolean(a.isAppOwner))
          .map((a) =>
            a.communityId === communityId && a.isAppOwner
              ? { ...a, communityId: fallbackCommId }
              : a
          );

        return {
          ...prev,
          communities: syncCommunitiesAdminIds(remainingCommunities, nextAccounts),
          adminAccounts: nextAccounts,
          mabars: prev.mabars.filter((m) => m.communityId !== communityId),
          players: prev.players.map((p) => ({
            ...p,
            communityIds: p.communityIds.filter((id) => id !== communityId),
            isMonthlyMemberOf: p.isMonthlyMemberOf.filter((id) => id !== communityId),
          })),
          adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
        };
      });

      notify(`Komunitas ${comm.name} berhasil dihapus.`);
      return { ok: true };
    },
    [notify, state.adminAccounts, state.communities, state.currentUserId, state.players]
  );

  const setCommunityCurrency = useCallback(
    (communityId: string, currency: Currency) => {
      updateCommunity(communityId, (c) => ({ ...c, currency }));
      notify(`Mata uang komunitas diubah ke ${currency}.`);
    },
    [notify, updateCommunity]
  );

  const setPadelEvent = useCallback((padelEvent: PadelEvent) => {
    setState((prev) => ({ ...prev, padelEvent }));
  }, []);

  const setRotationBoard = useCallback((rotationBoard: RotationBoard) => {
    setState((prev) => ({ ...prev, rotationBoard }));
  }, []);

  const enrollCoachClass = useCallback(
    (classId: string) => {
      const user = state.players.find((p) => p.id === state.currentUserId);
      const name = user?.name ?? 'Pemain Tamu';
      setState((prev) => ({
        ...prev,
        coaches: prev.coaches.map((c) => {
          if (c.id !== classId) return c;
          if (c.students.some((s) => s.name === name)) return c;
          if (c.enrolledCount >= c.maxStudents) return c;
          return {
            ...c,
            enrolledCount: c.enrolledCount + 1,
            students: [...c.students, { name, attended: 0, paid: false, note: 'Baru terdaftar.' }],
          };
        }),
      }));
      notify('Pendaftaran kelas latihan berhasil disimpan.');
    },
    [notify, state.currentUserId, state.players]
  );

  const createCoachClass = useCallback(
    (cls: CoachClass) => {
      setState((prev) => ({ ...prev, coaches: [cls, ...prev.coaches] }));
      notify(`Kelas "${cls.title}" berhasil dibuka.`);
    },
    [notify]
  );

  const updateCoachClass = useCallback((classId: string, updater: (c: CoachClass) => CoachClass) => {
    setState((prev) => ({
      ...prev,
      coaches: prev.coaches.map((c) => (c.id === classId ? updater(c) : c)),
    }));
  }, []);

  const updateRally = useCallback((clip: RallyClip) => {
    setState((prev) => ({
      ...prev,
      rallies: prev.rallies.map((r) => (r.id === clip.id ? clip : r)),
    }));
  }, []);

  const addRally = useCallback(
    (clip: RallyClip) => {
      setState((prev) => ({ ...prev, rallies: [clip, ...prev.rallies] }));
      notify('Klip video siap dianalisis.');
    },
    [notify]
  );

  const addFeedPost = useCallback(
    (post: Omit<AppState['feed'][number], 'id' | 'likes' | 'comments' | 'createdAt'>) => {
      setState((prev) => ({
        ...prev,
        feed: [
          { ...post, id: makeId('fp'), likes: [], comments: [], createdAt: 'Baru saja' },
          ...prev.feed,
        ],
      }));
      notify('Kiriman dibagikan ke Beranda.');
    },
    [notify]
  );

  const toggleFeedLike = useCallback((postId: string) => {
    setState((prev) => {
      const uid = prev.currentUserId ?? 'guest';
      return {
        ...prev,
        feed: prev.feed.map((post) => {
          if (post.id !== postId) return post;
          const liked = post.likes.includes(uid);
          return {
            ...post,
            likes: liked ? post.likes.filter((id) => id !== uid) : [...post.likes, uid],
          };
        }),
      };
    });
  }, []);

  const addFeedComment = useCallback((postId: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setState((prev) => {
      const user = prev.players.find((p) => p.id === prev.currentUserId);
      return {
        ...prev,
        feed: prev.feed.map((post) =>
          post.id === postId
            ? {
                ...post,
                comments: [
                  ...post.comments,
                  {
                    id: makeId('fc'),
                    authorId: user?.id ?? 'guest',
                    authorName: user?.name ?? 'Tamu',
                    text: clean,
                    createdAt: 'Baru saja',
                  },
                ],
              }
            : post
        ),
      };
    });
  }, []);

  const sendChatMessage = useCallback((threadId: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setState((prev) => {
      const user = prev.players.find((p) => p.id === prev.currentUserId);
      return {
        ...prev,
        chats: prev.chats.map((ch) =>
          ch.id === threadId
            ? {
                ...ch,
                unread: 0,
                messages: [
                  ...ch.messages,
                  {
                    id: makeId('cm'),
                    senderId: user?.id ?? 'guest',
                    senderName: user?.name.split(' ')[0] ?? 'Kamu',
                    text: clean,
                    time,
                  },
                ],
              }
            : ch
        ),
      };
    });
  }, []);

  const openOrCreateDm = useCallback(
    (player: Player): string => {
      const existing = state.chats.find((c) => c.type === 'dm' && c.targetPlayerId === player.id);
      if (existing) return existing.id;
      const id = makeId('ch');
      setState((prev) => ({
        ...prev,
        chats: [
          {
            id,
            type: 'dm',
            title: player.name,
            subtitle: `${player.tier} · ${player.city}`,
            initials: player.initials,
            accent: player.accentColor,
            targetPlayerId: player.id,
            unread: 0,
            messages: [],
          },
          ...prev.chats,
        ],
      }));
      return id;
    },
    [state.chats]
  );

  const markThreadRead = useCallback((threadId: string) => {
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => (c.id === threadId ? { ...c, unread: 0 } : c)),
    }));
  }, []);

  const updateBroadcast = useCallback((patch: Partial<BroadcastConfig>) => {
    setState((prev) => ({ ...prev, broadcast: { ...prev.broadcast, ...patch } }));
  }, []);

  const toggleFollow = useCallback((targetPlayerId: string) => {
    setState((prev) => {
      const uid = prev.currentUserId;
      if (!uid || uid === targetPlayerId) return prev;
      const me = prev.players.find((p) => p.id === uid);
      if (!me) return prev;
      const isFollowing = me.following.includes(targetPlayerId);
      return {
        ...prev,
        players: prev.players.map((p) => {
          if (p.id === uid) {
            return {
              ...p,
              following: isFollowing
                ? p.following.filter((id) => id !== targetPlayerId)
                : [...p.following, targetPlayerId],
            };
          }
          if (p.id === targetPlayerId) {
            return {
              ...p,
              followers: isFollowing
                ? p.followers.filter((id) => id !== uid)
                : [...p.followers, uid],
            };
          }
          return p;
        }),
      };
    });
  }, []);

  const updateCurrentUser = useCallback(
    (patch: Partial<Player>) => {
      setState((prev) => ({
        ...prev,
        players: prev.players.map((p) => (p.id === prev.currentUserId ? { ...p, ...patch } : p)),
      }));
      notify('Profil diperbarui.');
    },
    [notify]
  );

  const registerAccount = useCallback(
    (
      name: string,
      city: string,
      sport: 'badminton' | 'padel',
      hand: 'Kanan' | 'Kiri',
      joinCommunityId?: string
    ) => {
      const cleanName = name.trim();
      if (!cleanName) return;
      const cleanCity = city.trim() || 'Jakarta';
      const id = makeId('p');
      const newPlayer: Player = {
        id,
        name: cleanName,
        handle: cleanName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'pemain',
        initials: initialsOf(cleanName),
        accentColor: sport === 'padel' ? 'bg-blue-700' : 'bg-emerald-700',
        city: cleanCity,
        sport,
        tier: 'Rookie',
        grade: 'E',
        elo: 1200,
        wins: 0,
        losses: 0,
        pointsDiff: 0,
        mabarCount: 0,
        streakWeeks: 0,
        hand,
        playStyle: 'All-Rounder',
        bio: 'Anggota baru B-SCORE. Siap diajak mabar!',
        isMonthlyMemberOf: [],
        communityIds: [],
        followers: [],
        following: [],
        recentForm: [],
        stats: { power: 60, speed: 62, defense: 58, net: 59, stamina: 64, control: 60 },
      };

      const targetComm = joinCommunityId
        ? state.communities.find((c) => c.id === joinCommunityId)
        : undefined;

      setState((prev) => ({
        ...prev,
        players: [...prev.players, newPlayer],
        currentUserId: id,
        communities: targetComm
          ? prev.communities.map((c) =>
              c.id === targetComm.id
                ? {
                    ...c,
                    joinRequests: [
                      {
                        id: makeId('jr'),
                        playerId: id,
                        playerName: cleanName,
                        city: cleanCity,
                        sport,
                        level: 'Pemain Baru (Rookie)',
                        note: 'Mengajukan pendaftaran member saat mendaftar akun B-SCORE.',
                        createdAt: 'Baru saja',
                      },
                      ...c.joinRequests,
                    ],
                  }
                : c
            )
          : prev.communities,
        notifications: targetComm
          ? [
              {
                id: makeId('n'),
                title: 'Pendaftaran member baru',
                body: `${cleanName} mendaftar dan mengajukan gabung ke ${targetComm.name}.`,
                time: 'Baru saja',
                read: false,
                route: `/komunitas/${targetComm.id}`,
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      }));
      notify(
        targetComm
          ? `Selamat datang, ${cleanName}! Permintaan gabung ke ${targetComm.name} telah dikirim ke admin.`
          : `Selamat datang, ${cleanName}! Kartu pemainmu sudah aktif.`
      );
    },
    [notify, state.communities]
  );

  const switchAccount = useCallback(
    (playerId: string | null) => {
      setState((prev) => ({ ...prev, currentUserId: playerId }));
      notify(playerId ? 'Akun berhasil diganti.' : 'Kamu keluar ke mode tamu.', 'info');
    },
    [notify]
  );

  const loginAsOwner = useCallback(
    async (email: string, password: string) => {
      const ok = await verifyOwnerCredentials(
        email,
        password,
        state.ownerEmail ?? APP_OWNER_EMAIL,
        state.ownerPasswordHash ?? DEFAULT_OWNER_PASSWORD_HASH
      );
      if (!ok) {
        return { ok: false, error: 'Email atau password Super Admin tidak sesuai.' };
      }

      setState((prev) => ({
        ...prev,
        currentUserId: APP_OWNER_PLAYER_ID,
        adminAccounts: prev.adminAccounts.map((a) =>
          a.isAppOwner || a.id === APP_OWNER_ADMIN_ID
            ? { ...a, status: 'aktif', lastActiveAt: 'Baru saja' }
            : a
        ),
      }));
      notify('Berhasil masuk sebagai Super Admin Aplikasi.');
      return { ok: true };
    },
    [notify, state.ownerEmail, state.ownerPasswordHash]
  );

  const updateOwnerPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!isActorAppOwner(state.currentUserId, state.adminAccounts)) {
        return { ok: false, error: 'Hanya Super Admin pemilik aplikasi yang dapat mengubah password ini.' };
      }
      const validCurrent = await verifyOwnerCredentials(
        state.ownerEmail ?? APP_OWNER_EMAIL,
        currentPassword,
        state.ownerEmail ?? APP_OWNER_EMAIL,
        state.ownerPasswordHash ?? DEFAULT_OWNER_PASSWORD_HASH
      );
      if (!validCurrent) {
        return { ok: false, error: 'Password saat ini tidak sesuai.' };
      }
      if (newPassword.length < 8) {
        return { ok: false, error: 'Password baru minimal 8 karakter.' };
      }
      const nextHash = await hashOwnerPassword(newPassword);
      setState((prev) => ({ ...prev, ownerPasswordHash: nextHash }));
      notify('Password Super Admin Aplikasi berhasil diperbarui.');
      return { ok: true };
    },
    [notify, state.adminAccounts, state.currentUserId, state.ownerEmail, state.ownerPasswordHash]
  );

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const updatePrivacy = useCallback((patch: Partial<PrivacySettings>) => {
    setState((prev) => ({ ...prev, privacy: { ...prev.privacy, ...patch } }));
  }, []);

  const updateNotifPrefs = useCallback((patch: Partial<NotificationPrefs>) => {
    setState((prev) => ({ ...prev, notifPrefs: { ...prev.notifPrefs, ...patch } }));
  }, []);

  const setPlanTier = useCallback(
    (planTier: AppState['planTier']) => {
      setState((prev) => ({ ...prev, planTier }));
      notify(`Paket diubah ke ${planTier}.`);
    },
    [notify]
  );

  const addBroadcastCredits = useCallback(
    (amount: number) => {
      setState((prev) => ({
        ...prev,
        broadcast: { ...prev.broadcast, credits: prev.broadcast.credits + amount },
      }));
      notify(`+${amount} kredit siar ditambahkan.`);
    },
    [notify]
  );

  const formatAuditTimestamp = () => {
    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return `${date} ${time}`;
  };

  const createAdminAccount = useCallback(
    (input: AdminFormInput & { playerId?: string }) => {
      const quotaCheck = canActorCreateSubAdmin(
        state.currentUserId,
        input.communityId,
        state.adminAccounts,
        state.communities
      );
      if (!quotaCheck.allowed) {
        return { ok: false, error: quotaCheck.reason };
      }

      const check = validateAdminInput(input, state.adminAccounts);
      if (!check.valid) {
        const firstErr = Object.values(check.errors)[0] ?? 'Data akun admin belum valid.';
        return { ok: false, error: firstErr };
      }

      const actor = state.players.find((p) => p.id === state.currentUserId);
      const comm = state.communities.find((c) => c.id === input.communityId);
      const cleanName = input.name.trim();
      const cleanEmail = input.email.trim().toLowerCase();
      const cleanHandle = input.handle.trim().replace(/^@/, '').toLowerCase();
      const resolvedRole = resolveRoleForPermissions(input.role, input.permissions);
      const actorIsOwner = isActorAppOwner(state.currentUserId, state.adminAccounts);
      const actorCanPkg = canActorManagePackages(state.currentUserId, state.adminAccounts);
      const chosenPkg =
        actorCanPkg && input.packageTier
          ? input.packageTier
          : getDefaultPackageForRole(resolvedRole, false);
      const chosenPlan = getPackagePlan(chosenPkg);
      const chosenRestrictions =
        actorCanPkg && input.restrictions
          ? input.restrictions
          : getDefaultRestrictionsForPackage(chosenPkg, false);

      const linkedPlayer = input.playerId
        ? state.players.find((p) => p.id === input.playerId)
        : undefined;
      const newPlayerId = linkedPlayer ? linkedPlayer.id : makeId('p');
      const accentPalette = [
        'bg-emerald-700',
        'bg-sky-700',
        'bg-indigo-700',
        'bg-teal-700',
        'bg-amber-700',
        'bg-rose-700',
      ];
      const chosenAccent =
        linkedPlayer?.accentColor ??
        accentPalette[state.adminAccounts.length % accentPalette.length];

      const newAccount: CommunityAdminAccount = {
        id: makeId('adm'),
        playerId: newPlayerId,
        name: cleanName,
        email: cleanEmail,
        handle: cleanHandle,
        phone: input.phone?.trim() || undefined,
        initials: initialsOf(cleanName),
        accentColor: chosenAccent,
        communityId: input.communityId,
        role: resolvedRole,
        status: input.status,
        isPlatformSuperAdmin: actorIsOwner ? Boolean(input.isPlatformSuperAdmin) : false,
        packageTier: chosenPkg,
        broadcastQuotaMinutes:
          actorCanPkg && typeof input.broadcastQuotaMinutes === 'number'
            ? Math.max(0, input.broadcastQuotaMinutes)
            : chosenPlan.broadcastQuotaMinutes,
        restrictions: chosenRestrictions,
        permissions: { ...input.permissions },
        notes: input.notes?.trim() || undefined,
        lastActiveAt: input.status === 'aktif' ? 'Baru saja' : 'Belum aktif',
        createdAt: new Date().toISOString().slice(0, 10),
        createdBy: actor?.name ?? 'Admin',
      };

      const auditEntry: AdminAuditEntry = {
        id: makeId('aud'),
        action: 'tambah',
        actorName: actor?.name ?? 'Admin',
        targetName: cleanName,
        communityId: input.communityId,
        communityName: comm?.name ?? input.communityId,
        detail: `Menambahkan akun admin ${getRoleLabel(resolvedRole)} (${countGrantedPermissions(input.permissions)}/10 izin · Paket ${chosenPkg}).`,
        timestamp: formatAuditTimestamp(),
      };

      setState((prev) => {
        const nextAccounts = [newAccount, ...prev.adminAccounts];
        const nextPlayers = linkedPlayer
          ? prev.players.map((p) =>
              p.id === linkedPlayer.id
                ? { ...p, communityIds: Array.from(new Set([...p.communityIds, input.communityId])) }
                : p
            )
          : [
              ...prev.players,
              {
                id: newPlayerId,
                name: cleanName,
                handle: cleanHandle,
                initials: initialsOf(cleanName),
                accentColor: chosenAccent,
                city: comm?.city ?? 'Jakarta',
                sport: comm?.sport ?? 'badminton',
                tier: 'Silver' as const,
                grade: 'D' as const,
                elo: 1300,
                wins: 0,
                losses: 0,
                pointsDiff: 0,
                mabarCount: 0,
                streakWeeks: 1,
                hand: 'Kanan' as const,
                playStyle: 'Pengurus Komunitas',
                bio: `${getRoleLabel(resolvedRole)} di ${comm?.name ?? 'komunitas B-SCORE'}.`,
                verified: resolvedRole === 'super_admin' || resolvedRole === 'ketua',
                isMonthlyMemberOf: [],
                communityIds: [input.communityId],
                followers: [],
                following: [],
                recentForm: [],
                stats: { power: 68, speed: 68, defense: 68, net: 68, stamina: 70, control: 70 },
              },
            ];

        return {
          ...prev,
          players: nextPlayers,
          adminAccounts: nextAccounts,
          communities: syncCommunitiesAdminIds(prev.communities, nextAccounts),
          adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
        };
      });

      notify(`Akun admin ${cleanName} berhasil ditambahkan.`);
      return { ok: true, account: newAccount };
    },
    [notify, state.adminAccounts, state.communities, state.currentUserId, state.players]
  );

  const updateAdminAccount = useCallback(
    (adminId: string, input: AdminFormInput) => {
      const target = state.adminAccounts.find((a) => a.id === adminId);
      if (!target) return { ok: false, error: 'Akun admin tidak ditemukan.' };
      if (!canActorManageTarget(state.currentUserId, target, state.adminAccounts, state.communities)) {
        return { ok: false, error: 'Kamu tidak memiliki wewenang untuk mengubah akun admin ini.' };
      }

      const check = validateAdminInput(input, state.adminAccounts, adminId);
      if (!check.valid) {
        const firstErr = Object.values(check.errors)[0] ?? 'Data akun admin belum valid.';
        return { ok: false, error: firstErr };
      }

      if (
        (target.status === 'aktif' && input.status !== 'aktif') ||
        (target.permissions.manageAdmins && !input.permissions.manageAdmins) ||
        (target.isPlatformSuperAdmin && !input.isPlatformSuperAdmin)
      ) {
        const guard = canDeleteOrDeactivateAdmin(target, state.adminAccounts, 'deactivate');
        if (!guard.allowed) {
          return { ok: false, error: guard.reason };
        }
      }

      const actor = state.players.find((p) => p.id === state.currentUserId);
      const comm = state.communities.find((c) => c.id === input.communityId);
      const cleanName = input.name.trim();
      const cleanEmail = target.isAppOwner ? target.email : input.email.trim().toLowerCase();
      const cleanHandle = input.handle.trim().replace(/^@/, '').toLowerCase();
      const resolvedRole = target.isAppOwner
        ? 'super_admin'
        : resolveRoleForPermissions(input.role, input.permissions);
      const actorIsOwner = isActorAppOwner(state.currentUserId, state.adminAccounts);
      const actorCanPkg = canActorManagePackages(state.currentUserId, state.adminAccounts);

      const nextPkg = target.isAppOwner
        ? 'Brand Komunitas'
        : actorCanPkg && input.packageTier
        ? input.packageTier
        : getEffectivePackage(target);
      const nextQuota =
        actorCanPkg && typeof input.broadcastQuotaMinutes === 'number'
          ? Math.max(0, input.broadcastQuotaMinutes)
          : target.broadcastQuotaMinutes ?? getPackagePlan(nextPkg).broadcastQuotaMinutes;
      const nextRestrictions = target.isAppOwner
        ? getDefaultRestrictionsForPackage('Brand Komunitas', true)
        : actorCanPkg && input.restrictions
        ? input.restrictions
        : getEffectiveRestrictions(target);

      const auditEntry: AdminAuditEntry = {
        id: makeId('aud'),
        action: 'ubah',
        actorName: actor?.name ?? 'Admin',
        targetName: cleanName,
        communityId: input.communityId,
        communityName: comm?.name ?? input.communityId,
        detail: `Memperbarui profil & hak akses ke ${getRoleLabel(resolvedRole)} (${countGrantedPermissions(input.permissions)}/10 izin, paket ${nextPkg}, status ${input.status}).`,
        timestamp: formatAuditTimestamp(),
      };

      setState((prev) => {
        const nextAccounts = prev.adminAccounts.map((a) =>
          a.id === adminId
            ? {
                ...a,
                name: cleanName,
                email: cleanEmail,
                handle: cleanHandle,
                phone: input.phone?.trim() || undefined,
                initials: initialsOf(cleanName),
                communityId: input.communityId,
                role: resolvedRole,
                status: target.isAppOwner ? 'aktif' : input.status,
                isPlatformSuperAdmin: target.isAppOwner
                  ? true
                  : actorIsOwner
                  ? Boolean(input.isPlatformSuperAdmin)
                  : target.isPlatformSuperAdmin,
                packageTier: nextPkg,
                broadcastQuotaMinutes: nextQuota,
                restrictions: nextRestrictions,
                permissions: target.isAppOwner ? { ...ALL_PERMISSIONS } : { ...input.permissions },
                notes: input.notes?.trim() || undefined,
              }
            : a
        );
        return {
          ...prev,
          adminAccounts: nextAccounts,
          communities: syncCommunitiesAdminIds(prev.communities, nextAccounts),
          adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
        };
      });

      notify(`Akun admin ${cleanName} berhasil diperbarui.`);
      return { ok: true };
    },
    [notify, state.adminAccounts, state.communities, state.currentUserId, state.players]
  );

  const updateAdminPermissions = useCallback(
    (adminId: string, permissions: AdminPermissions) => {
      const target = state.adminAccounts.find((a) => a.id === adminId);
      if (!target) return { ok: false, error: 'Akun admin tidak ditemukan.' };
      if (!canActorManageTarget(state.currentUserId, target, state.adminAccounts, state.communities)) {
        return { ok: false, error: 'Kamu tidak memiliki wewenang untuk mengubah hak akses admin ini.' };
      }
      if (target.isAppOwner) {
        return { ok: false, error: 'Hak akses Super Admin utama pemilik aplikasi selalu penuh.' };
      }
      if (countGrantedPermissions(permissions) === 0) {
        return { ok: false, error: 'Minimal 1 hak akses harus tetap aktif.' };
      }
      if (target.permissions.manageAdmins && !permissions.manageAdmins) {
        const guard = canDeleteOrDeactivateAdmin(target, state.adminAccounts, 'deactivate');
        if (!guard.allowed) return { ok: false, error: guard.reason };
      }

      const actor = state.players.find((p) => p.id === state.currentUserId);
      const comm = state.communities.find((c) => c.id === target.communityId);
      const resolvedRole = resolveRoleForPermissions(target.role, permissions);

      const auditEntry: AdminAuditEntry = {
        id: makeId('aud'),
        action: 'izin',
        actorName: actor?.name ?? 'Admin',
        targetName: target.name,
        communityId: target.communityId,
        communityName: comm?.name ?? target.communityId,
        detail: `Mengubah matriks izin menjadi ${getRoleLabel(resolvedRole)} (${countGrantedPermissions(permissions)}/10 izin aktif).`,
        timestamp: formatAuditTimestamp(),
      };

      setState((prev) => ({
        ...prev,
        adminAccounts: prev.adminAccounts.map((a) =>
          a.id === adminId ? { ...a, role: resolvedRole, permissions: { ...permissions } } : a
        ),
        adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
      }));

      notify(`Hak akses ${target.name} diperbarui.`);
      return { ok: true };
    },
    [notify, state.adminAccounts, state.communities, state.currentUserId, state.players]
  );

  const updateAdminPackageAndRestrictions = useCallback(
    (
      adminId: string,
      packageTier: PackageTier,
      restrictions: AdminRestrictions,
      broadcastQuotaMinutes: number
    ) => {
      if (!canActorManagePackages(state.currentUserId, state.adminAccounts)) {
        const err = 'Hanya Super Admin Aplikasi yang dapat mengatur paket & pembatasan admin.';
        notify(err, 'err');
        return { ok: false, error: err };
      }
      const target = state.adminAccounts.find((a) => a.id === adminId);
      if (!target) return { ok: false, error: 'Akun admin tidak ditemukan.' };
      if (target.isAppOwner) {
        return { ok: false, error: 'Akun pemilik aplikasi selalu memakai paket penuh tanpa batasan.' };
      }

      const actor = state.players.find((p) => p.id === state.currentUserId);
      const comm = state.communities.find((c) => c.id === target.communityId);
      const safeQuota = Math.max(0, Math.round(broadcastQuotaMinutes));

      const auditEntry: AdminAuditEntry = {
        id: makeId('aud'),
        action: 'paket',
        actorName: actor?.name ?? 'Super Admin',
        targetName: target.name,
        communityId: target.communityId,
        communityName: comm?.name ?? target.communityId,
        detail: `Mengatur paket ${packageTier} (kuota ${safeQuota} mnt, maks ${restrictions.maxSubAdmins} sub-admin, ${restrictions.blockedFeatures.length} fitur dibatasi).`,
        timestamp: formatAuditTimestamp(),
      };

      setState((prev) => ({
        ...prev,
        adminAccounts: prev.adminAccounts.map((a) =>
          a.id === adminId
            ? {
                ...a,
                packageTier,
                broadcastQuotaMinutes: safeQuota,
                restrictions: { ...restrictions, blockedFeatures: [...restrictions.blockedFeatures] },
              }
            : a
        ),
        adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
      }));

      notify(`Paket & batasan ${target.name} diperbarui (${packageTier}).`);
      return { ok: true };
    },
    [notify, state.adminAccounts, state.communities, state.currentUserId, state.players]
  );

  const toggleAdminStatus = useCallback(
    (adminId: string) => {
      const target = state.adminAccounts.find((a) => a.id === adminId);
      if (!target) return { ok: false, error: 'Akun admin tidak ditemukan.' };
      if (!canActorManageTarget(state.currentUserId, target, state.adminAccounts, state.communities)) {
        const err = 'Kamu tidak memiliki wewenang untuk mengubah status admin ini.';
        notify(err, 'err');
        return { ok: false, error: err };
      }
      const nextStatus = target.status === 'aktif' ? 'nonaktif' : 'aktif';
      if (nextStatus === 'nonaktif') {
        const guard = canDeleteOrDeactivateAdmin(target, state.adminAccounts, 'deactivate');
        if (!guard.allowed) {
          notify(guard.reason ?? 'Tidak dapat menonaktifkan admin ini.', 'err');
          return { ok: false, error: guard.reason };
        }
      }

      const actor = state.players.find((p) => p.id === state.currentUserId);
      const comm = state.communities.find((c) => c.id === target.communityId);

      const auditEntry: AdminAuditEntry = {
        id: makeId('aud'),
        action: 'status',
        actorName: actor?.name ?? 'Admin',
        targetName: target.name,
        communityId: target.communityId,
        communityName: comm?.name ?? target.communityId,
        detail: `Mengubah status akun menjadi ${nextStatus === 'aktif' ? 'Aktif' : 'Nonaktif'}.`,
        timestamp: formatAuditTimestamp(),
      };

      setState((prev) => {
        const nextAccounts = prev.adminAccounts.map((a) =>
          a.id === adminId
            ? {
                ...a,
                status: nextStatus as CommunityAdminAccount['status'],
                lastActiveAt: nextStatus === 'aktif' ? 'Baru saja' : a.lastActiveAt,
              }
            : a
        );
        return {
          ...prev,
          adminAccounts: nextAccounts,
          communities: syncCommunitiesAdminIds(prev.communities, nextAccounts),
          adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
        };
      });

      notify(
        `${target.name} sekarang ${nextStatus === 'aktif' ? 'aktif' : 'dinonaktifkan'}.`,
        nextStatus === 'aktif' ? 'ok' : 'info'
      );
      return { ok: true };
    },
    [notify, state.adminAccounts, state.communities, state.currentUserId, state.players]
  );

  const deleteAdminAccount = useCallback(
    (adminId: string) => {
      const target = state.adminAccounts.find((a) => a.id === adminId);
      if (!target) return { ok: false, error: 'Akun admin tidak ditemukan.' };
      if (!canActorManageTarget(state.currentUserId, target, state.adminAccounts, state.communities)) {
        const err = 'Kamu tidak memiliki wewenang untuk menghapus admin ini.';
        notify(err, 'err');
        return { ok: false, error: err };
      }

      const guard = canDeleteOrDeactivateAdmin(target, state.adminAccounts, 'delete');
      if (!guard.allowed) {
        notify(guard.reason ?? 'Tidak dapat menghapus admin ini.', 'err');
        return { ok: false, error: guard.reason };
      }

      const actor = state.players.find((p) => p.id === state.currentUserId);
      const comm = state.communities.find((c) => c.id === target.communityId);

      const auditEntry: AdminAuditEntry = {
        id: makeId('aud'),
        action: 'hapus',
        actorName: actor?.name ?? 'Admin',
        targetName: target.name,
        communityId: target.communityId,
        communityName: comm?.name ?? target.communityId,
        detail: `Menghapus akun admin (${getRoleLabel(target.role)}) dari ${comm?.name ?? 'komunitas'}.`,
        timestamp: formatAuditTimestamp(),
      };

      setState((prev) => {
        const nextAccounts = prev.adminAccounts.filter((a) => a.id !== adminId);
        return {
          ...prev,
          adminAccounts: nextAccounts,
          communities: syncCommunitiesAdminIds(prev.communities, nextAccounts),
          adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
        };
      });

      notify(`Akun admin ${target.name} telah dihapus.`);
      return { ok: true };
    },
    [notify, state.adminAccounts, state.communities, state.currentUserId, state.players]
  );

  const createPlayerByAdmin = useCallback(
    (input: PlayerFormInput) => {
      if (!canActorManagePlayers(state.currentUserId, state.adminAccounts)) {
        return { ok: false, error: 'Hanya Super Admin Aplikasi yang dapat mengelola daftar pemain.' };
      }
      const check = validatePlayerInput(input, state.players);
      if (!check.valid) {
        const firstErr = Object.values(check.errors)[0] ?? 'Data pemain belum valid.';
        return { ok: false, error: firstErr };
      }
      const actor = state.players.find((p) => p.id === state.currentUserId);
      const cleanName = input.name.trim();
      const cleanHandle = input.handle.trim().replace(/^@/, '').toLowerCase();
      const cleanElo = Math.max(100, Math.min(4000, Math.round(Number(input.elo) || 1200)));
      const newPlayer: Player = {
        id: makeId('p'),
        name: cleanName,
        handle: cleanHandle,
        initials: initialsOf(cleanName),
        accentColor: input.sport === 'padel' ? 'bg-blue-700' : 'bg-emerald-700',
        city: input.city.trim(),
        sport: input.sport,
        tier: input.tier ?? tierFromElo(cleanElo),
        grade: input.grade,
        elo: cleanElo,
        wins: Math.max(0, Math.round(Number(input.wins) || 0)),
        losses: Math.max(0, Math.round(Number(input.losses) || 0)),
        pointsDiff: Math.round(Number(input.pointsDiff) || 0),
        mabarCount: Math.max(0, Math.round(Number(input.mabarCount) || 0)),
        streakWeeks: 0,
        hand: input.hand,
        playStyle: input.playStyle.trim() || 'All-Rounder',
        bio: input.bio.trim() || 'Pemain terdaftar di B-SCORE.',
        verified: Boolean(input.verified),
        isMonthlyMemberOf: [],
        communityIds: [],
        followers: [],
        following: [],
        recentForm: [],
        stats: { power: 68, speed: 68, defense: 68, net: 68, stamina: 70, control: 70 },
      };

      const auditEntry: AdminAuditEntry = {
        id: makeId('aud'),
        action: 'pemain',
        actorName: actor?.name ?? 'Super Admin',
        targetName: cleanName,
        communityId: 'platform',
        communityName: 'Seluruh Aplikasi',
        detail: `Menambahkan pemain baru (@${cleanHandle} · ${input.city.trim()} · ELO ${cleanElo}).`,
        timestamp: formatAuditTimestamp(),
      };

      setState((prev) => ({
        ...prev,
        players: [...prev.players, newPlayer],
        adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
      }));

      notify(`Pemain ${cleanName} berhasil ditambahkan.`);
      return { ok: true, player: newPlayer };
    },
    [notify, state.adminAccounts, state.currentUserId, state.players]
  );

  const updatePlayerByAdmin = useCallback(
    (playerId: string, input: PlayerFormInput) => {
      if (!canActorManagePlayers(state.currentUserId, state.adminAccounts)) {
        return { ok: false, error: 'Hanya Super Admin Aplikasi yang dapat mengedit daftar pemain.' };
      }
      const target = state.players.find((p) => p.id === playerId);
      if (!target) return { ok: false, error: 'Pemain tidak ditemukan.' };

      const check = validatePlayerInput(input, state.players, playerId);
      if (!check.valid) {
        const firstErr = Object.values(check.errors)[0] ?? 'Data pemain belum valid.';
        return { ok: false, error: firstErr };
      }

      const actor = state.players.find((p) => p.id === state.currentUserId);
      const cleanName = input.name.trim();
      const cleanHandle = input.handle.trim().replace(/^@/, '').toLowerCase();
      const cleanElo = Math.max(100, Math.min(4000, Math.round(Number(input.elo) || 1200)));

      const auditEntry: AdminAuditEntry = {
        id: makeId('aud'),
        action: 'pemain',
        actorName: actor?.name ?? 'Super Admin',
        targetName: cleanName,
        communityId: 'platform',
        communityName: 'Seluruh Aplikasi',
        detail: `Memperbarui data pemain (${input.tier} · ELO ${cleanElo} · ${input.city.trim()}).`,
        timestamp: formatAuditTimestamp(),
      };

      setState((prev) => ({
        ...prev,
        players: prev.players.map((p) =>
          p.id === playerId
            ? {
                ...p,
                name: cleanName,
                handle: cleanHandle,
                initials: initialsOf(cleanName),
                city: input.city.trim(),
                sport: input.sport,
                hand: input.hand,
                tier: input.tier,
                grade: input.grade,
                elo: cleanElo,
                wins: Math.max(0, Math.round(Number(input.wins) || 0)),
                losses: Math.max(0, Math.round(Number(input.losses) || 0)),
                pointsDiff: Math.round(Number(input.pointsDiff) || 0),
                mabarCount: Math.max(0, Math.round(Number(input.mabarCount) || 0)),
                playStyle: input.playStyle.trim() || p.playStyle,
                bio: input.bio.trim() || p.bio,
                verified: playerId === APP_OWNER_PLAYER_ID ? true : Boolean(input.verified),
              }
            : p
        ),
        adminAccounts: prev.adminAccounts.map((a) =>
          a.playerId === playerId
            ? {
                ...a,
                name: cleanName,
                handle: cleanHandle,
                initials: initialsOf(cleanName),
              }
            : a
        ),
        adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
      }));

      notify(`Data pemain ${cleanName} berhasil diperbarui.`);
      return { ok: true };
    },
    [notify, state.adminAccounts, state.currentUserId, state.players]
  );

  const deletePlayerByAdmin = useCallback(
    (playerId: string) => {
      if (!canActorManagePlayers(state.currentUserId, state.adminAccounts)) {
        const err = 'Hanya Super Admin Aplikasi yang dapat menghapus pemain.';
        notify(err, 'err');
        return { ok: false, error: err };
      }
      const target = state.players.find((p) => p.id === playerId);
      if (!target) return { ok: false, error: 'Pemain tidak ditemukan.' };

      const guard = canDeletePlayer(playerId, APP_OWNER_PLAYER_ID);
      if (!guard.allowed) {
        notify(guard.reason ?? 'Pemain ini tidak dapat dihapus.', 'err');
        return { ok: false, error: guard.reason };
      }

      const actor = state.players.find((p) => p.id === state.currentUserId);
      const auditEntry: AdminAuditEntry = {
        id: makeId('aud'),
        action: 'pemain',
        actorName: actor?.name ?? 'Super Admin',
        targetName: target.name,
        communityId: 'platform',
        communityName: 'Seluruh Aplikasi',
        detail: `Menghapus pemain ${target.name} (@${target.handle}) dari daftar aplikasi.`,
        timestamp: formatAuditTimestamp(),
      };

      setState((prev) => {
        const nextAccounts = prev.adminAccounts.filter(
          (a) => a.playerId !== playerId || Boolean(a.isAppOwner)
        );
        const prunedCommunities = syncCommunitiesAdminIds(
          pruneDeletedPlayerFromCommunities(prev.communities, playerId),
          nextAccounts
        );
        const nextPlayers = prev.players
          .filter((p) => p.id !== playerId)
          .map((p) => ({
            ...p,
            followers: p.followers.filter((id) => id !== playerId),
            following: p.following.filter((id) => id !== playerId),
          }));

        return {
          ...prev,
          currentUserId: prev.currentUserId === playerId ? null : prev.currentUserId,
          players: nextPlayers,
          adminAccounts: nextAccounts,
          communities: prunedCommunities,
          mabars: pruneDeletedPlayerFromMabars(prev.mabars, playerId),
          chats: prev.chats.filter((ch) => ch.targetPlayerId !== playerId),
          privacy: {
            ...prev.privacy,
            blockedPlayerIds: prev.privacy.blockedPlayerIds.filter((id) => id !== playerId),
          },
          adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
        };
      });

      notify(`Pemain ${target.name} telah dihapus.`);
      return { ok: true };
    },
    [notify, state.adminAccounts, state.currentUserId, state.players]
  );

  const approveCommunityJoinRequest = useCallback(
    (communityId: string, reqId: string) => {
      const comm = state.communities.find((c) => c.id === communityId);
      if (!comm) return { ok: false, error: 'Komunitas tidak ditemukan.' };
      const req = comm.joinRequests.find((r) => r.id === reqId);
      if (!req) return { ok: false, error: 'Permintaan gabung tidak ditemukan.' };

      const actorIsOwner = isActorAppOwner(state.currentUserId, state.adminAccounts);
      const actorHasAccess =
        actorIsOwner ||
        state.adminAccounts.some(
          (a) =>
            a.playerId === state.currentUserId &&
            a.status === 'aktif' &&
            (a.isPlatformSuperAdmin ||
              (a.communityId === communityId &&
                (a.permissions.manageJoinRequests || a.permissions.manageMembers)))
        ) ||
        (state.currentUserId ? comm.adminIds.includes(state.currentUserId) : false);

      if (!actorHasAccess) {
        const err = 'Kamu tidak memiliki izin untuk menerima pendaftaran member.';
        notify(err, 'err');
        return { ok: false, error: err };
      }

      const existingPlayer = req.playerId
        ? state.players.find((p) => p.id === req.playerId)
        : undefined;
      const targetPlayerId = existingPlayer ? existingPlayer.id : makeId('p');
      const actor = state.players.find((p) => p.id === state.currentUserId);

      const auditEntry: AdminAuditEntry = {
        id: makeId('aud'),
        action: 'tambah',
        actorName: actor?.name ?? 'Admin',
        targetName: req.playerName,
        communityId: comm.id,
        communityName: comm.name,
        detail: `Menerima pendaftaran member baru di ${comm.name}.`,
        timestamp: formatAuditTimestamp(),
      };

      setState((prev) => ({
        ...prev,
        players: existingPlayer
          ? prev.players.map((p) =>
              p.id === existingPlayer.id
                ? { ...p, communityIds: Array.from(new Set([...p.communityIds, comm.id])) }
                : p
            )
          : [
              ...prev.players,
              {
                id: targetPlayerId,
                name: req.playerName,
                handle:
                  req.playerName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'member',
                initials: initialsOf(req.playerName),
                accentColor: comm.sport === 'padel' ? 'bg-blue-700' : 'bg-emerald-700',
                city: req.city,
                sport: req.sport ?? comm.sport,
                tier: 'Rookie',
                grade: 'E',
                elo: 1200,
                wins: 0,
                losses: 0,
                pointsDiff: 0,
                mabarCount: 0,
                streakWeeks: 0,
                hand: 'Kanan',
                playStyle: 'All-Rounder',
                bio: `Anggota baru ${comm.name}.`,
                isMonthlyMemberOf: [],
                communityIds: [comm.id],
                followers: [],
                following: [],
                recentForm: [],
                stats: { power: 65, speed: 66, defense: 64, net: 64, stamina: 67, control: 65 },
              },
            ],
        communities: prev.communities.map((c) =>
          c.id === comm.id
            ? {
                ...c,
                memberIds: Array.from(new Set([...c.memberIds, targetPlayerId])),
                joinRequests: c.joinRequests.filter((r) => r.id !== reqId),
              }
            : c
        ),
        adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
      }));

      notify(`${req.playerName} resmi diterima menjadi member ${comm.name}.`);
      return { ok: true };
    },
    [notify, state.adminAccounts, state.communities, state.currentUserId, state.players]
  );

  const rejectCommunityJoinRequest = useCallback(
    (communityId: string, reqId: string) => {
      const comm = state.communities.find((c) => c.id === communityId);
      if (!comm) return { ok: false, error: 'Komunitas tidak ditemukan.' };
      const req = comm.joinRequests.find((r) => r.id === reqId);
      if (!req) return { ok: false, error: 'Permintaan gabung tidak ditemukan.' };

      const actorHasAccess =
        isActorAppOwner(state.currentUserId, state.adminAccounts) ||
        state.adminAccounts.some(
          (a) =>
            a.playerId === state.currentUserId &&
            a.status === 'aktif' &&
            (a.isPlatformSuperAdmin ||
              (a.communityId === communityId &&
                (a.permissions.manageJoinRequests || a.permissions.manageMembers)))
        ) ||
        (state.currentUserId ? comm.adminIds.includes(state.currentUserId) : false);

      if (!actorHasAccess) {
        const err = 'Kamu tidak memiliki izin untuk menolak pendaftaran member.';
        notify(err, 'err');
        return { ok: false, error: err };
      }

      setState((prev) => ({
        ...prev,
        communities: prev.communities.map((c) =>
          c.id === comm.id
            ? { ...c, joinRequests: c.joinRequests.filter((r) => r.id !== reqId) }
            : c
        ),
      }));
      notify(`Permintaan gabung ${req.playerName} ditolak.`, 'info');
      return { ok: true };
    },
    [notify, state.adminAccounts, state.communities, state.currentUserId]
  );

  const removeCommunityMember = useCallback(
    (communityId: string, playerId: string) => {
      const comm = state.communities.find((c) => c.id === communityId);
      if (!comm) return { ok: false, error: 'Komunitas tidak ditemukan.' };
      if (playerId === APP_OWNER_PLAYER_ID) {
        const err = 'Pemilik aplikasi tidak dapat dikeluarkan dari daftar secara paksa.';
        notify(err, 'err');
        return { ok: false, error: err };
      }
      const target = state.players.find((p) => p.id === playerId);
      const actorHasAccess =
        isActorAppOwner(state.currentUserId, state.adminAccounts) ||
        state.adminAccounts.some(
          (a) =>
            a.playerId === state.currentUserId &&
            a.status === 'aktif' &&
            (a.isPlatformSuperAdmin ||
              (a.communityId === communityId && a.permissions.manageMembers))
        ) ||
        (state.currentUserId ? comm.adminIds.includes(state.currentUserId) : false);

      if (!actorHasAccess) {
        const err = 'Kamu tidak memiliki izin mengeluarkan anggota komunitas.';
        notify(err, 'err');
        return { ok: false, error: err };
      }

      setState((prev) => ({
        ...prev,
        communities: prev.communities.map((c) =>
          c.id === communityId
            ? {
                ...c,
                memberIds: c.memberIds.filter((id) => id !== playerId),
                adminIds: c.adminIds.filter((id) => id !== playerId),
              }
            : c
        ),
        players: prev.players.map((p) =>
          p.id === playerId
            ? {
                ...p,
                communityIds: p.communityIds.filter((id) => id !== communityId),
                isMonthlyMemberOf: p.isMonthlyMemberOf.filter((id) => id !== communityId),
              }
            : p
        ),
      }));

      notify(`${target?.name ?? 'Anggota'} dikeluarkan dari ${comm.name}.`, 'info');
      return { ok: true };
    },
    [notify, state.adminAccounts, state.communities, state.currentUserId, state.players]
  );

  const clearStandingsAndHistory = useCallback(() => {
    if (!canActorManagePlayers(state.currentUserId, state.adminAccounts)) {
      const err = 'Hanya Super Admin Aplikasi yang dapat membersihkan klasemen.';
      notify(err, 'err');
      return { ok: false, error: err };
    }
    const actor = state.players.find((p) => p.id === state.currentUserId);
    const auditEntry: AdminAuditEntry = {
      id: makeId('aud'),
      action: 'bersih',
      actorName: actor?.name ?? 'Super Admin',
      targetName: 'Klasemen & Riwayat Laga',
      communityId: 'platform',
      communityName: 'Seluruh Aplikasi',
      detail: 'Membersihkan seluruh riwayat laga serta mereset poin ELO, menang/kalah, dan statistik klasemen pemain ke 0.',
      timestamp: formatAuditTimestamp(),
    };

    setState((prev) => ({
      ...prev,
      players: resetPlayerStatsToZero(prev.players),
      matchHistory: [],
      padelEvent: { ...prev.padelEvent, players: [], matches: [] },
      adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
    }));

    notify('Klasemen, riwayat laga, dan poin pemain telah dibersihkan ke 0.');
    return { ok: true };
  }, [notify, state.adminAccounts, state.currentUserId, state.players]);

  const clearAllChats = useCallback(() => {
    if (!canActorManagePlayers(state.currentUserId, state.adminAccounts)) {
      const err = 'Hanya Super Admin Aplikasi yang dapat membersihkan percakapan.';
      notify(err, 'err');
      return { ok: false, error: err };
    }
    const actor = state.players.find((p) => p.id === state.currentUserId);
    const auditEntry: AdminAuditEntry = {
      id: makeId('aud'),
      action: 'bersih',
      actorName: actor?.name ?? 'Super Admin',
      targetName: 'Pesan & Grup',
      communityId: 'platform',
      communityName: 'Seluruh Aplikasi',
      detail: `Membersihkan ${state.chats.length} ruang percakapan pesan dan grup.`,
      timestamp: formatAuditTimestamp(),
    };

    setState((prev) => ({
      ...prev,
      chats: [],
      adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
    }));

    notify('Seluruh percakapan di pesan & grup telah dibersihkan.');
    return { ok: true };
  }, [notify, state.adminAccounts, state.chats.length, state.currentUserId, state.players]);

  const deleteChatThread = useCallback(
    (threadId: string) => {
      if (!canActorManagePlayers(state.currentUserId, state.adminAccounts)) {
        const err = 'Hanya Super Admin Aplikasi yang dapat menghapus percakapan.';
        notify(err, 'err');
        return { ok: false, error: err };
      }
      const target = state.chats.find((c) => c.id === threadId);
      if (!target) return { ok: false, error: 'Percakapan tidak ditemukan.' };

      const actor = state.players.find((p) => p.id === state.currentUserId);
      const auditEntry: AdminAuditEntry = {
        id: makeId('aud'),
        action: 'bersih',
        actorName: actor?.name ?? 'Super Admin',
        targetName: target.title,
        communityId: 'platform',
        communityName: 'Pesan & Grup',
        detail: `Menghapus percakapan "${target.title}".`,
        timestamp: formatAuditTimestamp(),
      };

      setState((prev) => ({
        ...prev,
        chats: prev.chats.filter((c) => c.id !== threadId),
        adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
      }));

      notify(`Percakapan "${target.title}" dihapus.`, 'info');
      return { ok: true };
    },
    [notify, state.adminAccounts, state.chats, state.currentUserId, state.players]
  );

  const clearOperationalData = useCallback(
    (scope: 'mabars_rotasi' | 'social_media' | 'all_zero') => {
      if (!isActorAppOwner(state.currentUserId, state.adminAccounts)) {
        const err = 'Hanya Super Admin Pemilik Aplikasi yang dapat menjalankan pembersihan menyeluruh.';
        notify(err, 'err');
        return { ok: false, error: err };
      }

      if (scope === 'all_zero') {
        const fresh = createSeedState();
        fresh.theme = state.theme;
        fresh.language = state.language;
        fresh.ownerPasswordHash = state.ownerPasswordHash ?? DEFAULT_OWNER_PASSWORD_HASH;
        fresh.ownerEmail = state.ownerEmail ?? APP_OWNER_EMAIL;
        setState(fresh);
        notify('Aplikasi dibersihkan total dari 0 (hanya akun Super Admin yang tersisa).');
        return { ok: true };
      }

      const actor = state.players.find((p) => p.id === state.currentUserId);
      if (scope === 'mabars_rotasi') {
        const seed = createSeedState();
        const auditEntry: AdminAuditEntry = {
          id: makeId('aud'),
          action: 'bersih',
          actorName: actor?.name ?? 'Super Admin',
          targetName: 'Mabar, Rotasi & Padel',
          communityId: 'platform',
          communityName: 'Seluruh Aplikasi',
          detail: 'Membersihkan semua jadwal mabar, papan rotasi, dan skor turnamen padel.',
          timestamp: formatAuditTimestamp(),
        };
        setState((prev) => ({
          ...prev,
          mabars: [],
          padelEvent: seed.padelEvent,
          rotationBoard: seed.rotationBoard,
          instantMatch: seed.instantMatch,
          adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
        }));
        notify('Jadwal mabar, papan rotasi, & papan padel berhasil dibersihkan.');
        return { ok: true };
      }

      const auditEntry: AdminAuditEntry = {
        id: makeId('aud'),
        action: 'bersih',
        actorName: actor?.name ?? 'Super Admin',
        targetName: 'Beranda, Coach, Reli 3D & Notifikasi',
        communityId: 'platform',
        communityName: 'Seluruh Aplikasi',
        detail: 'Membersihkan kiriman Beranda, kelas Coach, klip Reli 3D, dan notifikasi.',
        timestamp: formatAuditTimestamp(),
      };
      setState((prev) => ({
        ...prev,
        feed: [],
        coaches: [],
        rallies: [],
        notifications: [],
        adminAuditLogs: [auditEntry, ...prev.adminAuditLogs].slice(0, 60),
      }));
      notify('Beranda, kelas Coach, analisis reli, dan notifikasi telah dibersihkan.');
      return { ok: true };
    },
    [
      notify,
      state.adminAccounts,
      state.currentUserId,
      state.language,
      state.ownerEmail,
      state.ownerPasswordHash,
      state.players,
      state.theme,
    ]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createSeedState();
    fresh.theme = state.theme;
    fresh.language = state.language;
    fresh.ownerPasswordHash = state.ownerPasswordHash ?? DEFAULT_OWNER_PASSWORD_HASH;
    fresh.ownerEmail = state.ownerEmail ?? APP_OWNER_EMAIL;
    setState(fresh);
    notify('Aplikasi dikembalikan ke kondisi bersih dari 0.', 'info');
  }, [notify, state.language, state.ownerEmail, state.ownerPasswordHash, state.theme]);

  const currentUser = useMemo(
    () => state.players.find((p) => p.id === state.currentUserId) ?? null,
    [state.currentUserId, state.players]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      currentUser,
      toasts,
      notify,
      dismissToast,
      setTheme,
      toggleTheme,
      setLanguage,
      updateState,
      updateFixture,
      setInstantMatch,
      saveMatchToHistory,
      getAllFixtures,
      getFixtureById,
      toggleJoinMabar,
      createMabar,
      updateMabar,
      endMabarAndApplyStandings,
      updateCommunity,
      createCommunity,
      updateCommunityDetails,
      deleteCommunity,
      setCommunityCurrency,
      setPadelEvent,
      setRotationBoard,
      enrollCoachClass,
      createCoachClass,
      updateCoachClass,
      updateRally,
      addRally,
      addFeedPost,
      toggleFeedLike,
      addFeedComment,
      sendChatMessage,
      openOrCreateDm,
      markThreadRead,
      updateBroadcast,
      toggleFollow,
      updateCurrentUser,
      registerAccount,
      switchAccount,
      loginAsOwner,
      updateOwnerPassword,
      markAllNotificationsRead,
      updatePrivacy,
      updateNotifPrefs,
      setPlanTier,
      addBroadcastCredits,
      createAdminAccount,
      updateAdminAccount,
      updateAdminPermissions,
      updateAdminPackageAndRestrictions,
      toggleAdminStatus,
      deleteAdminAccount,
      createPlayerByAdmin,
      updatePlayerByAdmin,
      deletePlayerByAdmin,
      approveCommunityJoinRequest,
      rejectCommunityJoinRequest,
      removeCommunityMember,
      clearStandingsAndHistory,
      clearAllChats,
      deleteChatThread,
      clearOperationalData,
      resetDemoData,
    }),
    [
      state,
      currentUser,
      toasts,
      notify,
      dismissToast,
      setTheme,
      toggleTheme,
      setLanguage,
      updateState,
      updateFixture,
      setInstantMatch,
      saveMatchToHistory,
      getAllFixtures,
      getFixtureById,
      toggleJoinMabar,
      createMabar,
      updateMabar,
      endMabarAndApplyStandings,
      updateCommunity,
      createCommunity,
      updateCommunityDetails,
      deleteCommunity,
      setCommunityCurrency,
      setPadelEvent,
      setRotationBoard,
      enrollCoachClass,
      createCoachClass,
      updateCoachClass,
      updateRally,
      addRally,
      addFeedPost,
      toggleFeedLike,
      addFeedComment,
      sendChatMessage,
      openOrCreateDm,
      markThreadRead,
      updateBroadcast,
      toggleFollow,
      updateCurrentUser,
      registerAccount,
      switchAccount,
      loginAsOwner,
      updateOwnerPassword,
      markAllNotificationsRead,
      updatePrivacy,
      updateNotifPrefs,
      setPlanTier,
      addBroadcastCredits,
      createAdminAccount,
      updateAdminAccount,
      updateAdminPermissions,
      updateAdminPackageAndRestrictions,
      toggleAdminStatus,
      deleteAdminAccount,
      createPlayerByAdmin,
      updatePlayerByAdmin,
      deletePlayerByAdmin,
      approveCommunityJoinRequest,
      rejectCommunityJoinRequest,
      removeCommunityMember,
      clearStandingsAndHistory,
      clearAllChats,
      deleteChatThread,
      clearOperationalData,
      resetDemoData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
