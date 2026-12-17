import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, ShieldAlert, Trash2 } from 'lucide-react';
import { Modal } from './Shared';
import type { Community, Currency, Sport } from '../types';
import { type CommunityFormInput, validateCommunityInput } from '../utils/adminCms';

interface CommunityFormModalProps {
  open: boolean;
  editingCommunity: Community | null;
  canToggleVerified?: boolean;
  onClose: () => void;
  onSave: (input: CommunityFormInput, editingId?: string) => { ok: boolean; error?: string };
}

export const CommunityFormModal: React.FC<CommunityFormModalProps> = ({
  open,
  editingCommunity,
  canToggleVerified = false,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [sport, setSport] = useState<Sport>('badminton');
  const [city, setCity] = useState('Jakarta Selatan');
  const [venue, setVenue] = useState('');
  const [days, setDays] = useState('Rabu, Jumat');
  const [time, setTime] = useState('19:30 – 22:00');
  const [levelLabel, setLevelLabel] = useState('Semua Level');
  const [currency, setCurrency] = useState<Currency>('IDR');
  const [monthlyFee, setMonthlyFee] = useState(200000);
  const [about, setAbout] = useState('');
  const [verified, setVerified] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    setSubmitError(null);

    if (editingCommunity) {
      setName(editingCommunity.name);
      setShortName(editingCommunity.shortName);
      setSport(editingCommunity.sport);
      setCity(editingCommunity.city);
      setVenue(editingCommunity.venue);
      setDays(editingCommunity.scheduleDays.join(', '));
      setTime(editingCommunity.scheduleTime);
      setLevelLabel(editingCommunity.levelLabel);
      setCurrency(editingCommunity.currency);
      setMonthlyFee(editingCommunity.monthlyFee);
      setAbout(editingCommunity.about);
      setVerified(editingCommunity.verified);
    } else {
      setName('');
      setShortName('');
      setSport('badminton');
      setCity('Jakarta Selatan');
      setVenue('');
      setDays('Rabu, Jumat');
      setTime('19:30 – 22:00');
      setLevelLabel('Semua Level');
      setCurrency('IDR');
      setMonthlyFee(200000);
      setAbout('');
      setVerified(false);
    }
  }, [open, editingCommunity]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const payload: CommunityFormInput = {
      name,
      shortName: shortName.trim() || name.trim().split(' ').slice(0, 2).join(' '),
      sport,
      city,
      venue,
      scheduleDays: days
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      scheduleTime: time,
      levelLabel,
      currency,
      monthlyFee: Math.max(0, Number(monthlyFee) || 0),
      about:
        about.trim() ||
        `Komunitas ${sport === 'padel' ? 'padel' : 'badminton'} di ${city.trim() || 'kota ini'}. Terbuka untuk anggota baru.`,
      verified: canToggleVerified ? verified : editingCommunity?.verified,
    };

    const validation = validateCommunityInput(payload);
    if (!validation.valid) {
      setFieldErrors(validation.errors as Record<string, string>);
      return;
    }

    const res = onSave(payload, editingCommunity?.id);
    if (!res.ok) {
      setSubmitError(res.error ?? 'Gagal menyimpan data komunitas.');
      return;
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      title={editingCommunity ? `Edit Komunitas · ${editingCommunity.name}` : 'Bikin Komunitas Baru'}
      onClose={onClose}
      maxWidthClass="sm:max-w-2xl"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
          <div className="sm:col-span-8">
            <label
              htmlFor="comm-name"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Nama komunitas *
            </label>
            <input
              id="comm-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setFieldErrors((p) => ({ ...p, name: '' }));
              }}
              placeholder="Contoh: PB Menteng Raya"
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
            {fieldErrors.name && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.name}</p>
            )}
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="comm-short"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Nama singkat
            </label>
            <input
              id="comm-short"
              type="text"
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              placeholder="PB Menteng"
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label
              htmlFor="comm-sport"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Cabang olahraga
            </label>
            <select
              id="comm-sport"
              value={sport}
              onChange={(e) => setSport(e.target.value as Sport)}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            >
              <option value="badminton" className="bg-white dark:bg-[#0f1623]">Badminton</option>
              <option value="padel" className="bg-white dark:bg-[#0f1623]">Padel</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="comm-city"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Kota *
            </label>
            <input
              id="comm-city"
              type="text"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setFieldErrors((p) => ({ ...p, city: '' }));
              }}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
            {fieldErrors.city && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.city}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="comm-venue"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              GOR / Homebase *
            </label>
            <input
              id="comm-venue"
              type="text"
              value={venue}
              onChange={(e) => {
                setVenue(e.target.value);
                setFieldErrors((p) => ({ ...p, venue: '' }));
              }}
              placeholder="GOR Planet Hall A"
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
            {fieldErrors.venue && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.venue}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label
              htmlFor="comm-days"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Hari main rutin
            </label>
            <input
              id="comm-days"
              type="text"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              placeholder="Rabu, Jumat"
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="comm-time"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Jam main
            </label>
            <input
              id="comm-time"
              type="text"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="comm-level"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Level permainan
            </label>
            <input
              id="comm-level"
              type="text"
              value={levelLabel}
              onChange={(e) => setLevelLabel(e.target.value)}
              placeholder="Semua Level"
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="comm-currency"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Mata uang kas &amp; iuran
            </label>
            <select
              id="comm-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono"
            >
              {(['IDR', 'MYR', 'SGD', 'USD'] as const).map((c) => (
                <option key={c} value={c} className="bg-white dark:bg-[#0f1623]">
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="comm-fee"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Iuran member / bln
            </label>
            <input
              id="comm-fee"
              type="number"
              min={0}
              step={10000}
              value={monthlyFee}
              onChange={(e) => {
                setMonthlyFee(Number(e.target.value));
                setFieldErrors((p) => ({ ...p, monthlyFee: '' }));
              }}
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums"
            />
            {fieldErrors.monthlyFee && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.monthlyFee}</p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="comm-about"
            className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
          >
            Cerita singkat / deskripsi klub
          </label>
          <textarea
            id="comm-about"
            rows={3}
            value={about}
            onChange={(e) => setAbout(e.target.value)}
            placeholder="Jelaskan profil klub, suasana mabar, atau aturan bergabung..."
            className="w-full p-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
          />
        </div>

        {canToggleVerified && (
          <label className="flex items-start gap-3 p-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] cursor-pointer">
            <input
              type="checkbox"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#198744]"
            />
            <span className="text-xs">
              <strong className="block text-[#131b2c] dark:text-white">
                Lencana Terverifikasi B-SCORE (Verified)
              </strong>
              <span className="text-[#526077] dark:text-[#94a3b8]">
                Khusus Super Admin: menampilkan tanda centang emas pada halaman komunitas dan siaran.
              </span>
            </span>
          </label>
        )}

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
            <span>{editingCommunity ? 'Simpan perubahan' : 'Buat komunitas'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

interface DeleteCommunityModalProps {
  target: Community | null;
  mabarCount: number;
  guardReason?: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteCommunityModal: React.FC<DeleteCommunityModalProps> = ({
  target,
  mabarCount,
  guardReason,
  onClose,
  onConfirm,
}) => {
  return (
    <Modal open={!!target} title="Hapus komunitas?" onClose={onClose}>
      {target && (
        <div className="space-y-4">
          {guardReason ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-200"
            >
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Penghapusan dibatasi</p>
                <p>{guardReason}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#526077] dark:text-[#94a3b8]">
              Komunitas <strong className="text-[#131b2c] dark:text-white">{target.name}</strong> ({target.city})
              beserta <strong className="text-[#131b2c] dark:text-white">{target.memberIds.length} anggota</strong>{' '}
              dan <strong className="text-[#131b2c] dark:text-white">{mabarCount} jadwal mabar</strong> terkait akan
              dihapus permanen.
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
                <span>Ya, hapus komunitas</span>
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};
