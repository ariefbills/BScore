export type Sport = 'badminton' | 'padel';
export type ThemeMode = 'light' | 'dark';
export type Language = 'id' | 'en';
export type Currency = 'IDR' | 'MYR' | 'SGD' | 'USD';

export type Tier =
  | 'Rookie'
  | 'Bronze'
  | 'Silver'
  | 'Gold'
  | 'Platinum'
  | 'Diamond'
  | 'Master';

export interface Player {
  id: string;
  name: string;
  handle: string;
  initials: string;
  accentColor: string;
  city: string;
  sport: Sport;
  tier: Tier;
  grade: 'F' | 'E' | 'D' | 'C' | 'B';
  elo: number;
  wins: number;
  losses: number;
  pointsDiff: number;
  mabarCount: number;
  streakWeeks: number;
  hand: 'Kanan' | 'Kiri';
  playStyle: string;
  bio: string;
  verified?: boolean;
  isMonthlyMemberOf: string[];
  communityIds: string[];
  followers: string[];
  following: string[];
  recentForm: Array<'M' | 'K'>;
  stats: {
    power: number;
    speed: number;
    defense: number;
    net: number;
    stamina: number;
    control: number;
  };
}

export interface JerseyOption {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  votes: string[];
}

export interface KasTransaction {
  id: string;
  date: string;
  type: 'masuk' | 'keluar';
  title: string;
  amount: number;
  category: string;
}

export interface MemberDuesRecord {
  playerId: string;
  month: string;
  amount: number;
  paid: boolean;
  paidAt?: string;
}

export interface JoinRequest {
  id: string;
  playerId?: string;
  playerName: string;
  city: string;
  sport?: Sport;
  level: string;
  note: string;
  createdAt: string;
}

export interface Community {
  id: string;
  name: string;
  shortName: string;
  sport: Sport;
  city: string;
  venue: string;
  scheduleDays: string[];
  scheduleTime: string;
  levelLabel: string;
  about: string;
  banner: string;
  verified: boolean;
  currency: Currency;
  monthlyFee: number;
  adminIds: string[];
  memberIds: string[];
  joinRequests: JoinRequest[];
  kas: KasTransaction[];
  memberDues: MemberDuesRecord[];
  jerseyOptions: JerseyOption[];
  gallery: Array<{ id: string; src: string; caption: string }>;
}

export interface MabarParticipant {
  playerId: string;
  name: string;
  isGuest?: boolean;
  status: 'ikut' | 'cadangan' | 'diminta';
  present: boolean;
  paid: boolean;
  isMemberWaived?: boolean;
  paidBy?: string;
  customAmount?: number;
  lockedAmount?: boolean;
}

export type ScoringFormat =
  | 'badminton-21'
  | 'badminton-15'
  | 'badminton-30'
  | 'badminton-pindah-15'
  | 'padel-classic'
  | 'padel-golden'
  | 'padel-americano'
  | 'custom';

export interface SetScore {
  left: number;
  right: number;
}

export interface MatchFixture {
  id: string;
  mabarId?: string;
  court: number;
  label: string;
  sport: Sport;
  format: ScoringFormat;
  bestOf: 1 | 3 | 5;
  deuce: boolean;
  maxPoint: number;
  teamLeftNames: string[];
  teamRightNames: string[];
  teamLeftIds: string[];
  teamRightIds: string[];
  scoreLeft: number;
  scoreRight: number;
  sets: SetScore[];
  serverSide: 'left' | 'right';
  serverHand: 1 | 2;
  shuttlesUsed: number;
  status: 'belum' | 'live' | 'selesai';
  winner?: 'left' | 'right';
  startedAt?: number;
  elapsedSec: number;
  completedAt?: string;
  venue?: string;
  communityName?: string;
}

export interface MabarSession {
  id: string;
  title: string;
  communityId: string;
  communityName: string;
  sport: Sport;
  city: string;
  venue: string;
  date: string;
  startTime: string;
  endTime: string;
  courts: number;
  maxSlots: number;
  levelLabel: string;
  feePerPlayer: number;
  courtTotalCost: number;
  shuttleCostEach: number;
  splitMode: 'flat' | 'bagi-rata';
  playMode: 'lengkap' | 'skor-saja';
  visibility: 'terbuka' | 'anggota';
  lockSlotPrepay: boolean;
  hostId: string;
  status: 'terbuka' | 'berlangsung' | 'selesai';
  notes: string;
  participants: MabarParticipant[];
  fixtures: MatchFixture[];
}

export type PadelMode =
  | 'americano'
  | 'mexicano'
  | 'raja-lapangan'
  | 'duel-klub'
  | 'turnamen';

export interface PadelPlayer {
  id: string;
  name: string;
  club?: string;
  points: number;
  played: number;
  wins: number;
}

export interface PadelMatch {
  id: string;
  round: number;
  court: number;
  label?: string;
  teamA: [string, string];
  teamB: [string, string];
  scoreA: number;
  scoreB: number;
  done: boolean;
}

export interface PadelEvent {
  id: string;
  title: string;
  mode: PadelMode;
  targetPoints: number;
  courts: number;
  players: PadelPlayer[];
  matches: PadelMatch[];
}

export interface RotationPlayer {
  id: string;
  name: string;
  gamesPlayed: number;
  wins: number;
  waitOrder: number;
  resting: boolean;
  status: 'main' | 'bersiap' | 'antre' | 'istirahat';
  court?: number;
}

export interface RotationCourt {
  court: number;
  teamA: [string, string] | null;
  teamB: [string, string] | null;
  scoreA: number;
  scoreB: number;
  startedAt: number | null;
}

export interface RotationBoard {
  code: string;
  title: string;
  sport: Sport;
  courtCount: number;
  myPlayerId: string;
  players: RotationPlayer[];
  courts: RotationCourt[];
}

export interface CoachClass {
  id: string;
  title: string;
  coachName: string;
  coachInitials: string;
  coachAccent: string;
  sport: Sport;
  city: string;
  venue: string;
  specialty: string;
  level: string;
  schedule: string;
  mode: 'Privat' | 'Grup';
  fee: number;
  sessionsTotal: number;
  maxStudents: number;
  enrolledCount: number;
  rating: number;
  bio: string;
  image: string;
  isOwnClass?: boolean;
  students: Array<{ name: string; attended: number; paid: boolean; note: string }>;
}

export type ShotType =
  | 'Servis'
  | 'Lob'
  | 'Dropshot'
  | 'Netting'
  | 'Drive'
  | 'Smash'
  | 'Bandeja'
  | 'Víbora';

export interface RallyShot {
  id: string;
  timeSec: number;
  playerName: string;
  side: 'near' | 'far';
  slot: 0 | 1;
  type: ShotType;
  speedKmh: number;
  from: [number, number, number]; // x (-3.05..3.05), y (-6.7..6.7), z (height m)
  to: [number, number, number];
  peakZ: number;
  verdict?: 'IN' | 'OUT';
  lineMarginMm?: number;
}

export interface RallyClip {
  id: string;
  title: string;
  sport: Sport;
  community: string;
  date: string;
  durationSec: number;
  poster: string;
  videoUrl?: string;
  players: {
    nearLeft: string;
    nearRight: string;
    farLeft: string;
    farRight: string;
  };
  distanceMeters: number;
  playStyleTag: string;
  saved: boolean;
  shots: RallyShot[];
}

export interface FeedComment {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface FeedPost {
  id: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  authorAccent: string;
  communityName?: string;
  category: 'Hasil Laga' | 'Highlight' | 'Ajakan Mabar' | 'Analisis Reli' | 'Momen';
  text: string;
  image?: string;
  linkedRoute?: string;
  linkedLabel?: string;
  likes: string[];
  comments: FeedComment[];
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  time: string;
}

export interface ChatThread {
  id: string;
  type: 'komunitas' | 'mabar' | 'dm';
  title: string;
  subtitle: string;
  initials: string;
  accent: string;
  targetPlayerId?: string;
  unread: number;
  messages: ChatMessage[];
}

export interface BroadcastConfig {
  matchId: string;
  template: 'dark-bar' | 'minimal' | 'top-strip' | 'chroma';
  tickerText: string;
  sponsorText: string;
  showTicker: boolean;
  showShuttles: boolean;
  showClock: boolean;
  titleOverride: string;
  credits: number;
  isLive: boolean;
  isRecording: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  route: string;
}

export interface PrivacySettings {
  dmFrom: 'semua' | 'pengikut' | 'komunitas';
  blockedPlayerIds: string[];
}

export interface NotificationPrefs {
  mabarReminder: boolean;
  turnAlert: boolean;
  duesAlert: boolean;
  chatAlert: boolean;
  matchResult: boolean;
}

export type PackageTier = 'Gratis' | 'Pro Pemain' | 'Brand Komunitas';

export type RestrictedFeatureKey = 'broadcast' | 'finance' | 'rally3d' | 'export';

export interface AdminRestrictions {
  canCreateCommunity: boolean;
  canDeleteCommunity: boolean;
  canManagePackages: boolean;
  maxMabarPerMonth: number;
  maxSubAdmins: number;
  blockedFeatures: RestrictedFeatureKey[];
  expiryDate?: string;
}

export type AdminRole =
  | 'super_admin'
  | 'ketua'
  | 'bendahara'
  | 'koordinator'
  | 'moderator'
  | 'custom';

export type AdminStatus = 'aktif' | 'nonaktif' | 'menunggu';

export interface AdminPermissions {
  manageMembers: boolean;
  manageJoinRequests: boolean;
  manageMabar: boolean;
  manageRotation: boolean;
  manageScoring: boolean;
  manageBroadcast: boolean;
  manageFinance: boolean;
  manageContent: boolean;
  manageSettings: boolean;
  manageAdmins: boolean;
}

export type AdminPermissionKey = keyof AdminPermissions;

export interface CommunityAdminAccount {
  id: string;
  playerId?: string;
  name: string;
  email: string;
  handle: string;
  phone?: string;
  initials: string;
  accentColor: string;
  communityId: string;
  role: AdminRole;
  status: AdminStatus;
  isPlatformSuperAdmin?: boolean;
  isAppOwner?: boolean;
  packageTier?: PackageTier;
  broadcastQuotaMinutes?: number;
  restrictions?: AdminRestrictions;
  permissions: AdminPermissions;
  notes?: string;
  lastActiveAt: string;
  createdAt: string;
  createdBy: string;
}

export interface AdminAuditEntry {
  id: string;
  action: 'tambah' | 'ubah' | 'hapus' | 'izin' | 'status' | 'paket' | 'komunitas' | 'pemain' | 'bersih';
  actorName: string;
  targetName: string;
  communityId: string;
  communityName: string;
  detail: string;
  timestamp: string;
}

export interface AppState {
  currentUserId: string | null;
  ownerEmail?: string;
  ownerPasswordHash?: string;
  theme: ThemeMode;
  language: Language;
  players: Player[];
  communities: Community[];
  adminAccounts: CommunityAdminAccount[];
  adminAuditLogs: AdminAuditEntry[];
  mabars: MabarSession[];
  matchHistory: MatchFixture[];
  instantMatch: MatchFixture;
  padelEvent: PadelEvent;
  rotationBoard: RotationBoard;
  coaches: CoachClass[];
  rallies: RallyClip[];
  feed: FeedPost[];
  chats: ChatThread[];
  broadcast: BroadcastConfig;
  notifications: AppNotification[];
  privacy: PrivacySettings;
  notifPrefs: NotificationPrefs;
  planTier: PackageTier;
}
