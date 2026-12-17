import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Bell,
  BookOpen,
  Download,
  Flame,
  Globe,
  Lock,
  LogOut,
  Moon,
  Newspaper,
  Radio,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sun,
  Trophy,
  Tv,
  Wallet,
} from 'lucide-react';
import { BackLink, EmptyState, Modal, PlayerCard } from '../components/Shared';
import { useApp } from '../store/AppContext';
import type { Sport } from '../types';
import {
  canActorAccessCms,
  getActorAdminAccounts,
  getEffectivePackage,
  getRoleLabel,
  isActorAppOwner,
} from '../utils/adminCms';
import { initialsOf } from '../utils/format';
import { APP_OWNER_PLAYER_ID } from '../utils/ownerAuth';
import { navigate } from '../utils/router';

export const NotificationsView: React.FC = () => {
  const { state, markAllNotificationsRead, updateNotifPrefs } = useApp();
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <BackLink to="/saya" label="Saya" />
          <h1 className="font-display italic font-extrabold text-3xl mt-1">Notifikasi</h1>
        </div>
        <button
          type="button"
          onClick={markAllNotificationsRead}
          className="h-9 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold"
        >
          Tandai semua dibaca
        </button>
      </div>

      <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
        {state.notifications.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="Belum ada notifikasi"
              description="Notifikasi jadwal mabar, pendaftaran member, dan iuran akan tampil di sini."
            />
          </div>
        ) : (
          state.notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => navigate(n.route)}
              className={`w-full p-5 text-left flex items-start justify-between gap-4 hover:bg-[#f8fafd] dark:hover:bg-[#131c2c] ${
                !n.read ? 'bg-[#f4fbf6] dark:bg-[#101c15]' : ''
              }`}
            >
              <div>
                <p className="text-sm font-bold text-[#131b2c] dark:text-white">
                  {n.title} {!n.read && <span className="text-xs font-semibold text-[#198744] dark:text-[#d4ff33]">· Baru</span>}
                </p>
                <p className="text-xs text-[#526077] dark:text-[#94a3b8] mt-1">{n.body}</p>
              </div>
              <span className="text-[11px] font-mono text-[#7b8799] shrink-0">{n.time}</span>
            </button>
          ))
        )}
      </section>

      <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-3">
        <h2 className="text-sm font-bold">Preferensi pengingat</h2>
        {(
          [
            ['mabarReminder', 'Pengingat jadwal mabar'],
            ['turnAlert', 'Notifikasi giliran main & papan rotasi'],
            ['duesAlert', 'Pengingat iuran & member bulanan'],
            ['chatAlert', 'Pesan baru di grup dan DM'],
            ['matchResult', 'Pembaruan hasil laga & klasemen'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex items-center justify-between gap-3 py-1.5 text-sm cursor-pointer">
            <span>{label}</span>
            <input
              type="checkbox"
              checked={state.notifPrefs[key]}
              onChange={(e) => updateNotifPrefs({ [key]: e.target.checked })}
              className="w-4 h-4 accent-[#198744]"
            />
          </label>
        ))}
      </section>
    </div>
  );
};

export const AuthView: React.FC = () => {
  const { state, registerAccount, switchAccount, loginAsOwner } = useApp();
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [ownerError, setOwnerError] = useState<string | null>(null);
  const [ownerLoading, setOwnerLoading] = useState(false);

  const [name, setName] = useState('');
  const [city, setCity] = useState('Jakarta Selatan');
  const [sport, setSport] = useState<Sport>('badminton');
  const [hand, setHand] = useState<'Kanan' | 'Kiri'>('Kanan');
  const [joinCommunityId, setJoinCommunityId] = useState(state.communities[0]?.id ?? '');

  const handleOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnerError(null);
    if (!ownerEmail.trim() || !ownerPassword) {
      setOwnerError('Masukkan email dan password Super Admin.');
      return;
    }
    setOwnerLoading(true);
    const res = await loginAsOwner(ownerEmail, ownerPassword);
    setOwnerLoading(false);
    if (!res.ok) {
      setOwnerError(res.error ?? 'Email atau password Super Admin tidak sesuai.');
      return;
    }
    setOwnerPassword('');
    navigate('/admin');
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    registerAccount(name, city, sport, hand, joinCommunityId || undefined);
    navigate('/saya');
  };

  const quickSwitchPlayers = state.players
    .filter((p) => p.id !== APP_OWNER_PLAYER_ID)
    .slice(0, 6);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <BackLink to="/saya" label="Saya" />
        <h1 className="font-display italic font-extrabold text-3xl mt-1">
          Masuk atau Bikin Kartu Pemain
        </h1>
        <p className="text-sm text-[#526077] dark:text-[#94a3b8] mt-1">
          Masuk sebagai Super Admin Aplikasi untuk kendali penuh, atau buat kartu pemain B-SCORE.
        </p>
      </div>

      {/* Owner Super Admin Login Form */}
      <form
        onSubmit={handleOwnerLogin}
        noValidate
        className="rounded-2xl border border-[#198744]/40 dark:border-[#d4ff33]/35 bg-white dark:bg-[#0f1623] p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2 text-[#131b2c] dark:text-white">
              <ShieldCheck className="w-5 h-5 text-[#198744] dark:text-[#d4ff33]" />
              <span>Masuk Super Admin Aplikasi</span>
            </h2>
            <p className="text-xs text-[#526077] dark:text-[#94a3b8] mt-0.5">
              Akses pemilik aplikasi untuk mengelola komunitas, seluruh admin, paket, dan pembatasan fitur.
            </p>
          </div>
          <Lock className="w-4 h-4 text-[#7b8799] shrink-0 mt-1" />
        </div>

        {ownerError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{ownerError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="owner-login-email"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Email Super Admin
            </label>
            <input
              id="owner-login-email"
              type="email"
              autoComplete="email"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="email@domain.com"
              className="w-full h-11 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="owner-login-password"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Password Super Admin
            </label>
            <input
              id="owner-login-password"
              type="password"
              autoComplete="current-password"
              value={ownerPassword}
              onChange={(e) => setOwnerPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="w-full h-11 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={ownerLoading}
          className="h-11 px-6 rounded-xl bg-[#0e172a] dark:bg-[#d4ff33] text-white dark:text-[#0e172a] text-sm font-bold disabled:opacity-60"
        >
          {ownerLoading ? 'Memverifikasi...' : 'Masuk Super Admin'}
        </button>
      </form>

      <form onSubmit={handleRegister} className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold">Daftar pemain / member baru</h2>
          <p className="text-xs text-[#526077] dark:text-[#94a3b8] mt-0.5">
            Buat kartu pemain B-SCORE dan ajukan pendaftaran member ke komunitas yang sudah dibuka.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama lengkap / panggilan"
            className="h-11 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
          />
          <input
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Kota"
            className="h-11 px-3.5 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
          />
          <select
            value={sport}
            onChange={(e) => setSport(e.target.value as Sport)}
            className="h-11 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
          >
            <option value="badminton" className="bg-white dark:bg-[#0f1623]">Cabang: Badminton</option>
            <option value="padel" className="bg-white dark:bg-[#0f1623]">Cabang: Padel</option>
          </select>
          <select
            value={hand}
            onChange={(e) => setHand(e.target.value as 'Kanan' | 'Kiri')}
            className="h-11 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
          >
            <option value="Kanan" className="bg-white dark:bg-[#0f1623]">Tangan: Kanan</option>
            <option value="Kiri" className="bg-white dark:bg-[#0f1623]">Tangan: Kiri</option>
          </select>
        </div>
        {state.communities.length > 0 ? (
          <div>
            <label
              htmlFor="reg-community"
              className="block text-xs font-semibold text-[#526077] dark:text-[#94a3b8] mb-1"
            >
              Komunitas tujuan (daftar sebagai member)
            </label>
            <select
              id="reg-community"
              value={joinCommunityId}
              onChange={(e) => setJoinCommunityId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm"
            >
              <option value="" className="bg-white dark:bg-[#0f1623]">
                — Daftar kartu pemain dulu (pilih komunitas nanti) —
              </option>
              {state.communities.map((c) => (
                <option key={c.id} value={c.id} className="bg-white dark:bg-[#0f1623]">
                  {c.name} ({c.sport === 'padel' ? 'Padel' : 'Badminton'} · {c.city})
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-[#f8fafd] dark:bg-[#131c2c] px-4 py-3 text-xs text-[#526077] dark:text-[#94a3b8]">
            Belum ada komunitas yang dibuka. Pendaftaran member baru tersedia setelah Admin atau Super Admin membuka komunitas baru.
          </div>
        )}
        <button type="submit" className="h-11 px-6 rounded-xl bg-[#d4ff33] text-[#0e172a] text-sm font-bold">
          {joinCommunityId && state.communities.length > 0 ? 'Daftar & Ajukan Member' : 'Buat kartu pemain'}
        </button>
      </form>

      <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-6 space-y-3">
        <div>
          <h2 className="text-base font-bold">Atau beralih ke profil pemain / admin komunitas</h2>
          <p className="text-xs text-[#526077] dark:text-[#94a3b8] mt-0.5">
            Akun Super Admin Pemilik wajib masuk menggunakan email &amp; password di atas.
          </p>
        </div>
        {quickSwitchPlayers.length === 0 ? (
          <p className="text-xs text-[#7b8799] py-2">
            Belum ada profil pemain atau admin tambahan. Masuk sebagai Super Admin untuk menambahkan admin atau daftar pemain baru di atas.
          </p>
        ) : (
          <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
            {quickSwitchPlayers.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  switchAccount(p.id);
                  navigate('/saya');
                }}
                className="w-full py-3 flex items-center justify-between text-left text-sm hover:text-[#198744] dark:hover:text-[#d4ff33]"
              >
                <span>
                  <strong>{p.name}</strong> · {p.tier} ({p.city})
                </span>
                <span className="font-mono text-xs text-[#7b8799]">ELO {p.elo}</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

const TwibbonModal: React.FC<{ open: boolean; onClose: () => void; playerName: string; clubName: string }> = ({
  open,
  onClose,
  playerName,
  clubName,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [caption, setCaption] = useState('SIAP MABAR MALAM INI');
  const [theme, setTheme] = useState<'volt' | 'court'>('volt');
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const S = 540;
    canvasRef.current.width = S;
    canvasRef.current.height = S;

    const grad = ctx.createLinearGradient(0, 0, S, S);
    grad.addColorStop(0, theme === 'volt' ? '#0b1324' : '#0b2618');
    grad.addColorStop(1, '#060910');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);

    if (photoImg) {
      const scale = Math.max(S / photoImg.width, S / photoImg.height);
      const w = photoImg.width * scale;
      const h = photoImg.height * scale;
      ctx.drawImage(photoImg, (S - w) / 2, (S - h) / 2, w, h);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.arc(S / 2, S / 2 - 20, 120, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 72px "Barlow Semi Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(initialsOf(playerName), S / 2, S / 2 + 6);
    }

    // Bottom scrim
    const scrim = ctx.createLinearGradient(0, S - 190, 0, S);
    scrim.addColorStop(0, 'rgba(6,10,18,0)');
    scrim.addColorStop(1, 'rgba(6,10,18,0.95)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, S - 190, S, 190);

    // Frame border
    ctx.strokeStyle = theme === 'volt' ? '#d4ff33' : '#34d399';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, S - 14, S - 14);

    // Brand mark
    ctx.fillStyle = theme === 'volt' ? '#d4ff33' : '#34d399';
    ctx.font = 'italic 800 34px "Barlow Semi Condensed", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('B-SCORE', 30, 56);

    // Caption & name
    ctx.fillStyle = '#d4ff33';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(caption.toUpperCase(), 30, S - 92);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 800 42px "Barlow Semi Condensed", sans-serif';
    ctx.fillText(playerName, 30, S - 50);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(clubName, 30, S - 26);
  }, [caption, clubName, open, photoImg, playerName, theme]);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => setPhotoImg(img);
    img.src = URL.createObjectURL(file);
  };

  const downloadPng = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `twibbon-bscore-${initialsOf(playerName).toLowerCase()}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  return (
    <Modal open={open} title="Pasang Twibbon B-SCORE" onClose={onClose}>
      <div className="space-y-4">
        <canvas ref={canvasRef} className="w-full max-w-[320px] mx-auto rounded-xl border border-[#1f2b3e] block" />
        <input
          type="text"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-xs font-semibold"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label className="h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold inline-flex items-center cursor-pointer">
              Pilih foto
              <input type="file" accept="image/*" onChange={onFile} className="hidden" />
            </label>
            <button
              type="button"
              onClick={() => setTheme((v) => (v === 'volt' ? 'court' : 'volt'))}
              className="h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
            >
              Tema: {theme === 'volt' ? 'Volt' : 'Court'}
            </button>
          </div>
          <button
            type="button"
            onClick={downloadPng}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#d4ff33] text-[#0e172a] text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh PNG</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};

export const ProfileView: React.FC = () => {
  const {
    state,
    currentUser,
    toggleTheme,
    setLanguage,
    updateCurrentUser,
    switchAccount,
    setPlanTier,
    addBroadcastCredits,
    resetDemoData,
  } = useApp();

  const [editOpen, setEditOpen] = useState(false);
  const [twibbonOpen, setTwibbonOpen] = useState(false);
  const [pwaOpen, setPwaOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const [editName, setEditName] = useState(currentUser?.name ?? '');
  const [editCity, setEditCity] = useState(currentUser?.city ?? '');
  const [editStyle, setEditStyle] = useState(currentUser?.playStyle ?? '');
  const [editBio, setEditBio] = useState(currentUser?.bio ?? '');

  const unreadNotifs = state.notifications.filter((n) => !n.read).length;
  const actorAdmins = getActorAdminAccounts(currentUser?.id ?? null, state.adminAccounts);
  const hasAdminCms = canActorAccessCms(currentUser?.id ?? null, state.adminAccounts);
  const actorIsOwner = isActorAppOwner(currentUser?.id ?? null, state.adminAccounts);
  const activeAdminCount = state.adminAccounts.filter((a) => a.status === 'aktif').length;
  const primaryPackage = actorAdmins[0] ? getEffectivePackage(actorAdmins[0]) : state.planTier;

  const openEdit = () => {
    if (!currentUser) return;
    setEditName(currentUser.name);
    setEditCity(currentUser.city);
    setEditStyle(currentUser.playStyle);
    setEditBio(currentUser.bio);
    setEditOpen(true);
  };

  const quickLinks = [
    { label: 'Pusat Bantuan & Panduan', route: '/bantuan', icon: BookOpen },
    { label: `Notifikasi${unreadNotifs ? ` (${unreadNotifs})` : ''}`, route: '/notifikasi', icon: Bell },
    { label: 'Iuran & Tagihanku', route: '/iuran', icon: Wallet },
    { label: 'Klasemen & Peringkat', route: '/klasemen', icon: Trophy },
    { label: 'Analisis Reli & 3D', route: '/analisis', icon: Activity },
    { label: 'Layar Tayang TV', route: '/tayang', icon: Tv },
    { label: 'Studio Siaran & OBS', route: '/siaran', icon: Radio },
    { label: 'Beranda & Highlight', route: '/beranda', icon: Newspaper },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display italic font-extrabold text-3xl text-[#131b2c] dark:text-white">
            Saya &amp; Pengaturan
          </h1>
          <p className="text-sm text-[#526077] dark:text-[#94a3b8] mt-1">
            Kartu pemain, semangat mabar, twibbon, preferensi tampilan, dan pusat bantuan.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/masuk')}
            className="h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold"
          >
            {currentUser ? 'Ganti / daftar akun' : 'Masuk / daftar'}
          </button>
          {currentUser && (
            <button
              type="button"
              onClick={() => switchAccount(null)}
              aria-label="Keluar"
              className="w-10 h-10 inline-flex items-center justify-center rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-[#526077] hover:text-red-600"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-4">
          {currentUser ? (
            <>
              <PlayerCard player={currentUser} />
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={openEdit}
                  className="h-10 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold"
                >
                  Atur profil
                </button>
                <button
                  type="button"
                  onClick={() => setTwibbonOpen(true)}
                  className="h-10 rounded-xl bg-[#d4ff33] text-[#0e172a] text-xs font-bold"
                >
                  Buat Twibbon
                </button>
              </div>
              <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold inline-flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-amber-500" />
                    <span>Semangat &amp; Rajin Mabar</span>
                  </h2>
                  <span className="font-mono text-xs font-bold text-[#198744] dark:text-[#d4ff33] tabular-nums">
                    {currentUser.streakWeeks} minggu beruntun
                  </span>
                </div>
                <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                  Total {currentUser.mabarCount} sesi tercatat · {currentUser.wins} kemenangan. Pertahankan minimal 1 sesi per minggu untuk menjaga streak!
                </p>
              </section>
            </>
          ) : (
            <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-6 text-center space-y-3">
              <p className="font-bold">Mode tamu</p>
              <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                Masuk atau buat kartu pemain untuk ikut mabar, menyimpan klasemen, dan mengirim pesan.
              </p>
              <button
                type="button"
                onClick={() => navigate('/masuk')}
                className="h-10 px-5 rounded-xl bg-[#d4ff33] text-[#0e172a] text-xs font-bold"
              >
                Masuk / Daftar
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-8 space-y-6">
          {/* Panel CMS Admin Komunitas */}
          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#198744] dark:text-[#d4ff33] shrink-0" />
                <h2 className="text-base font-bold text-[#131b2c] dark:text-white">
                  {actorIsOwner ? 'Pusat Kendali Super Admin B-SCORE' : 'Menu Admin · CMS Komunitas'}
                </h2>
              </div>
              <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                {hasAdminCms
                  ? `${actorIsOwner ? 'Super Admin Aplikasi' : `Peran aktif: ${actorAdmins.map((a) => getRoleLabel(a.role)).join(', ')}`} · Paket ${primaryPackage} · ${activeAdminCount} admin aktif.`
                  : 'Kelola komunitas, akun admin, paket langganan, dan matriks hak akses.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs font-bold whitespace-nowrap shrink-0"
            >
              <span>{actorIsOwner ? 'Kelola Aplikasi & Admin' : 'Buka Panel CMS Admin'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </section>

          {/* Menu Cepat */}
          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e]">
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => navigate(item.route)}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left text-sm font-semibold hover:bg-[#f8fafd] dark:hover:bg-[#131c2c]"
                >
                  <span className="inline-flex items-center gap-3">
                    <Icon className="w-4 h-4 text-[#198744] dark:text-[#d4ff33]" />
                    <span>{item.label}</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#7b8799]" />
                </button>
              );
            })}
          </section>

          {/* Tampilan & Aplikasi */}
          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-4">
            <h2 className="text-base font-bold">Tampilan &amp; aplikasi</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={toggleTheme}
                className="flex items-center justify-between gap-2 h-11 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
              >
                <span className="inline-flex items-center gap-2">
                  {state.theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                  <span>Tema</span>
                </span>
                <span className="text-[#198744] dark:text-[#d4ff33]">
                  {state.theme === 'dark' ? 'Gelap' : 'Terang'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setLanguage(state.language === 'id' ? 'en' : 'id')}
                className="flex items-center justify-between gap-2 h-11 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
              >
                <span className="inline-flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  <span>Bahasa</span>
                </span>
                <span className="font-mono text-[#198744] dark:text-[#d4ff33]">
                  {state.language.toUpperCase()}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPwaOpen(true)}
                className="flex items-center justify-between gap-2 h-11 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
              >
                <span className="inline-flex items-center gap-2">
                  <Smartphone className="w-4 h-4" />
                  <span>Pasang di HP</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#7b8799]" />
              </button>
            </div>
          </section>

          {/* Paket Premium & Kredit Siar */}
          <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold">Paket &amp; Kredit Siar</h2>
                <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                  Paket aktif: <strong>{state.planTier}</strong> · Kredit siar: <strong className="font-mono tabular-nums">{state.broadcast.credits} mnt</strong> (simulasi lokal)
                </p>
              </div>
              <button
                type="button"
                onClick={() => addBroadcastCredits(120)}
                className="h-9 px-3 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold"
              >
                +120 mnt kredit
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  { id: 'Gratis', price: 'Rp0', desc: 'Mabar, papan skor, rotasi, klasemen, dan iuran lengkap.' },
                  { id: 'Pro Pemain', price: 'Rp39.000/bln', desc: 'Analisis reli 3D tanpa batas, Cek VAR, dan kartu premium.' },
                  { id: 'Brand Komunitas', price: 'Rp129.000/bln', desc: 'Logo overlay khusus, verified emas, dan galeri video 30 slot.' },
                ] as const
              ).map((plan) => (
                <div
                  key={plan.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                    state.planTier === plan.id
                      ? 'border-[#198744] dark:border-[#d4ff33] bg-[#f4fbf6] dark:bg-[#111d16]'
                      : 'border-[#dde4ee] dark:border-[#1f2b3e]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold">{plan.id}</p>
                    <p className="font-mono text-xs font-bold text-[#198744] dark:text-[#d4ff33] mt-0.5">{plan.price}</p>
                    <p className="text-xs text-[#526077] dark:text-[#94a3b8] mt-1.5">{plan.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPlanTier(plan.id)}
                    className={`h-8 rounded-lg text-xs font-bold ${
                      state.planTier === plan.id
                        ? 'bg-[#198744] dark:bg-[#d4ff33] text-white dark:text-[#0e172a]'
                        : 'border border-[#dde4ee] dark:border-[#1f2b3e]'
                    }`}
                  >
                    {state.planTier === plan.id ? 'Aktif' : 'Pilih'}
                  </button>
                </div>
              ))}
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526077] hover:text-red-600"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset data bersih (0)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Modal open={editOpen} title="Atur profil pemain" onClose={() => setEditOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateCurrentUser({
              name: editName.trim() || currentUser?.name,
              initials: initialsOf(editName.trim() || currentUser?.name || 'VS'),
              city: editCity.trim(),
              playStyle: editStyle.trim(),
              bio: editBio.trim(),
            });
            setEditOpen(false);
          }}
          className="space-y-4"
        >
          <input type="text" required value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Nama" className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm" />
          <input type="text" value={editCity} onChange={(e) => setEditCity(e.target.value)} placeholder="Kota" className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm" />
          <input type="text" value={editStyle} onChange={(e) => setEditStyle(e.target.value)} placeholder="Gaya main (mis. Penyerang Belakang)" className="w-full h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm" />
          <textarea rows={3} value={editBio} onChange={(e) => setEditBio(e.target.value)} placeholder="Bio singkat" className="w-full p-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-sm" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditOpen(false)} className="h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold">Batal</button>
            <button type="submit" className="h-10 px-5 rounded-xl bg-[#d4ff33] text-[#0e172a] text-xs font-bold">Simpan</button>
          </div>
        </form>
      </Modal>

      <TwibbonModal
        open={twibbonOpen}
        onClose={() => setTwibbonOpen(false)}
        playerName={currentUser?.name ?? 'Pemain B-SCORE'}
        clubName={
          state.communities.find((c) => currentUser?.communityIds.includes(c.id))?.name ??
          'B-SCORE · Indonesia'
        }
      />

      <Modal open={pwaOpen} title="Pasang B-SCORE di HP" onClose={() => setPwaOpen(false)}>
        <div className="space-y-3 text-sm text-[#526077] dark:text-[#94a3b8]">
          <p><strong className="text-[#131b2c] dark:text-white">Android (Chrome):</strong> Ketuk menu titik tiga di pojok kanan atas lalu pilih <em>Tambahkan ke layar utama</em>.</p>
          <p><strong className="text-[#131b2c] dark:text-white">iPhone (Safari):</strong> Ketuk ikon Bagikan di bawah lalu pilih <em>Tambahkan ke Layar Utama</em>.</p>
          <p><strong className="text-[#131b2c] dark:text-white">Komputer:</strong> Klik ikon pasang di ujung kanan bilah alamat Chrome atau Edge.</p>
        </div>
      </Modal>

      <Modal open={resetOpen} title="Reset semua data ke 0?" onClose={() => setResetOpen(false)}>
        <p className="text-sm text-[#526077] dark:text-[#94a3b8]">
          Seluruh komunitas, pemain tambahan, jadwal mabar, klasemen, dan pesan akan dibersihkan kembali dari 0 (hanya menyisakan akun Super Admin utama).
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setResetOpen(false)} className="h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] text-xs font-semibold">Batal</button>
          <button
            type="button"
            onClick={() => {
              resetDemoData();
              setResetOpen(false);
            }}
            className="h-10 px-5 rounded-xl bg-red-600 text-white text-xs font-bold"
          >
            Ya, reset
          </button>
        </div>
      </Modal>
    </div>
  );
};
