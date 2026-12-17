import React, { useState } from 'react';
import { BackLink } from '../components/Shared';
import { useApp } from '../store/AppContext';
import type { Sport } from '../types';
import { makeId } from '../utils/format';
import { navigate } from '../utils/router';

export const CreateMabarView: React.FC = () => {
  const { state, currentUser, createMabar } = useApp();
  const [title, setTitle] = useState('');
  const [communityId, setCommunityId] = useState(state.communities[0]?.id ?? '');
  const [sport, setSport] = useState<Sport>('badminton');
  const [venue, setVenue] = useState('GOR Senayan Hall B');
  const [city, setCity] = useState('Jakarta Selatan');
  const [date, setDate] = useState('2026-12-22');
  const [startTime, setStartTime] = useState('19:30');
  const [endTime, setEndTime] = useState('22:00');
  const [courts, setCourts] = useState(2);
  const [maxSlots, setMaxSlots] = useState(12);
  const [levelLabel, setLevelLabel] = useState('Pemula – Menengah');
  const [splitMode, setSplitMode] = useState<'flat' | 'bagi-rata'>('flat');
  const [feePerPlayer, setFeePerPlayer] = useState(45000);
  const [courtTotalCost, setCourtTotalCost] = useState(320000);
  const [shuttleCostEach, setShuttleCostEach] = useState(15000);
  const [playMode, setPlayMode] = useState<'lengkap' | 'skor-saja'>('lengkap');
  const [visibility, setVisibility] = useState<'terbuka' | 'anggota'>('terbuka');
  const [lockSlotPrepay, setLockSlotPrepay] = useState(false);
  const [notes, setNotes] = useState('');

  const selectedCommunity = state.communities.find((c) => c.id === communityId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = makeId('m');
    const cleanTitle = title.trim() || `Mabar ${sport === 'padel' ? 'Padel' : 'Badminton'} · ${selectedCommunity?.shortName ?? city}`;
    const hostId = currentUser?.id ?? 'p-arief';
    const hostName = currentUser?.name ?? 'Arief Pratama';

    createMabar({
      id,
      title: cleanTitle,
      communityId: selectedCommunity?.id ?? '',
      communityName: selectedCommunity?.name ?? 'Umum',
      sport,
      city: city.trim() || 'Jakarta',
      venue: venue.trim() || 'GOR Utama',
      date,
      startTime,
      endTime,
      courts: Math.max(1, Number(courts) || 1),
      maxSlots: Math.max(2, Number(maxSlots) || 8),
      levelLabel,
      feePerPlayer: Math.max(0, Number(feePerPlayer) || 0),
      courtTotalCost: Math.max(0, Number(courtTotalCost) || 0),
      shuttleCostEach: Math.max(0, Number(shuttleCostEach) || 0),
      splitMode,
      playMode,
      visibility,
      lockSlotPrepay,
      hostId,
      status: 'terbuka',
      notes: notes.trim(),
      participants: [
        {
          playerId: hostId,
          name: hostName,
          status: 'ikut',
          present: false,
          paid: true,
          isMemberWaived: currentUser?.isMonthlyMemberOf.includes(selectedCommunity?.id ?? ''),
        },
      ],
      fixtures: [],
    });
    navigate(`/mabar/${id}`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <BackLink to="/" label="Kembali ke Mabar" />
        <h1 className="mt-2 font-display italic font-extrabold text-3xl text-[#131b2c] dark:text-white">
          Buat Main Bareng
        </h1>
        <p className="mt-1 text-sm text-[#526077] dark:text-[#94a3b8]">
          Atur jadwal, cabang, cara main, dan aturan iuran. Setelah dibuat kamu bisa langsung membuka absensi, drawing, dan papan skor.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-6 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
              Cabang olahraga
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['badminton', 'padel'] as const).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSport(sp)}
                  className={`min-h-[42px] rounded-xl border text-sm font-semibold transition-colors ${
                    sport === sp
                      ? 'border-[#198744] dark:border-[#d4ff33] bg-[#e7f6ec] dark:bg-[#d4ff33]/15 text-[#0e172a] dark:text-white'
                      : 'border-[#dde4ee] dark:border-[#1f2b3e] text-[#526077] dark:text-[#94a3b8]'
                  }`}
                >
                  {sp === 'badminton' ? 'Badminton' : 'Padel'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="m-comm" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
              Komunitas penyelenggara
            </label>
            <select
              id="m-comm"
              value={communityId}
              onChange={(e) => {
                const c = state.communities.find((x) => x.id === e.target.value);
                setCommunityId(e.target.value);
                if (c) {
                  setSport(c.sport);
                  setVenue(c.venue);
                  setCity(c.city);
                }
              }}
              className="w-full h-[42px] px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            >
              <option value="" className="bg-white dark:bg-[#0f1623]">
                Umum (Tanpa Komunitas)
              </option>
              {state.communities.map((c) => (
                <option key={c.id} value={c.id} className="bg-white dark:bg-[#0f1623]">
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="m-title" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
            Judul sesi
          </label>
          <input
            id="m-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Mabar Rabu Malam"
            className="w-full h-11 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="m-venue" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
              Nama GOR / Lapangan
            </label>
            <input
              id="m-venue"
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
          </div>
          <div>
            <label htmlFor="m-city" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
              Kota
            </label>
            <input
              id="m-city"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="m-date" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
              Tanggal
            </label>
            <input
              id="m-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
          </div>
          <div>
            <label htmlFor="m-start" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
              Jam mulai
            </label>
            <input
              id="m-start"
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
          </div>
          <div>
            <label htmlFor="m-end" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
              Jam selesai
            </label>
            <input
              id="m-end"
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="m-courts" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
              Jumlah lapangan
            </label>
            <input
              id="m-courts"
              type="number"
              min={1}
              max={12}
              value={courts}
              onChange={(e) => setCourts(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="m-slots" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
              Kuota pemain
            </label>
            <input
              id="m-slots"
              type="number"
              min={2}
              max={60}
              value={maxSlots}
              onChange={(e) => setMaxSlots(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="m-level" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
              Level
            </label>
            <select
              id="m-level"
              value={levelLabel}
              onChange={(e) => setLevelLabel(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            >
              <option className="bg-white dark:bg-[#0f1623]">Semua Level</option>
              <option className="bg-white dark:bg-[#0f1623]">Pemula – Menengah</option>
              <option className="bg-white dark:bg-[#0f1623]">Menengah – Mahir</option>
              <option className="bg-white dark:bg-[#0f1623]">Kompetitif</option>
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-[#ebf0f6] dark:border-[#1f2b3e] space-y-4">
          <h2 className="text-sm font-bold text-[#131b2c] dark:text-white">Cara main &amp; iuran</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
                Cara main
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['lengkap', 'Lengkap'],
                    ['skor-saja', 'Skor saja'],
                  ] as const
                ).map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setPlayMode(v)}
                    className={`min-h-[40px] rounded-xl border text-xs font-semibold ${
                      playMode === v
                        ? 'border-[#198744] dark:border-[#d4ff33] bg-[#e7f6ec] dark:bg-[#d4ff33]/15 text-[#0e172a] dark:text-white'
                        : 'border-[#dde4ee] dark:border-[#1f2b3e] text-[#526077] dark:text-[#94a3b8]'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
                Siapa yang bisa ikut
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['terbuka', 'Terbuka'],
                    ['anggota', 'Khusus anggota'],
                  ] as const
                ).map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVisibility(v)}
                    className={`min-h-[40px] rounded-xl border text-xs font-semibold ${
                      visibility === v
                        ? 'border-[#198744] dark:border-[#d4ff33] bg-[#e7f6ec] dark:bg-[#d4ff33]/15 text-[#0e172a] dark:text-white'
                        : 'border-[#dde4ee] dark:border-[#1f2b3e] text-[#526077] dark:text-[#94a3b8]'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="m-split" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
                Skema biaya
              </label>
              <select
                id="m-split"
                value={splitMode}
                onChange={(e) => setSplitMode(e.target.value as 'flat' | 'bagi-rata')}
                className="w-full h-11 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
              >
                <option value="flat" className="bg-white dark:bg-[#0f1623]">Tarif tetap per orang</option>
                <option value="bagi-rata" className="bg-white dark:bg-[#0f1623]">Bagi rata (lap + kok)</option>
              </select>
            </div>
            {splitMode === 'flat' ? (
              <div>
                <label htmlFor="m-fee" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
                  Biaya per orang (Rp)
                </label>
                <input
                  id="m-fee"
                  type="number"
                  min={0}
                  step={5000}
                  value={feePerPlayer}
                  onChange={(e) => setFeePerPlayer(Number(e.target.value))}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums"
                />
              </div>
            ) : (
              <div>
                <label htmlFor="m-court-cost" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
                  Total sewa lapangan (Rp)
                </label>
                <input
                  id="m-court-cost"
                  type="number"
                  min={0}
                  step={10000}
                  value={courtTotalCost}
                  onChange={(e) => setCourtTotalCost(Number(e.target.value))}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums"
                />
              </div>
            )}
            <div>
              <label htmlFor="m-kok" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
                Harga per kok (Rp)
              </label>
              <input
                id="m-kok"
                type="number"
                min={0}
                step={1000}
                value={shuttleCostEach}
                onChange={(e) => setShuttleCostEach(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={lockSlotPrepay}
              onChange={(e) => setLockSlotPrepay(e.target.checked)}
              className="w-4 h-4 accent-[#198744]"
            />
            <span className="text-sm text-[#131b2c] dark:text-white">
              Kunci slot: tandai peserta agar bayar di muka sebelum hari main
            </span>
          </label>
        </div>

        <div>
          <label htmlFor="m-notes" className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1.5">
            Catatan untuk peserta
          </label>
          <textarea
            id="m-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Info sepatu non-marking, lokasi parkir, atau nomor rekening..."
            className="w-full p-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="min-h-[44px] px-5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-sm font-semibold text-[#526077] dark:text-[#94a3b8]"
          >
            Batal
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-6 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-sm font-bold transition-colors"
          >
            Terbitkan Jadwal
          </button>
        </div>
      </form>
    </div>
  );
};
