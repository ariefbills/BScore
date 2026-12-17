import type {
  AdminPermissionKey,
  AdminPermissions,
  AdminRestrictions,
  AdminRole,
  AdminStatus,
  Community,
  CommunityAdminAccount,
  Currency,
  MabarSession,
  PackageTier,
  Player,
  RestrictedFeatureKey,
  Sport,
  Tier,
} from '../types';

export interface RoleMetadata {
  id: AdminRole;
  label: string;
  summary: string;
}

export const ADMIN_ROLES: RoleMetadata[] = [
  {
    id: 'super_admin',
    label: 'Super Admin',
    summary: 'Akses penuh seluruh fitur komunitas, keuangan, pengaturan, dan tata kelola akun admin.',
  },
  {
    id: 'ketua',
    label: 'Ketua Komunitas',
    summary: 'Mengelola operasional klub, anggota, jadwal mabar, kas, dan konten tanpa kontrol penuh admin lain.',
  },
  {
    id: 'bendahara',
    label: 'Bendahara',
    summary: 'Fokus pada pencatatan kas klub, verifikasi iuran bulanan, dan validasi pembayaran mabar.',
  },
  {
    id: 'koordinator',
    label: 'Koordinator Lapangan',
    summary: 'Mengatur sesi mabar, papan rotasi giliran main, skor live, serta layar tayang TV.',
  },
  {
    id: 'moderator',
    label: 'Moderator Konten',
    summary: 'Meninjau permintaan gabung anggota, dokumentasi galeri, vote jersey, dan siaran.',
  },
  {
    id: 'custom',
    label: 'Hak Akses Kustom',
    summary: 'Kombinasi izin spesifik yang diatur manual sesuai kebutuhan pengurus.',
  },
];

export interface PackagePlanMeta {
  id: PackageTier;
  priceLabel: string;
  maxSubAdmins: number;
  maxMabarPerMonth: number;
  broadcastQuotaMinutes: number;
  verifiedEligible: boolean;
  summary: string;
}

export const PACKAGE_PLANS: PackagePlanMeta[] = [
  {
    id: 'Gratis',
    priceLabel: 'Rp0',
    maxSubAdmins: 2,
    maxMabarPerMonth: 8,
    broadcastQuotaMinutes: 60,
    verifiedEligible: false,
    summary: 'Mabar, papan skor, rotasi, kas dasar, maks. 2 sub-admin & 8 sesi/bln.',
  },
  {
    id: 'Pro Pemain',
    priceLabel: 'Rp39.000/bln',
    maxSubAdmins: 5,
    maxMabarPerMonth: 30,
    broadcastQuotaMinutes: 300,
    verifiedEligible: false,
    summary: 'Analisis reli 3D, kelola hingga 5 sub-admin, 30 sesi/bln & 300 mnt siaran.',
  },
  {
    id: 'Brand Komunitas',
    priceLabel: 'Rp129.000/bln',
    maxSubAdmins: 99,
    maxMabarPerMonth: 999,
    broadcastQuotaMinutes: 1200,
    verifiedEligible: true,
    summary: 'Sub-admin & mabar leluasa, verified emas, overlay khusus & 1.200 mnt siaran.',
  },
];

export const RESTRICTED_FEATURES_META: Array<{
  key: RestrictedFeatureKey;
  label: string;
  description: string;
}> = [
  {
    key: 'broadcast',
    label: 'Batasi Studio Siaran & OBS',
    description: 'Mencegah admin ini memakai overlay OBS, ticker siaran, dan kredit siar.',
  },
  {
    key: 'finance',
    label: 'Batasi Kas & Mata Uang',
    description: 'Menyembunyikan/mengunci pencatatan kas klub dan ubah mata uang.',
  },
  {
    key: 'rally3d',
    label: 'Batasi Analisis Reli 3D & VAR',
    description: 'Membatasi akses analisis video 3D, VAR, dan cek garis.',
  },
  {
    key: 'export',
    label: 'Batasi Ekspor & Salin Rekap',
    description: 'Membatasi penyalinan rekap massal atau unduhan data.',
  },
];

export interface PermissionMeta {
  key: AdminPermissionKey;
  label: string;
  description: string;
  group: 'anggota' | 'operasional' | 'siaran' | 'keuangan' | 'tata_kelola';
}

export const PERMISSION_GROUPS: Array<{ id: PermissionMeta['group']; title: string }> = [
  { id: 'anggota', title: 'Anggota & Komunitas' },
  { id: 'operasional', title: 'Mabar & Papan Rotasi' },
  { id: 'siaran', title: 'Skor Live & Siaran' },
  { id: 'keuangan', title: 'Keuangan & Iuran' },
  { id: 'tata_kelola', title: 'Konten CMS & Tata Kelola' },
];

export const PERMISSION_LIST: PermissionMeta[] = [
  {
    key: 'manageMembers',
    label: 'Kelola Data Anggota',
    description: 'Tambah, ubah peran, atau keluarkan anggota dari daftar komunitas.',
    group: 'anggota',
  },
  {
    key: 'manageJoinRequests',
    label: 'ACC / Tolak Pendaftar',
    description: 'Menyetujui atau menolak pengajuan gabung pemain baru.',
    group: 'anggota',
  },
  {
    key: 'manageMabar',
    label: 'Buat & Kelola Mabar',
    description: 'Membuat jadwal main bareng, mengatur biaya, slot, dan mengakhiri sesi.',
    group: 'operasional',
  },
  {
    key: 'manageRotation',
    label: 'Kendali Papan Rotasi',
    description: 'Mengatur antrean lapangan, rotasi pasangan, dan status istirahat pemain.',
    group: 'operasional',
  },
  {
    key: 'manageScoring',
    label: 'Catat Skor Live & TV',
    description: 'Mengoperasikan papan skor wasit dan menayangkan skor ke layar TV.',
    group: 'siaran',
  },
  {
    key: 'manageBroadcast',
    label: 'Studio Siaran & Overlay',
    description: 'Mengatur template OBS overlay, sponsor, dan ticker siaran langsung.',
    group: 'siaran',
  },
  {
    key: 'manageFinance',
    label: 'Kelola Kas & Iuran',
    description: 'Mencatat pemasukan/pengeluaran kas, mengubah mata uang, dan verifikasi iuran.',
    group: 'keuangan',
  },
  {
    key: 'manageContent',
    label: 'Konten, Galeri & Jersey',
    description: 'Mengunggah dokumentasi foto, membuat vote jersey, dan memoderasi kiriman.',
    group: 'tata_kelola',
  },
  {
    key: 'manageSettings',
    label: 'Pengaturan Profil Klub',
    description: 'Mengubah informasi klub, jadwal rutin, lokasi GOR, dan status verifikasi.',
    group: 'tata_kelola',
  },
  {
    key: 'manageAdmins',
    label: 'Kelola Akun Admin',
    description: 'Menambah, mengedit, menonaktifkan, atau menghapus akun admin & hak aksesnya.',
    group: 'tata_kelola',
  },
];

export const EMPTY_PERMISSIONS: AdminPermissions = {
  manageMembers: false,
  manageJoinRequests: false,
  manageMabar: false,
  manageRotation: false,
  manageScoring: false,
  manageBroadcast: false,
  manageFinance: false,
  manageContent: false,
  manageSettings: false,
  manageAdmins: false,
};

export const ALL_PERMISSIONS: AdminPermissions = {
  manageMembers: true,
  manageJoinRequests: true,
  manageMabar: true,
  manageRotation: true,
  manageScoring: true,
  manageBroadcast: true,
  manageFinance: true,
  manageContent: true,
  manageSettings: true,
  manageAdmins: true,
};

export function getPackagePlan(tier: PackageTier): PackagePlanMeta {
  return PACKAGE_PLANS.find((p) => p.id === tier) ?? PACKAGE_PLANS[0];
}

export function getDefaultPackageForRole(role: AdminRole, isOwner = false): PackageTier {
  if (isOwner) return 'Brand Komunitas';
  if (role === 'super_admin') return 'Brand Komunitas';
  if (role === 'ketua') return 'Pro Pemain';
  return 'Gratis';
}

export function getDefaultRestrictionsForPackage(
  pkg: PackageTier,
  isOwner = false
): AdminRestrictions {
  const plan = getPackagePlan(pkg);
  if (isOwner) {
    return {
      canCreateCommunity: true,
      canDeleteCommunity: true,
      canManagePackages: true,
      maxMabarPerMonth: 999,
      maxSubAdmins: 99,
      blockedFeatures: [],
    };
  }
  return {
    canCreateCommunity: pkg !== 'Gratis',
    canDeleteCommunity: false,
    canManagePackages: false,
    maxMabarPerMonth: plan.maxMabarPerMonth,
    maxSubAdmins: plan.maxSubAdmins,
    blockedFeatures: [],
  };
}

export function getEffectivePackage(account: Pick<CommunityAdminAccount, 'packageTier' | 'role' | 'isAppOwner'>): PackageTier {
  if (account.isAppOwner) return 'Brand Komunitas';
  return account.packageTier ?? getDefaultPackageForRole(account.role, false);
}

export function getEffectiveRestrictions(account: CommunityAdminAccount): AdminRestrictions {
  const pkg = getEffectivePackage(account);
  const defaults = getDefaultRestrictionsForPackage(pkg, Boolean(account.isAppOwner));
  if (!account.restrictions) return defaults;
  return {
    ...defaults,
    ...account.restrictions,
    blockedFeatures: account.restrictions.blockedFeatures ?? [],
  };
}

export function getDefaultPermissionsForRole(role: AdminRole): AdminPermissions {
  switch (role) {
    case 'super_admin':
      return { ...ALL_PERMISSIONS };
    case 'ketua':
      return {
        ...EMPTY_PERMISSIONS,
        manageMembers: true,
        manageJoinRequests: true,
        manageMabar: true,
        manageRotation: true,
        manageScoring: true,
        manageFinance: true,
        manageContent: true,
        manageSettings: true,
      };
    case 'bendahara':
      return {
        ...EMPTY_PERMISSIONS,
        manageFinance: true,
        manageMembers: true,
      };
    case 'koordinator':
      return {
        ...EMPTY_PERMISSIONS,
        manageMabar: true,
        manageRotation: true,
        manageScoring: true,
        manageBroadcast: true,
      };
    case 'moderator':
      return {
        ...EMPTY_PERMISSIONS,
        manageJoinRequests: true,
        manageContent: true,
        manageBroadcast: true,
      };
    case 'custom':
    default:
      return { ...EMPTY_PERMISSIONS, manageMembers: true };
  }
}

export function permissionsEqual(a: AdminPermissions, b: AdminPermissions): boolean {
  return PERMISSION_LIST.every((p) => a[p.key] === b[p.key]);
}

export function resolveRoleForPermissions(
  preferredRole: AdminRole,
  permissions: AdminPermissions
): AdminRole {
  if (preferredRole !== 'custom') {
    const preset = getDefaultPermissionsForRole(preferredRole);
    if (permissionsEqual(preset, permissions)) return preferredRole;
  }
  const matched = ADMIN_ROLES.find(
    (r) => r.id !== 'custom' && permissionsEqual(getDefaultPermissionsForRole(r.id), permissions)
  );
  return matched ? matched.id : 'custom';
}

export function getRoleLabel(role: AdminRole): string {
  return ADMIN_ROLES.find((r) => r.id === role)?.label ?? 'Kustom';
}

export function countGrantedPermissions(permissions: AdminPermissions): number {
  return PERMISSION_LIST.filter((p) => permissions[p.key]).length;
}

export interface AdminFormInput {
  name: string;
  email: string;
  handle: string;
  phone?: string;
  communityId: string;
  role: AdminRole;
  status: AdminStatus;
  isPlatformSuperAdmin?: boolean;
  packageTier?: PackageTier;
  broadcastQuotaMinutes?: number;
  restrictions?: AdminRestrictions;
  permissions: AdminPermissions;
  notes?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<'name' | 'email' | 'handle' | 'communityId' | 'permissions' | 'general', string>>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateAdminInput(
  input: AdminFormInput,
  existingAccounts: CommunityAdminAccount[],
  editingId?: string
): ValidationResult {
  const errors: ValidationResult['errors'] = {};
  const cleanName = input.name.trim();
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanHandle = input.handle.trim().replace(/^@/, '').toLowerCase();

  if (cleanName.length < 2) {
    errors.name = 'Nama admin wajib diisi minimal 2 karakter.';
  }
  if (!cleanEmail || !EMAIL_RE.test(cleanEmail)) {
    errors.email = 'Masukkan alamat email yang valid (contoh: nama@komunitas.id).';
  }
  if (cleanHandle.length < 2 || !/^[a-z0-9._-]+$/.test(cleanHandle)) {
    errors.handle = 'Username minimal 2 karakter (huruf, angka, titik, atau garis bawah).';
  }
  if (!input.communityId) {
    errors.communityId = 'Pilih komunitas yang akan dikelola.';
  }
  if (countGrantedPermissions(input.permissions) === 0) {
    errors.permissions = 'Aktifkan minimal 1 hak akses untuk akun admin ini.';
  }

  const duplicateEmail = existingAccounts.find(
    (a) => a.id !== editingId && a.email.trim().toLowerCase() === cleanEmail && a.communityId === input.communityId
  );
  if (duplicateEmail) {
    errors.email = `Email ${cleanEmail} sudah terdaftar sebagai admin di komunitas ini.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface CommunityFormInput {
  name: string;
  shortName?: string;
  sport: Sport;
  city: string;
  venue: string;
  scheduleDays: string[];
  scheduleTime: string;
  levelLabel: string;
  about: string;
  currency: Currency;
  monthlyFee: number;
  verified?: boolean;
}

export function validateCommunityInput(input: CommunityFormInput): {
  valid: boolean;
  errors: Partial<Record<'name' | 'city' | 'venue' | 'monthlyFee', string>>;
} {
  const errors: Partial<Record<'name' | 'city' | 'venue' | 'monthlyFee', string>> = {};
  if (input.name.trim().length < 3) {
    errors.name = 'Nama komunitas minimal 3 karakter.';
  }
  if (input.city.trim().length < 2) {
    errors.city = 'Nama kota wajib diisi.';
  }
  if (input.venue.trim().length < 2) {
    errors.venue = 'Nama GOR / homebase wajib diisi.';
  }
  if (Number.isNaN(input.monthlyFee) || input.monthlyFee < 0) {
    errors.monthlyFee = 'Iuran bulanan tidak boleh negatif.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function canDeleteOrDeactivateAdmin(
  target: CommunityAdminAccount,
  allAccounts: CommunityAdminAccount[],
  action: 'delete' | 'deactivate'
): { allowed: boolean; reason?: string } {
  if (target.isAppOwner) {
    return {
      allowed: false,
      reason:
        action === 'delete'
          ? 'Tidak dapat menghapus Super Admin utama pemilik aplikasi.'
          : 'Tidak dapat menonaktifkan Super Admin utama pemilik aplikasi.',
    };
  }

  if (target.isPlatformSuperAdmin) {
    const otherActivePlatformAdmins = allAccounts.filter(
      (a) => a.id !== target.id && a.isPlatformSuperAdmin && a.status === 'aktif'
    );
    if (otherActivePlatformAdmins.length === 0) {
      return {
        allowed: false,
        reason:
          action === 'delete'
            ? 'Tidak dapat menghapus satu-satunya Super Admin utama yang aktif.'
            : 'Tidak dapat menonaktifkan satu-satunya Super Admin utama yang aktif.',
      };
    }
  }

  if (target.status === 'aktif' && target.permissions.manageAdmins) {
    const otherActiveManagers = allAccounts.filter(
      (a) =>
        a.id !== target.id &&
        a.communityId === target.communityId &&
        a.status === 'aktif' &&
        a.permissions.manageAdmins
    );
    const hasPlatformFallback = allAccounts.some(
      (a) => a.id !== target.id && a.isPlatformSuperAdmin && a.status === 'aktif'
    );
    if (otherActiveManagers.length === 0 && !hasPlatformFallback) {
      return {
        allowed: false,
        reason: 'Komunitas harus memiliki minimal 1 admin aktif yang memegang hak kelola admin.',
      };
    }
  }

  return { allowed: true };
}

export function getActorAdminAccounts(
  playerId: string | null,
  accounts: CommunityAdminAccount[]
): CommunityAdminAccount[] {
  if (!playerId) return [];
  const today = new Date().toISOString().slice(0, 10);
  return accounts.filter((a) => {
    if (a.playerId !== playerId || a.status !== 'aktif') return false;
    if (a.isAppOwner) return true;
    const expiry = a.restrictions?.expiryDate;
    if (expiry && expiry < today) return false;
    return true;
  });
}

export function isActorAppOwner(
  playerId: string | null,
  accounts: CommunityAdminAccount[]
): boolean {
  return getActorAdminAccounts(playerId, accounts).some((a) => Boolean(a.isAppOwner));
}

export function canActorAccessCms(
  playerId: string | null,
  accounts: CommunityAdminAccount[]
): boolean {
  return getActorAdminAccounts(playerId, accounts).length > 0;
}

export function canActorManagePackages(
  playerId: string | null,
  accounts: CommunityAdminAccount[]
): boolean {
  const actorAccounts = getActorAdminAccounts(playerId, accounts);
  return actorAccounts.some(
    (a) => a.isAppOwner || (a.isPlatformSuperAdmin && getEffectiveRestrictions(a).canManagePackages)
  );
}

export function getManageableCommunityIds(
  playerId: string | null,
  accounts: CommunityAdminAccount[],
  communities: Community[]
): string[] {
  const actorAccounts = getActorAdminAccounts(playerId, accounts);
  if (actorAccounts.some((a) => a.isAppOwner || (a.isPlatformSuperAdmin && a.permissions.manageAdmins))) {
    return communities.map((c) => c.id);
  }
  return Array.from(
    new Set(actorAccounts.filter((a) => a.permissions.manageAdmins).map((a) => a.communityId))
  );
}

export function canActorManageTarget(
  playerId: string | null,
  target: CommunityAdminAccount,
  accounts: CommunityAdminAccount[],
  communities: Community[]
): boolean {
  const actorAccounts = getActorAdminAccounts(playerId, accounts);
  const actorIsOwner = actorAccounts.some((a) => Boolean(a.isAppOwner));
  if (actorIsOwner) {
    return true;
  }
  // Subordinate admins cannot manage the App Owner or Platform Super Admins.
  if (target.isAppOwner || target.isPlatformSuperAdmin) {
    return false;
  }
  if (actorAccounts.some((a) => a.isPlatformSuperAdmin && a.permissions.manageAdmins)) {
    return true;
  }
  const manageableIds = getManageableCommunityIds(playerId, accounts, communities);
  return manageableIds.includes(target.communityId);
}

export function canActorCreateSubAdmin(
  playerId: string | null,
  communityId: string,
  accounts: CommunityAdminAccount[],
  communities: Community[]
): { allowed: boolean; reason?: string } {
  if (isActorAppOwner(playerId, accounts)) {
    return { allowed: true };
  }
  const actorAccounts = getActorAdminAccounts(playerId, accounts);
  if (communityId === 'platform') {
    const canPlatform = actorAccounts.some(
      (a) => a.isPlatformSuperAdmin && a.permissions.manageAdmins
    );
    return canPlatform
      ? { allowed: true }
      : {
          allowed: false,
          reason: 'Hanya Super Admin Aplikasi yang dapat menambah admin baru sebelum komunitas dibuat.',
        };
  }
  const manageableIds = getManageableCommunityIds(playerId, accounts, communities);
  if (!manageableIds.includes(communityId)) {
    return {
      allowed: false,
      reason: 'Kamu tidak memiliki wewenang untuk menambah admin di komunitas ini.',
    };
  }
  const relevantAccount =
    actorAccounts.find((a) => a.communityId === communityId && a.permissions.manageAdmins) ??
    actorAccounts.find((a) => a.isPlatformSuperAdmin && a.permissions.manageAdmins);
  if (!relevantAccount) {
    return { allowed: false, reason: 'Akses kelola admin tidak aktif.' };
  }
  const restrictions = getEffectiveRestrictions(relevantAccount);
  const currentCommunityAdmins = accounts.filter(
    (a) => a.communityId === communityId && !a.isAppOwner
  ).length;
  if (currentCommunityAdmins >= restrictions.maxSubAdmins) {
    return {
      allowed: false,
      reason: `Batas maksimal ${restrictions.maxSubAdmins} akun admin untuk paket ${getEffectivePackage(relevantAccount)} telah tercapai. Hubungi Super Admin Aplikasi untuk menaikkan kuota.`,
    };
  }
  return { allowed: true };
}

export function canActorCreateCommunity(
  playerId: string | null,
  accounts: CommunityAdminAccount[]
): { allowed: boolean; reason?: string } {
  if (isActorAppOwner(playerId, accounts)) {
    return { allowed: true };
  }
  const actorAccounts = getActorAdminAccounts(playerId, accounts);
  if (actorAccounts.length === 0) {
    return { allowed: true };
  }
  const anyAllowed = actorAccounts.some((a) => getEffectiveRestrictions(a).canCreateCommunity);
  if (!anyAllowed) {
    return {
      allowed: false,
      reason: 'Izin membuat komunitas baru dibatasi oleh Super Admin Aplikasi.',
    };
  }
  return { allowed: true };
}

export function canActorEditCommunity(
  playerId: string | null,
  community: Community,
  accounts: CommunityAdminAccount[]
): boolean {
  if (!playerId) return false;
  const actorAccounts = getActorAdminAccounts(playerId, accounts);
  if (actorAccounts.some((a) => a.isAppOwner || a.isPlatformSuperAdmin)) {
    return true;
  }
  const commAdmin = actorAccounts.find((a) => a.communityId === community.id);
  if (commAdmin) {
    return commAdmin.permissions.manageSettings || commAdmin.permissions.manageAdmins;
  }
  return community.adminIds.includes(playerId);
}

export function canActorDeleteCommunity(
  playerId: string | null,
  community: Community,
  accounts: CommunityAdminAccount[]
): { allowed: boolean; reason?: string } {
  if (!playerId) {
    return { allowed: false, reason: 'Masuk terlebih dahulu untuk menghapus komunitas.' };
  }
  const actorAccounts = getActorAdminAccounts(playerId, accounts);
  if (actorAccounts.some((a) => a.isAppOwner)) {
    return { allowed: true };
  }
  const commOrPlatform =
    actorAccounts.find((a) => a.communityId === community.id) ??
    actorAccounts.find((a) => a.isPlatformSuperAdmin);
  if (!commOrPlatform) {
    return {
      allowed: false,
      reason: 'Hanya Super Admin Aplikasi atau pengurus berwenang yang dapat menghapus komunitas.',
    };
  }
  const restrictions = getEffectiveRestrictions(commOrPlatform);
  if (!restrictions.canDeleteCommunity) {
    return {
      allowed: false,
      reason: 'Izin menghapus komunitas dibatasi oleh Super Admin Aplikasi.',
    };
  }
  return { allowed: true };
}

export function isFeatureBlockedForActor(
  playerId: string | null,
  feature: RestrictedFeatureKey,
  accounts: CommunityAdminAccount[],
  communityId?: string
): { blocked: boolean; reason?: string } {
  if (!playerId) return { blocked: false };
  const actorAccounts = getActorAdminAccounts(playerId, accounts);
  if (actorAccounts.length === 0) return { blocked: false };
  if (actorAccounts.some((a) => a.isAppOwner)) return { blocked: false };

  const scoped = communityId
    ? actorAccounts.filter((a) => a.communityId === communityId)
    : actorAccounts;
  const checkSet = scoped.length > 0 ? scoped : actorAccounts;
  const isBlocked = checkSet.every((a) =>
    getEffectiveRestrictions(a).blockedFeatures.includes(feature)
  );
  if (isBlocked) {
    return {
      blocked: true,
      reason: 'Fitur ini sedang dibatasi untuk akun adminmu oleh Super Admin Aplikasi.',
    };
  }
  return { blocked: false };
}

export interface AdminFilterCriteria {
  query: string;
  communityId: string;
  role: 'all' | AdminRole;
  status: 'all' | AdminStatus;
}

export function filterAdminAccounts(
  accounts: CommunityAdminAccount[],
  communities: Community[],
  criteria: AdminFilterCriteria
): CommunityAdminAccount[] {
  const q = criteria.query.trim().toLowerCase();
  const commMap = new Map(communities.map((c) => [c.id, c.name.toLowerCase()]));

  return accounts.filter((acc) => {
    if (criteria.communityId !== 'all' && acc.communityId !== criteria.communityId) return false;
    if (criteria.role !== 'all' && acc.role !== criteria.role) return false;
    if (criteria.status !== 'all' && acc.status !== criteria.status) return false;
    if (!q) return true;
    const commName = commMap.get(acc.communityId) ?? '';
    return (
      acc.name.toLowerCase().includes(q) ||
      acc.email.toLowerCase().includes(q) ||
      acc.handle.toLowerCase().includes(q) ||
      commName.includes(q) ||
      getRoleLabel(acc.role).toLowerCase().includes(q)
    );
  });
}

export function syncCommunitiesAdminIds(
  communities: Community[],
  accounts: CommunityAdminAccount[]
): Community[] {
  return communities.map((comm) => {
    const activePlayerAdmins = accounts
      .filter((a) => a.communityId === comm.id && a.status === 'aktif' && a.playerId)
      .map((a) => a.playerId as string);

    const uniqueAdmins = Array.from(new Set(activePlayerAdmins));
    const uniqueMembers = Array.from(new Set([...comm.memberIds, ...uniqueAdmins]));
    return {
      ...comm,
      adminIds: uniqueAdmins,
      memberIds: uniqueMembers,
    };
  });
}

export interface PlayerFormInput {
  name: string;
  handle: string;
  city: string;
  sport: Sport;
  hand: 'Kanan' | 'Kiri';
  tier: Tier;
  grade: Player['grade'];
  elo: number;
  wins: number;
  losses: number;
  pointsDiff: number;
  mabarCount: number;
  playStyle: string;
  bio: string;
  verified?: boolean;
}

export function validatePlayerInput(
  input: PlayerFormInput,
  existingPlayers: Player[],
  editingId?: string
): {
  valid: boolean;
  errors: Partial<Record<'name' | 'handle' | 'city' | 'elo', string>>;
} {
  const errors: Partial<Record<'name' | 'handle' | 'city' | 'elo', string>> = {};
  const cleanName = input.name.trim();
  const cleanHandle = input.handle.trim().replace(/^@/, '').toLowerCase();

  if (cleanName.length < 2) {
    errors.name = 'Nama pemain wajib diisi minimal 2 karakter.';
  }
  if (cleanHandle.length < 2 || !/^[a-z0-9._-]+$/.test(cleanHandle)) {
    errors.handle = 'Handle minimal 2 karakter (huruf, angka, titik, atau garis bawah).';
  } else if (
    existingPlayers.some(
      (p) => p.id !== editingId && p.handle.trim().toLowerCase() === cleanHandle
    )
  ) {
    errors.handle = `Handle @${cleanHandle} sudah digunakan pemain lain.`;
  }
  if (input.city.trim().length < 2) {
    errors.city = 'Nama kota wajib diisi.';
  }
  if (Number.isNaN(input.elo) || input.elo < 100 || input.elo > 4000) {
    errors.elo = 'Poin ELO harus berada di antara 100 sampai 4000.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function canActorManagePlayers(
  playerId: string | null,
  accounts: CommunityAdminAccount[]
): boolean {
  const actorAccounts = getActorAdminAccounts(playerId, accounts);
  return actorAccounts.some(
    (a) => a.isAppOwner || (a.isPlatformSuperAdmin && a.permissions.manageAdmins)
  );
}

export function canDeletePlayer(
  targetPlayerId: string,
  ownerPlayerId: string
): { allowed: boolean; reason?: string } {
  if (targetPlayerId === ownerPlayerId) {
    return {
      allowed: false,
      reason: 'Tidak dapat menghapus akun Super Admin utama pemilik aplikasi.',
    };
  }
  return { allowed: true };
}

export function resetPlayerStatsToZero(players: Player[]): Player[] {
  return players.map((p) => ({
    ...p,
    tier: 'Rookie',
    grade: 'E',
    elo: 1200,
    wins: 0,
    losses: 0,
    pointsDiff: 0,
    mabarCount: 0,
    streakWeeks: 0,
    recentForm: [],
  }));
}

export function pruneDeletedPlayerFromCommunities(
  communities: Community[],
  playerId: string
): Community[] {
  return communities.map((c) => ({
    ...c,
    adminIds: c.adminIds.filter((id) => id !== playerId),
    memberIds: c.memberIds.filter((id) => id !== playerId),
    joinRequests: c.joinRequests.filter((r) => r.playerId !== playerId),
    memberDues: c.memberDues.filter((d) => d.playerId !== playerId),
    jerseyOptions: c.jerseyOptions.map((opt) => ({
      ...opt,
      votes: opt.votes.filter((id) => id !== playerId),
    })),
  }));
}

export function pruneDeletedPlayerFromMabars(
  mabars: MabarSession[],
  playerId: string
): MabarSession[] {
  return mabars.map((m) => ({
    ...m,
    participants: m.participants.filter((pt) => pt.playerId !== playerId),
  }));
}

