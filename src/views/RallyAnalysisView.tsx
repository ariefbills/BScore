import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Share2,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { BackLink, EmptyState, SafeImage, StatBar } from '../components/Shared';
import { ASSETS } from '../data/assets';
import { useApp } from '../store/AppContext';
import type { RallyClip, RallyShot, ShotType } from '../types';
import { isFeatureBlockedForActor } from '../utils/adminCms';
import { copyToClipboard, makeId } from '../utils/format';

type AnalysisMode = 'video' | '3d' | 'var' | 'garis' | 'hasil';

const SHOT_TYPES: ShotType[] = ['Servis', 'Lob', 'Dropshot', 'Netting', 'Drive', 'Smash', 'Bandeja', 'Víbora'];

const CAMERA_PRESETS = [
  { id: 'belakang', label: 'Belakang', yaw: 0.0, pitch: 0.56, dist: 16.5 },
  { id: 'samping', label: 'Samping', yaw: 1.48, pitch: 0.42, dist: 18.0 },
  { id: 'atas', label: 'Atas', yaw: 0.0, pitch: 1.42, dist: 17.5 },
  { id: 'sinematik', label: 'Sinematik', yaw: -0.68, pitch: 0.34, dist: 13.8 },
];

function evalShotPos(shot: RallyShot, u: number): [number, number, number] {
  const t = Math.max(0, Math.min(1, u));
  const x = shot.from[0] + (shot.to[0] - shot.from[0]) * t;
  const y = shot.from[1] + (shot.to[1] - shot.from[1]) * t;
  const linearZ = shot.from[2] + (shot.to[2] - shot.from[2]) * t;
  const arch = Math.max(0, shot.peakZ - (shot.from[2] + shot.to[2]) * 0.5);
  const z = Math.max(0, linearZ + 4 * arch * t * (1 - t));
  return [x, y, z];
}

const Court3DCanvas: React.FC<{
  clip: RallyClip;
  currentTime: number;
  yaw: number;
  pitch: number;
  dist: number;
  isVar: boolean;
  onOrbit: (dyaw: number, dpitch: number) => void;
}> = ({ clip, currentTime, yaw, pitch, dist, isVar, onOrbit }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 960;
    const H = 540;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }

    // Background arena
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#050912');
    bg.addColorStop(1, '#0c1628');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Projection helper
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const fov = 720;
    const targetZ = isVar ? 1.8 : 0.8;

    const project = (wx: number, wy: number, wz: number): [number, number, number] => {
      const z0 = wz - targetZ;
      const rx = wx * cosY - wy * sinY;
      const ry = wx * sinY + wy * cosY;
      const ry2 = ry * cosP - z0 * sinP;
      const rz2 = ry * sinP + z0 * cosP;
      const depth = dist + ry2;
      const scale = fov / Math.max(2.2, depth);
      return [W / 2 + rx * scale, H / 2 - rz2 * scale + 30, depth];
    };

    const drawPoly = (pts: Array<[number, number, number]>, fill: string, stroke?: string, lw = 1.5) => {
      ctx.beginPath();
      pts.forEach((p, i) => {
        const [sx, sy] = project(p[0], p[1], p[2]);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.stroke();
      }
    };

    const drawLine = (a: [number, number, number], b: [number, number, number], color: string, lw = 2) => {
      const [ax, ay] = project(a[0], a[1], a[2]);
      const [bx, by] = project(b[0], b[1], b[2]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.stroke();
    };

    // Outer apron
    const isPadel = clip.sport === 'padel';
    drawPoly(
      [
        [-4.5, -8.2, 0],
        [4.5, -8.2, 0],
        [4.5, 8.2, 0],
        [-4.5, 8.2, 0],
      ],
      isPadel ? '#0e1e38' : '#0f2420'
    );

    // Main court (6.1 x 13.4 normalized)
    const hw = 3.05;
    const hl = 6.7;
    drawPoly(
      [
        [-hw, -hl, 0],
        [hw, -hl, 0],
        [hw, hl, 0],
        [-hw, hl, 0],
      ],
      isPadel ? '#184b9c' : '#1b7a4b',
      '#ffffff',
      2.5
    );

    // Court lines
    if (!isPadel) {
      drawLine([-2.59, -hl, 0], [-2.59, hl, 0], 'rgba(255,255,255,0.85)', 1.5);
      drawLine([2.59, -hl, 0], [2.59, hl, 0], 'rgba(255,255,255,0.85)', 1.5);
      drawLine([-hw, -5.94, 0], [hw, -5.94, 0], 'rgba(255,255,255,0.85)', 1.5);
      drawLine([-hw, 5.94, 0], [hw, 5.94, 0], 'rgba(255,255,255,0.85)', 1.5);
      drawLine([-hw, -1.98, 0], [hw, -1.98, 0], 'rgba(255,255,255,0.9)', 1.8);
      drawLine([-hw, 1.98, 0], [hw, 1.98, 0], 'rgba(255,255,255,0.9)', 1.8);
      drawLine([0, -hl, 0], [0, -1.98, 0], 'rgba(255,255,255,0.85)', 1.5);
      drawLine([0, 1.98, 0], [0, hl, 0], 'rgba(255,255,255,0.85)', 1.5);
    } else {
      drawLine([-hw, -4.4, 0], [hw, -4.4, 0], 'rgba(255,255,255,0.9)', 1.8);
      drawLine([-hw, 4.4, 0], [hw, 4.4, 0], 'rgba(255,255,255,0.9)', 1.8);
      drawLine([0, -4.4, 0], [0, 4.4, 0], 'rgba(255,255,255,0.85)', 1.5);
      // Translucent padel glass back walls
      drawPoly(
        [
          [-hw, hl, 0],
          [hw, hl, 0],
          [hw, hl, 3.0],
          [-hw, hl, 3.0],
        ],
        'rgba(147, 197, 253, 0.14)',
        'rgba(147, 197, 253, 0.5)',
        1.5
      );
      drawPoly(
        [
          [-hw, -hl, 0],
          [hw, -hl, 0],
          [hw, -hl, 3.0],
          [-hw, -hl, 3.0],
        ],
        'rgba(147, 197, 253, 0.08)',
        'rgba(147, 197, 253, 0.35)',
        1.2
      );
    }

    // Net
    const netH = isPadel ? 0.92 : 1.55;
    drawPoly(
      [
        [-hw, 0, 0.65],
        [hw, 0, 0.65],
        [hw, 0, netH],
        [-hw, 0, netH],
      ],
      'rgba(255,255,255,0.12)',
      'rgba(255,255,255,0.4)',
      1
    );
    drawLine([-hw, 0, netH], [hw, 0, netH], '#ffffff', 3);
    drawLine([-hw, 0, 0], [-hw, 0, netH], '#cbd5e1', 3);
    drawLine([hw, 0, 0], [hw, 0, netH], '#cbd5e1', 3);

    // Draw trajectory ribbons for shots
    const shots = clip.shots;
    let activeIdx = 0;
    let localU = 0;
    for (let i = 0; i < shots.length; i += 1) {
      const start = shots[i].timeSec;
      const end = shots[i + 1]?.timeSec ?? clip.durationSec;
      if (currentTime >= start && currentTime <= end) {
        activeIdx = i;
        localU = (currentTime - start) / Math.max(0.2, end - start);
        break;
      }
      if (currentTime > end) {
        activeIdx = i;
        localU = 1;
      }
    }

    shots.forEach((shot, idx) => {
      if (idx > activeIdx) return;
      const isCurrent = idx === activeIdx;
      const steps = 28;
      const maxStep = isCurrent ? Math.max(1, Math.floor(steps * localU)) : steps;
      ctx.beginPath();
      for (let s = 0; s <= maxStep; s += 1) {
        const [px, py, pz] = evalShotPos(shot, s / steps);
        const [sx, sy] = project(px, py, pz);
        if (s === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = isCurrent
        ? shot.type === 'Smash' || shot.type === 'Víbora'
          ? '#ff4d4d'
          : '#d4ff33'
        : 'rgba(212,255,51,0.22)';
      ctx.lineWidth = isCurrent ? 4 : 1.5;
      ctx.stroke();

      // Shadow path for current shot
      if (isCurrent) {
        ctx.beginPath();
        for (let s = 0; s <= maxStep; s += 1) {
          const [px, py] = evalShotPos(shot, s / steps);
          const [sx, sy] = project(px, py, 0.02);
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });

    // Players (4 simple athletic cylinders + heads)
    const activeShot = shots[activeIdx];
    const basePlayers = [
      { key: 'nl', name: clip.players.nearLeft, x: -1.45, y: -3.2, color: '#d4ff33' },
      { key: 'nr', name: clip.players.nearRight, x: 1.45, y: -3.9, color: '#38bdf8' },
      { key: 'fl', name: clip.players.farLeft, x: -1.45, y: 3.4, color: '#fb7185' },
      { key: 'fr', name: clip.players.farRight, x: 1.45, y: 3.9, color: '#fbbf24' },
    ];

    if (activeShot) {
      const striker = basePlayers.find((p) => p.name === activeShot.playerName);
      if (striker) {
        striker.x = activeShot.from[0];
        striker.y = activeShot.from[1];
      }
      const nextShot = shots[activeIdx + 1];
      if (nextShot) {
        const receiver = basePlayers.find((p) => p.name === nextShot.playerName);
        if (receiver && receiver.name !== activeShot.playerName) {
          receiver.x = receiver.x + (nextShot.from[0] - receiver.x) * localU;
          receiver.y = receiver.y + (nextShot.from[1] - receiver.y) * localU;
        }
      }
    }

    const withDepth = basePlayers
      .map((pl) => ({ ...pl, proj: project(pl.x, pl.y, 0) }))
      .sort((a, b) => b.proj[2] - a.proj[2]);

    withDepth.forEach((pl) => {
      const [bx, by, d] = pl.proj;
      const [tx, ty] = project(pl.x, pl.y, 1.55);
      const r = Math.max(4, 150 / Math.max(4, d));
      // Ground shadow
      ctx.beginPath();
      ctx.ellipse(bx, by, r * 1.1, r * 0.45, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fill();
      // Body line
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(tx, ty);
      ctx.strokeStyle = pl.color;
      ctx.lineWidth = Math.max(4, r * 0.9);
      ctx.lineCap = 'round';
      ctx.stroke();
      // Head
      ctx.beginPath();
      ctx.arc(tx, ty - r * 0.65, r * 0.52, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      // Name tag
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(pl.name, tx, ty - r * 1.5);
    });

    // Shuttlecock / ball dot
    if (activeShot) {
      const [bx, by, bz] = evalShotPos(activeShot, localU);
      const [sx, sy] = project(bx, by, bz);
      const [gx, gy] = project(bx, by, 0.02);
      drawLine([bx, by, bz], [bx, by, 0.02], 'rgba(255,255,255,0.28)', 1);
      ctx.beginPath();
      ctx.arc(gx, gy, 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(sx, sy, isVar ? 10 : 7, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = activeShot.type === 'Smash' ? '#ff4d4d' : '#d4ff33';
      ctx.stroke();

      if (isVar) {
        ctx.beginPath();
        ctx.arc(sx, sy, 28, 0, Math.PI * 2);
        ctx.strokeStyle = '#ff4d4d';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.fillStyle = '#d4ff33';
        ctx.textAlign = 'left';
        ctx.fillText(`KONTAK ${bz.toFixed(2)} m · ${activeShot.speedKmh} km/j`, sx + 36, sy + 4);
      }
    }
  }, [clip, currentTime, dist, isVar, pitch, yaw]);

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={(e) => {
        dragRef.current = { x: e.clientX, y: e.clientY };
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!dragRef.current) return;
        const dx = e.clientX - dragRef.current.x;
        const dy = e.clientY - dragRef.current.y;
        dragRef.current = { x: e.clientX, y: e.clientY };
        onOrbit(dx * 0.008, dy * 0.006);
      }}
      onPointerUp={() => {
        dragRef.current = null;
      }}
      className="w-full h-full object-cover cursor-grab active:cursor-grabbing touch-none"
      aria-label="Visualisasi lapangan tiga dimensi interaktif"
    />
  );
};

export const RallyAnalysisView: React.FC = () => {
  const { state, currentUser, updateRally, addRally, addFeedPost, notify } = useApp();
  const [selectedClipId, setSelectedClipId] = useState(state.rallies[0]?.id ?? '');
  const clip = state.rallies.find((r) => r.id === selectedClipId) ?? state.rallies[0];

  const [mode, setMode] = useState<AnalysisMode>('3d');
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(0.5);
  const [currentTime, setCurrentTime] = useState(0.4);
  const [yaw, setYaw] = useState(-0.42);
  const [pitch, setPitch] = useState(0.48);
  const [dist, setDist] = useState(15.2);
  const [editingShotId, setEditingShotId] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const fastestShot = useMemo(() => {
    if (!clip || clip.shots.length === 0) return null;
    return [...clip.shots].sort((a, b) => b.speedKmh - a.speedKmh)[0];
  }, [clip]);

  const finalShot = clip?.shots[clip.shots.length - 1];

  // Switch camera when entering VAR mode
  useEffect(() => {
    if (mode === 'var' && fastestShot) {
      setPlaying(false);
      setCurrentTime(fastestShot.timeSec + 0.04);
      setYaw(-0.78);
      setPitch(0.32);
      setDist(12.2);
    }
  }, [fastestShot, mode]);

  // Playback loop
  useEffect(() => {
    if (!playing || !clip || mode === 'garis' || mode === 'hasil') return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = ((now - last) / 1000) * speed;
      last = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        return next >= clip.durationSec ? 0 : next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [clip, mode, playing, speed]);

  // Sync optional uploaded video
  useEffect(() => {
    if (videoRef.current && clip?.videoUrl) {
      if (Math.abs(videoRef.current.currentTime - currentTime) > 0.3) {
        videoRef.current.currentTime = Math.min(currentTime, videoRef.current.duration || currentTime);
      }
      videoRef.current.playbackRate = speed;
      if (playing) videoRef.current.play().catch(() => {});
      else videoRef.current.pause();
    }
  }, [clip?.videoUrl, currentTime, playing, speed]);

  const handleUploadVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const id = makeId('ral');
    const newClip: RallyClip = {
      id,
      title: file.name.replace(/\.[^.]+$/, ''),
      sport: 'badminton',
      community: 'Unggahan Pribadi',
      date: 'Hari ini',
      durationSec: 10,
      poster: ASSETS.rallyFrame,
      videoUrl: url,
      players: { nearLeft: 'Pemain A', nearRight: 'Pemain B', farLeft: 'Lawan 1', farRight: 'Lawan 2' },
      distanceMeters: 16.2,
      playStyleTag: 'All-Rounder',
      saved: false,
      shots: [
        { id: makeId('s'), timeSec: 1.0, playerName: 'Pemain A', side: 'near', slot: 0, type: 'Servis', speedKmh: 65, from: [-0.5, -2.0, 1.1], to: [0.9, 2.2, 1.2], peakZ: 1.9 },
        { id: makeId('s'), timeSec: 3.2, playerName: 'Lawan 1', side: 'far', slot: 0, type: 'Lob', speedKmh: 120, from: [0.9, 2.2, 1.2], to: [1.2, -5.0, 2.5], peakZ: 5.0 },
        { id: makeId('s'), timeSec: 5.4, playerName: 'Pemain B', side: 'near', slot: 1, type: 'Smash', speedKmh: 248, from: [1.2, -5.0, 2.5], to: [-2.1, 4.2, 0.0], peakZ: 2.8, verdict: 'IN', lineMarginMm: 5.0 },
      ],
    };
    addRally(newClip);
    setSelectedClipId(id);
    setCurrentTime(0);
    setMode('video');
  };

  const rallyGate = isFeatureBlockedForActor(
    currentUser?.id ?? null,
    'rally3d',
    state.adminAccounts
  );

  if (rallyGate.blocked) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <BackLink to="/" label="Mabar" />
        <div className="rounded-2xl border border-amber-300/70 dark:border-amber-900/50 bg-white dark:bg-[#0f1623] p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 inline-flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <h1 className="font-display italic font-extrabold text-2xl text-[#131b2c] dark:text-white">
            Analisis Reli &amp; Video 3D Dibatasi
          </h1>
          <p className="text-sm text-[#526077] dark:text-[#94a3b8] max-w-md mx-auto">
            {rallyGate.reason}
          </p>
        </div>
      </div>
    );
  }

  if (!clip) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <BackLink to="/" label="Mabar" />
            <h1 className="font-display italic font-extrabold text-3xl text-[#131b2c] dark:text-white mt-1">
              Analisis Reli &amp; Video 3D
            </h1>
            <p className="text-sm text-[#526077] dark:text-[#94a3b8] mt-1">
              Ubah rekaman video menjadi hitungan pukulan, putar kamera 3D 360°, bekukan smes di Cek VAR, dan periksa garis masuk/keluar.
            </p>
          </div>
          <label className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0">
            <Upload className="w-4 h-4" />
            <span>Unggah video (.mp4)</span>
            <input type="file" accept="video/*" onChange={handleUploadVideo} className="hidden" />
          </label>
        </div>
        <EmptyState
          title="Belum ada klip analisis reli"
          description="Unggah rekaman video (.mp4) pertandinganmu di tombol Unggah video di atas untuk memulai analisis reli 3D, VAR, dan cek garis."
        />
      </div>
    );
  }

  const activeShot =
    [...clip.shots].reverse().find((s) => s.timeSec <= currentTime) ?? clip.shots[0];

  const updateShot = (shotId: string, patch: Partial<RallyShot>) => {
    updateRally({
      ...clip,
      shots: clip.shots.map((s) => (s.id === shotId ? { ...s, ...patch } : s)),
    });
  };

  const deleteShot = (shotId: string) => {
    if (clip.shots.length <= 1) {
      notify('Minimal sisakan 1 pukulan di reli.', 'info');
      return;
    }
    updateRally({ ...clip, shots: clip.shots.filter((s) => s.id !== shotId) });
    setEditingShotId(null);
  };

  const addShotNow = () => {
    const tSec = Number(currentTime.toFixed(1));
    const newShot: RallyShot = {
      id: makeId('s'),
      timeSec: tSec,
      playerName: clip.players.nearLeft,
      side: 'near',
      slot: 0,
      type: 'Drive',
      speedKmh: 165,
      from: [-1.0, -3.2, 1.4],
      to: [1.3, 3.6, 1.2],
      peakZ: 2.2,
    };
    const nextShots = [...clip.shots, newShot].sort((a, b) => a.timeSec - b.timeSec);
    updateRally({ ...clip, shots: nextShots });
    setEditingShotId(newShot.id);
    notify(`Pukulan baru ditambahkan di ${tSec} dtk.`);
  };

  const shotBreakdown = SHOT_TYPES.map((type) => ({
    type,
    count: clip.shots.filter((s) => s.type === type).length,
  })).filter((x) => x.count > 0);

  const shareToFeed = () => {
    addFeedPost({
      authorId: currentUser?.id ?? 'p-arief',
      authorName: currentUser?.name ?? 'Arief Pratama',
      authorInitials: currentUser?.initials ?? 'AP',
      authorAccent: currentUser?.accentColor ?? 'bg-emerald-700',
      communityName: clip.community,
      category: 'Analisis Reli',
      text: `Baru selesai analisis "${clip.title}" — ${clip.shots.length} pukulan, smes tercepat ${fastestShot?.speedKmh ?? 0} km/j, jarak gerak ${clip.distanceMeters} m!`,
      image: clip.poster,
      linkedRoute: '/analisis',
      linkedLabel: 'Lihat Replay 3D',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <BackLink to="/" label="Mabar" />
          <h1 className="font-display italic font-extrabold text-3xl text-[#131b2c] dark:text-white mt-1">
            Analisis Reli &amp; Video 3D
          </h1>
          <p className="text-sm text-[#526077] dark:text-[#94a3b8] mt-1">
            Ubah rekaman video menjadi hitungan pukulan, putar kamera 3D 360°, bekukan smes di Cek VAR, dan periksa garis masuk/keluar.
          </p>
        </div>
        <label className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#d4ff33] hover:bg-[#c5f21f] text-[#0e172a] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0">
          <Upload className="w-4 h-4" />
          <span>Unggah video (.mp4)</span>
          <input type="file" accept="video/*" onChange={handleUploadVideo} className="hidden" />
        </label>
      </div>

      {/* Mode tabs + clip selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#ebf0f6] dark:bg-[#161f31] overflow-x-auto no-scrollbar">
          {(
            [
              ['3d', 'Video 3D'],
              ['video', 'Video & Pukulan'],
              ['var', 'Cek VAR'],
              ['garis', 'Cek Garis'],
              ['hasil', `Tab Hasil (${state.rallies.filter((r) => r.saved).length})`],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setMode(k)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                mode === k ? 'bg-white dark:bg-[#0f1623] text-[#0e172a] dark:text-white' : 'text-[#526077] dark:text-[#94a3b8]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        <select
          aria-label="Pilih klip reli"
          value={clip.id}
          onChange={(e) => {
            setSelectedClipId(e.target.value);
            setCurrentTime(0.4);
          }}
          className="h-10 px-3 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold"
        >
          {state.rallies.map((r) => (
            <option key={r.id} value={r.id} className="bg-white dark:bg-[#0f1623]">
              {r.title}
            </option>
          ))}
        </select>
      </div>

      {mode === 'hasil' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {state.rallies.map((r) => (
            <article
              key={r.id}
              className="overflow-hidden rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623]"
            >
              <div className="aspect-video relative bg-[#0c1626]">
                <SafeImage src={r.poster} alt={r.title} />
              </div>
              <div className="p-4 space-y-2">
                <p className="text-xs text-[#526077] dark:text-[#94a3b8]">
                  {r.sport === 'padel' ? 'Padel' : 'Badminton'} · {r.date} · {r.saved ? 'Tersimpan' : 'Draf'}
                </p>
                <h2 className="text-sm font-bold">{r.title}</h2>
                <p className="font-mono text-xs text-[#526077] dark:text-[#94a3b8] tabular-nums">
                  {r.shots.length} pukulan · {r.distanceMeters} m · {r.playStyleTag}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedClipId(r.id);
                    setMode('3d');
                  }}
                  className="mt-2 w-full h-9 rounded-xl bg-[#0e172a] dark:bg-[#d4ff33] text-white dark:text-[#0e172a] text-xs font-bold"
                >
                  Buka analisis
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Viewport */}
          <div className="lg:col-span-8 space-y-4">
            <div className="relative aspect-video rounded-2xl overflow-hidden border border-[#dde4ee] dark:border-[#1f2b3e] bg-[#060a14]">
              {(mode === '3d' || mode === 'var') && (
                <>
                  <Court3DCanvas
                    clip={clip}
                    currentTime={currentTime}
                    yaw={yaw}
                    pitch={pitch}
                    dist={dist}
                    isVar={mode === 'var'}
                    onOrbit={(dy, dp) => {
                      setYaw((v) => v + dy);
                      setPitch((v) => Math.max(0.15, Math.min(1.48, v + dp)));
                    }}
                  />
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none text-white">
                    <div className="px-3 py-1.5 rounded-lg bg-black/65 backdrop-blur-xs text-xs">
                      <span className="font-bold text-[#d4ff33]">
                        {mode === 'var' ? 'CEK VAR · BEKU' : 'VIDEO 3D'}
                      </span>
                      <span className="ml-2 text-white/80">Seret layar untuk putar kamera</span>
                    </div>
                    {activeShot && (
                      <div className="px-3 py-1.5 rounded-lg bg-black/70 backdrop-blur-xs font-mono text-xs tabular-nums">
                        {activeShot.playerName} · {activeShot.type} ·{' '}
                        <strong className="text-[#d4ff33]">{activeShot.speedKmh} km/j</strong>
                      </div>
                    )}
                  </div>
                </>
              )}

              {mode === 'video' && (
                <>
                  {clip.videoUrl ? (
                    <video
                      ref={videoRef}
                      src={clip.videoUrl}
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <SafeImage src={clip.poster} alt={clip.title} className="w-full h-full object-cover" />
                  )}
                  <div className="absolute top-3 left-3 flex flex-wrap gap-2 text-white font-mono text-xs tabular-nums">
                    <div className="px-3 py-1.5 rounded-lg bg-black/75 border border-white/15">
                      Pukulan: <strong className="text-[#d4ff33]">{clip.shots.filter((s) => s.timeSec <= currentTime).length}/{clip.shots.length}</strong>
                    </div>
                    {activeShot && (
                      <div className="px-3 py-1.5 rounded-lg bg-black/75 border border-white/15">
                        {activeShot.playerName} · {activeShot.type} · <strong className="text-[#d4ff33]">{activeShot.speedKmh} km/j</strong>
                      </div>
                    )}
                  </div>
                </>
              )}

              {mode === 'garis' && (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#07111e] to-[#0e2a20] text-white p-6">
                  <svg viewBox="0 0 640 300" className="w-full max-w-xl" role="img" aria-label="Simulasi cek garis masuk atau keluar">
                    <rect x="0" y="0" width="640" height="300" rx="16" fill={clip.sport === 'padel' ? '#123b7a' : '#145c38'} />
                    {/* Out apron */}
                    <rect x="400" y="0" width="240" height="300" fill={clip.sport === 'padel' ? '#0c2348' : '#0d3625'} />
                    {/* Crisp white court chalk line */}
                    <rect x="372" y="0" width="32" height="300" fill="#ffffff" />
                    {/* Labels */}
                    <text x="190" y="42" fill="rgba(255,255,255,0.6)" fontSize="16" fontWeight="700" textAnchor="middle">
                      DALAM (IN)
                    </text>
                    <text x="520" y="42" fill="rgba(255,255,255,0.6)" fontSize="16" fontWeight="700" textAnchor="middle">
                      LUAR (OUT)
                    </text>
                    {/* Landing mark */}
                    {finalShot?.verdict === 'OUT' ? (
                      <>
                        <ellipse cx="448" cy="162" rx="30" ry="18" fill="#ef4444" stroke="#ffffff" strokeWidth="3" />
                        <line x1="404" y1="162" x2="418" y2="162" stroke="#fbbf24" strokeWidth="2.5" />
                        <text x="448" y="212" fill="#fca5a5" fontSize="15" fontWeight="700" textAnchor="middle">
                          +{finalShot.lineMarginMm ?? 4.5} mm dari garis
                        </text>
                      </>
                    ) : (
                      <>
                        <ellipse cx="364" cy="162" rx="30" ry="18" fill="#d4ff33" stroke="#0e172a" strokeWidth="3" />
                        <text x="340" y="212" fill="#d4ff33" fontSize="15" fontWeight="700" textAnchor="middle">
                          Menyentuh {finalShot?.lineMarginMm ?? 3.2} mm
                        </text>
                      </>
                    )}
                  </svg>
                  <div className="mt-4 inline-flex items-center gap-2 font-display italic font-extrabold text-3xl">
                    {finalShot?.verdict === 'OUT' ? (
                      <>
                        <XCircle className="w-7 h-7 text-red-400" />
                        <span className="text-red-400">KELUAR · OUT</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-7 h-7 text-[#d4ff33]" />
                        <span className="text-[#d4ff33]">MASUK · IN</span>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Playback & camera controls */}
            {mode !== 'garis' && (
              <div className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    aria-label={playing ? 'Jeda' : 'Putar'}
                    className="w-10 h-10 inline-flex items-center justify-center rounded-xl bg-[#d4ff33] text-[#0e172a] shrink-0"
                  >
                    {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={clip.durationSec}
                    step={0.05}
                    aria-label="Linimasa reli"
                    value={currentTime}
                    onChange={(e) => setCurrentTime(Number(e.target.value))}
                    className="flex-1 accent-[#198744] dark:accent-[#d4ff33]"
                  />
                  <span className="font-mono text-xs tabular-nums w-20 text-right">
                    {currentTime.toFixed(1)}s / {clip.durationSec}s
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[#526077] dark:text-[#94a3b8]">Kecepatan:</span>
                    {[0.25, 0.5, 1].map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeed(sp)}
                        className={`px-2.5 py-1 rounded-lg font-mono font-semibold ${
                          speed === sp ? 'bg-[#0e172a] dark:bg-[#d4ff33] text-white dark:text-[#0e172a]' : 'border border-[#dde4ee] dark:border-[#1f2b3e]'
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                  </div>

                  {(mode === '3d' || mode === 'var') && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#526077] dark:text-[#94a3b8]">Kamera:</span>
                      {CAMERA_PRESETS.map((cp) => (
                        <button
                          key={cp.id}
                          type="button"
                          onClick={() => {
                            setYaw(cp.yaw);
                            setPitch(cp.pitch);
                            setDist(cp.dist);
                          }}
                          className="px-2.5 py-1 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] font-semibold hover:border-[#198744] dark:hover:border-[#d4ff33]"
                        >
                          {cp.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        aria-label="Reset kamera"
                        onClick={() => {
                          setYaw(-0.42);
                          setPitch(0.48);
                          setDist(15.2);
                        }}
                        className="p-1.5 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Metrics & Actions */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Total pukulan', value: String(clip.shots.length) },
                { label: 'Smes tercepat', value: `${fastestShot?.speedKmh ?? 0} km/j` },
                { label: 'Jarak gerak', value: `${clip.distanceMeters} m` },
                { label: 'Gaya main', value: clip.playStyleTag },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] px-4 py-3">
                  <p className="text-xs text-[#526077] dark:text-[#94a3b8]">{m.label}</p>
                  <p className="mt-1 font-mono text-sm font-bold truncate tabular-nums">{m.value}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  updateRally({ ...clip, saved: true });
                  notify('Video & hasil analisis disimpan ke Tab Hasil.');
                }}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#0e172a] dark:bg-[#d4ff33] text-white dark:text-[#0e172a] text-xs font-bold"
              >
                <Save className="w-4 h-4" />
                <span>{clip.saved ? 'Tersimpan di Hasil' : 'Simpan ke Hasil'}</span>
              </button>
              <button
                type="button"
                onClick={shareToFeed}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold"
              >
                <Share2 className="w-4 h-4" />
                <span>Bagikan ke Beranda</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await copyToClipboard(`Bisa kalahin smes ${fastestShot?.speedKmh ?? 0} km/j ini? Cek analisis reli "${clip.title}" di B-SCORE!`);
                  notify('Teks tantangan teman disalin.');
                }}
                className="h-10 px-4 rounded-xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] text-xs font-semibold"
              >
                Tantang teman
              </button>
            </div>
          </div>

          {/* Right Panel: Shot Editor & Breakdown */}
          <aside className="lg:col-span-4 space-y-5">
            <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold">Daftar &amp; edit pukulan</h2>
                <button
                  type="button"
                  onClick={addShotNow}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#d4ff33] text-[#0e172a] text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah</span>
                </button>
              </div>
              <div className="divide-y divide-[#ebf0f6] dark:divide-[#1f2b3e] max-h-[380px] overflow-y-auto pr-1">
                {clip.shots.map((shot, i) => {
                  const isActive = activeShot?.id === shot.id;
                  const isEditing = editingShotId === shot.id;
                  const playerList = Object.values(clip.players);
                  return (
                    <div key={shot.id} className={`py-2.5 ${isActive ? 'text-[#198744] dark:text-[#d4ff33]' : ''}`}>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentTime(shot.timeSec + 0.02);
                            setEditingShotId(isEditing ? null : shot.id);
                          }}
                          className="text-left flex-1 min-w-0"
                        >
                          <p className="text-xs font-bold truncate">
                            {i + 1}. {shot.playerName} · {shot.type}
                          </p>
                          <p className="font-mono text-[11px] text-[#526077] dark:text-[#94a3b8] tabular-nums">
                            {shot.timeSec.toFixed(1)}s · {shot.speedKmh} km/j
                          </p>
                        </button>
                        <button
                          type="button"
                          aria-label="Hapus pukulan"
                          onClick={() => deleteShot(shot.id)}
                          className="p-1.5 text-[#7b8799] hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {isEditing && (
                        <div className="mt-2 grid grid-cols-3 gap-1.5">
                          <select
                            aria-label="Pemain"
                            value={shot.playerName}
                            onChange={(e) => updateShot(shot.id, { playerName: e.target.value })}
                            className="h-8 px-1.5 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-[11px] text-[#131b2c] dark:text-white"
                          >
                            {playerList.map((n) => (
                              <option key={n} value={n} className="bg-white dark:bg-[#0f1623]">{n}</option>
                            ))}
                          </select>
                          <select
                            aria-label="Jenis pukulan"
                            value={shot.type}
                            onChange={(e) => updateShot(shot.id, { type: e.target.value as ShotType })}
                            className="h-8 px-1.5 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-[11px] text-[#131b2c] dark:text-white"
                          >
                            {SHOT_TYPES.map((st) => (
                              <option key={st} value={st} className="bg-white dark:bg-[#0f1623]">{st}</option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={10}
                            max={490}
                            aria-label="Kecepatan km/j"
                            value={shot.speedKmh}
                            onChange={(e) => updateShot(shot.id, { speedKmh: Number(e.target.value) || 0 })}
                            className="h-8 px-2 rounded-lg border border-[#dde4ee] dark:border-[#1f2b3e] bg-transparent text-[11px] font-mono text-[#131b2c] dark:text-white tabular-nums"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-[#dde4ee] dark:border-[#1f2b3e] bg-white dark:bg-[#0f1623] p-5 space-y-3">
              <h2 className="text-sm font-bold">Sebaran jenis pukulan</h2>
              <div className="space-y-2.5">
                {shotBreakdown.map((item) => (
                  <StatBar key={item.type} label={item.type} value={item.count} max={clip.shots.length} />
                ))}
              </div>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
};
