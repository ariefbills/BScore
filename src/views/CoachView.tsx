import React, { useMemo, useState } from 'react';
import { Check, MapPin, Plus, Star } from 'lucide-react';
import { Avatar, BackLink, EmptyState, SafeImage } from '../components/Shared';
import { ASSETS } from '../data/assets';
import { useApp } from '../store/AppContext';
import type { Sport } from '../types';
import { formatMoney, initialsOf, makeId } from '../utils/format';

export const CoachView: React.FC = () => {
  const { state, currentUser, enrollCoachClass, createCoachClass, updateCoachClass } = useApp();
  const [tab, setTab] = useState<'cari' | 'saya' | 'jadi'>('cari');
  const [sport, setSport] = useState<'all' | Sport>('all');

  const [title, setTitle] = useState('');
  const [cSport, setCSport] = useState<Sport>('badminton');
  const [city, setCity] = useState('Jakarta Selatan');
  const [venue, setVenue] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [schedule, setSchedule] = useState('Sabtu · 10:00');
  const [mode, setMode] = useState<'Grup' | 'Privat'>('Grup');
  const [fee, setFee] = useState(350000);
  const [sessionsTotal, setSessionsTotal] = useState(4);
  const [maxStudents, setMaxStudents] = useState(6);

  const filtered = useMemo(
    () => state.coaches.filter((c) => sport === 'all' || c.sport === sport),
    [sport, state.coaches]
  );

  const myName = currentUser?.name ?? 'Arief Pratama';
  const myClasses = useMemo(
    () => state.coaches.filter((c) => c.isOwnClass || c.students.some((s) => s.name === myName)),
    [myName, state.coaches]
  );

  const handleCreateClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createCoachClass({
      id: makeId('co'),
      title: title.trim(),
      coachName: `Coach ${myName}`,
      coachInitials: initialsOf(myName),
      coachAccent: currentUser?.accentColor ?? 'bg-emerald-700',
      sport: cSport,
      city: city.trim() || 'Jakarta',
      venue: venue.trim() || 'GOR Utama',
      specialty: specialty.trim() || 'Teknik Dasar & Footwork',
      level: 'Semua Level',
      schedule,
      mode,
      fee: Math.max(0, Number(fee) || 0),
      sessionsTotal: Math.max(1, Number(sessionsTotal) || 4),
      maxStudents: Math.max(1, Number(maxStudents) || 6),
      enrolledCount: 0,
      rating: 5.0,
      bio: 'Kelas latihan resmi dibuka melalui B-SCORE Coach.',
      image: cSport === 'padel' ? ASSETS.padelArena : ASSETS.coachSession,
      isOwnClass: true,
      students: [],
    });
    setTitle('');
    setVenue('');
    setSpecialty('');
    setTab('saya');
  };

  return (
    <div className="space-y-6">
      <div>
        <BackLink to="/" label="Mabar" />
        <h1 className="font-display italic font-extrabold text-3xl text-[#131b2c] dark:text-white mt-1">
          Coach &amp; Latihan
        </h1>
        <p className="text-sm text-[#526077] dark:text-[#94a3b8] mt-1">
          Tingkatkan footwork, smes, atau bandeja bersama pelatih berpengalaman, atau buka kelasmu sendiri.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[#ebf0f6] dark:bg-[#161f31]">
          {(
            [
              ['cari', 'Cari Coach'],
              ['saya', `Latihanku (${myClasses.length})`],
              ['jadi', 'Jadi Coach'],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${
                tab === k ? 'bg-white dark:bg-[#0f1623] text-[#0e172a] dark:text-white' : 'text-[#526077] dark:text-[#94a3b8]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        {tab === 'cari' && (
          <div className="inline-flex p-1 rounded-xl bg-[#ebf0f6] dark:bg-[#161f31]">
            {(['all', 'badminton', 'padel'] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSport(sp)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  sport === sp ? 'bg-white dark:bg-[#0f1623] text-[#0e172a] dark:text-white' : 'text-[#526077] dark:text-[#94a3b8]'
                }`}
              >
                {sp === 'all' ? 'Semua' : sp === 'badminton' ? 'Badminton' : 'Padel'}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === 'cari' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {filtered.map((cls) => {
            const enrolled = cls.students.some((s) => s.name === myName);
            const full = cls.enrolledCount >= cls.maxStudents;
            return (
              <article
                key={cls.id}
                className="overflow-hidden rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#0c1626]">
                  <SafeImage src={cls.image} alt={cls.title} />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                      {cls.sport === 'padel' ? 'Padel' : 'Badminton'} · {cls.mode} · {cls.sessionsTotal} sesi
                    </p>
                    <h2 className="text-base font-bold text-[#131b2c] dark:text-white">{cls.title}</h2>
                    <div className="flex items-center gap-2 text-xs">
                      <Avatar initials={cls.coachInitials} accent={cls.coachAccent} size="xs" />
                      <span className="font-semibold">{cls.coachName}</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-mono">
                        <Star className="w-3 h-3 fill-current" />
                        {cls.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-[#526077] dark:text-[#94a3b8] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{cls.venue}, {cls.city}</span>
                    </p>
                    <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                      {cls.schedule} · {cls.enrolledCount}/{cls.maxStudents} murid
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#ebf0f6] dark:border-[#1f2b3e] flex items-center justify-between gap-3">
                    <span className="font-mono font-bold text-sm tabular-nums">{formatMoney(cls.fee)}</span>
                    <button
                      type="button"
                      disabled={enrolled || full}
                      onClick={() => enrollCoachClass(cls.id)}
                      className={`h-9 px-4 rounded-xl text-xs font-bold whitespace-nowrap ${
                        enrolled
                          ? 'bg-[#e7f6ec] dark:bg-emerald-950/60 text-[#136d36] dark:text-emerald-300'
                          : full
                          ? 'bg-[#ebf0f6] dark:bg-[#161f31] text-[#7b8799]'
                          : 'bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a]'
                      }`}
                    >
                      {enrolled ? 'Terdaftar' : full ? 'Penuh' : 'Daftar latihan'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {tab === 'saya' && (
        <div className="space-y-4">
          {myClasses.length === 0 ? (
            <EmptyState
              title="Belum ada kelas aktif"
              description="Daftar salah satu kelas di tab Cari Coach untuk mulai memantau progres latihanmu."
              actionLabel="Cari Coach"
              onAction={() => setTab('cari')}
            />
          ) : (
            myClasses.map((cls) => (
              <section
                key={cls.id}
                className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                      {cls.isOwnClass ? 'Kelas yang kamu buka' : cls.coachName} · {cls.schedule}
                    </p>
                    <h2 className="text-base font-bold">{cls.title}</h2>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums">
                    {cls.sessionsTotal} pertemuan · {formatMoney(cls.fee)}
                  </span>
                </div>
                <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
                  {cls.students.length === 0 ? (
                    <p className="text-xs text-[#7b8799] py-2">Belum ada murid mendaftar.</p>
                  ) : (
                    cls.students.map((st) => (
                      <div key={st.name} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                        <div>
                          <p className="font-semibold">{st.name}</p>
                          <p className="text-xs text-[#526077] dark:text-[#94a3b8]">{st.note}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold tabular-nums">
                            {st.attended}/{cls.sessionsTotal} hadir
                          </span>
                          {cls.isOwnClass && st.attended < cls.sessionsTotal && (
                            <button
                              type="button"
                              onClick={() =>
                                updateCoachClass(cls.id, (c) => ({
                                  ...c,
                                  students: c.students.map((x) =>
                                    x.name === st.name ? { ...x, attended: x.attended + 1 } : x
                                  ),
                                }))
                              }
                              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#d4ff33] text-[#0e172a] text-xs font-bold"
                            >
                              <Check className="w-3 h-3" /> +1 Hadir
                            </button>
                          )}
                          <span className={`text-xs font-semibold ${st.paid ? 'text-[#198744] dark:text-[#d4ff33]' : 'text-amber-600 dark:text-amber-400'}`}>
                            {st.paid ? 'Lunas' : 'Belum bayar'}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            ))
          )}
        </div>
      )}

      {tab === 'jadi' && (
        <form
          onSubmit={handleCreateClass}
          className="max-w-2xl rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-6 space-y-4"
        >
          <h2 className="text-base font-bold">Buka kelas latihan baru</h2>
          <div>
            <label className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1">Judul kelas</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Klinik Netting & Dropshot Pemula"
              className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={cSport}
              onChange={(e) => setCSport(e.target.value as Sport)}
              className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            >
              <option value="badminton" className="bg-white dark:bg-[#0f1623]">Badminton</option>
              <option value="padel" className="bg-white dark:bg-[#0f1623]">Padel</option>
            </select>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as 'Grup' | 'Privat')}
              className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            >
              <option value="Grup" className="bg-white dark:bg-[#0f1623]">Grup</option>
              <option value="Privat" className="bg-white dark:bg-[#0f1623]">Privat</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Nama GOR"
              className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Kota"
              className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder="Fokus teknik"
              className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
            <input
              type="text"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              placeholder="Jadwal"
              className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-[#526077] dark:text-[#94a3b8] mb-1">Tarif paket (Rp)</label>
              <input type="number" min={0} step={25000} value={fee} onChange={(e) => setFee(Number(e.target.value))} className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#526077] dark:text-[#94a3b8] mb-1">Jumlah sesi</label>
              <input type="number" min={1} max={20} value={sessionsTotal} onChange={(e) => setSessionsTotal(Number(e.target.value))} className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#526077] dark:text-[#94a3b8] mb-1">Maks murid</label>
              <input type="number" min={1} max={20} value={maxStudents} onChange={(e) => setMaxStudents(Number(e.target.value))} className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm font-mono tabular-nums" />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 h-11 px-5 rounded-xl bg-[#d4ff33] text-[#0e172a] text-sm font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>Terbitkan kelas</span>
          </button>
        </form>
      )}
    </div>
  );
};
