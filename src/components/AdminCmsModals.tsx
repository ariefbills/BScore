import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Lock, Package, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import { Modal } from './Shared';
import type {
  AdminPermissionKey,
  AdminPermissions,
  AdminRestrictions,
  AdminRole,
  AdminStatus,
  Community,
  CommunityAdminAccount,
  PackageTier,
  Player,
  RestrictedFeatureKey,
} from '../types';
import {
  ADMIN_ROLES,
  ALL_PERMISSIONS,
  EMPTY_PERMISSIONS,
  PACKAGE_PLANS,
  PERMISSION_GROUPS,
  PERMISSION_LIST,
  RESTRICTED_FEATURES_META,
  type AdminFormInput,
  countGrantedPermissions,
  getDefaultPackageForRole,
  getDefaultPermissionsForRole,
  getDefaultRestrictionsForPackage,
  getEffectivePackage,
  getEffectiveRestrictions,
  getPackagePlan,
  getRoleLabel,
  resolveRoleForPermissions,
  validateAdminInput,
} from '../utils/adminCms';

interface AdminFormModalProps {
  open: boolean;
  editingAccount: CommunityAdminAccount | null;
  communities: Community[];
  manageableCommunityIds: string[];
  existingAccounts: CommunityAdminAccount[];
  players: Player[];
  isActorPlatformAdmin: boolean;
  actorCanManagePackages?: boolean;
  defaultCommunityId?: string;
  onClose: () => void;
  onSave: (
    input: AdminFormInput & { playerId?: string },
    editingId?: string
  ) => { ok: boolean; error?: string };
}

export const AdminFormModal: React.FC<AdminFormModalProps> = ({
  open,
  editingAccount,
  communities,
  manageableCommunityIds,
  existingAccounts,
  players,
  isActorPlatformAdmin,
  actorCanManagePackages = false,
  defaultCommunityId,
  onClose,
  onSave,
}) => {
  const allowedCommunities = communities.filter((c) => manageableCommunityIds.includes(c.id));
  const fallbackCommId =
    defaultCommunityId && manageableCommunityIds.includes(defaultCommunityId)
      ? defaultCommunityId
      : allowedCommunities[0]?.id ?? (isActorPlatformAdmin ? 'platform' : '');

  const [sourceMode, setSourceMode] = useState<'new' | 'existing'>('new');
  const [selectedPlayerId, setSelectedPlayerId] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [handle, setHandle] = useState('');
  const [phone, setPhone] = useState('');
  const [communityId, setCommunityId] = useState(fallbackCommId);
  const [role, setRole] = useState<AdminRole>('koordinator');
  const [status, setStatus] = useState<AdminStatus>('aktif');
  const [packageTier, setPackageTier] = useState<PackageTier>('Gratis');
  const [canCreateCommunity, setCanCreateCommunity] = useState(true);
  const [isPlatformSuperAdmin, setIsPlatformSuperAdmin] = useState(false);
  const [permissions, setPermissions] = useState<AdminPermissions>(
    getDefaultPermissionsForRole('koordinator')
  );
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const editingIsOwner = Boolean(editingAccount?.isAppOwner);

  useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    setSubmitError(null);

    if (editingAccount) {
      setSourceMode('new');
      setSelectedPlayerId(editingAccount.playerId ?? '');
      setName(editingAccount.name);
      setEmail(editingAccount.email);
      setHandle(editingAccount.handle);
      setPhone(editingAccount.phone ?? '');
      setCommunityId(editingAccount.communityId);
      setRole(editingAccount.role);
      setStatus(editingAccount.status);
      setPackageTier(getEffectivePackage(editingAccount));
      setCanCreateCommunity(getEffectiveRestrictions(editingAccount).canCreateCommunity);
      setIsPlatformSuperAdmin(Boolean(editingAccount.isPlatformSuperAdmin));
      setPermissions({ ...editingAccount.permissions });
      setNotes(editingAccount.notes ?? '');
    } else {
      const initialRole: AdminRole = fallbackCommId === 'platform' ? 'super_admin' : 'koordinator';
      const initialPkg = getDefaultPackageForRole(initialRole, false);
      setSourceMode('new');
      setSelectedPlayerId('');
      setName('');
      setEmail('');
      setHandle('');
      setPhone('');
      setCommunityId(fallbackCommId);
      setRole(initialRole);
      setStatus('aktif');
      setPackageTier(initialPkg);
      setCanCreateCommunity(fallbackCommId === 'platform' ? true : initialPkg !== 'Gratis');
      setIsPlatformSuperAdmin(false);
      setPermissions(getDefaultPermissionsForRole(initialRole));
      setNotes('');
    }
  }, [open, editingAccount, fallbackCommId]);

  const handlePickExistingPlayer = (pid: string) => {
    setSelectedPlayerId(pid);
    const pl = players.find((p) => p.id === pid);
    if (!pl) return;
    setName(pl.name);
    setHandle(pl.handle);
    setEmail(`${pl.handle}@bscore.id`);
    setFieldErrors({});
  };

  const handleRoleChange = (nextRole: AdminRole) => {
    setRole(nextRole);
    if (nextRole !== 'custom') {
      setPermissions(getDefaultPermissionsForRole(nextRole));
      if (!editingAccount) {
        setPackageTier(getDefaultPackageForRole(nextRole, false));
      }
    }
    setFieldErrors((prev) => ({ ...prev, permissions: '' }));
  };

  const togglePerm = (key: AdminPermissionKey) => {
    if (editingIsOwner) return;
    setPermissions((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      setRole(resolveRoleForPermissions(role, next));
      return next;
    });
    setFieldErrors((prev) => ({ ...prev, permissions: '' }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const baseRestrictions = editingAccount
      ? getEffectiveRestrictions(editingAccount)
      : getDefaultRestrictionsForPackage(
          actorCanManagePackages ? packageTier : getDefaultPackageForRole(role, false),
          false
        );

    const payload: AdminFormInput & { playerId?: string } = {
      name,
      email,
      handle: handle || name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14),
      phone,
      communityId,
      role: editingIsOwner ? 'super_admin' : role,
      status: editingIsOwner ? 'aktif' : status,
      isPlatformSuperAdmin: editingIsOwner
        ? true
        : isActorPlatformAdmin
        ? isPlatformSuperAdmin
        : editingAccount?.isPlatformSuperAdmin,
      packageTier: editingIsOwner
        ? 'Brand Komunitas'
        : actorCanManagePackages
        ? packageTier
        : editingAccount?.packageTier,
      restrictions: editingIsOwner
        ? getDefaultRestrictionsForPackage('Brand Komunitas', true)
        : actorCanManagePackages
        ? { ...baseRestrictions, canCreateCommunity }
        : editingAccount?.restrictions,
      permissions: editingIsOwner ? { ...ALL_PERMISSIONS } : permissions,
      notes,
      playerId: !editingAccount && sourceMode === 'existing' ? selectedPlayerId || undefined : undefined,
    };

    const validation = validateAdminInput(payload, existingAccounts, editingAccount?.id);
    if (!validation.valid) {
      setFieldErrors(validation.errors as Record<string, string>);
      return;
    }

    const res = onSave(payload, editingAccount?.id);
    if (!res.ok) {
      setSubmitError(res.error ?? 'Gagal menyimpan data admin.');
      return;
    }
    onClose();
  };

  const grantedCount = countGrantedPermissions(permissions);

  return (
    <Modal
      open={open}
      title={editingAccount ? `Edit Admin · ${editingAccount.name}` : 'Tambah Akun Admin Komunitas'}
      onClose={onClose}
      maxWidthClass="sm:max-w-2xl"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        {editingIsOwner && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#198744]/40 dark:border-[#d4ff33]/40 bg-[#f4fbf6] dark:bg-[#111e18] p-3 text-xs text-[#136d36] dark:text-[#d4ff33]">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Akun ini adalah <strong>Super Admin Utama Pemilik Aplikasi</strong> dengan paket Brand Komunitas dan akses penuh yang tidak dapat dicabut.
            </span>
          </div>
        )}

        {!editingAccount && (
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8]">
              Sumber akun admin
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#ebf0f6] dark:bg-[#161f31]">
              <button
                type="button"
                onClick={() => {
                  setSourceMode('new');
                  setSelectedPlayerId('');
                }}
                className={`h-9 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  sourceMode === 'new'
                    ? 'bg-white dark:bg-[#0f1623] text-[#0e172a] dark:text-white'
                    : 'text-[#526077] dark:text-[#94a3b8]'
                }`}
              >
                Buat akun baru
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('existing')}
                className={`h-9 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  sourceMode === 'existing'
                    ? 'bg-white dark:bg-[#0f1623] text-[#0e172a] dark:text-white'
                    : 'text-[#526077] dark:text-[#94a3b8]'
                }`}
              >
                Pilih dari pemain
              </button>
            </div>

            {sourceMode === 'existing' && (
              <div>
                <label
                  htmlFor="admin-player-pick"
                  className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
                >
                  Pilih profil pemain B-SCORE
                </label>
                <select
                  id="admin-player-pick"
                  value={selectedPlayerId}
                  onChange={(e) => handlePickExistingPlayer(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
                >
                  <option value="" className="bg-white dark:bg-[#0f1623]">
                    — Pilih pemain —
                  </option>
                  {players.map((p) => (
                    <option key={p.id} value={p.id} className="bg-white dark:bg-[#0f1623]">
                      {p.name} (@{p.handle} · {p.city})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {/* Identity fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="admin-name"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Nama lengkap *
            </label>
            <input
              id="admin-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setFieldErrors((prev) => ({ ...prev, name: '' }));
              }}
              placeholder="Contoh: Tari Wulandari"
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
            {fieldErrors.name && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Email akun admin *
            </label>
            <input
              id="admin-email"
              type="email"
              disabled={editingIsOwner}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setFieldErrors((prev) => ({ ...prev, email: '' }));
              }}
              placeholder="nama@komunitas.id"
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm disabled:opacity-60"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="admin-handle"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Username / handle *
            </label>
            <input
              id="admin-handle"
              type="text"
              value={handle}
              onChange={(e) => {
                setHandle(e.target.value);
                setFieldErrors((prev) => ({ ...prev, handle: '' }));
              }}
              placeholder="tariw"
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono"
            />
            {fieldErrors.handle && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.handle}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="admin-phone"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              No. WhatsApp (opsional)
            </label>
            <input
              id="admin-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0812-xxxx-xxxx"
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono"
            />
          </div>
        </div>

        {/* Community, Role, Status */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
          <div className="sm:col-span-5">
            <label
              htmlFor="admin-community"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Komunitas *
            </label>
            <select
              id="admin-community"
              value={communityId}
              onChange={(e) => {
                setCommunityId(e.target.value);
                setFieldErrors((prev) => ({ ...prev, communityId: '' }));
              }}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            >
              {isActorPlatformAdmin && (
                <option value="platform" className="bg-white dark:bg-[#0f1623]">
                  Belum ditugaskan (Siap buka komunitas baru)
                </option>
              )}
              {allowedCommunities.map((c) => (
                <option key={c.id} value={c.id} className="bg-white dark:bg-[#0f1623]">
                  {c.name}
                </option>
              ))}
            </select>
            {fieldErrors.communityId && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.communityId}</p>
            )}
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="admin-role"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Jabatan / Peran
            </label>
            <select
              id="admin-role"
              disabled={editingIsOwner}
              value={role}
              onChange={(e) => handleRoleChange(e.target.value as AdminRole)}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm disabled:opacity-60"
            >
              {ADMIN_ROLES.map((r) => (
                <option key={r.id} value={r.id} className="bg-white dark:bg-[#0f1623]">
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="admin-status"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Status akun
            </label>
            <select
              id="admin-status"
              disabled={editingIsOwner}
              value={status}
              onChange={(e) => setStatus(e.target.value as AdminStatus)}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm disabled:opacity-60"
            >
              <option value="aktif" className="bg-white dark:bg-[#0f1623]">Aktif</option>
              <option value="menunggu" className="bg-white dark:bg-[#0f1623]">Menunggu Aktivasi</option>
              <option value="nonaktif" className="bg-white dark:bg-[#0f1623]">Nonaktif</option>
            </select>
          </div>
        </div>

        {actorCanManagePackages && !editingIsOwner && (
          <div className="space-y-3">
            <div>
              <label
                htmlFor="admin-package-select"
                className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
              >
                Paket langganan admin
              </label>
              <select
                id="admin-package-select"
                value={packageTier}
                onChange={(e) => setPackageTier(e.target.value as PackageTier)}
                className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
              >
                {PACKAGE_PLANS.map((plan) => (
                  <option key={plan.id} value={plan.id} className="bg-white dark:bg-[#0f1623]">
                    {plan.id} ({plan.priceLabel}) — Maks {plan.maxSubAdmins} admin, {plan.broadcastQuotaMinutes} mnt siar
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-start gap-3 p-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] cursor-pointer">
              <input
                type="checkbox"
                checked={canCreateCommunity}
                onChange={(e) => setCanCreateCommunity(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#198744]"
              />
              <span className="text-xs">
                <strong className="block text-[#131b2c] dark:text-white">
                  Izinkan buat &amp; buka komunitas baru
                </strong>
                <span className="text-[#526077] dark:text-[#94a3b8]">
                  Aktifkan agar admin ini bisa membuka komunitas baru dan menerima pendaftaran member.
                </span>
              </span>
            </label>
          </div>
        )}

        {isActorPlatformAdmin && !editingIsOwner && (
          <label className="flex items-start gap-3 p-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] cursor-pointer">
            <input
              type="checkbox"
              checked={isPlatformSuperAdmin}
              onChange={(e) => setIsPlatformSuperAdmin(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#198744]"
            />
            <span className="text-xs">
              <strong className="block text-[#131b2c] dark:text-white">
                Pengelola Lintas Komunitas (Platform Super Admin)
              </strong>
              <span className="text-[#526077] dark:text-[#94a3b8]">
                Mengizinkan akun ini mengelola admin di seluruh komunitas terdaftar.
              </span>
            </span>
          </label>
        )}

        {/* Granular Permissions */}
        <div className="space-y-3 pt-2 border-t border-[#ebf0f6] dark:border-[#1f2b3e]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#131b2c] dark:text-white">
                Pengaturan Hak Akses ({grantedCount}/10 aktif)
              </h3>
              <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                {ADMIN_ROLES.find((r) => r.id === role)?.summary}
              </p>
            </div>
            {!editingIsOwner && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setPermissions({ ...ALL_PERMISSIONS });
                    setRole('super_admin');
                  }}
                  className="h-8 px-2.5 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-[11px] font-semibold whitespace-nowrap"
                >
                  Pilih semua
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPermissions({ ...EMPTY_PERMISSIONS });
                    setRole('custom');
                  }}
                  className="h-8 px-2.5 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-[11px] font-semibold whitespace-nowrap"
                >
                  Kosongkan
                </button>
              </div>
            )}
          </div>

          {fieldErrors.permissions && (
            <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors.permissions}</p>
          )}

          <div className="space-y-4">
            {PERMISSION_GROUPS.map((group) => {
              const items = PERMISSION_LIST.filter((p) => p.group === group.id);
              return (
                <div key={group.id} className="space-y-1.5">
                  <p className="text-xs font-bold text-[#131b2c] dark:text-white">{group.title}</p>
                  <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e] rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e]">
                    {items.map((perm) => (
                      <label
                        key={perm.key}
                        className="flex items-start justify-between gap-3 px-3.5 py-2.5 cursor-pointer hover:bg-[#f8fafd] dark:hover:bg-[#131c2c]"
                      >
                        <div className="min-w-0">
                          <span className="block text-xs font-semibold text-[#131b2c] dark:text-white">
                            {perm.label}
                          </span>
                          <span className="block text-[11px] text-[#526077] dark:text-[#94a3b8]">
                            {perm.description}
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          disabled={editingIsOwner}
                          checked={permissions[perm.key]}
                          onChange={() => togglePerm(perm.key)}
                          aria-label={perm.label}
                          className="mt-0.5 w-4 h-4 accent-[#198744] shrink-0 disabled:opacity-60"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-notes"
            className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
          >
            Catatan tugas (opsional)
          </label>
          <textarea
            id="admin-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Mis. Penanggung jawab sesi Rabu malam & rekap kas bulanan..."
            className="w-full p-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#ebf0f6] dark:border-[#1f2b3e]">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs font-bold whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{editingAccount ? 'Simpan perubahan' : 'Simpan akun admin'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

interface AdminPackageRestrictionModalProps {
  target: CommunityAdminAccount | null;
  communityName: string;
  onClose: () => void;
  onSave: (
    adminId: string,
    packageTier: PackageTier,
    restrictions: AdminRestrictions,
    broadcastQuotaMinutes: number
  ) => { ok: boolean; error?: string };
}

export const AdminPackageRestrictionModal: React.FC<AdminPackageRestrictionModalProps> = ({
  target,
  communityName,
  onClose,
  onSave,
}) => {
  const [packageTier, setPackageTier] = useState<PackageTier>('Gratis');
  const [broadcastQuotaMinutes, setBroadcastQuotaMinutes] = useState(60);
  const [maxSubAdmins, setMaxSubAdmins] = useState(2);
  const [maxMabarPerMonth, setMaxMabarPerMonth] = useState(8);
  const [canCreateCommunity, setCanCreateCommunity] = useState(false);
  const [canDeleteCommunity, setCanDeleteCommunity] = useState(false);
  const [canManagePackages, setCanManagePackages] = useState(false);
  const [blockedFeatures, setBlockedFeatures] = useState<RestrictedFeatureKey[]>([]);
  const [expiryDate, setExpiryDate] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!target) return;
    setSubmitError(null);
    const pkg = getEffectivePackage(target);
    const plan = getPackagePlan(pkg);
    const eff = getEffectiveRestrictions(target);

    setPackageTier(pkg);
    setBroadcastQuotaMinutes(target.broadcastQuotaMinutes ?? plan.broadcastQuotaMinutes);
    setMaxSubAdmins(eff.maxSubAdmins);
    setMaxMabarPerMonth(eff.maxMabarPerMonth);
    setCanCreateCommunity(eff.canCreateCommunity);
    setCanDeleteCommunity(eff.canDeleteCommunity);
    setCanManagePackages(eff.canManagePackages);
    setBlockedFeatures([...eff.blockedFeatures]);
    setExpiryDate(eff.expiryDate ?? '');
  }, [target]);

  const handleSelectPackage = (tier: PackageTier) => {
    setPackageTier(tier);
    const plan = getPackagePlan(tier);
    const def = getDefaultRestrictionsForPackage(tier, false);
    setBroadcastQuotaMinutes(plan.broadcastQuotaMinutes);
    setMaxSubAdmins(def.maxSubAdmins);
    setMaxMabarPerMonth(def.maxMabarPerMonth);
    setCanCreateCommunity(def.canCreateCommunity);
    setCanDeleteCommunity(def.canDeleteCommunity);
  };

  const toggleBlockedFeature = (key: RestrictedFeatureKey) => {
    setBlockedFeatures((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    setSubmitError(null);

    const res = onSave(
      target.id,
      packageTier,
      {
        canCreateCommunity,
        canDeleteCommunity,
        canManagePackages,
        maxSubAdmins: Math.max(0, Number(maxSubAdmins) || 0),
        maxMabarPerMonth: Math.max(0, Number(maxMabarPerMonth) || 0),
        blockedFeatures,
        expiryDate: expiryDate.trim() || undefined,
      },
      Math.max(0, Number(broadcastQuotaMinutes) || 0)
    );

    if (!res.ok) {
      setSubmitError(res.error ?? 'Gagal memperbarui paket dan batasan admin.');
      return;
    }
    onClose();
  };

  return (
    <Modal
      open={!!target}
      title={target ? `Paket & Pembatasan · ${target.name}` : 'Paket & Pembatasan'}
      onClose={onClose}
      maxWidthClass="sm:max-w-2xl"
    >
      {target && (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] p-3.5 text-xs text-[#526077] dark:text-[#94a3b8]">
            <p className="font-bold text-[#131b2c] dark:text-white">
              {target.name} · {getRoleLabel(target.role)}
            </p>
            <p className="mt-0.5">
              {target.email} · Komunitas: <strong className="text-[#131b2c] dark:text-white">{communityName}</strong>
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-[#131b2c] dark:text-white flex items-center gap-1.5">
              <Package className="w-4 h-4 text-[#198744] dark:text-[#d4ff33]" />
              <span>Pilih Paket Admin (klik untuk isi kuota standar paket)</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {PACKAGE_PLANS.map((plan) => {
                const active = packageTier === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => handleSelectPackage(plan.id)}
                    className={`rounded-xl border p-3.5 text-left transition-colors ${
                      active
                        ? 'border-[#198744] dark:border-[#d4ff33] bg-[#f4fbf6] dark:bg-[#111e18]'
                        : 'border-[#dde4ee] dark:border-[#1f2b3e] hover:border-[#7b8799]'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#131b2c] dark:text-white">{plan.id}</p>
                    <p className="font-mono text-xs font-bold text-[#198744] dark:text-[#d4ff33] mt-0.5">
                      {plan.priceLabel}
                    </p>
                    <p className="text-[11px] text-[#526077] dark:text-[#94a3b8] mt-1">
                      Maks {plan.maxSubAdmins} admin · {plan.maxMabarPerMonth} mabar
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor="pkg-max-admins"
                className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
              >
                Kuota Sub-Admin
              </label>
              <input
                id="pkg-max-admins"
                type="number"
                min={0}
                value={maxSubAdmins}
                onChange={(e) => setMaxSubAdmins(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="pkg-max-mabar"
                className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
              >
                Maks. Mabar / Bln
              </label>
              <input
                id="pkg-max-mabar"
                type="number"
                min={0}
                value={maxMabarPerMonth}
                onChange={(e) => setMaxMabarPerMonth(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="pkg-broadcast-quota"
                className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
              >
                Kuota Siaran (mnt)
              </label>
              <input
                id="pkg-broadcast-quota"
                type="number"
                min={0}
                step={30}
                value={broadcastQuotaMinutes}
                onChange={(e) => setBroadcastQuotaMinutes(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="pkg-expiry"
                className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
              >
                Masa Berlaku (opsional)
              </label>
              <input
                id="pkg-expiry"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs font-mono"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#ebf0f6] dark:border-[#1f2b3e]">
            <p className="text-xs font-bold text-[#131b2c] dark:text-white">
              Kendali Komunitas &amp; Paket
            </p>
            <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e] rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e]">
              <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs cursor-pointer">
                <span>Boleh membuat komunitas baru</span>
                <input
                  type="checkbox"
                  checked={canCreateCommunity}
                  onChange={(e) => setCanCreateCommunity(e.target.checked)}
                  className="w-4 h-4 accent-[#198744]"
                />
              </label>
              <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs cursor-pointer">
                <span>Boleh menghapus komunitas</span>
                <input
                  type="checkbox"
                  checked={canDeleteCommunity}
                  onChange={(e) => setCanDeleteCommunity(e.target.checked)}
                  className="w-4 h-4 accent-[#198744]"
                />
              </label>
              <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs cursor-pointer">
                <span>Boleh mengatur paket admin lain (khusus lintas komunitas)</span>
                <input
                  type="checkbox"
                  checked={canManagePackages}
                  onChange={(e) => setCanManagePackages(e.target.checked)}
                  className="w-4 h-4 accent-[#198744]"
                />
              </label>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#ebf0f6] dark:border-[#1f2b3e]">
            <p className="text-xs font-bold text-[#131b2c] dark:text-white flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Pembatasan Fitur Khusus</span>
            </p>
            <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e] rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e]">
              {RESTRICTED_FEATURES_META.map((feat) => (
                <label
                  key={feat.key}
                  className="flex items-start justify-between gap-3 px-3.5 py-2.5 cursor-pointer hover:bg-[#f8fafd] dark:hover:bg-[#131c2c]"
                >
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-[#131b2c] dark:text-white">
                      {feat.label}
                    </span>
                    <span className="block text-[11px] text-[#526077] dark:text-[#94a3b8]">
                      {feat.description}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={blockedFeatures.includes(feat.key)}
                    onChange={() => toggleBlockedFeature(feat.key)}
                    aria-label={feat.label}
                    className="mt-0.5 w-4 h-4 accent-amber-600 shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#ebf0f6] dark:border-[#1f2b3e]">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs font-bold whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Simpan Paket &amp; Batas</span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};

interface DeleteAdminModalProps {
  target: CommunityAdminAccount | null;
  communityName: string;
  guardReason?: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteAdminModal: React.FC<DeleteAdminModalProps> = ({
  target,
  communityName,
  guardReason,
  onClose,
  onConfirm,
}) => {
  return (
    <Modal open={!!target} title="Hapus akun admin?" onClose={onClose}>
      {target && (
        <div className="space-y-4">
          {guardReason ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-200"
            >
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Penghapusan ditahan</p>
                <p>{guardReason}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#526077] dark:text-[#94a3b8]">
              Akun admin <strong className="text-[#131b2c] dark:text-white">{target.name}</strong> ({target.email})
              sebagai <strong className="text-[#131b2c] dark:text-white">{getRoleLabel(target.role)}</strong> di{' '}
              <strong className="text-[#131b2c] dark:text-white">{communityName}</strong> akan dicabut hak aksesnya
              dan dihapus dari daftar pengurus.
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold whitespace-nowrap"
            >
              {guardReason ? 'Mengerti' : 'Batal'}
            </button>
            {!guardReason && (
              <button
                type="button"
                onClick={onConfirm}
                className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Ya, hapus admin</span>
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};

