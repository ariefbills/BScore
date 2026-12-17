import type { Language, MatchFixture, ScoringFormat } from '../types';

export interface FormatSpec {
  id: ScoringFormat;
  label: string;
  shortLabel: string;
  sport: 'badminton' | 'padel';
  target: number;
  maxPoint: number;
  defaultDeuce: boolean;
  serviceOver?: boolean;
  isTennisStyle?: boolean;
  goldenPoint?: boolean;
}

export const FORMAT_SPECS: Record<ScoringFormat, FormatSpec> = {
  'badminton-21': {
    id: 'badminton-21',
    label: 'Badminton Reli 21',
    shortLabel: 'Reli 21',
    sport: 'badminton',
    target: 21,
    maxPoint: 30,
    defaultDeuce: true,
  },
  'badminton-15': {
    id: 'badminton-15',
    label: 'Badminton Reli 15',
    shortLabel: 'Reli 15',
    sport: 'badminton',
    target: 15,
    maxPoint: 21,
    defaultDeuce: true,
  },
  'badminton-30': {
    id: 'badminton-30',
    label: 'Badminton 1 Game 30',
    shortLabel: 'Reli 30',
    sport: 'badminton',
    target: 30,
    maxPoint: 30,
    defaultDeuce: false,
  },
  'badminton-pindah-15': {
    id: 'badminton-pindah-15',
    label: 'Badminton Pindah Bola 15',
    shortLabel: 'Pindah Bola 15',
    sport: 'badminton',
    target: 15,
    maxPoint: 18,
    defaultDeuce: true,
    serviceOver: true,
  },
  'padel-golden': {
    id: 'padel-golden',
    label: 'Padel Golden Point',
    shortLabel: 'Golden Point',
    sport: 'padel',
    target: 6,
    maxPoint: 7,
    defaultDeuce: false,
    isTennisStyle: true,
    goldenPoint: true,
  },
  'padel-classic': {
    id: 'padel-classic',
    label: 'Padel Klasik (AD)',
    shortLabel: 'Padel AD',
    sport: 'padel',
    target: 6,
    maxPoint: 7,
    defaultDeuce: true,
    isTennisStyle: true,
  },
  'padel-americano': {
    id: 'padel-americano',
    label: 'Padel Americano (Poin Total)',
    shortLabel: 'Americano',
    sport: 'padel',
    target: 24,
    maxPoint: 32,
    defaultDeuce: false,
  },
  'custom': {
    id: 'custom',
    label: 'Custom Rally Poin',
    shortLabel: 'Custom',
    sport: 'badminton',
    target: 21,
    maxPoint: 21,
    defaultDeuce: false,
  },
};

export function padelPointLabel(pts: number, opp: number, goldenPoint?: boolean): string {
  const labels = ['0', '15', '30', '40'];
  if (pts < 3 && opp < 3) return labels[pts] ?? '0';
  if (pts === opp && pts >= 3) return goldenPoint ? 'GP' : '40';
  if (pts === 3 && opp < 3) return '40';
  if (pts > opp && pts >= 4) return 'AD';
  return '40';
}

export function getSetsWon(fixture: MatchFixture): { left: number; right: number } {
  let left = 0;
  let right = 0;
  for (const s of fixture.sets) {
    if (s.left > s.right) left += 1;
    else if (s.right > s.left) right += 1;
  }
  return { left, right };
}

export function getServiceBox(fixture: MatchFixture): 'Kanan (Genap)' | 'Kiri (Ganjil)' {
  const servingScore = fixture.serverSide === 'left' ? fixture.scoreLeft : fixture.scoreRight;
  return servingScore % 2 === 0 ? 'Kanan (Genap)' : 'Kiri (Ganjil)';
}

export function applyRallyPoint(
  fixture: MatchFixture,
  winner: 'left' | 'right'
): { next: MatchFixture; announcement: string } {
  const spec = FORMAT_SPECS[fixture.format];
  const next: MatchFixture = {
    ...fixture,
    sets: fixture.sets.map((s) => ({ ...s })),
    status: 'live',
  };

  if (spec.serviceOver) {
    if (winner === fixture.serverSide) {
      if (winner === 'left') next.scoreLeft += 1;
      else next.scoreRight += 1;
    } else {
      const isDoubles =
        (fixture.serverSide === 'left' ? fixture.teamLeftNames.length : fixture.teamRightNames.length) > 1;
      if (isDoubles && fixture.serverHand === 1) {
        next.serverHand = 2;
        return { next, announcement: 'Servis kedua' };
      }
      next.serverSide = winner;
      next.serverHand = 1;
      return { next, announcement: 'Pindah bola' };
    }
  } else if (spec.isTennisStyle) {
    if (winner === 'left') next.scoreLeft += 1;
    else next.scoreRight += 1;

    const l = next.scoreLeft;
    const r = next.scoreRight;
    const gameWon = spec.goldenPoint
      ? (l >= 4 && l > r) || (r >= 4 && r > l)
      : (l >= 4 && l - r >= 2) || (r >= 4 && r - l >= 2);

    if (gameWon) {
      if (next.sets.length === 0) next.sets.push({ left: 0, right: 0 });
      const currentSet = next.sets[next.sets.length - 1];
      if (winner === 'left') currentSet.left += 1;
      else currentSet.right += 1;
      next.scoreLeft = 0;
      next.scoreRight = 0;
      next.serverSide = fixture.serverSide === 'left' ? 'right' : 'left';

      const sl = currentSet.left;
      const sr = currentSet.right;
      const setWon = (sl >= 6 && sl - sr >= 2) || (sr >= 6 && sr - sl >= 2) || sl === 7 || sr === 7;
      if (setWon) {
        const won = getSetsWon(next);
        const need = Math.ceil(next.bestOf / 2);
        if (won.left >= need || won.right >= need) {
          next.status = 'selesai';
          next.winner = won.left > won.right ? 'left' : 'right';
          next.completedAt = new Date().toISOString();
          return { next, announcement: `Game, set, match! ${sl} ${sr}` };
        }
        next.sets.push({ left: 0, right: 0 });
        return { next, announcement: `Set selesai ${sl} ${sr}` };
      }
      return { next, announcement: `Game ${winner === 'left' ? 'kiri' : 'kanan'}, ${sl} ${sr}` };
    }

    const labelL = padelPointLabel(l, r, spec.goldenPoint);
    const labelR = padelPointLabel(r, l, spec.goldenPoint);
    return { next, announcement: `${labelL}, ${labelR}` };
  } else {
    if (winner === 'left') next.scoreLeft += 1;
    else next.scoreRight += 1;
    next.serverSide = winner;
  }

  // Check Americano total points cap
  if (fixture.format === 'padel-americano') {
    const total = next.scoreLeft + next.scoreRight;
    if (total >= next.maxPoint) {
      next.sets = [{ left: next.scoreLeft, right: next.scoreRight }];
      next.status = 'selesai';
      next.winner = next.scoreLeft >= next.scoreRight ? 'left' : 'right';
      next.completedAt = new Date().toISOString();
      return { next, announcement: `Selesai, ${next.scoreLeft} ${next.scoreRight}` };
    }
    return { next, announcement: `${next.scoreLeft}, ${next.scoreRight}` };
  }

  // Standard badminton game completion check
  const target = fixture.format === 'custom' ? fixture.maxPoint : spec.target;
  const maxPt = fixture.format === 'custom' ? fixture.maxPoint + 4 : (next.maxPoint || spec.maxPoint);
  const l = next.scoreLeft;
  const r = next.scoreRight;
  const lead = Math.abs(l - r);
  const reachedCap = l >= maxPt || r >= maxPt;
  const gameOver = next.deuce
    ? (l >= target || r >= target) && (lead >= 2 || reachedCap)
    : l >= target || r >= target;

  if (gameOver) {
    next.sets.push({ left: l, right: r });
    const won = getSetsWon(next);
    const need = Math.ceil(next.bestOf / 2);
    if (won.left >= need || won.right >= need) {
      next.status = 'selesai';
      next.winner = won.left > won.right ? 'left' : 'right';
      next.completedAt = new Date().toISOString();
      return { next, announcement: `Pertandingan selesai, ${l} ${r}` };
    }
    next.scoreLeft = 0;
    next.scoreRight = 0;
    next.serverHand = 1;
    return { next, announcement: `Game selesai, ${l} ${r}. Lanjut game berikutnya` };
  }

  const srvScore = next.serverSide === 'left' ? l : r;
  const recScore = next.serverSide === 'left' ? r : l;
  const serviceChanged = fixture.serverSide !== next.serverSide;
  const sameSuffix = srvScore === recScore ? ' sama' : `, ${recScore}`;
  return {
    next,
    announcement: `${serviceChanged ? 'Pindah servis. ' : ''}${srvScore}${sameSuffix}`,
  };
}

export function speakAnnouncement(text: string, lang: Language = 'id', enabled = true): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'id' ? 'id-ID' : 'en-US';
    u.rate = 1.05;
    window.speechSynthesis.speak(u);
  } catch {
    // Ignore restricted autoplay contexts
  }
}

export type VoiceCommand =
  | { type: 'point'; side: 'left' | 'right' }
  | { type: 'undo' }
  | { type: 'swap' }
  | { type: 'shuttle'; delta: 1 | -1 }
  | { type: 'finish' }
  | { type: 'reset' }
  | { type: 'mic-off' }
  | null;

export function parseVoiceCommand(
  transcript: string,
  leftNames: string[],
  rightNames: string[]
): VoiceCommand {
  const s = transcript.toLowerCase().trim();
  if (!s) return null;
  if (s.includes('matikan mikrofon') || s.includes('stop mic')) return { type: 'mic-off' };
  if (s.includes('batal') || s.includes('undo') || s.includes('kurangi poin')) return { type: 'undo' };
  if (s.includes('tukar sisi') || s.includes('swap')) return { type: 'swap' };
  if (s.includes('tambah bola') || s.includes('tambah kok')) return { type: 'shuttle', delta: 1 };
  if (s.includes('kurangi bola') || s.includes('kurangi kok')) return { type: 'shuttle', delta: -1 };
  if (s.includes('selesai') || s.includes('akhiri')) return { type: 'finish' };
  if (s.includes('ulang') || s.includes('main lagi')) return { type: 'reset' };

  if (s.includes('kiri') || s.includes('left')) return { type: 'point', side: 'left' };
  if (s.includes('kanan') || s.includes('right')) return { type: 'point', side: 'right' };

  const matchLeft = leftNames.some((n) => s.includes(n.toLowerCase().split(' ')[0]));
  const matchRight = rightNames.some((n) => s.includes(n.toLowerCase().split(' ')[0]));
  if (matchLeft && !matchRight) return { type: 'point', side: 'left' };
  if (matchRight && !matchLeft) return { type: 'point', side: 'right' };

  return null;
}

export function generateFixtures(
  players: Array<{ id: string; name: string; elo: number }>,
  opts: {
    format: 'ganda' | 'tunggal';
    mode: 'acak' | 'seimbang' | 'putar';
    count: number;
    courts: number;
    sport: 'badminton' | 'padel';
    scoringFormat: ScoringFormat;
    mabarId: string;
    venue: string;
    communityName: string;
    startIndex?: number;
  }
): MatchFixture[] {
  const perMatch = opts.format === 'ganda' ? 4 : 2;
  if (players.length < perMatch) return [];

  const sorted =
    opts.mode === 'seimbang'
      ? [...players].sort((a, b) => b.elo - a.elo)
      : [...players];

  const fixtures: MatchFixture[] = [];
  const playCounts = new Map<string, number>();
  sorted.forEach((p) => playCounts.set(p.id, 0));

  for (let i = 0; i < opts.count; i += 1) {
    const pool = [...sorted].sort((a, b) => {
      const diff = (playCounts.get(a.id) ?? 0) - (playCounts.get(b.id) ?? 0);
      if (diff !== 0) return diff;
      if (opts.mode === 'acak') return Math.sin((i + 1) * 97 + a.name.length * 13) - Math.cos((i + 3) * 41 + b.name.length * 7);
      if (opts.mode === 'seimbang') return b.elo - a.elo;
      return ((sorted.indexOf(a) + i * 2) % sorted.length) - ((sorted.indexOf(b) + i * 2) % sorted.length);
    });

    const pick = pool.slice(0, perMatch);
    pick.forEach((p) => playCounts.set(p.id, (playCounts.get(p.id) ?? 0) + 1));

    let left: typeof pick;
    let right: typeof pick;
    if (opts.format === 'ganda') {
      if (opts.mode === 'seimbang') {
        const byElo = [...pick].sort((a, b) => b.elo - a.elo);
        left = [byElo[0], byElo[3]];
        right = [byElo[1], byElo[2]];
      } else {
        left = [pick[0], pick[1]];
        right = [pick[2], pick[3]];
      }
    } else {
      left = [pick[0]];
      right = [pick[1]];
    }

    const spec = FORMAT_SPECS[opts.scoringFormat];
    const num = (opts.startIndex ?? 0) + i + 1;
    fixtures.push({
      id: `fx-${opts.mabarId}-${Date.now().toString(36)}-${i}`,
      mabarId: opts.mabarId,
      court: (i % Math.max(1, opts.courts)) + 1,
      label: `Laga ${num}`,
      sport: opts.sport,
      format: opts.scoringFormat,
      bestOf: 1,
      deuce: spec.defaultDeuce,
      maxPoint: spec.maxPoint,
      teamLeftNames: left.map((p) => p.name.split(' ')[0]),
      teamRightNames: right.map((p) => p.name.split(' ')[0]),
      teamLeftIds: left.map((p) => p.id),
      teamRightIds: right.map((p) => p.id),
      scoreLeft: 0,
      scoreRight: 0,
      sets: [],
      serverSide: 'left',
      serverHand: 1,
      shuttlesUsed: 1,
      status: 'belum',
      elapsedSec: 0,
      venue: opts.venue,
      communityName: opts.communityName,
    });
  }
  return fixtures;
}
