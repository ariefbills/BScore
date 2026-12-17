import test from 'node:test';
import assert from 'node:assert/strict';
import type { Community, CommunityAdminAccount, Player } from '../types';
import {
  ALL_PERMISSIONS,
  EMPTY_PERMISSIONS,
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
  getDefaultPermissionsForRole,
  getDefaultRestrictionsForPackage,
  getManageableCommunityIds,
  isActorAppOwner,
  isFeatureBlockedForActor,
  pruneDeletedPlayerFromCommunities,
  pruneDeletedPlayerFromMabars,
  resetPlayerStatsToZero,
  resolveRoleForPermissions,
  syncCommunitiesAdminIds,
  validateAdminInput,
  validateCommunityInput,
  validatePlayerInput,
} from './adminCms';
import { createSeedState } from '../data/seed';
import { APP_OWNER_PLAYER_ID, verifyOwnerCredentials } from './ownerAuth';

const sampleCommunities: Community[] = [
  {
    id: 'c-garuda',
    name: 'PB Garuda Senayan',
    shortName: 'Garuda',
    sport: 'badminton',
    city: 'Jakarta',
    venue: 'GOR Senayan',
    scheduleDays: ['Rabu'],
    scheduleTime: '19:30',
    levelLabel: 'Menengah',
    about: 'Komunitas rutin',
    banner: '',
    verified: true,
    currency: 'IDR',
    monthlyFee: 200000,
    adminIds: ['p-arief'],
    memberIds: ['p-arief', 'p-nadia'],
    joinRequests: [],
    kas: [],
    memberDues: [],
    jerseyOptions: [],
    gallery: [],
  },
  {
    id: 'c-kemang',
    name: 'Padel Klub Kemang',
    shortName: 'Kemang',
    sport: 'padel',
    city: 'Jakarta',
    venue: 'Kemang Court',
    scheduleDays: ['Sabtu'],
    scheduleTime: '18:30',
    levelLabel: 'Semua',
    about: 'Padel rutin',
    banner: '',
    verified: true,
    currency: 'IDR',
    monthlyFee: 450000,
    adminIds: ['p-bima'],
    memberIds: ['p-bima'],
    joinRequests: [],
    kas: [],
    memberDues: [],
    jerseyOptions: [],
    gallery: [],
  },
];

const sampleAdmins: CommunityAdminAccount[] = [
  {
    id: 'adm-arief',
    playerId: 'p-arief',
    name: 'Arief Pratama',
    email: 'ariefbills@gmail.com',
    handle: 'ariefp',
    initials: 'AP',
    accentColor: 'bg-emerald-700',
    communityId: 'c-garuda',
    role: 'super_admin',
    status: 'aktif',
    isPlatformSuperAdmin: true,
    isAppOwner: true,
    packageTier: 'Brand Komunitas',
    broadcastQuotaMinutes: 1200,
    restrictions: getDefaultRestrictionsForPackage('Brand Komunitas', true),
    permissions: { ...ALL_PERMISSIONS },
    lastActiveAt: 'Baru saja',
    createdAt: '2025-01-10',
    createdBy: 'Sistem',
  },
  {
    id: 'adm-nadia',
    playerId: 'p-nadia',
    name: 'Nadia Kusuma',
    email: 'nadia@bscore.id',
    handle: 'nadiak',
    initials: 'NK',
    accentColor: 'bg-rose-700',
    communityId: 'c-garuda',
    role: 'bendahara',
    status: 'aktif',
    packageTier: 'Gratis',
    broadcastQuotaMinutes: 60,
    restrictions: {
      ...getDefaultRestrictionsForPackage('Gratis', false),
      blockedFeatures: ['broadcast'],
    },
    permissions: getDefaultPermissionsForRole('bendahara'),
    lastActiveAt: '1 jam lalu',
    createdAt: '2025-02-12',
    createdBy: 'Arief Pratama',
  },
  {
    id: 'adm-bima',
    playerId: 'p-bima',
    name: 'Bima Mahendra',
    email: 'bima@bscore.id',
    handle: 'bimam',
    initials: 'BM',
    accentColor: 'bg-teal-700',
    communityId: 'c-kemang',
    role: 'super_admin',
    status: 'aktif',
    packageTier: 'Pro Pemain',
    broadcastQuotaMinutes: 300,
    restrictions: {
      ...getDefaultRestrictionsForPackage('Pro Pemain', false),
      maxSubAdmins: 1,
      canDeleteCommunity: false,
    },
    permissions: { ...ALL_PERMISSIONS },
    lastActiveAt: 'Hari ini',
    createdAt: '2025-03-01',
    createdBy: 'Arief Pratama',
  },
];

test('role preset permissions match expected counts and auto-detect custom role', () => {
  const superPerms = getDefaultPermissionsForRole('super_admin');
  assert.equal(countGrantedPermissions(superPerms), 10);
  assert.equal(resolveRoleForPermissions('super_admin', superPerms), 'super_admin');

  const bendaharaPerms = getDefaultPermissionsForRole('bendahara');
  assert.equal(bendaharaPerms.manageFinance, true);
  assert.equal(bendaharaPerms.manageAdmins, false);
  assert.equal(countGrantedPermissions(bendaharaPerms), 2);

  const modified = { ...bendaharaPerms, manageContent: true };
  assert.equal(resolveRoleForPermissions('bendahara', modified), 'custom');
});

test('validateAdminInput and validateCommunityInput catch invalid fields cleanly', () => {
  const bad = validateAdminInput(
    {
      name: 'A',
      email: 'not-an-email',
      handle: 'x',
      communityId: '',
      role: 'custom',
      status: 'aktif',
      permissions: { ...EMPTY_PERMISSIONS },
    },
    sampleAdmins
  );
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.handle);
  assert.ok(bad.errors.communityId);
  assert.ok(bad.errors.permissions);

  const dup = validateAdminInput(
    {
      name: 'Nadia Duplicate',
      email: 'nadia@bscore.id',
      handle: 'nadiadup',
      communityId: 'c-garuda',
      role: 'bendahara',
      status: 'aktif',
      permissions: getDefaultPermissionsForRole('bendahara'),
    },
    sampleAdmins
  );
  assert.equal(dup.valid, false);
  assert.ok(dup.errors.email);

  const badComm = validateCommunityInput({
    name: 'PB',
    sport: 'badminton',
    city: 'J',
    venue: 'G',
    scheduleDays: ['Senin'],
    scheduleTime: '19:00',
    levelLabel: 'Semua',
    about: '',
    currency: 'IDR',
    monthlyFee: -5000,
  });
  assert.equal(badComm.valid, false);
  assert.ok(badComm.errors.name);
  assert.ok(badComm.errors.city);
  assert.ok(badComm.errors.venue);
  assert.ok(badComm.errors.monthlyFee);
});

test('prevents deleting or deactivating the app owner super admin', () => {
  const arief = sampleAdmins[0];
  const nadia = sampleAdmins[1];

  const delArief = canDeleteOrDeactivateAdmin(arief, sampleAdmins, 'delete');
  assert.equal(delArief.allowed, false);
  assert.ok(delArief.reason);

  const deactArief = canDeleteOrDeactivateAdmin(arief, sampleAdmins, 'deactivate');
  assert.equal(deactArief.allowed, false);

  const delNadia = canDeleteOrDeactivateAdmin(nadia, sampleAdmins, 'delete');
  assert.equal(delNadia.allowed, true);
});

test('owner super admin controls whole app while subordinate admins are restricted by quotas & flags', () => {
  assert.equal(isActorAppOwner('p-arief', sampleAdmins), true);
  assert.equal(isActorAppOwner('p-bima', sampleAdmins), false);

  assert.equal(canActorManagePackages('p-arief', sampleAdmins), true);
  assert.equal(canActorManagePackages('p-bima', sampleAdmins), false);

  assert.equal(canActorAccessCms('p-arief', sampleAdmins), true);
  assert.equal(canActorAccessCms('p-unknown', sampleAdmins), false);

  assert.deepEqual(
    getManageableCommunityIds('p-arief', sampleAdmins, sampleCommunities),
    ['c-garuda', 'c-kemang']
  );
  assert.deepEqual(getManageableCommunityIds('p-bima', sampleAdmins, sampleCommunities), ['c-kemang']);
  assert.equal(canActorManageTarget('p-bima', sampleAdmins[0], sampleAdmins, sampleCommunities), false);

  // Community edit & delete permissions + restrictions
  assert.equal(canActorEditCommunity('p-arief', sampleCommunities[1], sampleAdmins), true);
  assert.equal(canActorDeleteCommunity('p-arief', sampleCommunities[1], sampleAdmins).allowed, true);
  assert.equal(canActorDeleteCommunity('p-bima', sampleCommunities[1], sampleAdmins).allowed, false);

  // Sub-admin quota limit for Bima (maxSubAdmins = 1, already has adm-bima)
  assert.equal(canActorCreateSubAdmin('p-bima', 'c-kemang', sampleAdmins, sampleCommunities).allowed, false);
  assert.equal(canActorCreateSubAdmin('p-arief', 'c-kemang', sampleAdmins, sampleCommunities).allowed, true);

  // Community creation restriction for Nadia (Gratis -> canCreateCommunity: false)
  assert.equal(canActorCreateCommunity('p-nadia', sampleAdmins).allowed, false);
  assert.equal(canActorCreateCommunity('p-arief', sampleAdmins).allowed, true);

  // Feature restriction for Nadia ('broadcast' blocked)
  assert.equal(isFeatureBlockedForActor('p-nadia', 'broadcast', sampleAdmins).blocked, true);
  assert.equal(isFeatureBlockedForActor('p-arief', 'broadcast', sampleAdmins).blocked, false);
});

test('filterAdminAccounts and syncCommunitiesAdminIds behave deterministically', () => {
  const filtered = filterAdminAccounts(sampleAdmins, sampleCommunities, {
    query: 'kemang',
    communityId: 'all',
    role: 'all',
    status: 'all',
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'adm-bima');

  const withInactive = sampleAdmins.map((a) =>
    a.id === 'adm-nadia' ? { ...a, status: 'nonaktif' as const } : a
  );
  const synced = syncCommunitiesAdminIds(sampleCommunities, withInactive);
  assert.deepEqual(synced[0].adminIds, ['p-arief']);
});

test('verifyOwnerCredentials accepts configured owner email/password and rejects mismatches', async () => {
  assert.equal(await verifyOwnerCredentials('ariefbills@gmail.com', 'OPENopen7882'), true);
  assert.equal(await verifyOwnerCredentials('ARIEFBILLS@GMAIL.COM', 'OPENopen7882'), true);
  assert.equal(await verifyOwnerCredentials('ariefbills@gmail.com', 'wrongpass'), false);
  assert.equal(await verifyOwnerCredentials('other@gmail.com', 'OPENopen7882'), false);
});

test('createSeedState initializes cleanly from zero with only the Super Admin owner', () => {
  const seed = createSeedState();
  assert.equal(seed.players.length, 1);
  assert.equal(seed.players[0].id, APP_OWNER_PLAYER_ID);
  assert.equal(seed.players[0].elo, 1200);
  assert.equal(seed.players[0].wins, 0);
  assert.equal(seed.players[0].losses, 0);
  assert.equal(seed.players[0].pointsDiff, 0);
  assert.equal(seed.players[0].mabarCount, 0);
  assert.equal(seed.communities.length, 0);
  assert.equal(seed.mabars.length, 0);
  assert.equal(seed.matchHistory.length, 0);
  assert.equal(seed.chats.length, 0);
  assert.equal(seed.feed.length, 0);
  assert.equal(seed.coaches.length, 0);
  assert.equal(seed.rallies.length, 0);
  assert.equal(seed.notifications.length, 0);
  assert.equal(seed.adminAccounts.length, 1);
  assert.equal(seed.adminAccounts[0].communityId, 'platform');
  assert.equal(seed.adminAccounts[0].isAppOwner, true);
});

test('Super Admin can validate, protect owner, reset standings stats, prune players, and onboard admins before communities exist', () => {
  assert.equal(canActorManagePlayers('p-arief', sampleAdmins), true);
  assert.equal(canActorManagePlayers('p-bima', sampleAdmins), false);

  assert.equal(canDeletePlayer('p-arief', APP_OWNER_PLAYER_ID).allowed, false);
  assert.equal(canDeletePlayer('p-bima', APP_OWNER_PLAYER_ID).allowed, true);

  // Platform admin onboarding before any community exists
  assert.equal(canActorCreateSubAdmin('p-arief', 'platform', sampleAdmins, []).allowed, true);
  assert.equal(canActorCreateSubAdmin('p-bima', 'platform', sampleAdmins, []).allowed, false);

  const seed = createSeedState();
  const samplePlayers: Player[] = [
    seed.players[0],
    {
      ...seed.players[0],
      id: 'p-test',
      name: 'Budi Santoso',
      handle: 'budis',
      elo: 1520,
      wins: 8,
      losses: 2,
      pointsDiff: 34,
      mabarCount: 5,
      tier: 'Gold',
      grade: 'B',
      recentForm: ['M', 'K'],
    },
  ];

  const badPlayer = validatePlayerInput(
    {
      name: 'A',
      handle: 'ariefp',
      city: 'J',
      sport: 'badminton',
      hand: 'Kanan',
      tier: 'Rookie',
      grade: 'E',
      elo: 50,
      wins: 0,
      losses: 0,
      pointsDiff: 0,
      mabarCount: 0,
      playStyle: '',
      bio: '',
    },
    samplePlayers
  );
  assert.equal(badPlayer.valid, false);
  assert.ok(badPlayer.errors.name);
  assert.ok(badPlayer.errors.handle);
  assert.ok(badPlayer.errors.city);
  assert.ok(badPlayer.errors.elo);

  const reset = resetPlayerStatsToZero(samplePlayers);
  assert.equal(reset[1].elo, 1200);
  assert.equal(reset[1].wins, 0);
  assert.equal(reset[1].losses, 0);
  assert.equal(reset[1].pointsDiff, 0);
  assert.equal(reset[1].mabarCount, 0);
  assert.equal(reset[1].tier, 'Rookie');
  assert.equal(reset[1].grade, 'E');
  assert.deepEqual(reset[1].recentForm, []);

  const prunedComms = pruneDeletedPlayerFromCommunities(sampleCommunities, 'p-nadia');
  assert.deepEqual(prunedComms[0].memberIds, ['p-arief']);

  const prunedMabars = pruneDeletedPlayerFromMabars(
    [
      {
        id: 'm-1',
        communityId: 'c-garuda',
        communityName: 'PB Garuda Senayan',
        title: 'Tes Mabar',
        sport: 'badminton',
        date: '2026-12-20',
        startTime: '19:00',
        endTime: '22:00',
        courts: 2,
        venue: 'GOR',
        city: 'Jakarta',
        maxSlots: 8,
        feePerPlayer: 30000,
        courtTotalCost: 240000,
        shuttleCostEach: 15000,
        splitMode: 'flat',
        playMode: 'lengkap',
        visibility: 'terbuka',
        lockSlotPrepay: false,
        levelLabel: 'Semua',
        hostId: 'p-arief',
        notes: '',
        participants: [
          { playerId: 'p-arief', name: 'Arief Pratama', status: 'ikut', present: true, paid: true },
          { playerId: 'p-nadia', name: 'Nadia Kusuma', status: 'ikut', present: false, paid: false },
        ],
        fixtures: [],
        status: 'terbuka',
      },
    ],
    'p-nadia'
  );
  assert.equal(prunedMabars[0].participants.length, 1);
  assert.equal(prunedMabars[0].participants[0].playerId, 'p-arief');
});
