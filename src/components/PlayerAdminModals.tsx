import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import { Modal } from './Shared';
import type { Player, Sport, Tier } from '../types';
import { type PlayerFormInput, canDeletePlayer, validatePlayerInput } from '../utils/adminCms';
import { APP_OWNER_PLAYER_ID } from '../utils/ownerAuth';

const TIERS: Tier[] = ['Rookie', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Master'];
const GRADES: Player['grade'][] = ['B', 'C', 'D', 'E', 'F'];

interface PlayerFormModalProps {
  open: boolean;
  editingPlayer: Player | null;
  existingPlayers: Player[];
  onClose: () => void;
  onSave: (input: PlayerFormInput, editingId?: string) => { ok: boolean; error?: string };
}

export const PlayerFormModal: React.FC<PlayerFormModalProps> = ({
  open,
  editingPlayer,
  existingPlayers,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [city, setCity] = useState('Jakarta Selatan');
  const [sport, setSport] = useState<Sport>('badminton');
  const [hand, setHand] = useState<'Kanan' | 'Kiri'>('Kanan');
  const [tier, setTier] = useState<Tier>('Rookie');
  const [grade, setGrade] = useState<Player['grade']>('E');
  const [elo, setElo] = useState(1200);
  const [wins, setWins] = useState(0);
  const [losses, setLosses] = useState(0);
  const [pointsDiff, setPointsDiff] = useState(0);
  const [mabarCount, setMabarCount] = useState(0);
  const [playStyle, setPlayStyle] = useState('All-Rounder');
  const [bio, setBio] = useState('');
  const [verified, setVerified] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const editingIsOwner = editingPlayer?.id === APP_OWNER_PLAYER_ID;

  useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    setSubmitError(null);
    if (editingPlayer) {
      setName(editingPlayer.name);
      setHandle(editingPlayer.handle);
      setCity(editingPlayer.city);
      setSport(editingPlayer.sport);
      setHand(editingPlayer.hand);
      setTier(editingPlayer.tier);
      setGrade(editingPlayer.grade);
      setElo(editingPlayer.elo);
      setWins(editingPlayer.wins);
      setLosses(editingPlayer.losses);
      setPointsDiff(editingPlayer.pointsDiff);
      setMabarCount(editingPlayer.mabarCount);
      setPlayStyle(editingPlayer.playStyle);
      setBio(editingPlayer.bio);
      setVerified(Boolean(editingPlayer.verified));
    } else {
      setName('');
      setHandle('');
      setCity('Jakarta Selatan');
      setSport('badminton');
      setHand('Kanan');
      setTier('Rookie');
      setGrade('E');
      setElo(1200);
      setWins(0);
      setLosses(0);
      setPointsDiff(0);
      setMabarCount(0);
      setPlayStyle('All-Rounder');
      setBio('');
      setVerified(false);
    }
  }, [editingPlayer, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const payload: PlayerFormInput = {
      name,
      handle: handle || name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14),
      city,
      sport,
      hand,
      tier,
      grade,
      elo: Number(elo) || 1200,
      wins: Number(wins) || 0,
      losses: Number(losses) || 0,
      pointsDiff: Number(pointsDiff) || 0,
      mabarCount: Number(mabarCount) || 0,
      playStyle,
      bio,
      verified: editingIsOwner ? true : verified,
    };

    const check = validatePlayerInput(payload, existingPlayers, editingPlayer?.id);
    if (!check.valid) {
      setFieldErrors(check.errors as Record<string, string>);
      return;
    }

    const res = onSave(payload, editingPlayer?.id);
    if (!res.ok) {
      setSubmitError(res.error ?? 'Gagal menyimpan data pemain.');
      return;
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      title={editingPlayer ? `Edit Pemain · ${editingPlayer.name}` : 'Tambah Pemain Baru'}
      onClose={onClose}
      maxWidthClass="sm:max-w-2xl"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        {editingIsOwner && (
          <div className="flex items-start gap-2 rounded-xl border border-[#198744]/40 dark:border-[#d4ff33]/40 bg-[#f4fbf6] dark:bg-[#111e18] p-3 text-xs text-[#136d36] dark:text-[#d4ff33]">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Profil ini terhubung ke <strong>Super Admin Utama Pemilik Aplikasi</strong>. Status verifikasi dan akun tetap terjaga.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="pl-name" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Nama lengkap *
            </label>
            <input
              id="pl-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setFieldErrors((p) => ({ ...p, name: '' }));
              }}
              placeholder="Contoh: Reza Gunawan"
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
            {fieldErrors.name && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.name}</p>}
          </div>

          <div>
            <label htmlFor="pl-handle" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Handle / username *
            </label>
            <input
              id="pl-handle"
              type="text"
              value={handle}
              onChange={(e) => {
                setHandle(e.target.value);
                setFieldErrors((p) => ({ ...p, handle: '' }));
              }}
              placeholder="rezag"
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono"
            />
            {fieldErrors.handle && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.handle}</p>}
          </div>

          <div>
            <label htmlFor="pl-city" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Kota *
            </label>
            <input
              id="pl-city"
              type="text"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setFieldErrors((p) => ({ ...p, city: '' }));
              }}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
            {fieldErrors.city && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.city}</p>}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="pl-sport" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
                Cabang
              </label>
              <select
                id="pl-sport"
                value={sport}
                onChange={(e) => setSport(e.target.value as Sport)}
                className="w-full h-10 px-2.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
              >
                <option value="badminton" className="bg-white dark:bg-[#0f1623]">Badminton</option>
                <option value="padel" className="bg-white dark:bg-[#0f1623]">Padel</option>
              </select>
            </div>
            <div>
              <label htmlFor="pl-hand" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
                Tangan
              </label>
              <select
                id="pl-hand"
                value={hand}
                onChange={(e) => setHand(e.target.value as 'Kanan' | 'Kiri')}
                className="w-full h-10 px-2.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
              >
                <option value="Kanan" className="bg-white dark:bg-[#0f1623]">Kanan</option>
                <option value="Kiri" className="bg-white dark:bg-[#0f1623]">Kiri</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="pl-tier" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Tier
            </label>
            <select
              id="pl-tier"
              value={tier}
              onChange={(e) => setTier(e.target.value as Tier)}
              className="w-full h-10 px-2.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            >
              {TIERS.map((tr) => (
                <option key={tr} value={tr} className="bg-white dark:bg-[#0f1623]">{tr}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pl-grade" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Grade
            </label>
            <select
              id="pl-grade"
              value={grade}
              onChange={(e) => setGrade(e.target.value as Player['grade'])}
              className="w-full h-10 px-2.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            >
              {GRADES.map((gr) => (
                <option key={gr} value={gr} className="bg-white dark:bg-[#0f1623]">{gr}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pl-elo" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Poin ELO *
            </label>
            <input
              id="pl-elo"
              type="number"
              min={100}
              max={4000}
              value={elo}
              onChange={(e) => {
                setElo(Number(e.target.value));
                setFieldErrors((p) => ({ ...p, elo: '' }));
              }}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums"
            />
            {fieldErrors.elo && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.elo}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label htmlFor="pl-wins" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Menang
            </label>
            <input
              id="pl-wins"
              type="number"
              min={0}
              value={wins}
              onChange={(e) => setWins(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="pl-losses" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Kalah
            </label>
            <input
              id="pl-losses"
              type="number"
              min={0}
              value={losses}
              onChange={(e) => setLosses(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="pl-diff" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Selisih Poin
            </label>
            <input
              id="pl-diff"
              type="number"
              value={pointsDiff}
              onChange={(e) => setPointsDiff(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="pl-mabar" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Total Mabar
            </label>
            <input
              id="pl-mabar"
              type="number"
              min={0}
              value={mabarCount}
              onChange={(e) => setMabarCount(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="pl-style" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
              Gaya main
            </label>
            <input
              id="pl-style"
              type="text"
              value={playStyle}
              onChange={(e) => setPlayStyle(e.target.value)}
              placeholder="All-Rounder / Playmaker / Penyerang"
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
          </div>
          <label className="flex items-center gap-3 px-3.5 h-10 sm:mt-5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] cursor-pointer text-xs font-semibold">
            <input
              type="checkbox"
              disabled={editingIsOwner}
              checked={editingIsOwner ? true : verified}
              onChange={(e) => setVerified(e.target.checked)}
              className="w-4 h-4 accent-[#198744]"
            />
            <span>Centang Verified B-SCORE</span>
          </label>
        </div>

        <div>
          <label htmlFor="pl-bio" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">
            Bio singkat
          </label>
          <textarea
            id="pl-bio"
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Catatan singkat profil pemain..."
            className="w-full p-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[#ebf0f6] dark:border-[#1f2b3e]">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
          >
            Batal
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs font-bold"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{editingPlayer ? 'Simpan perubahan' : 'Tambah pemain'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

interface DeletePlayerModalProps {
  target: Player | null;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeletePlayerModal: React.FC<DeletePlayerModalProps> = ({
  target,
  onClose,
  onConfirm,
}) => {
  const guard = target ? canDeletePlayer(target.id, APP_OWNER_PLAYER_ID) : { allowed: true };

  return (
    <Modal open={!!target} title="Hapus pemain?" onClose={onClose}>
      {target && (
        <div className="space-y-4">
          {!guard.allowed ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-200"
            >
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Penghapusan ditahan</p>
                <p>{guard.reason}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#526077] dark:text-[#94a3b8]">
              Pemain <strong className="text-[#131b2c] dark:text-white">{target.name}</strong> (@{target.handle}) akan
              dihapus dari direktori pemain, klasemen, keanggotaan komunitas, jadwal mabar, dan daftar percakapan DM terkait.
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
            >
              {!guard.allowed ? 'Mengerti' : 'Batal'}
            </button>
            {guard.allowed && (
              <button
                type="button"
                onClick={onConfirm}
                className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Ya, hapus pemain</span>
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};

export type CleanupActionScope = 'standings' | 'chats' | 'mabars_rotasi' | 'social_media' | 'all_zero';

const CLEANUP_COPY: Record<CleanupActionScope, { title: string; body: string; cta: string }> = {
  standings: {
    title: 'Bersihkan Klasemen & Riwayat Laga?',
    body: 'Seluruh riwayat pertandingan akan dihapus dan poin ELO, menang/kalah, selisih poin, serta jumlah mabar semua pemain akan dikembalikan ke 0 (ELO awal 1200).',
    cta: 'Ya, bersihkan klasemen',
  },
  chats: {
    title: 'Bersihkan Semua Pesan & Grup?',
    body: 'Seluruh percakapan grup komunitas, chat mabar, dan pesan langsung (DM) akan dihapus permanen.',
    cta: 'Ya, bersihkan pesan & grup',
  },
  mabars_rotasi: {
    title: 'Bersihkan Mabar, Papan Rotasi & Padel?',
    body: 'Seluruh jadwal main bareng, papan antrean rotasi, dan papan turnamen padel akan dikosongkan.',
    cta: 'Ya, bersihkan mabar & rotasi',
  },
  social_media: {
    title: 'Bersihkan Beranda, Coach, Reli 3D & Notifikasi?',
    body: 'Seluruh kiriman Beranda, kelas Coach, klip analisis reli 3D, dan notifikasi akan dikosongkan.',
    cta: 'Ya, bersihkan konten',
  },
  all_zero: {
    title: 'Reset Bersih Total dari 0?',
    body: 'Seluruh komunitas, admin bawahan, pemain lain, klasemen, mabar, dan percakapan akan dihapus. Aplikasi kembali bersih dari 0 dengan hanya akun Super Admin Anda.',
    cta: 'Ya, reset total ke 0',
  },
};

export const CleanupConfirmModal: React.FC<{
  scope: CleanupActionScope | null;
  onClose: () => void;
  onConfirm: (scope: CleanupActionScope) => void;
}> = ({ scope, onClose, onConfirm }) => {
  const copy = scope ? CLEANUP_COPY[scope] : null;
  return (
    <Modal open={!!scope} title={copy?.title ?? 'Konfirmasi pembersihan'} onClose={onClose}>
      {scope && copy && (
        <div className="space-y-4">
          <p className="text-sm text-[#526077] dark:text-[#94a3b8] leading-relaxed">{copy.body}</p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => onConfirm(scope)}
              className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{copy.cta}</span>
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};
