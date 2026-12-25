import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type RoomCategory = 'party' | 'music' | 'game' | 'chill';
type UserRole = 'member' | 'moderator' | 'owner';

interface SeatState {
  seatIndex: number;
  userId: string;
  displayName: string;
  avatarEmoji: string;
  avatarColor: string;
  avatarPhotoUrl?: string;
  avatarFrame?: string;
  vipTier?: string;
  muted: boolean;
  speaking: boolean;
  role: UserRole;
}

interface RoomState {
  id: string;
  title: string;
  category: RoomCategory;
  mode: 'normal' | 'auction' | 'video' | 'games';
  roomTier: 'normal' | 'advanced';
  password?: string;
  gameType: string;
  ownerId: string;
  ownerName: string;
  announcement: string;
  maxSeats: number;
  moderatorIds: string[];
  mutedUserIds: string[];
  lockedSeatIndices?: number[];
  mutedSeatIndices?: number[];
  isLocked: boolean;
  coverUrl?: string;
  seats: SeatState[];
  themeColor: string;
  messages: ChatMsg[];
  listenerIds: Set<string>;
  videoUrl?: string;
  videoTitle?: string;
  auctionSubMode?: 'bidding' | 'relationship';
  auctionPrice?: number;
  auctionRelationship?: string;
  auctionTopBidder?: string;
  music?: {
    current: SongRecord | null;
    isPlaying: boolean;
    startedAt: number;
    queue: SongRecord[];
    history: SongRecord[];
    volume: number;
  };
  followerIds?: string[];
  memberIds?: string[];
  expToday?: number;
  region?: string;
  backgroundTheme?: 'dynamic' | 'midnight' | 'ocean' | 'royal' | 'sunset';
  highQuality?: boolean;
  banText?: boolean;
  banPhoto?: boolean;
  banRedPacket?: boolean;
  manageEvent?: boolean;
  membershipFee?: number;
  partnerSeatEnabled?: boolean;
  operationLog?: Array<{ id: string; actor: string; action: string; createdAt: string }>;
  contributions?: Record<string, { uid: string; name: string; emoji: string; color: string; photoUrl?: string; total: number }>;
  redPacket?: {
    id: string;
    senderUid: string;
    senderName: string;
    senderEmoji: string;
    amount: number;
    count: number;
    kind: 'normal' | 'code';
    message: string;
    expiresAt: number;
    claimedBy: string[];
  } | null;
  pk?: {
    active: boolean;
    mode: '1v1' | 'multi' | 'clash';
    rule: 'gifts' | 'votes';
    endsAt: number;
    scoreA: number;
    scoreB: number;
    labelA?: string;
    labelB?: string;
  } | null;
}

type SongCategory = 'all' | 'hindi' | 'bollywood' | 'english' | 'urdu' | 'marwadi' | 'custom';

interface SongRecord {
  id: string;
  title: string;
  artist: string;
  album?: string;
  category: SongCategory;
  artworkUrl?: string;
  audioUrl?: string;
  youtubeId?: string;
  durationMs?: number;
  source: 'itunes' | 'youtube' | 'direct' | 'local';
  addedBy?: string;
}

const MUSIC_SEARCH_CACHE = new Map<string, { at: number; songs: SongRecord[] }>();
const MUSIC_CATEGORY_TERMS: Record<Exclude<SongCategory, 'custom'>, string[]> = {
  all: ['Arijit Singh', 'Pritam Bollywood', 'Atif Aslam', 'Ed Sheeran', 'Seema Mishra'],
  hindi: ['Arijit Singh', 'Shreya Ghoshal', 'Jubin Nautiyal', 'KK Pritam'],
  bollywood: ['Pritam Bollywood', 'Kishore Kumar', 'A. R. Rahman', 'Shankar Ehsaan Loy'],
  english: ['Ed Sheeran', 'The Weeknd', 'Taylor Swift', 'Alan Walker'],
  urdu: ['Atif Aslam', 'Rahat Fateh Ali Khan', 'Nusrat Fateh Ali Khan', 'Coke Studio Pakistan'],
  marwadi: ['Seema Mishra', 'Kesariya Balam', 'Rajasthani Ghoomar', 'Marwadi Vivah Geet'],
};

interface ITunesResult {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
  kind?: string;
}

function sanitizeSong(raw: unknown, fallbackAddedBy: string): SongRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Record<string, unknown>;
  const title = String(s.title || '').trim().slice(0, 100);
  const artist = String(s.artist || '').trim().slice(0, 100);
  const source = ['itunes', 'youtube', 'direct', 'local'].includes(String(s.source))
    ? (String(s.source) as SongRecord['source'])
    : 'direct';
  if (!title) return null;
  const validCats: SongCategory[] = ['all', 'hindi', 'bollywood', 'english', 'urdu', 'marwadi', 'custom'];
  const category: SongCategory = validCats.includes(s.category as SongCategory)
    ? (s.category as SongCategory)
    : 'custom';
  const audioUrl = s.audioUrl ? String(s.audioUrl).trim().slice(0, 500) : undefined;
  const youtubeId = s.youtubeId ? String(s.youtubeId).trim().slice(0, 20) : undefined;
  if (source === 'direct' && (!audioUrl || !/^https?:\/\//i.test(audioUrl))) return null;
  if (source === 'itunes' && (!audioUrl || !/^https?:\/\//i.test(audioUrl))) return null;
  if (source === 'youtube' && (!youtubeId || !/^[a-zA-Z0-9_-]{11}$/.test(youtubeId))) return null;
  return {
    id: String(s.id || `${source}-${Date.now()}`).slice(0, 80),
    title,
    artist: artist || 'Unknown Artist',
    album: s.album ? String(s.album).trim().slice(0, 100) : undefined,
    category,
    artworkUrl: s.artworkUrl && /^https?:\/\//i.test(String(s.artworkUrl))
      ? String(s.artworkUrl).slice(0, 400)
      : undefined,
    audioUrl,
    youtubeId,
    durationMs: Number.isFinite(Number(s.durationMs)) ? Number(s.durationMs) : undefined,
    source,
    addedBy: fallbackAddedBy,
  };
}

async function fetchItunesSongs(term: string, category: SongCategory, limit: number): Promise<SongRecord[]> {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=IN&media=music&entity=song&limit=${limit}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const resp = await fetch(url, { signal: controller.signal });
    if (!resp.ok) return [];
    const data = (await resp.json()) as { results?: ITunesResult[] };
    const list = Array.isArray(data.results) ? data.results : [];
    return list
      .filter((r) => r.trackId && r.trackName && r.previewUrl)
      .map((r) => ({
        id: `itunes-${r.trackId}`,
        title: String(r.trackName).slice(0, 100),
        artist: String(r.artistName || 'Unknown Artist').slice(0, 100),
        album: r.collectionName ? String(r.collectionName).slice(0, 100) : undefined,
        category,
        artworkUrl: r.artworkUrl100
          ? String(r.artworkUrl100).replace('100x100bb', '300x300bb')
          : undefined,
        audioUrl: String(r.previewUrl),
        durationMs: Number(r.trackTimeMillis) || 30000,
        source: 'itunes' as const,
      }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

type YouTubeSafeCategory =
  | 'all'
  | 'hindi_songs'
  | 'english_songs'
  | 'urdu_marwadi'
  | 'hindi_movies'
  | 'english_movies'
  | 'videos';

interface YouTubeVideoRecord {
  id: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
  views?: string;
  category: YouTubeSafeCategory;
}

const YT_SEARCH_CACHE = new Map<string, { at: number; videos: YouTubeVideoRecord[] }>();

// Strict Family-Safe filter blocking adult/explicit/18+/vulgar/B-grade terms (EN + HI + Hinglish)
const BLOCKED_ADULT_PATTERNS = [
  /\b(porn|porno|pornography|xxx|xnxx|xvideos|xhamster|redtube|nsfw|hentai|erotic|erotica)\b/i,
  /\b(nude|nudes|nudity|naked|topless|strip|stripper|striptease|lingerie|bikini\s*haul|onlyfans)\b/i,
  /\b(sex|sexual|sexy\s*movie|sexy\s*video|sexy\s*film|adult\s*movie|adult\s*film|adult\s*song|adult\s*web\s*series)\b/i,
  /\b(softcore|hardcore|b\s*grade|b-grade|blue\s*film|bf\s*video|hot\s*scene|hot\s*movie|hot\s*romance|hot\s*kiss|kissing\s*scene|bed\s*scene|intimate\s*scene|bold\s*scene|bold\s*movie|bold\s*web\s*series|uncut\s*web|uncut\s*movie|ullu|kooku|alt\s*balaji\s*hot)\b/i,
  /\b(18\+|18\s*plus|a\s*rated|x\s*rated|r\s*rated|for\s*adults|adults\s*only|mature\s*only|desisex|bhabhi\s*hot|suhagrat|chudai|gandi|ganda\s*video|ashleel|kamuk|item\s*song\s*hot|boobs|ass\s*shake|twerk)\b/i,
  /(अश्लील|गंदी\s*फिल्म|गंदी\s*मूवी|सेक्स|नंगी|बिकिनी|एडल्ट|उल्लू|सुहागरात|बी\s*ग्रेड)/i,
];

function isFamilySafeText(text: string): boolean {
  if (!text) return true;
  const normalized = text.toLowerCase().replace(/[_.\-]+/g, ' ');
  return !BLOCKED_ADULT_PATTERNS.some((re) => re.test(normalized));
}

const YT_CATEGORY_QUERIES: Record<YouTubeSafeCategory, string[]> = {
  all: [
    'Arijit Singh official video song',
    'Bollywood full family comedy movie',
    'Ed Sheeran official music video',
    'Hollywood full family adventure movie English',
  ],
  hindi_songs: [
    'Arijit Singh Shreya Ghoshal official video song',
    'Latest Bollywood hit video songs T-Series',
    '90s evergreen Hindi songs official video',
  ],
  english_songs: [
    'Ed Sheeran The Weeknd official music video',
    'Popular English pop songs official video',
  ],
  urdu_marwadi: [
    'Atif Aslam Rahat Fateh Ali Khan official song',
    'Coke Studio Pakistan best songs',
    'Seema Mishra Mame Khan Marwadi Rajasthani song',
  ],
  hindi_movies: [
    'Bollywood full family comedy movie HD',
    'South Indian Hindi dubbed full action family movie',
    'Classic Hindi full movie HD',
  ],
  english_movies: [
    'Hollywood full family adventure movie English free',
    'Full English animated comedy movie family',
    'Full English sci fi action movie family safe',
  ],
  videos: [
    'Kapil Sharma comedy show best moments',
    'India cricket match highlights official',
    'Family comedy short film clean Hindi',
    'Kids cartoon animated moral stories Hindi',
  ],
};

async function fetchSafeYouTubeVideos(
  query: string,
  category: YouTubeSafeCategory,
  limit: number
): Promise<YouTubeVideoRecord[]> {
  if (!isFamilySafeText(query)) return [];
  const safeQuery = `${query} clean family safe`.trim();
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(safeQuery)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'en-IN,en;q=0.9,hi;q=0.8',
        // Enables YouTube Restricted Mode server-side
        Cookie: 'PREF=f2=8000000;',
      },
    });
    if (!resp.ok) return [];
    const html = await resp.text();
    const match = html.match(/var ytInitialData = (\{.+?\});<\/script>/);
    if (!match) return [];
    const data = JSON.parse(match[1]) as Record<string, unknown>;
    const contents = (
      (data as any)?.contents?.twoColumnSearchResultsRenderer?.primaryContents
        ?.sectionListRenderer?.contents || []
    ) as any[];
    const results: YouTubeVideoRecord[] = [];
    for (const sec of contents) {
      const items = (sec?.itemSectionRenderer?.contents || []) as any[];
      for (const item of items) {
        const vr = item?.videoRenderer;
        const id = String(vr?.videoId || '');
        if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) continue;
        const title = String(
          (vr?.title?.runs || []).map((r: any) => r?.text || '').join('')
        ).trim();
        const channel = String(vr?.ownerText?.runs?.[0]?.text || 'YouTube').trim();
        const duration = String(vr?.lengthText?.simpleText || '').trim();
        const views = String(vr?.shortViewCountText?.simpleText || '').trim();
        if (!title || !duration) continue; // skip live streams/channels/shorts without duration
        if (!isFamilySafeText(title) || !isFamilySafeText(channel)) continue;
        results.push({
          id,
          title: title.slice(0, 120),
          channel: channel.slice(0, 60),
          duration,
          views,
          thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
          category,
        });
        if (results.length >= limit) return results;
      }
    }
    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

type SpyMode = 'classic' | 'wordless';

interface SpySeatState {
  seatIndex: number;
  userId: string;
  displayName: string;
  avatarEmoji: string;
  avatarColor: string;
  avatarPhotoUrl?: string;
  ready: boolean;
  muted: boolean;
  speaking: boolean;
  isOwner: boolean;
}

interface SpyMsgState {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderEmoji?: string;
  type: 'system' | 'judge' | 'pill' | 'text' | 'emoji';
  text: string;
  createdAt: string;
}

interface SpyRoomState {
  id: string;
  mode: SpyMode;
  roomTier: 'normal' | 'advanced';
  maxPlayers: 6 | 8 | 10;
  password?: string;
  isLocked: boolean;
  ownerId: string;
  ownerName: string;
  status: 'waiting' | 'playing';
  round: number;
  countdownEndsAt: number | null;
  seats: SpySeatState[];
  messages: SpyMsgState[];
  spyUid: string | null;
  civilianWord: string;
  spyWord: string;
  createdAt: string;
}

interface SpyQuestionState {
  id: string;
  civilianWord: string;
  spyWord: string;
  authorName: string;
  createdAt: string;
}

interface ChatMsg {
  id: string;
  roomId?: string;
  threadId?: string;
  senderId: string;
  senderName: string;
  senderEmoji?: string;
  senderColor?: string;
  type: 'text' | 'emoji' | 'image' | 'gift' | 'system' | 'invite_voice' | 'invite_spy';
  text: string;
  imageUrl?: string;
  giftId?: string;
  giftEmoji?: string;
  giftValue?: number;
  recipientName?: string;
  inviteRoomId?: string;
  inviteRoomTitle?: string;
  inviteMeta?: string;
  inviteThumb?: string;
  createdAt: string;
}

interface ClientInfo {
  ws: WebSocket;
  uid: string;
  displayName: string;
  handle: string;
  avatarEmoji: string;
  avatarColor: string;
  avatarPhotoUrl?: string;
  avatarFrame?: string;
  vipTier?: string;
  level: number;
  country: string;
  bio: string;
  rankingScore: number;
  wins: number;
  currentRoomId: string | null;
  currentSpyRoomId: string | null;
  safeChatFilter: boolean;
  email?: string;
}

const BLOCKED_WORDS = [
  'badword',
  'slur',
  'scamlink',
  'phishing',
  'freehack',
  'modapk',
  'cheatengine',
  'fuck',
  'fucker',
  'fucking',
  'bitch',
  'asshole',
  'bastard',
  'madarchod',
  'behenchod',
  'bhenchod',
  'chutiya',
  'chutiye',
  'bhosdike',
  'bhosdi',
  'gandu',
  'harami',
  'kamina',
  'randi',
  'loda',
  'lauda',
  'mc',
  'bc',
];

function containsAbuse(text: string): boolean {
  const normalized = String(text || '')
    .toLowerCase()
    .replace(/[0@]/g, 'o')
    .replace(/[1!]/g, 'i')
    .replace(/[3]/g, 'e')
    .replace(/[$5]/g, 's')
    .replace(/[^a-z0-9\s]/g, ' ');
  for (const w of BLOCKED_WORDS) {
    const re = new RegExp(`\\b${w}\\b`, 'i');
    if (re.test(normalized)) return true;
  }
  return false;
}

function filterText(text: string, safeMode: boolean): string {
  const trimmed = String(text || '').trim().slice(0, 400);
  if (!safeMode) return trimmed;
  let result = trimmed;
  for (const w of BLOCKED_WORDS) {
    const re = new RegExp(`\\b${w}\\b`, 'gi');
    result = result.replace(re, '•••');
  }
  return result;
}

interface BannedUserRecord {
  uid: string;
  reason: string;
  bannedAt: string;
  bannedBy: string;
}

const bannedUsers = new Map<string, BannedUserRecord>();
const reportsByTarget = new Map<string, Set<string>>();
const abuseStrikesByUser = new Map<string, number>();
const rateLimitBySocket = new Map<WebSocket, { windowStart: number; count: number; lastMsgAt: number }>();

function makePairId(a: string, b: string): string {
  const sorted = [a, b].sort();
  return `${sorted[0]}__${sorted[1]}`.slice(0, 128);
}

const rooms = new Map<string, RoomState>();
const clientsBySocket = new Map<WebSocket, ClientInfo>();
const dmHistory = new Map<string, ChatMsg[]>();
const knownProfiles = new Map<string, {
  uid: string;
  displayName: string;
  handle: string;
  avatarEmoji: string;
  avatarColor: string;
  avatarPhotoUrl?: string;
  avatarFrame?: string;
  vipTier?: string;
  level: number;
  country: string;
  bio: string;
  rankingScore: number;
  wins: number;
}>();

const safetyReports: Array<{
  id: string;
  reporterId: string;
  targetId: string;
  targetType: string;
  reason: string;
  details: string;
  autoBanned?: boolean;
  dismissed?: boolean;
  createdAt: string;
}> = [];

const OFFICIAL_ACCOUNT_UID = 'official-saanu';
const OFFICIAL_ACCOUNT_NAME = '🥷💠🌀SAANU🪽';
const OWNER_ADMIN_EMAIL = 'rehankhan788646@gmail.com';

const officialAnnouncements: Array<{
  id: string;
  text: string;
  roomId?: string | null;
  createdAt: string;
}> = [
  {
    id: 'off-init-1',
    text: '[Voice Room]support check — Official safety & control channel is active. Report abuse or Under 13 violations anytime.',
    roomId: null,
    createdAt: new Date().toISOString(),
  },
];

const officialTickets: Array<{
  id: string;
  userId: string;
  userName: string;
  text: string;
  reply?: string;
  repliedAt?: string;
  createdAt: string;
}> = [];

interface ServerTopupPack {
  packId: string;
  kind: 'coins' | 'vip' | 'tenth_special';
  label: string;
  priceInr: number;
  coinsAwarded: number;
  diamondsAwarded: number;
  vipTier?: 'silver' | 'gold' | 'diamond';
  vipDays?: number;
}

const SERVER_TOPUP_PACKS: Record<string, ServerTopupPack> = {
  'gold-700': { packId: 'gold-700', kind: 'coins', label: 'Starter Gold Pack (700 Gold)', priceInr: 99, coinsAwarded: 700, diamondsAwarded: 0 },
  'gold-2000': { packId: 'gold-2000', kind: 'coins', label: 'Popular Gold Pack (2,000 Gold)', priceInr: 299, coinsAwarded: 2000, diamondsAwarded: 50 },
  'gold-3600': { packId: 'gold-3600', kind: 'coins', label: 'Party Crate (3,600 Gold)', priceInr: 499, coinsAwarded: 3600, diamondsAwarded: 120 },
  'gold-7500': { packId: 'gold-7500', kind: 'coins', label: 'Royal Chest (7,500 Gold)', priceInr: 999, coinsAwarded: 7500, diamondsAwarded: 300 },
  'gold-16000': { packId: 'gold-16000', kind: 'coins', label: 'Grand Vault (16,000 Gold)', priceInr: 1999, coinsAwarded: 16000, diamondsAwarded: 750 },
  'gold-42000': { packId: 'gold-42000', kind: 'coins', label: 'Hokage Treasury (42,000 Gold)', priceInr: 4999, coinsAwarded: 42000, diamondsAwarded: 2500 },
  'vip-silver': { packId: 'vip-silver', kind: 'vip', label: 'VIP 1 (₹100 / 30 Days)', priceInr: 100, coinsAwarded: 0, diamondsAwarded: 0, vipTier: 'silver', vipDays: 30 },
  'vip-gold': { packId: 'vip-gold', kind: 'vip', label: 'VIP 2 (₹300 / 30 Days)', priceInr: 300, coinsAwarded: 0, diamondsAwarded: 0, vipTier: 'gold', vipDays: 30 },
  'vip-diamond': { packId: 'vip-diamond', kind: 'vip', label: 'VIP 3 (₹1,000 / 30 Days)', priceInr: 1000, coinsAwarded: 0, diamondsAwarded: 0, vipTier: 'diamond', vipDays: 30 },
  'monthly-10th-700': { packId: 'monthly-10th-700', kind: 'tenth_special', label: '10th Monthly Special (₹700)', priceInr: 700, coinsAwarded: 6000, diamondsAwarded: 500 },
};

const topupOrders: Array<{
  id: string;
  userId: string;
  userName: string;
  kind: 'coins' | 'vip' | 'tenth_special';
  packId: string;
  label: string;
  priceInr: number;
  coinsAwarded: number;
  diamondsAwarded: number;
  vipTier?: 'silver' | 'gold' | 'diamond';
  vipDays?: number;
  paymentMethod: 'UPI' | 'Google Pay' | 'PhonePe' | 'Paytm';
  utrRef: string;
  status: 'pending' | 'approved' | 'rejected';
  monthKey?: string;
  createdAt: string;
  resolvedAt?: string;
}> = [];

interface ServerGuardRecord {
  id: string;
  guardianUid: string;
  guardianName: string;
  guardianEmoji: string;
  guardianColor: string;
  guardianPhotoUrl?: string;
  targetUid: string;
  targetName: string;
  targetEmoji: string;
  targetColor: string;
  targetPhotoUrl?: string;
  points: number;
  costGold: number;
  isProtected: boolean;
  activatedAt: string;
  expiresAt: string;
  shiftCount: number;
}

const guardRecords: ServerGuardRecord[] = [];

const ALLOWED_RELATION_TAGS = new Set([
  'cp',
  'brother',
  'sister',
  'bro_sis',
  'dost',
  'bestie',
  'best_friend',
  'chai',
  'coffee',
]);

interface ServerRelationTagRecord {
  id: string;
  tagId: string;
  fromUid: string;
  fromName: string;
  fromEmoji: string;
  fromColor: string;
  fromPhotoUrl?: string;
  toUid: string;
  toName: string;
  toEmoji: string;
  toColor: string;
  toPhotoUrl?: string;
  cpTier?: string;
  points: number;
  createdAt: string;
}

const relationTagRecords: ServerRelationTagRecord[] = [];

interface ServerVisitorRecord {
  visitorUid: string;
  visitorName: string;
  visitorHandle: string;
  visitorEmoji: string;
  visitorColor: string;
  visitorPhotoUrl?: string;
  visitorLevel: number;
  visitCount: number;
  visitedAt: string;
}

const visitorRecordsByTarget = new Map<string, ServerVisitorRecord[]>();

interface ServerMomentComment {
  id: string;
  uid: string;
  name: string;
  emoji: string;
  color: string;
  photoUrl?: string;
  text: string;
  createdAt: string;
}

interface ServerMomentPost {
  id: string;
  authorUid: string;
  authorName: string;
  authorHandle: string;
  authorEmoji: string;
  authorColor: string;
  authorPhotoUrl?: string;
  authorVipTier?: string;
  kind: 'moment' | 'broadcast';
  text: string;
  mediaType: 'none' | 'image' | 'video';
  mediaUrl?: string;
  likes: Array<{ uid: string; name: string }>;
  comments: ServerMomentComment[];
  createdAt: string;
}

const momentPosts: ServerMomentPost[] = [];

const spyRooms = new Map<string, SpyRoomState>();
const spyQuestions: SpyQuestionState[] = [
  { id: 'sq-1', civilianWord: 'Apple', spyWord: 'Pear', authorName: 'ITACHI WORLD', createdAt: new Date().toISOString() },
  { id: 'sq-2', civilianWord: 'Coffee', spyWord: 'Tea', authorName: 'ITACHI WORLD', createdAt: new Date().toISOString() },
  { id: 'sq-3', civilianWord: 'Guitar', spyWord: 'Ukulele', authorName: 'ITACHI WORLD', createdAt: new Date().toISOString() },
  { id: 'sq-4', civilianWord: 'Pizza', spyWord: 'Burger', authorName: 'ITACHI WORLD', createdAt: new Date().toISOString() },
  { id: 'sq-5', civilianWord: 'Moon', spyWord: 'Sun', authorName: 'ITACHI WORLD', createdAt: new Date().toISOString() },
  { id: 'sq-6', civilianWord: 'Train', spyWord: 'Subway', authorName: 'ITACHI WORLD', createdAt: new Date().toISOString() },
  { id: 'sq-7', civilianWord: 'Cat', spyWord: 'Tiger', authorName: 'ITACHI WORLD', createdAt: new Date().toISOString() },
  { id: 'sq-8', civilianWord: 'Headphones', spyWord: 'Earbuds', authorName: 'ITACHI WORLD', createdAt: new Date().toISOString() },
];

function makeSpyRoomId(): string {
  const num = Math.floor(1000000 + Math.random() * 8999999);
  return `IF${num}`;
}

function serializeSpyRoom(room: SpyRoomState) {
  return {
    id: room.id,
    mode: room.mode,
    roomTier: room.roomTier,
    maxPlayers: room.maxPlayers,
    hasPassword: Boolean(room.password),
    isLocked: room.isLocked,
    ownerId: room.ownerId,
    ownerName: room.ownerName,
    status: room.status,
    round: room.round,
    countdownEndsAt: room.countdownEndsAt,
    seats: room.seats,
    createdAt: room.createdAt,
  };
}

function broadcastSpyRoom(roomId: string, payload: unknown, excludeUid?: string) {
  const data = JSON.stringify(payload);
  for (const client of clientsBySocket.values()) {
    if (client.currentSpyRoomId === roomId && client.uid !== excludeUid && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(data);
    }
  }
}

function removeClientFromSpyRoom(client: ClientInfo) {
  if (!client.currentSpyRoomId) return;
  const roomId = client.currentSpyRoomId;
  client.currentSpyRoomId = null;
  const room = spyRooms.get(roomId);
  if (!room) return;
  const wasSeated = room.seats.some((s) => s.userId === client.uid);
  room.seats = room.seats.filter((s) => s.userId !== client.uid);
  if (wasSeated) {
    const leavePill: SpyMsgState = {
      id: `spypill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      roomId,
      senderId: 'system',
      senderName: 'System',
      type: 'pill',
      text: `${client.displayName} left the room`,
      createdAt: new Date().toISOString(),
    };
    room.messages.push(leavePill);
    if (room.messages.length > 100) room.messages.shift();
    broadcastSpyRoom(roomId, { type: 'spy:message', message: leavePill });
    broadcastSpyRoom(roomId, { type: 'spy:state', room: serializeSpyRoom(room) });
  }
}

const initialRooms: Omit<RoomState, 'messages' | 'listenerIds' | 'seats' | 'mode' | 'roomTier'>[] = [
  {
    id: 'room-neon-karaoke',
    title: 'Midnight Karaoke Lounge',
    category: 'music',
    gameType: 'mimic-party',
    ownerId: 'system-host-1',
    ownerName: 'ITACHI Host',
    announcement: 'Grab a mic seat, sing a verse, or cheer with emojis.',
    maxSeats: 10,
    moderatorIds: [],
    mutedUserIds: [],
    isLocked: false,
    themeColor: 'from-rose-500 to-orange-400',
  },
  {
    id: 'room-spy-arena',
    title: "Who's the Spy Arena",
    category: 'game',
    gameType: 'whos-the-spy',
    ownerId: 'system-host-2',
    ownerName: 'ITACHI Host',
    announcement: 'Spot the hidden word and keep your poker face steady.',
    maxSeats: 10,
    moderatorIds: [],
    mutedUserIds: [],
    isLocked: false,
    themeColor: 'from-sky-500 to-cyan-400',
  },
  {
    id: 'room-word-clash',
    title: 'Word Battle Studio',
    category: 'game',
    gameType: 'word-battle',
    ownerId: 'system-host-3',
    ownerName: 'ITACHI Host',
    announcement: 'Fast chains, clean vocabulary, friendly rematches.',
    maxSeats: 10,
    moderatorIds: [],
    mutedUserIds: [],
    isLocked: false,
    themeColor: 'from-amber-500 to-yellow-400',
  },
  {
    id: 'room-chill-tea',
    title: 'Chill Vibes & Friends',
    category: 'chill',
    gameType: 'free-chat',
    ownerId: 'system-host-4',
    ownerName: 'ITACHI Host',
    announcement: 'Say hi, meet new friends, and respect age-safe chat.',
    maxSeats: 10,
    moderatorIds: [],
    mutedUserIds: [],
    isLocked: false,
    themeColor: 'from-emerald-500 to-teal-400',
  },
  {
    id: 'room-paint-studio',
    title: 'Paint to Hide Club',
    category: 'party',
    gameType: 'paint-to-hide',
    ownerId: 'system-host-5',
    ownerName: 'ITACHI Host',
    announcement: 'Share your best doodles and guess the hidden theme.',
    maxSeats: 10,
    moderatorIds: [],
    mutedUserIds: [],
    isLocked: false,
    themeColor: 'from-indigo-500 to-sky-400',
  },
  {
    id: 'room-bingo-hall',
    title: 'Friday Bingo Hall',
    category: 'party',
    gameType: 'bingo',
    ownerId: 'system-host-6',
    ownerName: 'ITACHI Host',
    announcement: 'Lucky numbers, quick lines, and party gifts.',
    maxSeats: 10,
    moderatorIds: [],
    mutedUserIds: [],
    isLocked: false,
    themeColor: 'from-violet-500 to-indigo-400',
  },
];

for (const seed of initialRooms) {
  rooms.set(seed.id, {
    ...seed,
    mode: seed.category === 'game' ? 'games' : 'normal',
    roomTier: 'normal',
    seats: [],
    listenerIds: new Set<string>(),
    followerIds: [],
    memberIds: [seed.ownerId],
    expToday: 0,
    region: 'India',
    messages: [
      {
        id: `sys-${seed.id}-welcome`,
        roomId: seed.id,
        senderId: 'system',
        senderName: 'ITACHI WORLD',
        type: 'system',
        text: seed.announcement,
        createdAt: new Date().toISOString(),
      },
    ],
  });
}

const PERMANENT_ROOMS_FILE = path.join(process.cwd(), 'data', 'permanent_rooms.json');

function savePermanentRooms() {
  try {
    const dir = path.dirname(PERMANENT_ROOMS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const list = Array.from(rooms.values())
      .filter((r) => r.roomTier === 'advanced')
      .map((r) => ({
        id: r.id,
        title: r.title,
        category: r.category,
        mode: r.mode,
        roomTier: r.roomTier,
        password: r.password,
        gameType: r.gameType,
        ownerId: r.ownerId,
        ownerName: r.ownerName,
        announcement: r.announcement,
        maxSeats: r.maxSeats,
        moderatorIds: r.moderatorIds,
        mutedUserIds: r.mutedUserIds,
        lockedSeatIndices: r.lockedSeatIndices || [],
        mutedSeatIndices: r.mutedSeatIndices || [],
        isLocked: r.isLocked,
        coverUrl: r.coverUrl,
        themeColor: r.themeColor,
        videoUrl: r.videoUrl,
        videoTitle: r.videoTitle,
        followerIds: r.followerIds || [],
        memberIds: r.memberIds || [r.ownerId],
        expToday: r.expToday || 0,
        region: r.region || 'India',
        backgroundTheme: r.backgroundTheme || 'dynamic',
        highQuality: r.highQuality !== false,
        banText: Boolean(r.banText),
        banPhoto: Boolean(r.banPhoto),
        banRedPacket: Boolean(r.banRedPacket),
        manageEvent: Boolean(r.manageEvent),
        membershipFee: r.membershipFee || 0,
        partnerSeatEnabled: r.partnerSeatEnabled !== false,
        operationLog: (r.operationLog || []).slice(0, 30),
        contributions: r.contributions || {},
      }));
    fs.writeFileSync(PERMANENT_ROOMS_FILE, JSON.stringify(list, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not persist permanent rooms:', err);
  }
}

function loadPermanentRooms() {
  try {
    if (!fs.existsSync(PERMANENT_ROOMS_FILE)) return;
    const raw = fs.readFileSync(PERMANENT_ROOMS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    for (const item of parsed) {
      if (!item || typeof item.id !== 'string' || typeof item.ownerId !== 'string') continue;
      rooms.set(item.id, {
        id: item.id,
        title: String(item.title || 'Advance Room').slice(0, 60),
        category: ['party', 'music', 'game', 'chill'].includes(item.category) ? item.category : 'party',
        mode: ['normal', 'auction', 'video', 'games'].includes(item.mode) ? item.mode : 'normal',
        roomTier: 'advanced',
        password: item.password ? String(item.password) : undefined,
        gameType: String(item.gameType || 'free-chat'),
        ownerId: String(item.ownerId),
        ownerName: String(item.ownerName || 'Owner'),
        announcement: String(item.announcement || 'Permanent Advance Room'),
        maxSeats: Math.max(2, Math.min(10, Number(item.maxSeats) || 10)),
        moderatorIds: Array.isArray(item.moderatorIds) ? item.moderatorIds : [],
        mutedUserIds: Array.isArray(item.mutedUserIds) ? item.mutedUserIds : [],
        lockedSeatIndices: Array.isArray(item.lockedSeatIndices)
          ? item.lockedSeatIndices.map((n: unknown) => Number(n)).filter((n: number) => Number.isInteger(n) && n >= 1 && n < 10)
          : [],
        mutedSeatIndices: Array.isArray(item.mutedSeatIndices)
          ? item.mutedSeatIndices.map((n: unknown) => Number(n)).filter((n: number) => Number.isInteger(n) && n >= 1 && n < 10)
          : [],
        isLocked: Boolean(item.isLocked),
        coverUrl: typeof item.coverUrl === 'string' && item.coverUrl ? item.coverUrl : undefined,
        seats: [],
        listenerIds: new Set<string>(),
        themeColor: String(item.themeColor || 'from-amber-500 via-orange-500 to-rose-500'),
        videoUrl: item.videoUrl ? String(item.videoUrl) : undefined,
        videoTitle: item.videoTitle ? String(item.videoTitle) : undefined,
        followerIds: Array.isArray(item.followerIds) ? item.followerIds : [],
        memberIds: Array.isArray(item.memberIds) ? item.memberIds : [String(item.ownerId)],
        expToday: Number(item.expToday) || 0,
        region: String(item.region || 'India'),
        backgroundTheme: ['dynamic', 'midnight', 'ocean', 'royal', 'sunset'].includes(item.backgroundTheme)
          ? item.backgroundTheme
          : 'dynamic',
        highQuality: item.highQuality !== false,
        banText: Boolean(item.banText),
        banPhoto: Boolean(item.banPhoto),
        banRedPacket: Boolean(item.banRedPacket),
        manageEvent: Boolean(item.manageEvent),
        membershipFee: Number(item.membershipFee) || 0,
        partnerSeatEnabled: item.partnerSeatEnabled !== false,
        operationLog: Array.isArray(item.operationLog) ? item.operationLog : [],
        contributions: item.contributions && typeof item.contributions === 'object' ? item.contributions : {},
        messages: [
          {
            id: `sys-${item.id}-welcome`,
            roomId: item.id,
            senderId: 'system',
            senderName: 'ITACHI WORLD',
            type: 'system',
            text: `Permanent Advance Room owned by ${String(item.ownerName || 'Owner')}.`,
            createdAt: new Date().toISOString(),
          },
        ],
      });
    }
  } catch (err) {
    console.warn('Could not load permanent rooms:', err);
  }
}

loadPermanentRooms();

function isValidRoomCoverDataUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (
    trimmed.length <= 460_000 &&
    /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(trimmed)
  ) {
    return trimmed;
  }
  return undefined;
}

function isRoomOwnerOrAdminOnline(room: RoomState): boolean {
  for (const c of clientsBySocket.values()) {
    if (
      c.currentRoomId === room.id &&
      (c.uid === room.ownerId || room.moderatorIds.includes(c.uid))
    ) {
      return true;
    }
  }
  return false;
}

function broadcastRoomsAffectedByUser(uid: string) {
  for (const room of rooms.values()) {
    if (room.ownerId === uid || room.moderatorIds.includes(uid)) {
      broadcastRoom(room.id, { type: 'room:state', room: serializeRoom(room) });
    }
  }
  broadcastAll({ type: 'rooms:list', rooms: Array.from(rooms.values()).map(serializeRoom) });
}

function serializeRoom(room: RoomState) {
  return {
    id: room.id,
    title: room.title,
    category: room.category,
    mode: room.mode || 'normal',
    roomTier: room.roomTier || 'normal',
    hasPassword: Boolean(room.password),
    gameType: room.gameType,
    ownerId: room.ownerId,
    ownerName: room.ownerName,
    announcement: room.announcement,
    maxSeats: room.maxSeats,
    moderatorIds: room.moderatorIds,
    mutedUserIds: room.mutedUserIds,
    lockedSeatIndices: room.lockedSeatIndices || [],
    mutedSeatIndices: room.mutedSeatIndices || [],
    isLocked: room.isLocked,
    isOwnerOrAdminOnline: isRoomOwnerOrAdminOnline(room),
    coverUrl: room.coverUrl || undefined,
    seats: room.seats,
    listenerCount: Math.max(room.listenerIds.size, room.seats.length),
    themeColor: room.themeColor,
    videoUrl: room.videoUrl,
    videoTitle: room.videoTitle,
    auctionSubMode: room.auctionSubMode || 'bidding',
    auctionPrice: room.auctionPrice || 0,
    auctionRelationship: room.auctionRelationship || '',
    auctionTopBidder: room.auctionTopBidder || '',
    music: room.music
      ? {
          current: room.music.current,
          isPlaying: room.music.isPlaying,
          startedAt: room.music.startedAt,
          queue: room.music.queue,
          volume: room.music.volume,
        }
      : {
          current: null,
          isPlaying: false,
          startedAt: 0,
          queue: [],
          volume: 0.8,
        },
    followerIds: room.followerIds || [],
    memberIds: room.memberIds || [room.ownerId],
    expToday: room.expToday || 0,
    region: room.region || 'India',
    backgroundTheme: room.backgroundTheme || 'dynamic',
    highQuality: room.highQuality !== false,
    banText: Boolean(room.banText),
    banPhoto: Boolean(room.banPhoto),
    banRedPacket: Boolean(room.banRedPacket),
    manageEvent: Boolean(room.manageEvent),
    membershipFee: room.membershipFee || 0,
    partnerSeatEnabled: room.partnerSeatEnabled !== false,
    operationLog: (room.operationLog || []).slice(0, 20),
    contributions: room.contributions || {},
    redPacket: room.redPacket && room.redPacket.expiresAt > Date.now() ? room.redPacket : null,
    pk: room.pk && room.pk.active && room.pk.endsAt > Date.now() ? room.pk : null,
  };
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastAll(payload: unknown) {
  const data = JSON.stringify(payload);
  for (const client of clientsBySocket.values()) {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(data);
    }
  }
}

function broadcastRoom(roomId: string, payload: unknown, excludeUid?: string) {
  const data = JSON.stringify(payload);
  for (const client of clientsBySocket.values()) {
    if (client.currentRoomId === roomId && client.uid !== excludeUid && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(data);
    }
  }
}

function getPresenceList() {
  const map = new Map<string, Record<string, unknown>>();
  for (const c of clientsBySocket.values()) {
    map.set(c.uid, {
      uid: c.uid,
      displayName: c.displayName,
      handle: c.handle,
      avatarEmoji: c.avatarEmoji,
      avatarColor: c.avatarColor,
      avatarPhotoUrl: c.avatarPhotoUrl,
      avatarFrame: c.avatarFrame,
      vipTier: c.vipTier,
      level: c.level,
      country: c.country,
      bio: c.bio,
      rankingScore: c.rankingScore,
      wins: c.wins,
      currentRoomId: c.currentRoomId,
      online: true,
    });
  }
  return Array.from(map.values());
}

function removeClientFromRoom(client: ClientInfo) {
  if (!client.currentRoomId) return;
  const room = rooms.get(client.currentRoomId);
  const oldRoomId = client.currentRoomId;
  client.currentRoomId = null;
  if (!room) return;

  room.listenerIds.delete(client.uid);
  const prevSeatsLen = room.seats.length;
  room.seats = room.seats.filter((s) => s.userId !== client.uid);
  if (prevSeatsLen !== room.seats.length || true) {
    broadcastRoom(oldRoomId, { type: 'room:state', room: serializeRoom(room) });
    broadcastRoom(oldRoomId, {
      type: 'room:peer-left',
      roomId: oldRoomId,
      uid: client.uid,
    });
    broadcastAll({ type: 'rooms:list', rooms: Array.from(rooms.values()).map(serializeRoom) });
  }
}

function roleInRoom(room: RoomState, uid: string): UserRole {
  if (room.ownerId === uid) return 'owner';
  if (room.moderatorIds.includes(uid)) return 'moderator';
  return 'member';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, connected: clientsBySocket.size, rooms: rooms.size });
  });

  // =========================================================================
  // Persistent APK-Safe Account Auth (Phone/ID + Password) & Real WhatsApp OTP
  // =========================================================================
  const ACCOUNTS_FILE = path.join(process.cwd(), 'data', 'local_accounts.json');
  const SESSIONS_FILE = path.join(process.cwd(), 'data', 'local_sessions.json');
  const SESSION_COOKIE_NAME = 'itachi_session';
  const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

  interface LocalAccountProfile {
    uid: string;
    displayName: string;
    handle: string;
    avatarColor: string;
    avatarEmoji: string;
    avatarPhotoUrl?: string;
    avatarFrame: 'none' | 'sky' | 'coral' | 'gold' | 'royal';
    bio: string;
    country: string;
    level: number;
    xp: number;
    coins: number;
    diamonds: number;
    rankingScore: number;
    wins: number;
    vipTier: 'none' | 'silver' | 'gold' | 'diamond';
    streakDays: number;
    lastDailyClaim: string;
    role: 'member';
  }

  interface LocalAccountPrivateSettings {
    uid: string;
    email?: string;
    phone?: string;
    ageGroup: 'teen_13_17' | 'adult_18_plus';
    privacyChatFrom: 'everyone' | 'friends' | 'nobody';
    safeChatFilter: boolean;
    showOnlineStatus: boolean;
    allowVoiceInvites: boolean;
  }

  interface LocalAccountRecord {
    idKey: string;
    uid: string;
    authType: 'phone' | 'id' | 'whatsapp';
    phone?: string;
    passwordSalt?: string;
    passwordHash?: string;
    profile: LocalAccountProfile;
    settings: LocalAccountPrivateSettings;
    createdAt: string;
    updatedAt: string;
  }

  interface LocalSessionRecord {
    tokenHash: string;
    uid: string;
    expiresAt: number;
  }

  const localAccountsByKey = new Map<string, LocalAccountRecord>();
  const localAccountsByUid = new Map<string, LocalAccountRecord>();
  const localSessionsByHash = new Map<string, LocalSessionRecord>();

  const sha256Hex = (val: string) => crypto.createHash('sha256').update(val).digest('hex');

  const hashPassword = (password: string, salt?: string) => {
    const usedSalt = salt || crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
    return { salt: usedSalt, hash: derived };
  };

  const verifyPassword = (password: string, salt: string, storedHash: string) => {
    try {
      const derived = crypto.scryptSync(password, salt, 64);
      const expected = Buffer.from(storedHash, 'hex');
      if (derived.length !== expected.length) return false;
      return crypto.timingSafeEqual(derived, expected);
    } catch {
      return false;
    }
  };

  const loadLocalAccounts = () => {
    try {
      if (fs.existsSync(ACCOUNTS_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf-8'));
        if (Array.isArray(parsed)) {
          for (const rec of parsed) {
            if (!rec || typeof rec.idKey !== 'string' || typeof rec.uid !== 'string' || !rec.profile) continue;
            // Enforce member role on all custom server accounts
            rec.profile.role = 'member';
            localAccountsByKey.set(rec.idKey, rec);
            localAccountsByUid.set(rec.uid, rec);
          }
        }
      }
    } catch (err) {
      console.warn('Could not load local accounts:', err);
    }
    try {
      if (fs.existsSync(SESSIONS_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf-8'));
        const now = Date.now();
        if (Array.isArray(parsed)) {
          for (const s of parsed) {
            if (s && typeof s.tokenHash === 'string' && typeof s.uid === 'string' && Number(s.expiresAt) > now) {
              localSessionsByHash.set(s.tokenHash, s);
            }
          }
        }
      }
    } catch (err) {
      console.warn('Could not load local sessions:', err);
    }
  };

  const saveLocalAccounts = () => {
    try {
      const dir = path.dirname(ACCOUNTS_FILE);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(Array.from(localAccountsByKey.values()), null, 2), 'utf-8');
    } catch (err) {
      console.warn('Could not persist local accounts:', err);
    }
  };

  const saveLocalSessions = () => {
    try {
      const dir = path.dirname(SESSIONS_FILE);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const now = Date.now();
      const active = Array.from(localSessionsByHash.values()).filter((s) => s.expiresAt > now);
      fs.writeFileSync(SESSIONS_FILE, JSON.stringify(active, null, 2), 'utf-8');
    } catch (err) {
      console.warn('Could not persist local sessions:', err);
    }
  };

  loadLocalAccounts();

  const parseCookies = (cookieHeader?: string) => {
    const out: Record<string, string> = {};
    if (!cookieHeader) return out;
    for (const part of cookieHeader.split(';')) {
      const idx = part.indexOf('=');
      if (idx <= 0) continue;
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
    return out;
  };

  const isSecureReq = (req: express.Request) => {
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || '').split(',')[0].trim().toLowerCase();
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim().toLowerCase();
    if (proto === 'https') return true;
    return !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  };

  const setSessionCookie = (req: express.Request, res: express.Response, rawToken: string) => {
    const parts = [
      `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
      'Path=/',
      `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
      'HttpOnly',
    ];
    if (isSecureReq(req)) {
      parts.push('Secure', 'SameSite=None', 'Partitioned');
    } else {
      parts.push('SameSite=Lax');
    }
    res.setHeader('Set-Cookie', parts.join('; '));
  };

  const clearSessionCookie = (req: express.Request, res: express.Response) => {
    const parts = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'Max-Age=0', 'HttpOnly'];
    if (isSecureReq(req)) {
      parts.push('Secure', 'SameSite=None', 'Partitioned');
    } else {
      parts.push('SameSite=Lax');
    }
    res.setHeader('Set-Cookie', parts.join('; '));
  };

  const issueSession = (req: express.Request, res: express.Response, uid: string) => {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = sha256Hex(rawToken);
    localSessionsByHash.set(tokenHash, {
      tokenHash,
      uid,
      expiresAt: Date.now() + SESSION_TTL_MS,
    });
    saveLocalSessions();
    setSessionCookie(req, res, rawToken);
    return rawToken;
  };

  const getAuthenticatedToken = (req: express.Request): string | null => {
    const authHeader = String(req.headers.authorization || '');
    if (authHeader.startsWith('Bearer ')) {
      const tok = authHeader.slice(7).trim();
      if (tok.length >= 32 && tok.length <= 200) return tok;
    }
    const cookies = parseCookies(req.headers.cookie);
    const cookieTok = cookies[SESSION_COOKIE_NAME];
    if (cookieTok && cookieTok.length >= 32 && cookieTok.length <= 200) return cookieTok;
    return null;
  };

  const getAuthenticatedAccount = (req: express.Request): LocalAccountRecord | null => {
    const rawToken = getAuthenticatedToken(req);
    if (!rawToken) return null;
    const tokenHash = sha256Hex(rawToken);
    const sess = localSessionsByHash.get(tokenHash);
    if (!sess || sess.expiresAt <= Date.now()) {
      if (sess) {
        localSessionsByHash.delete(tokenHash);
        saveLocalSessions();
      }
      return null;
    }
    return localAccountsByUid.get(sess.uid) || null;
  };

  const checkCsrfForMutation = (req: express.Request): boolean => {
    const authHeader = String(req.headers.authorization || '');
    if (authHeader.startsWith('Bearer ')) return true;
    if (String(req.headers['x-requested-with'] || '') === 'ITACHI') return true;
    const origin = String(req.headers.origin || '').trim();
    if (!origin) return false;
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const expectedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
        .split(',')[0]
        .trim()
        .toLowerCase();
      return Boolean(expectedHost) && originHost === expectedHost;
    } catch {
      return false;
    }
  };

  const normalizeIdentifier = (
    raw: string,
    defaultCountryCode = '+91'
  ): { ok: true; idKey: string; authType: 'phone' | 'id'; phone?: string; handleBase: string } | { ok: false; error: string } => {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return { ok: false, error: 'Phone number ya Player ID dalein.' };
    // Check if phone-like (starts with + or mostly digits)
    const strippedDigits = trimmed.replace(/\D/g, '');
    const looksLikePhone = /^(\+?[\d\s\-()]{7,18})$/.test(trimmed) && strippedDigits.length >= 7 && strippedDigits.length <= 15;
    if (looksLikePhone) {
      let e164 = trimmed.startsWith('+') ? `+${strippedDigits}` : '';
      if (!e164) {
        const ccDigits = String(defaultCountryCode || '+91').replace(/\D/g, '') || '91';
        if (strippedDigits.length === 10) {
          e164 = `+${ccDigits}${strippedDigits}`;
        } else {
          e164 = `+${strippedDigits}`;
        }
      }
      return {
        ok: true,
        idKey: `phone:${e164}`,
        authType: 'phone',
        phone: e164,
        handleBase: `u_${strippedDigits.slice(-6)}`,
      };
    }
    const cleanId = trimmed.toLowerCase().replace(/[^a-z0-9._-]/g, '');
    if (cleanId.length < 3 || cleanId.length > 32) {
      return { ok: false, error: 'Valid phone number ya 3–32 characters ka Player ID dalein.' };
    }
    return {
      ok: true,
      idKey: `id:${cleanId}`,
      authType: 'id',
      handleBase: cleanId.replace(/[^a-z0-9_]/g, '').slice(0, 24) || 'player',
    };
  };

  const createDefaultAccount = (
    idKey: string,
    authType: 'phone' | 'id' | 'whatsapp',
    handleBase: string,
    displayName: string,
    phone?: string,
    password?: string
  ): LocalAccountRecord => {
    const nowIso = new Date().toISOString();
    const uid = `acc_${crypto.randomBytes(8).toString('hex')}`;
    const safeName = (displayName || (phone ? `Player ${phone.slice(-4)}` : 'Player')).trim().slice(0, 40) || 'Player';
    const handle = `${handleBase.slice(0, 20)}_${uid.slice(-4)}`.toLowerCase();
    const passData = password ? hashPassword(password) : null;
    const record: LocalAccountRecord = {
      idKey,
      uid,
      authType,
      phone,
      passwordSalt: passData?.salt,
      passwordHash: passData?.hash,
      profile: {
        uid,
        displayName: safeName,
        handle,
        avatarColor: '#0ea5e9',
        avatarEmoji: '🦊',
        avatarFrame: 'sky',
        bio: 'Playing party games in ITACHI WORLD.',
        country: 'India',
        level: 1,
        xp: 0,
        coins: 0,
        diamonds: 0,
        rankingScore: 0,
        wins: 0,
        vipTier: 'none',
        streakDays: 1,
        lastDailyClaim: '',
        role: 'member',
      },
      settings: {
        uid,
        email: '',
        phone: phone || '',
        ageGroup: 'adult_18_plus',
        privacyChatFrom: 'everyone',
        safeChatFilter: true,
        showOnlineStatus: true,
        allowVoiceInvites: true,
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    localAccountsByKey.set(idKey, record);
    localAccountsByUid.set(uid, record);
    saveLocalAccounts();
    return record;
  };

  const whatsappOtpStore = new Map<
    string,
    { otpHash: string; salt: string; expiresAt: number; attempts: number; lastSentAt: number; displayName?: string }
  >();
  const WHATSAPP_OTP_TTL_MS = 5 * 60 * 1000;
  const WHATSAPP_RESEND_COOLDOWN_MS = 45 * 1000;

  const isWhatsAppConfigured = () =>
    Boolean(process.env.WHATSAPP_TOKEN?.trim() && process.env.WHATSAPP_PHONE_NUMBER_ID?.trim());

  const setNoStoreAuth = (res: express.Response) => {
    res.setHeader('Cache-Control', 'no-store');
  };

  app.get('/api/auth/status', (_req, res) => {
    setNoStoreAuth(res);
    res.json({
      ok: true,
      instantAccountEnabled: true,
      whatsappConfigured: isWhatsAppConfigured(),
    });
  });

  app.get('/api/auth/me', (req, res) => {
    setNoStoreAuth(res);
    const acc = getAuthenticatedAccount(req);
    if (!acc) {
      res.status(401).json({ ok: false, error: 'Not signed in' });
      return;
    }
    res.json({ ok: true, profile: acc.profile, settings: acc.settings });
  });

  app.post('/api/auth/register', (req, res) => {
    setNoStoreAuth(res);
    if (!checkCsrfForMutation(req)) {
      res.status(403).json({ ok: false, error: 'Invalid request origin' });
      return;
    }
    const { phoneOrId, countryCode, displayName, password } = req.body || {};
    const norm = normalizeIdentifier(String(phoneOrId || ''), String(countryCode || '+91'));
    if (!norm.ok) {
      res.status(400).json({ ok: false, error: norm.error });
      return;
    }
    const cleanName = String(displayName || '').trim().slice(0, 40);
    if (cleanName.length < 2) {
      res.status(400).json({ ok: false, error: 'Player Name kam se kam 2 letters ka dalein.' });
      return;
    }
    const cleanPass = String(password || '');
    if (cleanPass.length < 4 || cleanPass.length > 64) {
      res.status(400).json({ ok: false, error: 'Password / PIN kam se kam 4 characters ka dalein.' });
      return;
    }
    if (localAccountsByKey.has(norm.idKey)) {
      res.status(409).json({ ok: false, error: 'Is number/ID par account pehle se bana hai. Login tab chuno.' });
      return;
    }
    const rec = createDefaultAccount(norm.idKey, norm.authType, norm.handleBase, cleanName, norm.phone, cleanPass);
    const token = issueSession(req, res, rec.uid);
    res.status(201).json({ ok: true, token, profile: rec.profile, settings: rec.settings });
  });

  app.post('/api/auth/login', (req, res) => {
    setNoStoreAuth(res);
    if (!checkCsrfForMutation(req)) {
      res.status(403).json({ ok: false, error: 'Invalid request origin' });
      return;
    }
    const { phoneOrId, countryCode, password } = req.body || {};
    const norm = normalizeIdentifier(String(phoneOrId || ''), String(countryCode || '+91'));
    if (!norm.ok) {
      res.status(400).json({ ok: false, error: norm.error });
      return;
    }
    const cleanPass = String(password || '');
    const rec = localAccountsByKey.get(norm.idKey);
    if (!rec || !rec.passwordSalt || !rec.passwordHash || !verifyPassword(cleanPass, rec.passwordSalt, rec.passwordHash)) {
      res.status(401).json({ ok: false, error: 'Number/ID ya password galat hai. Naye ho to Create ID chuno.' });
      return;
    }
    const token = issueSession(req, res, rec.uid);
    res.json({ ok: true, token, profile: rec.profile, settings: rec.settings });
  });

  app.post('/api/auth/profile', (req, res) => {
    setNoStoreAuth(res);
    if (!checkCsrfForMutation(req)) {
      res.status(403).json({ ok: false, error: 'Invalid request origin' });
      return;
    }
    const acc = getAuthenticatedAccount(req);
    if (!acc) {
      res.status(401).json({ ok: false, error: 'Unauthorized' });
      return;
    }
    const patch = req.body?.patch && typeof req.body.patch === 'object' ? req.body.patch : {};
    const p = acc.profile;
    if (typeof patch.displayName === 'string' && patch.displayName.trim().length >= 1) {
      p.displayName = patch.displayName.trim().slice(0, 40);
    }
    if (typeof patch.avatarColor === 'string') p.avatarColor = patch.avatarColor.slice(0, 32);
    if (typeof patch.avatarEmoji === 'string') p.avatarEmoji = patch.avatarEmoji.slice(0, 16);
    if (typeof patch.avatarPhotoUrl === 'string') {
      const url = patch.avatarPhotoUrl.trim();
      if (!url || /^https?:\/\//i.test(url)) {
        p.avatarPhotoUrl = url.slice(0, 500);
      }
    }
    if (['none', 'sky', 'coral', 'gold', 'royal'].includes(patch.avatarFrame)) {
      p.avatarFrame = patch.avatarFrame;
    }
    if (typeof patch.bio === 'string') p.bio = patch.bio.slice(0, 160);
    if (typeof patch.country === 'string') p.country = patch.country.slice(0, 40);
    if (typeof patch.level === 'number' && Number.isFinite(patch.level)) p.level = Math.max(1, Math.min(200, Math.floor(patch.level)));
    if (typeof patch.xp === 'number' && Number.isFinite(patch.xp)) p.xp = Math.max(0, Math.min(10000000, Math.floor(patch.xp)));
    if (typeof patch.coins === 'number' && Number.isFinite(patch.coins)) p.coins = Math.max(0, Math.min(100000000, Math.floor(patch.coins)));
    if (typeof patch.diamonds === 'number' && Number.isFinite(patch.diamonds)) p.diamonds = Math.max(0, Math.min(10000000, Math.floor(patch.diamonds)));
    if (typeof patch.rankingScore === 'number' && Number.isFinite(patch.rankingScore)) p.rankingScore = Math.max(0, Math.min(10000000, Math.floor(patch.rankingScore)));
    if (typeof patch.wins === 'number' && Number.isFinite(patch.wins)) p.wins = Math.max(0, Math.min(1000000, Math.floor(patch.wins)));
    if (['none', 'silver', 'gold', 'diamond'].includes(patch.vipTier)) p.vipTier = patch.vipTier;
    if (typeof patch.streakDays === 'number' && Number.isFinite(patch.streakDays)) p.streakDays = Math.max(0, Math.min(3650, Math.floor(patch.streakDays)));
    if (typeof patch.lastDailyClaim === 'string') p.lastDailyClaim = patch.lastDailyClaim.slice(0, 20);
    // Keep role strictly member
    p.role = 'member';

    if (req.body?.settings && typeof req.body.settings === 'object') {
      const s = req.body.settings;
      if (['teen_13_17', 'adult_18_plus'].includes(s.ageGroup)) acc.settings.ageGroup = s.ageGroup;
      if (['everyone', 'friends', 'nobody'].includes(s.privacyChatFrom)) acc.settings.privacyChatFrom = s.privacyChatFrom;
      if (typeof s.safeChatFilter === 'boolean') acc.settings.safeChatFilter = s.safeChatFilter;
      if (typeof s.showOnlineStatus === 'boolean') acc.settings.showOnlineStatus = s.showOnlineStatus;
      if (typeof s.allowVoiceInvites === 'boolean') acc.settings.allowVoiceInvites = s.allowVoiceInvites;
    }

    acc.updatedAt = new Date().toISOString();
    saveLocalAccounts();
    res.json({ ok: true, profile: acc.profile, settings: acc.settings });
  });

  app.post('/api/auth/logout', (req, res) => {
    setNoStoreAuth(res);
    const rawToken = getAuthenticatedToken(req);
    if (rawToken) {
      localSessionsByHash.delete(sha256Hex(rawToken));
      saveLocalSessions();
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post('/api/auth/whatsapp/send-otp', async (req, res) => {
    setNoStoreAuth(res);
    if (!checkCsrfForMutation(req)) {
      res.status(403).json({ ok: false, error: 'Invalid request origin' });
      return;
    }
    const token = process.env.WHATSAPP_TOKEN?.trim();
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
    const templateName = process.env.WHATSAPP_OTP_TEMPLATE?.trim() || 'itachi_world_otp';
    if (!token || !phoneNumberId) {
      res.status(503).json({
        ok: false,
        configured: false,
        error:
          'Real WhatsApp OTP bhejne ke liye server Secrets me WHATSAPP_TOKEN aur WHATSAPP_PHONE_NUMBER_ID set karna zaroori hai. Abhi turant ID banane ke liye "Create ID" tab use karein!',
      });
      return;
    }

    const { phone, countryCode, displayName } = req.body || {};
    const norm = normalizeIdentifier(String(phone || ''), String(countryCode || '+91'));
    if (!norm.ok || norm.authType !== 'phone' || !norm.phone) {
      res.status(400).json({ ok: false, error: 'Valid WhatsApp mobile number dalein.' });
      return;
    }

    const now = Date.now();
    const prev = whatsappOtpStore.get(norm.phone);
    if (prev && now - prev.lastSentAt < WHATSAPP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((WHATSAPP_RESEND_COOLDOWN_MS - (now - prev.lastSentAt)) / 1000);
      res.status(429).json({ ok: false, error: `${waitSec} second baad dubara OTP bhejein.` });
      return;
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const salt = crypto.randomBytes(12).toString('hex');
    const waDigits = norm.phone.replace(/\D/g, '');

    try {
      const graphRes = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: waDigits,
          type: 'template',
          template: {
            name: templateName,
            language: { code: 'en' },
            components: [
              {
                type: 'body',
                parameters: [{ type: 'text', text: otp }],
              },
              {
                type: 'button',
                sub_type: 'url',
                index: '0',
                parameters: [{ type: 'text', text: otp }],
              },
            ],
          },
        }),
      });
      if (!graphRes.ok) {
        const errBody = await graphRes.text().catch(() => '');
        console.warn('WhatsApp Cloud API error:', graphRes.status, errBody.slice(0, 300));
        res.status(502).json({
          ok: false,
          error: 'WhatsApp API ne OTP reject kar diya. WHATSAPP_TOKEN, PHONE_NUMBER_ID aur template check karein.',
        });
        return;
      }
      whatsappOtpStore.set(norm.phone, {
        otpHash: sha256Hex(`${salt}:${otp}`),
        salt,
        expiresAt: now + WHATSAPP_OTP_TTL_MS,
        attempts: 0,
        lastSentAt: now,
        displayName: String(displayName || '').trim().slice(0, 40) || undefined,
      });
      res.json({ ok: true, phone: norm.phone, expiresInSeconds: 300 });
    } catch (err) {
      console.warn('WhatsApp OTP request failed:', err);
      res.status(502).json({ ok: false, error: 'WhatsApp server se connect nahi ho paya. Dobara try karein.' });
    }
  });

  app.post('/api/auth/whatsapp/verify-otp', (req, res) => {
    setNoStoreAuth(res);
    if (!checkCsrfForMutation(req)) {
      res.status(403).json({ ok: false, error: 'Invalid request origin' });
      return;
    }
    const { phone, countryCode, otp, displayName } = req.body || {};
    const norm = normalizeIdentifier(String(phone || ''), String(countryCode || '+91'));
    if (!norm.ok || norm.authType !== 'phone' || !norm.phone) {
      res.status(400).json({ ok: false, error: 'Valid mobile number dalein.' });
      return;
    }
    const entry = whatsappOtpStore.get(norm.phone);
    if (!entry || entry.expiresAt <= Date.now()) {
      whatsappOtpStore.delete(norm.phone);
      res.status(400).json({ ok: false, error: 'OTP expire ho gaya. Dubara OTP bhejein.' });
      return;
    }
    if (entry.attempts >= 5) {
      whatsappOtpStore.delete(norm.phone);
      res.status(429).json({ ok: false, error: 'Bahut zyada galat OTP attempts. Dubara OTP bhejein.' });
      return;
    }
    const cleanOtp = String(otp || '').replace(/\D/g, '');
    const candidateHash = Buffer.from(sha256Hex(`${entry.salt}:${cleanOtp}`), 'hex');
    const expectedHash = Buffer.from(entry.otpHash, 'hex');
    if (candidateHash.length !== expectedHash.length || !crypto.timingSafeEqual(candidateHash, expectedHash)) {
      entry.attempts += 1;
      res.status(401).json({ ok: false, error: 'OTP galat hai. WhatsApp message wala 6-digit OTP dalein.' });
      return;
    }
    whatsappOtpStore.delete(norm.phone);

    let rec = localAccountsByKey.get(norm.idKey);
    if (!rec) {
      const chosenName = String(displayName || entry.displayName || '').trim();
      rec = createDefaultAccount(norm.idKey, 'whatsapp', norm.handleBase, chosenName, norm.phone);
    }
    const sessionToken = issueSession(req, res, rec.uid);
    res.json({ ok: true, token: sessionToken, profile: rec.profile, settings: rec.settings });
  });

  const SHARED_APP_URL =
    'https://ais-pre-zb4z2zwor5dg4m6vavw3qw-1030838681567.asia-northeast1.run.app';
  const ANDROID_PACKAGE_ID = 'com.itachiworld.app';

  const getPublicServerUrls = (req: express.Request) => {
    const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const proto = rawProto === 'http' ? 'http' : 'https';
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim();
    const isLocalHost = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(rawHost);
    const isValidHost = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost) && !isLocalHost;
    const serverUrl = isValidHost ? `${proto}://${rawHost}` : SHARED_APP_URL;
    const parsedUrl = new URL(serverUrl);
    const wsProto = parsedUrl.protocol === 'http:' ? 'ws:' : 'wss:';
    const wsUrl = `${wsProto}//${parsedUrl.host}`;
    return { serverUrl, host: parsedUrl.host, wsUrl };
  };

  const setPublicApkCors = (res: express.Response) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Cache-Control', 'no-store');
  };

  app.get('/api/server/info', (req, res) => {
    setPublicApkCors(res);
    const { serverUrl, wsUrl } = getPublicServerUrls(req);
    res.json({
      ok: true,
      status: 'online',
      name: 'ITACHI WORLD',
      packageId: ANDROID_PACKAGE_ID,
      version: '1.0.0',
      display: 'standalone',
      uptimeSeconds: Math.floor(process.uptime()),
      connectedUsers: clientsBySocket.size,
      activeRooms: rooms.size,
      serverUrl,
      wsUrl,
      sharedAppUrl: SHARED_APP_URL,
      manifestUrl: `${serverUrl}/manifest.webmanifest`,
      twaManifestUrl: `${serverUrl}/api/apk/download-manifest`,
      androidConfigUrl: `${serverUrl}/api/apk/config`,
      assetLinksUrl: `${serverUrl}/.well-known/assetlinks.json`,
      features: [
        'Real-time WebSockets',
        'Live Voice Rooms',
        'Live Auto-Update',
        'Offline App Shell',
        'Firestore Sync',
      ],
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/apk/download-manifest', (req, res) => {
    setPublicApkCors(res);
    const { serverUrl, host } = getPublicServerUrls(req);
    const twaManifest = {
      packageId: ANDROID_PACKAGE_ID,
      host,
      name: 'ITACHI WORLD',
      launcherName: 'ITACHI',
      display: 'standalone',
      themeColor: '#0891b2',
      navigationColor: '#0f172a',
      navigationColorDark: '#0f172a',
      navigationDividerColor: '#0f172a',
      navigationDividerColorDark: '#0f172a',
      backgroundColor: '#0f172a',
      enableNotifications: true,
      startUrl: '/',
      iconUrl: `${serverUrl}/pwa-512x512.png`,
      maskableIconUrl: `${serverUrl}/pwa-maskable-512x512.png`,
      splashScreenFadeOutDuration: 300,
      signingKey: {
        path: './android.keystore',
        alias: 'itachiworld',
      },
      appVersionName: '1.0.0',
      appVersionCode: 1,
      shortcuts: [],
      generatorApp: 'itachi-world-apk-builder',
      webManifestUrl: `${serverUrl}/manifest.webmanifest`,
      fallbackType: 'customtabs',
      enableSiteSettingsShortcut: true,
      isChromeOSOnly: false,
      isMetaQuest: false,
      orientation: 'portrait',
      fingerprints: [],
    };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="twa-manifest.json"');
    res.send(JSON.stringify(twaManifest, null, 2));
  });

  app.get('/api/apk/download-project', (_req, res) => {
    setPublicApkCors(res);
    const candidates = [
      path.resolve(process.cwd(), 'public', 'ITACHI-WORLD-Android-Project.zip'),
      path.resolve(process.cwd(), 'dist', 'ITACHI-WORLD-Android-Project.zip'),
    ];
    const zipPath = candidates.find((p) => fs.existsSync(p));
    if (!zipPath) {
      res.status(404).json({ error: 'Android Studio project ZIP not found.' });
      return;
    }
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="ITACHI-WORLD-Android-Project.zip"');
    res.sendFile(zipPath);
  });

  app.get('/api/apk/download-full-project', (_req, res) => {
    setPublicApkCors(res);
    const candidates = [
      path.resolve(process.cwd(), 'public', 'ITACHI-WORLD-FULL-SOURCE-CODE.zip'),
      path.resolve(process.cwd(), 'dist', 'ITACHI-WORLD-FULL-SOURCE-CODE.zip'),
    ];
    const zipPath = candidates.find((p) => fs.existsSync(p));
    if (!zipPath) {
      res.status(404).json({ error: 'Full source code ZIP not found.' });
      return;
    }
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="ITACHI-WORLD-FULL-SOURCE-CODE.zip"');
    res.sendFile(zipPath);
  });

  app.get('/api/apk/config', (req, res) => {
    setPublicApkCors(res);
    const { serverUrl, host, wsUrl } = getPublicServerUrls(req);
    const config = {
      appName: 'ITACHI WORLD',
      launcherName: 'ITACHI',
      packageId: ANDROID_PACKAGE_ID,
      version: '1.0.0',
      display: 'standalone',
      orientation: 'portrait',
      themeColor: '#0891b2',
      backgroundColor: '#0f172a',
      serverUrl,
      host,
      wsUrl,
      sharedAppUrl: SHARED_APP_URL,
      manifestUrl: `${serverUrl}/manifest.webmanifest`,
      twaManifestUrl: `${serverUrl}/api/apk/download-manifest`,
      assetLinksUrl: `${serverUrl}/.well-known/assetlinks.json`,
      icons: {
        icon192: `${serverUrl}/pwa-192x192.png`,
        icon512: `${serverUrl}/pwa-512x512.png`,
        maskable512: `${serverUrl}/pwa-maskable-512x512.png`,
        appleTouch: `${serverUrl}/apple-touch-icon.png`,
      },
      capacitorConfig: {
        appId: ANDROID_PACKAGE_ID,
        appName: 'ITACHI WORLD',
        webDir: 'dist',
        server: {
          url: serverUrl,
          cleartext: false,
          androidScheme: 'https',
        },
      },
      buildSteps: [
        'Option 1 (Instant): Tap Install App Now inside ITACHI WORLD to run it fullscreen on your phone with zero browser bar.',
        'Option 2 (Android .apk file): Copy serverUrl above, open https://www.pwabuilder.com/, paste it, and choose Package for stores -> Android.',
        'Option 3 (Bubblewrap CLI): Download twa-manifest.json and run `npx @bubblewrap/cli build` to compile a signed .apk connected to this live server.',
      ],
    };
    if (String(req.query.download || '') === '1') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="itachi-world-android-config.json"');
      res.send(JSON.stringify(config, null, 2));
      return;
    }
    res.json(config);
  });

  app.get('/.well-known/assetlinks.json', (_req, res) => {
    setPublicApkCors(res);
    res.json([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: ANDROID_PACKAGE_ID,
          sha256_cert_fingerprints: [],
        },
      },
    ]);
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: Array.from(rooms.values()).map(serializeRoom) });
  });

  app.get('/api/rooms/:roomId/messages', (req, res) => {
    const room = rooms.get(req.params.roomId);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }
    res.json({ messages: room.messages.slice(-80) });
  });

  app.get('/api/music/search', async (req, res) => {
    const rawCat = String(req.query.category || 'all').toLowerCase();
    const validCats: Array<Exclude<SongCategory, 'custom'>> = [
      'all',
      'hindi',
      'bollywood',
      'english',
      'urdu',
      'marwadi',
    ];
    const category: Exclude<SongCategory, 'custom'> = validCats.includes(rawCat as Exclude<SongCategory, 'custom'>)
      ? (rawCat as Exclude<SongCategory, 'custom'>)
      : 'all';
    const q = String(req.query.q || '').trim().slice(0, 80);
    const limit = Math.max(6, Math.min(40, Number(req.query.limit) || 30));
    const cacheKey = `${category}::${q.toLowerCase()}::${limit}`;
    const cached = MUSIC_SEARCH_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
      res.json({ songs: cached.songs, cached: true });
      return;
    }

    const songs: SongRecord[] = [];
    const seen = new Set<string>();
    const addUnique = (items: SongRecord[]) => {
      for (const item of items) {
        if (!seen.has(item.id) && songs.length < limit) {
          seen.add(item.id);
          songs.push(item);
        }
      }
    };

    if (q) {
      const hint = category !== 'all' ? `${q} ${category}` : q;
      const primary = await fetchItunesSongs(q, category === 'all' ? 'hindi' : category, Math.min(35, limit));
      addUnique(primary);
      if (songs.length < 10 && category !== 'all') {
        const extra = await fetchItunesSongs(hint, category, 15);
        addUnique(extra);
      }
    } else {
      const terms = MUSIC_CATEGORY_TERMS[category];
      const perTerm = Math.max(6, Math.ceil(limit / terms.length) + 2);
      const batches = await Promise.all(
        terms.map((term, idx) => {
          const allCats: SongCategory[] = ['hindi', 'bollywood', 'urdu', 'english', 'marwadi'];
          const itemCat: SongCategory =
            category === 'all' ? allCats[idx] || 'hindi' : category;
          return fetchItunesSongs(term, itemCat, perTerm);
        })
      );
      // Interleave batches so the user gets variety immediately
      const maxLen = Math.max(0, ...batches.map((b) => b.length));
      for (let i = 0; i < maxLen; i += 1) {
        for (const batch of batches) {
          if (batch[i]) addUnique([batch[i]]);
        }
      }
    }

    MUSIC_SEARCH_CACHE.set(cacheKey, { at: Date.now(), songs });
    if (MUSIC_SEARCH_CACHE.size > 120) {
      const oldestKey = MUSIC_SEARCH_CACHE.keys().next().value;
      if (oldestKey) MUSIC_SEARCH_CACHE.delete(oldestKey);
    }
    res.json({ songs });
  });

  app.get('/api/youtube/search', async (req, res) => {
    const rawCat = String(req.query.category || 'all').toLowerCase();
    const validCats: YouTubeSafeCategory[] = [
      'all',
      'hindi_songs',
      'english_songs',
      'urdu_marwadi',
      'hindi_movies',
      'english_movies',
      'videos',
    ];
    const category: YouTubeSafeCategory = validCats.includes(rawCat as YouTubeSafeCategory)
      ? (rawCat as YouTubeSafeCategory)
      : 'all';
    const q = String(req.query.q || '').trim().slice(0, 90);
    const limit = Math.max(6, Math.min(36, Number(req.query.limit) || 24));

    // Reject blocked adult/vulgar searches immediately
    if (q && !isFamilySafeText(q)) {
      res.status(400).json({
        blocked: true,
        error: 'Family Safe Mode: Only clean songs, videos, and full movies are allowed.',
        videos: [],
      });
      return;
    }

    const cacheKey = `${category}::${q.toLowerCase()}::${limit}`;
    const cached = YT_SEARCH_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
      res.json({ videos: cached.videos, safeMode: true, cached: true });
      return;
    }

    const videos: YouTubeVideoRecord[] = [];
    const seen = new Set<string>();
    const addUnique = (items: YouTubeVideoRecord[]) => {
      for (const item of items) {
        if (!seen.has(item.id) && videos.length < limit) {
          seen.add(item.id);
          videos.push(item);
        }
      }
    };

    if (q) {
      const catHint =
        category === 'hindi_movies'
          ? `${q} full movie Hindi`
          : category === 'english_movies'
          ? `${q} full movie English`
          : category === 'hindi_songs'
          ? `${q} Hindi song official video`
          : category === 'english_songs'
          ? `${q} English song official video`
          : category === 'urdu_marwadi'
          ? `${q} song`
          : q;
      const items = await fetchSafeYouTubeVideos(catHint, category, limit);
      addUnique(items);
    } else {
      const terms = YT_CATEGORY_QUERIES[category];
      const perTerm = Math.max(6, Math.ceil(limit / terms.length) + 3);
      const batches = await Promise.all(
        terms.map((term) => fetchSafeYouTubeVideos(term, category, perTerm))
      );
      const maxLen = Math.max(0, ...batches.map((b) => b.length));
      for (let i = 0; i < maxLen; i += 1) {
        for (const batch of batches) {
          if (batch[i]) addUnique([batch[i]]);
        }
      }
    }

    YT_SEARCH_CACHE.set(cacheKey, { at: Date.now(), videos });
    if (YT_SEARCH_CACHE.size > 120) {
      const oldestKey = YT_SEARCH_CACHE.keys().next().value;
      if (oldestKey) YT_SEARCH_CACHE.delete(oldestKey);
    }
    res.json({ videos, safeMode: true });
  });

  app.post('/api/rooms', (req, res) => {
    const { title, category, mode, roomTier, password, gameType, ownerId, ownerName, announcement, maxSeats, coverUrl } = req.body || {};
    const cleanTitle = String(title || '').trim().slice(0, 60);
    if (cleanTitle.length < 2 || !ownerId) {
      res.status(400).json({ error: 'Title and ownerId are required' });
      return;
    }
    const validCat: RoomCategory = ['party', 'music', 'game', 'chill'].includes(category) ? category : 'party';
    const validMode: RoomState['mode'] = ['normal', 'auction', 'video', 'games'].includes(mode) ? mode : 'normal';
    const validTier: RoomState['roomTier'] = roomTier === 'advanced' ? 'advanced' : 'normal';
    const cleanPassword = String(password || '').trim().slice(0, 24);
    const validCover = isValidRoomCoverDataUrl(coverUrl);
    const themeMap: Record<RoomCategory, string> = {
      party: 'from-rose-500 to-pink-400',
      music: 'from-amber-500 to-orange-400',
      game: 'from-sky-500 to-indigo-500',
      chill: 'from-emerald-500 to-teal-400',
    };
    const id = `room-${crypto.randomBytes(5).toString('hex')}`;
    const room: RoomState = {
      id,
      title: cleanTitle,
      category: validCat,
      mode: validMode,
      roomTier: validTier,
      password: cleanPassword || undefined,
      gameType: String(gameType || (validMode === 'games' ? 'whos-the-spy' : 'free-chat')).slice(0, 40),
      ownerId: String(ownerId).slice(0, 128),
      ownerName: String(ownerName || 'Player').slice(0, 40),
      announcement: String(announcement || 'Welcome! Keep chat friendly and have fun.').slice(0, 160),
      maxSeats: Math.max(2, Math.min(10, Number(maxSeats) || 10)),
      moderatorIds: [],
      mutedUserIds: [],
      isLocked: Boolean(cleanPassword),
      coverUrl: validCover || undefined,
      seats: [],
      listenerIds: new Set<string>(),
      themeColor: validTier === 'advanced' ? 'from-amber-500 via-orange-500 to-rose-500' : themeMap[validCat],
      messages: [
        {
          id: `sys-${Date.now()}`,
          roomId: id,
          senderId: 'system',
          senderName: 'ITACHI WORLD',
          type: 'system',
          text: `${String(ownerName || 'Host').slice(0, 40)} opened this ${validTier === 'advanced' ? 'Advanced ' : ''}${validMode} room.`,
          createdAt: new Date().toISOString(),
        },
      ],
    };
    rooms.set(id, room);
    if (validTier === 'advanced') savePermanentRooms();
    broadcastAll({ type: 'rooms:list', rooms: Array.from(rooms.values()).map(serializeRoom) });
    res.status(201).json({ room: serializeRoom(room) });
  });

  app.get('/api/dm/:threadId', (req, res) => {
    const messages = dmHistory.get(req.params.threadId) || [];
    res.json({ messages: messages.slice(-80) });
  });

  /* === WHO'S THE SPY ROOMS & QUESTION BANK === */
  app.get('/api/spy/rooms', (_req, res) => {
    res.json({ rooms: Array.from(spyRooms.values()).map(serializeSpyRoom) });
  });

  app.get('/api/spy/rooms/:roomId', (req, res) => {
    const key = String(req.params.roomId || '').trim().toUpperCase();
    const room = spyRooms.get(key);
    if (!room) {
      res.status(404).json({ error: 'Spy room not found' });
      return;
    }
    res.json({ room: serializeSpyRoom(room) });
  });

  app.post('/api/spy/rooms', (req, res) => {
    const b = req.body || {};
    const ownerId = String(b.ownerId || '').slice(0, 128);
    if (!ownerId) {
      res.status(400).json({ error: 'ownerId is required' });
      return;
    }
    const mode: SpyMode = b.mode === 'wordless' ? 'wordless' : 'classic';
    const maxPlayers: 6 | 8 | 10 = [6, 8, 10].includes(Number(b.maxPlayers)) ? (Number(b.maxPlayers) as 6 | 8 | 10) : 6;
    const roomTier: 'normal' | 'advanced' = b.roomTier === 'advanced' ? 'advanced' : 'normal';
    const cleanPassword = String(b.password || '').trim().slice(0, 24);
    let id = makeSpyRoomId();
    while (spyRooms.has(id)) id = makeSpyRoomId();

    const room: SpyRoomState = {
      id,
      mode,
      roomTier,
      maxPlayers,
      password: cleanPassword || undefined,
      isLocked: Boolean(cleanPassword),
      ownerId,
      ownerName: String(b.ownerName || 'Host').slice(0, 40),
      status: 'waiting',
      round: 0,
      countdownEndsAt: null,
      seats: [],
      spyUid: null,
      civilianWord: '',
      spyWord: '',
      createdAt: new Date().toISOString(),
      messages: [
        {
          id: `spy-sys-${Date.now()}`,
          roomId: id,
          senderId: 'system',
          senderName: 'System',
          type: 'system',
          text: `Welcome to ${mode === 'wordless' ? 'Wordless Spy' : "Who's the Spy"} (${maxPlayers} players${roomTier === 'advanced' ? ' · Advanced Room' : ''}). Please behave appropriately and respect all players.`,
          createdAt: new Date().toISOString(),
        },
      ],
    };
    spyRooms.set(id, room);
    res.status(201).json({ room: serializeSpyRoom(room) });
  });

  app.get('/api/spy/questions', (_req, res) => {
    res.json({ questions: spyQuestions.slice(0, 60) });
  });

  app.post('/api/spy/questions', (req, res) => {
    const civilianWord = filterText(String(req.body?.civilianWord || ''), true).slice(0, 40);
    const spyWord = filterText(String(req.body?.spyWord || ''), true).slice(0, 40);
    const authorName = String(req.body?.authorName || 'Player').slice(0, 40);
    if (!civilianWord || !spyWord || civilianWord.toLowerCase() === spyWord.toLowerCase()) {
      res.status(400).json({ error: 'Provide two different words.' });
      return;
    }
    const q: SpyQuestionState = {
      id: `sq-${crypto.randomBytes(4).toString('hex')}`,
      civilianWord,
      spyWord,
      authorName,
      createdAt: new Date().toISOString(),
    };
    spyQuestions.unshift(q);
    res.status(201).json({ question: q, rewardCoins: 50 });
  });

  app.get('/api/leaderboard', (_req, res) => {
    const entries = Array.from(knownProfiles.values())
      .sort((a, b) => b.rankingScore - a.rankingScore)
      .slice(0, 30);
    res.json({ entries });
  });

  function isProtectedOwner(uid: string): boolean {
    for (const room of rooms.values()) {
      if (room.ownerId === uid) return true;
    }
    return false;
  }

  function applyBan(uid: string, reason: string, bannedBy: string) {
    const cleanReason = String(reason || 'Community safety violation').slice(0, 120);
    const record: BannedUserRecord = {
      uid,
      reason: cleanReason,
      bannedAt: new Date().toISOString(),
      bannedBy,
    };
    bannedUsers.set(uid, record);
    for (const c of Array.from(clientsBySocket.values())) {
      if (c.uid === uid) {
        if (c.currentRoomId) removeClientFromRoom(c);
        if (c.currentSpyRoomId) removeClientFromSpyRoom(c);
        sendJson(c.ws, {
          type: 'user:banned',
          reason: record.reason,
          bannedAt: record.bannedAt,
        });
      }
    }
    broadcastAll({ type: 'presence:list', presence: getPresenceList() });
    broadcastAll({ type: 'rooms:list', rooms: Array.from(rooms.values()).map(serializeRoom) });
    return record;
  }

  app.post('/api/safety/report', (req, res) => {
    const { reporterId, targetId, targetType, reason, details, isRoomModerator } = req.body || {};
    if (!reporterId || !targetId || !reason) {
      res.status(400).json({ error: 'Missing required report fields' });
      return;
    }
    const cleanReporter = String(reporterId).slice(0, 128);
    const cleanTarget = String(targetId).slice(0, 128);
    const cleanReason = String(reason).slice(0, 64);
    const cleanType = ['user', 'room', 'message'].includes(targetType) ? targetType : 'user';
    if (cleanReporter === cleanTarget) {
      res.status(400).json({ error: 'You cannot report yourself' });
      return;
    }

    let autoBanned = false;
    if (cleanType === 'user') {
      let reporters = reportsByTarget.get(cleanTarget);
      if (!reporters) {
        reporters = new Set<string>();
        reportsByTarget.set(cleanTarget, reporters);
      }
      reporters.add(cleanReporter);

      const lowerReason = cleanReason.toLowerCase();
      const isSevere =
        lowerReason.includes('under 13') ||
        lowerReason.includes('child') ||
        lowerReason.includes('abuse') ||
        lowerReason.includes('gali') ||
        lowerReason.includes('cheat') ||
        lowerReason.includes('hack');

      // Anti-troll guardrail: do not auto-ban room owners via guest reports;
      // require known active reporter profile(s) and suspend immediately only on
      // moderator/owner action or 2+ unique reporters.
      const callerIsKnown = knownProfiles.has(cleanReporter);
      const callerOwnsRoom =
        callerIsKnown &&
        Boolean(isRoomModerator) &&
        Array.from(rooms.values()).some(
          (r) => r.ownerId === cleanReporter || r.moderatorIds.includes(cleanReporter)
        );
      if (isSevere && callerIsKnown && !isProtectedOwner(cleanTarget) && (callerOwnsRoom || reporters.size >= 2)) {
        applyBan(cleanTarget, `Suspended: ${cleanReason}`, cleanReporter);
        autoBanned = true;
      }
    }

    const entry = {
      id: `rep-${crypto.randomBytes(5).toString('hex')}`,
      reporterId: cleanReporter,
      targetId: cleanTarget,
      targetType: cleanType,
      reason: cleanReason,
      details: String(details || '').slice(0, 500),
      autoBanned,
      createdAt: new Date().toISOString(),
    };
    safetyReports.push(entry);
    if (safetyReports.length > 500) safetyReports.shift();
    res.status(201).json({ ok: true, reportId: entry.id, autoBanned });
  });

  function isVerifiedOfficialAdmin(adminUid: string): boolean {
    const clean = String(adminUid || '').trim();
    if (!clean) return false;
    for (const c of clientsBySocket.values()) {
      if (
        c.uid === clean &&
        c.email &&
        c.email.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase()
      ) {
        return true;
      }
    }
    return false;
  }

  app.get('/api/official/public', (req, res) => {
    const uid = String(req.query.uid || '').slice(0, 128);
    res.json({
      officialUid: OFFICIAL_ACCOUNT_UID,
      officialName: OFFICIAL_ACCOUNT_NAME,
      announcements: officialAnnouncements.slice(-40),
      tickets: uid ? officialTickets.filter((t) => t.userId === uid).slice(-30) : [],
    });
  });

  app.post('/api/official/ticket', (req, res) => {
    const { userId, userName, text } = req.body || {};
    const cleanUid = String(userId || '').slice(0, 128);
    const cleanText = filterText(String(text || ''), true).slice(0, 300);
    if (!cleanUid || !cleanText) {
      res.status(400).json({ error: 'Message text is required' });
      return;
    }
    const ticket = {
      id: `tk-${crypto.randomBytes(5).toString('hex')}`,
      userId: cleanUid,
      userName: String(userName || 'Player').slice(0, 40),
      text: cleanText,
      createdAt: new Date().toISOString(),
    };
    officialTickets.unshift(ticket);
    if (officialTickets.length > 200) officialTickets.pop();
    res.status(201).json({ ok: true, ticket });
  });

  app.post('/api/topup/order', (req, res) => {
    const userId = String(req.body?.userId || '').trim().slice(0, 128);
    const userName = String(req.body?.userName || 'Player').trim().slice(0, 48);
    const packId = String(req.body?.packId || '').trim();
    const rawMethod = String(req.body?.paymentMethod || 'UPI');
    const paymentMethod = (['UPI', 'Google Pay', 'PhonePe', 'Paytm'].includes(rawMethod)
      ? rawMethod
      : 'UPI') as 'UPI' | 'Google Pay' | 'PhonePe' | 'Paytm';
    const utrRef = String(req.body?.utrRef || '').replace(/[^a-zA-Z0-9-]/g, '').slice(0, 32);

    const pack = SERVER_TOPUP_PACKS[packId];
    if (!userId || !pack) {
      res.status(400).json({ error: 'Invalid user or top-up pack.' });
      return;
    }
    if (utrRef.length < 6) {
      res.status(400).json({ error: 'Please enter a valid UPI / UTR reference ID (min 6 chars).' });
      return;
    }

    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    if (pack.kind === 'tenth_special') {
      if (now.getDate() !== 10) {
        res.status(400).json({ error: 'The ₹700 Monthly Special Top-Up is only available on the 10th of each month.' });
        return;
      }
      const alreadyThisMonth = topupOrders.some(
        (o) =>
          o.userId === userId &&
          o.packId === pack.packId &&
          o.monthKey === monthKey &&
          o.status !== 'rejected'
      );
      if (alreadyThisMonth) {
        res.status(400).json({ error: 'You already ordered this month’s 10th Special Top-Up.' });
        return;
      }
    }

    const order = {
      id: `top-${crypto.randomBytes(5).toString('hex')}`,
      userId,
      userName,
      kind: pack.kind,
      packId: pack.packId,
      label: pack.label,
      priceInr: pack.priceInr,
      coinsAwarded: pack.coinsAwarded,
      diamondsAwarded: pack.diamondsAwarded,
      vipTier: pack.vipTier,
      vipDays: pack.vipDays,
      paymentMethod,
      utrRef,
      status: 'pending' as const,
      monthKey,
      createdAt: now.toISOString(),
    };
    topupOrders.unshift(order);
    if (topupOrders.length > 300) topupOrders.pop();

    officialTickets.unshift({
      id: `tkt-${crypto.randomBytes(4).toString('hex')}`,
      userId,
      userName,
      text: `[TOP-UP ORDER] ${pack.label} · ₹${pack.priceInr} · ${paymentMethod} · Ref: ${utrRef}`,
      createdAt: now.toISOString(),
    });
    if (officialTickets.length > 200) officialTickets.pop();

    res.status(201).json({ ok: true, order });
  });

  app.get('/api/topup/orders/:uid', (req, res) => {
    const uid = String(req.params.uid || '').slice(0, 128);
    if (!uid) {
      res.status(400).json({ error: 'UID required' });
      return;
    }
    res.json({ orders: topupOrders.filter((o) => o.userId === uid).slice(0, 50) });
  });

  app.get('/api/guards', (req, res) => {
    const targetUid = typeof req.query.targetUid === 'string' ? req.query.targetUid.slice(0, 128) : '';
    const guardianUid = typeof req.query.guardianUid === 'string' ? req.query.guardianUid.slice(0, 128) : '';
    const nowMs = Date.now();
    let list = guardRecords.filter((g) => !g.isProtected || new Date(g.expiresAt).getTime() > nowMs);
    if (targetUid) list = list.filter((g) => g.targetUid === targetUid);
    if (guardianUid) list = list.filter((g) => g.guardianUid === guardianUid);
    list.sort((a, b) => b.points - a.points || (b.isProtected ? 1 : 0) - (a.isProtected ? 1 : 0));
    res.json({ guards: list.slice(0, 200) });
  });

  app.post('/api/guards/protect', (req, res) => {
    const guardianUid = String(req.body?.guardianUid || '').trim().slice(0, 128);
    const guardianName = String(req.body?.guardianName || 'Player').trim().slice(0, 60);
    const guardianEmoji = String(req.body?.guardianEmoji || '🛡️').slice(0, 16);
    const guardianColor = String(req.body?.guardianColor || '#e0f2fe').slice(0, 32);
    const guardianPhotoUrl = typeof req.body?.guardianPhotoUrl === 'string' ? req.body.guardianPhotoUrl.slice(0, 500) : '';
    const targetUid = String(req.body?.targetUid || '').trim().slice(0, 128);
    const targetName = String(req.body?.targetName || 'Player').trim().slice(0, 60);
    const targetEmoji = String(req.body?.targetEmoji || '⭐').slice(0, 16);
    const targetColor = String(req.body?.targetColor || '#fce7f3').slice(0, 32);
    const targetPhotoUrl = typeof req.body?.targetPhotoUrl === 'string' ? req.body.targetPhotoUrl.slice(0, 500) : '';
    const existingGuardId = typeof req.body?.existingGuardId === 'string' ? req.body.existingGuardId.slice(0, 128) : '';

    if (!guardianUid || !targetUid || guardianUid === targetUid) {
      res.status(400).json({ error: 'Valid guardian and target user are required.' });
      return;
    }

    const now = new Date();
    const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    let record: ServerGuardRecord | undefined;

    if (existingGuardId) {
      record = guardRecords.find((g) => g.id === existingGuardId && g.guardianUid === guardianUid);
    }
    if (!record) {
      record = guardRecords.find((g) => g.guardianUid === guardianUid && g.targetUid === targetUid);
    }

    if (record) {
      record.guardianName = guardianName;
      record.guardianEmoji = guardianEmoji;
      record.guardianColor = guardianColor;
      record.guardianPhotoUrl = guardianPhotoUrl;
      record.targetUid = targetUid;
      record.targetName = targetName;
      record.targetEmoji = targetEmoji;
      record.targetColor = targetColor;
      record.targetPhotoUrl = targetPhotoUrl;
      record.points = Math.max(record.points, 0) + (record.isProtected ? 65 : 100);
      record.costGold = 3000;
      record.isProtected = true;
      record.activatedAt = now.toISOString();
      record.expiresAt = expires.toISOString();
      record.shiftCount = (record.shiftCount || 0) + (existingGuardId ? 1 : 0);
    } else {
      record = {
        id: `grd_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        guardianUid,
        guardianName,
        guardianEmoji,
        guardianColor,
        guardianPhotoUrl,
        targetUid,
        targetName,
        targetEmoji,
        targetColor,
        targetPhotoUrl,
        points: 100,
        costGold: 3000,
        isProtected: true,
        activatedAt: now.toISOString(),
        expiresAt: expires.toISOString(),
        shiftCount: 0,
      };
      guardRecords.unshift(record);
      if (guardRecords.length > 500) guardRecords.pop();
    }

    const forTarget = guardRecords
      .filter((g) => g.targetUid === targetUid && (!g.isProtected || new Date(g.expiresAt).getTime() > Date.now()))
      .sort((a, b) => b.points - a.points);
    res.status(201).json({ ok: true, guard: record, guards: forTarget });
  });

  app.post('/api/guards/points', (req, res) => {
    const guardianUid = String(req.body?.guardianUid || '').trim().slice(0, 128);
    const guardianName = String(req.body?.guardianName || 'Player').trim().slice(0, 60);
    const guardianEmoji = String(req.body?.guardianEmoji || '🎁').slice(0, 16);
    const guardianColor = String(req.body?.guardianColor || '#e0f2fe').slice(0, 32);
    const guardianPhotoUrl = typeof req.body?.guardianPhotoUrl === 'string' ? req.body.guardianPhotoUrl.slice(0, 500) : '';
    const targetUid = String(req.body?.targetUid || '').trim().slice(0, 128);
    const targetName = String(req.body?.targetName || 'Player').trim().slice(0, 60);
    const targetEmoji = String(req.body?.targetEmoji || '⭐').slice(0, 16);
    const targetColor = String(req.body?.targetColor || '#fce7f3').slice(0, 32);
    const targetPhotoUrl = typeof req.body?.targetPhotoUrl === 'string' ? req.body.targetPhotoUrl.slice(0, 500) : '';
    const rawPoints = Number(req.body?.points || 0);
    const points = Number.isFinite(rawPoints) && rawPoints >= 1 ? Math.min(100000, Math.floor(rawPoints)) : 0;

    if (!guardianUid || !targetUid || guardianUid === targetUid || points <= 0) {
      res.status(400).json({ error: 'Valid gift guard points payload required.' });
      return;
    }

    let record = guardRecords.find((g) => g.guardianUid === guardianUid && g.targetUid === targetUid);
    const now = new Date().toISOString();
    if (record) {
      record.guardianName = guardianName;
      record.guardianPhotoUrl = guardianPhotoUrl || record.guardianPhotoUrl;
      record.points += points;
    } else {
      record = {
        id: `grd_g_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        guardianUid,
        guardianName,
        guardianEmoji,
        guardianColor,
        guardianPhotoUrl,
        targetUid,
        targetName,
        targetEmoji,
        targetColor,
        targetPhotoUrl,
        points,
        costGold: 0,
        isProtected: false,
        activatedAt: now,
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        shiftCount: 0,
      };
      guardRecords.unshift(record);
      if (guardRecords.length > 500) guardRecords.pop();
    }
    const forTarget = guardRecords
      .filter((g) => g.targetUid === targetUid && (!g.isProtected || new Date(g.expiresAt).getTime() > Date.now()))
      .sort((a, b) => b.points - a.points);
    res.json({ ok: true, guard: record, guards: forTarget });
  });

  app.get('/api/relation-tags', (req, res) => {
    const uid = typeof req.query.uid === 'string' ? req.query.uid.trim().slice(0, 128) : '';
    const list = uid
      ? relationTagRecords.filter((r) => r.fromUid === uid || r.toUid === uid)
      : relationTagRecords;
    res.json({ tags: list.slice(0, 200) });
  });

  app.post('/api/relation-tags', (req, res) => {
    const tagId = String(req.body?.tagId || '').trim().slice(0, 32);
    const fromUid = String(req.body?.fromUid || '').trim().slice(0, 128);
    const fromName = String(req.body?.fromName || 'Player').trim().slice(0, 60);
    const fromEmoji = String(req.body?.fromEmoji || '⭐').slice(0, 16);
    const fromColor = String(req.body?.fromColor || '#e0f2fe').slice(0, 32);
    const fromPhotoUrl = typeof req.body?.fromPhotoUrl === 'string' ? req.body.fromPhotoUrl.slice(0, 500) : '';
    const toUid = String(req.body?.toUid || '').trim().slice(0, 128);
    const toName = String(req.body?.toName || 'Player').trim().slice(0, 60);
    const toEmoji = String(req.body?.toEmoji || '⭐').slice(0, 16);
    const toColor = String(req.body?.toColor || '#fce7f3').slice(0, 32);
    const toPhotoUrl = typeof req.body?.toPhotoUrl === 'string' ? req.body.toPhotoUrl.slice(0, 500) : '';
    const cpTier = typeof req.body?.cpTier === 'string' ? req.body.cpTier.slice(0, 24) : undefined;
    const rawPts = Number(req.body?.points || 120);
    const points = Number.isFinite(rawPts) ? Math.max(10, Math.min(100000, Math.floor(rawPts))) : 120;

    if (!ALLOWED_RELATION_TAGS.has(tagId)) {
      res.status(400).json({ error: 'Invalid relationship tag.' });
      return;
    }
    if (!fromUid || !toUid || fromUid === toUid) {
      res.status(400).json({ error: 'Valid users are required for a relationship tag.' });
      return;
    }

    const existingIdx = relationTagRecords.findIndex(
      (r) => r.fromUid === fromUid && r.tagId === tagId
    );
    const record: ServerRelationTagRecord = {
      id: existingIdx >= 0 ? relationTagRecords[existingIdx].id : `rel_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      tagId,
      fromUid,
      fromName,
      fromEmoji,
      fromColor,
      fromPhotoUrl,
      toUid,
      toName,
      toEmoji,
      toColor,
      toPhotoUrl,
      cpTier,
      points,
      createdAt: new Date().toISOString(),
    };
    if (existingIdx >= 0) {
      relationTagRecords[existingIdx] = record;
    } else {
      relationTagRecords.unshift(record);
      if (relationTagRecords.length > 600) relationTagRecords.pop();
    }
    res.status(201).json({ ok: true, tag: record });
  });

  app.delete('/api/relation-tags', (req, res) => {
    const fromUid = String(req.body?.fromUid || req.query.fromUid || '').trim().slice(0, 128);
    const tagId = String(req.body?.tagId || req.query.tagId || '').trim().slice(0, 32);
    if (!fromUid || !ALLOWED_RELATION_TAGS.has(tagId)) {
      res.status(400).json({ error: 'Valid fromUid and tagId required.' });
      return;
    }
    const idx = relationTagRecords.findIndex((r) => r.fromUid === fromUid && r.tagId === tagId);
    if (idx >= 0) relationTagRecords.splice(idx, 1);
    res.json({ ok: true });
  });

  app.get('/api/visitors/:uid', (req, res) => {
    const uid = String(req.params.uid || '').trim().slice(0, 128);
    if (!uid) {
      res.status(400).json({ error: 'UID required' });
      return;
    }
    const list = visitorRecordsByTarget.get(uid) || [];
    res.json({ visitors: list.slice(0, 100) });
  });

  app.post('/api/visitors', (req, res) => {
    const targetUid = String(req.body?.targetUid || '').trim().slice(0, 128);
    const visitorUid = String(req.body?.visitorUid || '').trim().slice(0, 128);
    const visitorName = String(req.body?.visitorName || 'Player').trim().slice(0, 60);
    const visitorHandle = String(req.body?.visitorHandle || 'player').trim().slice(0, 40);
    const visitorEmoji = String(req.body?.visitorEmoji || '⭐').slice(0, 16);
    const visitorColor = String(req.body?.visitorColor || '#e0f2fe').slice(0, 32);
    const visitorPhotoUrl = typeof req.body?.visitorPhotoUrl === 'string' ? req.body.visitorPhotoUrl.slice(0, 500) : '';
    const rawLevel = Number(req.body?.visitorLevel || 1);
    const visitorLevel = Number.isFinite(rawLevel) ? Math.max(1, Math.min(999, Math.floor(rawLevel))) : 1;

    if (!targetUid || !visitorUid || targetUid === visitorUid) {
      res.status(400).json({ error: 'Valid targetUid and visitorUid required.' });
      return;
    }

    const list = visitorRecordsByTarget.get(targetUid) || [];
    const existingIdx = list.findIndex((v) => v.visitorUid === visitorUid);
    const now = new Date().toISOString();
    let entry: ServerVisitorRecord;

    if (existingIdx >= 0) {
      const prev = list[existingIdx];
      list.splice(existingIdx, 1);
      entry = {
        visitorUid,
        visitorName,
        visitorHandle,
        visitorEmoji,
        visitorColor,
        visitorPhotoUrl,
        visitorLevel,
        visitCount: prev.visitCount + 1,
        visitedAt: now,
      };
    } else {
      entry = {
        visitorUid,
        visitorName,
        visitorHandle,
        visitorEmoji,
        visitorColor,
        visitorPhotoUrl,
        visitorLevel,
        visitCount: 1,
        visitedAt: now,
      };
    }
    list.unshift(entry);
    if (list.length > 100) list.pop();
    visitorRecordsByTarget.set(targetUid, list);
    res.status(201).json({ ok: true, visitor: entry });
  });

  app.get('/api/moments', (req, res) => {
    const authorUid = typeof req.query.authorUid === 'string' ? req.query.authorUid.trim().slice(0, 128) : '';
    const kind = typeof req.query.kind === 'string' ? req.query.kind.trim() : '';
    let list = momentPosts;
    if (authorUid) list = list.filter((m) => m.authorUid === authorUid);
    if (kind === 'broadcast' || kind === 'moment') list = list.filter((m) => m.kind === kind);
    res.json({ moments: list.slice(0, 120) });
  });

  app.post('/api/moments', (req, res) => {
    const authorUid = String(req.body?.authorUid || '').trim().slice(0, 128);
    const authorName = String(req.body?.authorName || 'Player').trim().slice(0, 60);
    const authorHandle = String(req.body?.authorHandle || 'player').trim().slice(0, 40);
    const authorEmoji = String(req.body?.authorEmoji || '⭐').slice(0, 16);
    const authorColor = String(req.body?.authorColor || '#e0f2fe').slice(0, 32);
    const authorPhotoUrl = typeof req.body?.authorPhotoUrl === 'string' ? req.body.authorPhotoUrl.slice(0, 500) : '';
    const authorVipTier = typeof req.body?.authorVipTier === 'string' ? req.body.authorVipTier.slice(0, 20) : 'none';
    const kind: 'moment' | 'broadcast' = req.body?.kind === 'broadcast' ? 'broadcast' : 'moment';
    const text = String(req.body?.text || '').trim().slice(0, 600);
    const rawMediaType = String(req.body?.mediaType || 'none');
    const mediaType: 'none' | 'image' | 'video' =
      rawMediaType === 'image' ? 'image' : rawMediaType === 'video' ? 'video' : 'none';
    const mediaUrlRaw = typeof req.body?.mediaUrl === 'string' ? req.body.mediaUrl.trim() : '';
    const mediaUrl =
      mediaType === 'image' && /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(mediaUrlRaw)
        ? mediaUrlRaw.slice(0, 700_000)
        : mediaType !== 'none' && /^https?:\/\//i.test(mediaUrlRaw)
          ? mediaUrlRaw.slice(0, 1000)
          : '';

    if (!authorUid) {
      res.status(400).json({ error: 'Author UID required.' });
      return;
    }
    if (!text && !mediaUrl) {
      res.status(400).json({ error: 'Write something or attach a photo/video link first.' });
      return;
    }

    const post: ServerMomentPost = {
      id: `mom_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      authorUid,
      authorName,
      authorHandle,
      authorEmoji,
      authorColor,
      authorPhotoUrl,
      authorVipTier,
      kind,
      text,
      mediaType: mediaUrl ? mediaType : 'none',
      mediaUrl: mediaUrl || undefined,
      likes: [],
      comments: [],
      createdAt: new Date().toISOString(),
    };
    momentPosts.unshift(post);
    if (momentPosts.length > 200) momentPosts.pop();
    res.status(201).json({ ok: true, moment: post });
  });

  app.post('/api/moments/:id/like', (req, res) => {
    const id = String(req.params.id || '').trim();
    const uid = String(req.body?.uid || '').trim().slice(0, 128);
    const name = String(req.body?.name || 'Player').trim().slice(0, 60);
    const post = momentPosts.find((m) => m.id === id);
    if (!post || !uid) {
      res.status(404).json({ error: 'Moment not found.' });
      return;
    }
    const idx = post.likes.findIndex((l) => l.uid === uid);
    if (idx >= 0) post.likes.splice(idx, 1);
    else post.likes.push({ uid, name });
    res.json({ ok: true, moment: post });
  });

  app.post('/api/moments/:id/comment', (req, res) => {
    const id = String(req.params.id || '').trim();
    const uid = String(req.body?.uid || '').trim().slice(0, 128);
    const name = String(req.body?.name || 'Player').trim().slice(0, 60);
    const emoji = String(req.body?.emoji || '⭐').slice(0, 16);
    const color = String(req.body?.color || '#e0f2fe').slice(0, 32);
    const photoUrl = typeof req.body?.photoUrl === 'string' ? req.body.photoUrl.slice(0, 500) : '';
    const text = String(req.body?.text || '').trim().slice(0, 300);
    const post = momentPosts.find((m) => m.id === id);
    if (!post || !uid || !text) {
      res.status(400).json({ error: 'Valid moment comment required.' });
      return;
    }
    post.comments.push({
      id: `mc_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      uid,
      name,
      emoji,
      color,
      photoUrl,
      text,
      createdAt: new Date().toISOString(),
    });
    if (post.comments.length > 100) post.comments.shift();
    res.status(201).json({ ok: true, moment: post });
  });

  app.delete('/api/moments/:id', (req, res) => {
    const id = String(req.params.id || '').trim();
    const uid = String(req.body?.uid || req.query.uid || '').trim();
    const idx = momentPosts.findIndex((m) => m.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Moment not found.' });
      return;
    }
    const post = momentPosts[idx];
    if (post.authorUid !== uid && !isVerifiedOfficialAdmin(uid)) {
      res.status(403).json({ error: 'You can only delete your own moment.' });
      return;
    }
    momentPosts.splice(idx, 1);
    res.json({ ok: true });
  });

  app.post('/api/official/admin/state', (req, res) => {
    const adminUid = String(req.body?.adminUid || '');
    if (!isVerifiedOfficialAdmin(adminUid)) {
      res.status(403).json({ error: 'Only the official owner account can access controls.' });
      return;
    }
    res.json({
      announcements: officialAnnouncements.slice(-50),
      tickets: officialTickets.slice(0, 100),
      reports: safetyReports.slice(-100).reverse(),
      bans: Array.from(bannedUsers.values()),
      rooms: Array.from(rooms.values()).map(serializeRoom),
      topupOrders: topupOrders.slice(0, 150),
    });
  });

  app.post('/api/official/admin/action', (req, res) => {
    const { adminUid, action, text, targetUid, reason, reportId, roomId, ticketId } = req.body || {};
    if (!isVerifiedOfficialAdmin(String(adminUid || ''))) {
      res.status(403).json({ error: 'Only the official owner account can perform this action.' });
      return;
    }

    if (action === 'broadcast') {
      const clean = String(text || '').trim().slice(0, 260);
      if (!clean) {
        res.status(400).json({ error: 'Announcement text is required' });
        return;
      }
      const ann = {
        id: `off-${crypto.randomBytes(5).toString('hex')}`,
        text: clean,
        roomId: null,
        createdAt: new Date().toISOString(),
      };
      officialAnnouncements.unshift(ann);
      if (officialAnnouncements.length > 60) officialAnnouncements.pop();
      for (const room of rooms.values()) {
        const sysMsg: ChatMsg = {
          id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          roomId: room.id,
          senderId: OFFICIAL_ACCOUNT_UID,
          senderName: OFFICIAL_ACCOUNT_NAME,
          type: 'system',
          text: `${OFFICIAL_ACCOUNT_NAME}: ${clean}`,
          createdAt: ann.createdAt,
        };
        room.messages.push(sysMsg);
        if (room.messages.length > 120) room.messages.shift();
        broadcastRoom(room.id, { type: 'room:message', message: sysMsg });
      }
      res.json({ ok: true, announcement: ann });
      return;
    }

    if (action === 'ban') {
      const cleanTarget = String(targetUid || '').slice(0, 128);
      if (!cleanTarget) {
        res.status(400).json({ error: 'Target UID required' });
        return;
      }
      applyBan(cleanTarget, String(reason || 'Suspended by Official SAANU').slice(0, 120), OFFICIAL_ACCOUNT_UID);
      if (reportId) {
        const found = safetyReports.find((r) => r.id === String(reportId));
        if (found) found.dismissed = true;
      }
      res.json({ ok: true });
      return;
    }

    if (action === 'unban') {
      const cleanTarget = String(targetUid || '').slice(0, 128);
      bannedUsers.delete(cleanTarget);
      reportsByTarget.delete(cleanTarget);
      res.json({ ok: true });
      return;
    }

    if (action === 'dismiss_report') {
      const found = safetyReports.find((r) => r.id === String(reportId || ''));
      if (found) found.dismissed = true;
      res.json({ ok: true });
      return;
    }

    if (action === 'lock_room' || action === 'unlock_room') {
      const room = rooms.get(String(roomId || ''));
      if (!room) {
        res.status(404).json({ error: 'Room not found' });
        return;
      }
      room.isLocked = action === 'lock_room';
      broadcastRoom(room.id, { type: 'room:state', room: serializeRoom(room) });
      broadcastAll({ type: 'rooms:list', rooms: Array.from(rooms.values()).map(serializeRoom) });
      res.json({ ok: true });
      return;
    }

    if (action === 'clear_seats') {
      const room = rooms.get(String(roomId || ''));
      if (!room) {
        res.status(404).json({ error: 'Room not found' });
        return;
      }
      room.seats = room.seats.filter((s) => s.userId === room.ownerId);
      broadcastRoom(room.id, { type: 'room:state', room: serializeRoom(room) });
      broadcastAll({ type: 'rooms:list', rooms: Array.from(rooms.values()).map(serializeRoom) });
      res.json({ ok: true });
      return;
    }

    if (action === 'room_alert') {
      const room = rooms.get(String(roomId || ''));
      const clean = String(text || '').trim().slice(0, 240);
      if (!room || !clean) {
        res.status(400).json({ error: 'Room and message required' });
        return;
      }
      const sysMsg: ChatMsg = {
        id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        roomId: room.id,
        senderId: OFFICIAL_ACCOUNT_UID,
        senderName: OFFICIAL_ACCOUNT_NAME,
        type: 'system',
        text: `[OFFICIAL] ${clean}`,
        createdAt: new Date().toISOString(),
      };
      room.messages.push(sysMsg);
      if (room.messages.length > 120) room.messages.shift();
      broadcastRoom(room.id, { type: 'room:message', message: sysMsg });
      res.json({ ok: true });
      return;
    }

    if (action === 'reply_ticket') {
      const found = officialTickets.find((t) => t.id === String(ticketId || ''));
      const clean = String(text || '').trim().slice(0, 300);
      if (!found || !clean) {
        res.status(400).json({ error: 'Ticket and reply text required' });
        return;
      }
      found.reply = clean;
      found.repliedAt = new Date().toISOString();
      res.json({ ok: true, ticket: found });
      return;
    }

    if (action === 'approve_topup' || action === 'reject_topup') {
      const orderId = String(req.body?.orderId || '');
      const order = topupOrders.find((o) => o.id === orderId);
      if (!order) {
        res.status(404).json({ error: 'Top-up order not found' });
        return;
      }
      if (order.status !== 'pending') {
        res.status(400).json({ error: `Order already ${order.status}` });
        return;
      }
      order.status = action === 'approve_topup' ? 'approved' : 'rejected';
      order.resolvedAt = new Date().toISOString();
      res.json({ ok: true, order });
      return;
    }

    res.status(400).json({ error: 'Unsupported control action' });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 520_000 });

  wss.on('connection', (ws) => {
    sendJson(ws, {
      type: 'init',
      rooms: Array.from(rooms.values()).map(serializeRoom),
      presence: getPresenceList(),
    });

    ws.on('message', (raw) => {
      // Rate limit against spam/flood attacks (max 30 events per 5s window)
      const now = Date.now();
      let rl = rateLimitBySocket.get(ws);
      if (!rl || now - rl.windowStart > 5000) {
        rl = { windowStart: now, count: 0, lastMsgAt: rl?.lastMsgAt || 0 };
        rateLimitBySocket.set(ws, rl);
      }
      rl.count += 1;
      if (rl.count > 30) {
        sendJson(ws, { type: 'error', message: 'Slow down! Too many requests.' });
        return;
      }

      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      const type = String(msg.type || '');

        if (type === 'auth:hello') {
          const user = (msg.user || {}) as Record<string, unknown>;
          const uid = String(user.uid || '').slice(0, 128);
          if (!uid) return;
          const ban = bannedUsers.get(uid);
          if (ban) {
            sendJson(ws, {
              type: 'user:banned',
              reason: ban.reason,
              bannedAt: ban.bannedAt,
            });
            return;
          }
          const info: ClientInfo = {
          ws,
          uid,
          displayName: String(user.displayName || 'Player').slice(0, 40),
          handle: String(user.handle || 'player').slice(0, 32),
          avatarEmoji: String(user.avatarEmoji || '🦊').slice(0, 16),
          avatarColor: String(user.avatarColor || '#0ea5e9').slice(0, 32),
          avatarPhotoUrl: user.avatarPhotoUrl ? String(user.avatarPhotoUrl).slice(0, 500) : '',
          avatarFrame: String(user.avatarFrame || 'none').slice(0, 20),
          vipTier: String(user.vipTier || 'none').slice(0, 20),
          level: Number(user.level) || 1,
          country: String(user.country || 'Global').slice(0, 40),
          bio: String(user.bio || '').slice(0, 160),
          rankingScore: Number(user.rankingScore) || 0,
          wins: Number(user.wins) || 0,
          currentRoomId: clientsBySocket.get(ws)?.currentRoomId || null,
          currentSpyRoomId: clientsBySocket.get(ws)?.currentSpyRoomId || null,
          safeChatFilter: user.safeChatFilter !== false,
          email: user.email ? String(user.email).trim().slice(0, 160) : undefined,
        };
        clientsBySocket.set(ws, info);
        knownProfiles.set(uid, {
          uid: info.uid,
          displayName: info.displayName,
          handle: info.handle,
          avatarEmoji: info.avatarEmoji,
          avatarColor: info.avatarColor,
          avatarPhotoUrl: info.avatarPhotoUrl,
          avatarFrame: info.avatarFrame,
          vipTier: info.vipTier,
          level: info.level,
          country: info.country,
          bio: info.bio,
          rankingScore: info.rankingScore,
          wins: info.wins,
        });
        broadcastAll({ type: 'presence:list', presence: getPresenceList() });
        broadcastRoomsAffectedByUser(info.uid);
        return;
      }

      const client = clientsBySocket.get(ws);
      if (!client) return;

      const existingBan = bannedUsers.get(client.uid);
      if (existingBan) {
        sendJson(ws, {
          type: 'user:banned',
          reason: existingBan.reason,
          bannedAt: existingBan.bannedAt,
        });
        return;
      }

      if (type === 'room:ban') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        const targetUid = String(msg.targetUid || '').slice(0, 128);
        if (!room || !targetUid || targetUid === client.uid) return;
        const actorRole = roleInRoom(room, client.uid);
        if (actorRole !== 'owner') {
          sendJson(ws, { type: 'error', message: 'Only the room owner can ban a user.' });
          return;
        }
        if (targetUid === room.ownerId || isProtectedOwner(targetUid)) {
          room.seats = room.seats.filter((s) => s.userId !== targetUid);
          if (!room.mutedUserIds.includes(targetUid)) room.mutedUserIds.push(targetUid);
          broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) });
          return;
        }
        const reason = String(msg.reason || 'Banned by room owner for abuse / safety violation').slice(0, 120);
        applyBan(targetUid, reason, client.uid);
        const banMsg: ChatMsg = {
          id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          roomId,
          senderId: 'system',
          senderName: 'Safety Shield',
          type: 'system',
          text: `A user was removed & suspended (${reason}).`,
          createdAt: new Date().toISOString(),
        };
        room.messages.push(banMsg);
        if (room.messages.length > 120) room.messages.shift();
        broadcastRoom(roomId, { type: 'room:message', message: banMsg });
        return;
      }

      if (type === 'room:join') {
        const roomId = String(msg.roomId || '');
        const room = rooms.get(roomId);
        if (!room) return;
        const joinRole = roleInRoom(room, client.uid);
        const isHost = joinRole === 'owner';
        if (room.isLocked && joinRole === 'member') {
          if (!room.password || String(msg.password || '') !== room.password) {
            sendJson(ws, { type: 'error', message: room.password ? 'Incorrect room password.' : 'This room is locked by the host.' });
            return;
          }
        }
        if (client.currentRoomId && client.currentRoomId !== roomId) {
          removeClientFromRoom(client);
        }
        client.currentRoomId = roomId;
        room.listenerIds.add(client.uid);

        // Auto-seat room owner on locked main host seat (seat 0)
        if (isHost && !room.seats.some((s) => s.userId === client.uid) && !room.seats.some((s) => s.seatIndex === 0)) {
          room.seats.push({
            seatIndex: 0,
            userId: client.uid,
            displayName: client.displayName,
            avatarEmoji: client.avatarEmoji,
            avatarColor: client.avatarColor,
            avatarPhotoUrl: client.avatarPhotoUrl,
            avatarFrame: client.avatarFrame,
            vipTier: client.vipTier,
            muted: false,
            speaking: false,
            role: 'owner',
          });
          room.seats.sort((a, b) => a.seatIndex - b.seatIndex);
        }

        const sysMsg: ChatMsg = {
          id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          roomId,
          senderId: 'system',
          senderName: 'ITACHI WORLD',
          type: 'system',
          text: `${client.displayName} joined the room.`,
          createdAt: new Date().toISOString(),
        };
        room.messages.push(sysMsg);
        if (room.messages.length > 120) room.messages.shift();

        sendJson(ws, {
          type: 'room:joined',
          room: serializeRoom(room),
          messages: room.messages.slice(-80),
        });
        broadcastRoom(roomId, { type: 'room:message', message: sysMsg });
        broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) }, client.uid);
        broadcastRoom(roomId, { type: 'room:peer-joined', roomId, uid: client.uid, displayName: client.displayName }, client.uid);
        broadcastAll({ type: 'rooms:list', rooms: Array.from(rooms.values()).map(serializeRoom) });
        broadcastAll({ type: 'presence:list', presence: getPresenceList() });
        return;
      }

      if (type === 'room:leave') {
        removeClientFromRoom(client);
        broadcastAll({ type: 'presence:list', presence: getPresenceList() });
        return;
      }

      if (type === 'room:seat:take') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        if (!room) return;
        const seatIndex = Number(msg.seatIndex);
        if (Number.isNaN(seatIndex) || seatIndex < 0 || seatIndex >= room.maxSeats) return;

        // Seat 0 is strictly fixed for the Room Owner; Seat 1 (partner seat) is reserved for Admins (who may also move anywhere else).
        const isRoomOwner = client.uid === room.ownerId;
        const isRoomAdmin = room.moderatorIds.includes(client.uid);
        if (!isRoomOwner && !isRoomAdmin && !isRoomOwnerOrAdminOnline(room)) {
          sendJson(ws, { type: 'error', message: 'Room is closed. Wait until the Owner or an Admin comes online.' });
          return;
        }
        const existingSeat = room.seats.find((s) => s.userId === client.uid);
        if (isRoomOwner) {
          if (existingSeat && existingSeat.seatIndex !== seatIndex) {
            sendJson(ws, { type: 'error', message: 'Owner seat #1 is fixed and cannot be changed.' });
            return;
          }
          if (!existingSeat && seatIndex !== 0) {
            sendJson(ws, { type: 'error', message: 'Room owner is fixed on the top Owner seat.' });
            return;
          }
        } else {
          if (seatIndex === 0) {
            sendJson(ws, { type: 'error', message: 'Top seat #1 is fixed for the Room Owner only.' });
            return;
          }
          if (seatIndex === 1 && !isRoomAdmin) {
            sendJson(ws, { type: 'error', message: 'Partner seat beside Owner is reserved for Room Admins.' });
            return;
          }
        }

        if ((room.lockedSeatIndices || []).includes(seatIndex)) {
          sendJson(ws, { type: 'error', message: 'This seat is closed by the room owner or admin.' });
          return;
        }
        if (room.seats.some((s) => s.seatIndex === seatIndex && s.userId !== client.uid)) {
          sendJson(ws, { type: 'error', message: 'That seat is already taken.' });
          return;
        }
        room.seats = room.seats.filter((s) => s.userId !== client.uid);
        room.seats.push({
          seatIndex,
          userId: client.uid,
          displayName: client.displayName,
          avatarEmoji: client.avatarEmoji,
          avatarColor: client.avatarColor,
          avatarPhotoUrl: client.avatarPhotoUrl,
          avatarFrame: client.avatarFrame,
          vipTier: client.vipTier,
          muted: room.mutedUserIds.includes(client.uid) || (room.mutedSeatIndices || []).includes(seatIndex),
          speaking: false,
          role: roleInRoom(room, client.uid),
        });
        room.seats.sort((a, b) => a.seatIndex - b.seatIndex);
        broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) });
        broadcastAll({ type: 'rooms:list', rooms: Array.from(rooms.values()).map(serializeRoom) });
        return;
      }

      if (type === 'room:seat:leave') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        if (!room) return;
        if (client.uid === room.ownerId) {
          sendJson(ws, { type: 'error', message: 'Owner seat is locked while you are in the room.' });
          return;
        }
        room.seats = room.seats.filter((s) => s.userId !== client.uid);
        broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) });
        broadcastAll({ type: 'rooms:list', rooms: Array.from(rooms.values()).map(serializeRoom) });
        return;
      }

      if (type === 'room:mic') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        if (!room) return;
        const seat = room.seats.find((s) => s.userId === client.uid);
        if (!seat) return;
        if (room.mutedUserIds.includes(client.uid)) {
          seat.muted = true;
          seat.speaking = false;
        } else {
          seat.muted = Boolean(msg.muted);
          seat.speaking = !seat.muted && Boolean(msg.speaking);
        }
        broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) });
        return;
      }

      if (type === 'room:message') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        if (!room) return;
        const rawType = String(msg.msgType || 'text');
        const msgType = ['text', 'emoji', 'image'].includes(rawType)
          ? (rawType as 'text' | 'emoji' | 'image')
          : 'text';
        const rawImage = typeof msg.imageUrl === 'string' ? msg.imageUrl.trim() : '';
        const validImage =
          msgType === 'image' &&
          rawImage.length <= 460_000 &&
          /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(rawImage)
            ? rawImage
            : '';
        if (msgType === 'image' && !validImage) return;
        const actorRole = roleInRoom(room, client.uid);
        if (actorRole === 'member' && !isRoomOwnerOrAdminOnline(room)) {
          sendJson(ws, { type: 'error', message: 'Room is closed. Wait until the Owner or an Admin comes online.' });
          return;
        }
        if (actorRole === 'member' && msgType === 'image' && room.banPhoto) {
          sendJson(ws, { type: 'error', message: 'Photo chatting is disabled by the host.' });
          return;
        }
        if (actorRole === 'member' && msgType !== 'image' && room.banText) {
          sendJson(ws, { type: 'error', message: 'Text chatting is paused by the host.' });
          return;
        }
        const rawText = String(msg.text || '');
        const hasAbuse = msgType !== 'image' && containsAbuse(rawText);
        if (hasAbuse && actorRole !== 'owner') {
          const strikes = (abuseStrikesByUser.get(client.uid) || 0) + 1;
          abuseStrikesByUser.set(client.uid, strikes);
          if (strikes >= 3) {
            if (!room.mutedUserIds.includes(client.uid)) room.mutedUserIds.push(client.uid);
            const seat = room.seats.find((s) => s.userId === client.uid);
            if (seat) {
              seat.muted = true;
              seat.speaking = false;
            }
            broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) });
            sendJson(ws, {
              type: 'error',
              message: 'Auto-muted for repeated abusive language.',
            });
            const warnMsg: ChatMsg = {
              id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              roomId,
              senderId: 'system',
              senderName: 'Safety Shield',
              type: 'system',
              text: `${client.displayName} was auto-muted for abusive language.`,
              createdAt: new Date().toISOString(),
            };
            room.messages.push(warnMsg);
            if (room.messages.length > 120) room.messages.shift();
            broadcastRoom(roomId, { type: 'room:message', message: warnMsg });
            return;
          }
          sendJson(ws, {
            type: 'error',
            message: `Abusive language blocked (Warning ${strikes}/3 — auto-mute at 3).`,
          });
        }
        const cleanText =
          msgType === 'image'
            ? filterText(String(msg.text || 'Photo'), true) || 'Photo'
            : filterText(rawText, true);
        if (!cleanText && !validImage) return;
        const chatMsg: ChatMsg = {
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          roomId,
          senderId: client.uid,
          senderName: client.displayName,
          senderEmoji: client.avatarEmoji,
          senderColor: client.avatarColor,
          type: msgType,
          text: cleanText,
          ...(validImage ? { imageUrl: validImage } : {}),
          createdAt: new Date().toISOString(),
        };
        room.messages.push(chatMsg);
        if (room.messages.length > 120) room.messages.shift();
        broadcastRoom(roomId, { type: 'room:message', message: chatMsg });
        return;
      }

      if (type === 'room:gift') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        if (!room) return;
        if (roleInRoom(room, client.uid) === 'member' && !isRoomOwnerOrAdminOnline(room)) {
          sendJson(ws, { type: 'error', message: 'Room is closed. Wait until the Owner or an Admin comes online.' });
          return;
        }
        const gVal = Math.max(0, Math.min(100000, Number(msg.giftValue) || 0));
        const giftMsg: ChatMsg = {
          id: `gift-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          roomId,
          senderId: client.uid,
          senderName: client.displayName,
          senderEmoji: client.avatarEmoji,
          senderColor: client.avatarColor,
          type: 'gift',
          text: `sent ${String(msg.giftName || 'a gift').slice(0, 40)}`,
          giftId: String(msg.giftId || '').slice(0, 40),
          giftEmoji: String(msg.giftEmoji || '🎁').slice(0, 12),
          giftValue: gVal,
          recipientName: String(msg.recipientName || 'Everyone').slice(0, 40),
          createdAt: new Date().toISOString(),
        };
        if (gVal > 0) {
          room.contributions = room.contributions || {};
          const prev = room.contributions[client.uid];
          room.contributions[client.uid] = {
            uid: client.uid,
            name: client.displayName,
            emoji: client.avatarEmoji,
            color: client.avatarColor,
            photoUrl: client.avatarPhotoUrl,
            total: (prev?.total || 0) + gVal,
          };
          room.expToday = (room.expToday || 0) + Math.max(1, Math.floor(gVal / 20));
          if (room.pk && room.pk.active && room.pk.endsAt > Date.now() && room.pk.rule === 'gifts') {
            const seat = room.seats.find((s) => s.userId === client.uid);
            if (!seat || seat.seatIndex % 2 === 0) room.pk.scoreA += gVal;
            else room.pk.scoreB += gVal;
          }
        }
        room.messages.push(giftMsg);
        if (room.messages.length > 120) room.messages.shift();
        if (gVal > 0 && room.roomTier === 'advanced') savePermanentRooms();
        broadcastRoom(roomId, { type: 'room:message', message: giftMsg });
        broadcastRoom(roomId, { type: 'room:gift-fx', gift: giftMsg });
        broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) });
        return;
      }

      if (type === 'room:reaction') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        if (room && roleInRoom(room, client.uid) === 'member' && !isRoomOwnerOrAdminOnline(room)) {
          sendJson(ws, { type: 'error', message: 'Room is closed. Wait until the Owner or an Admin comes online.' });
          return;
        }
        const emoji = String(msg.emoji || '🎉').slice(0, 10);
        const stickerId = typeof msg.stickerId === 'string' ? msg.stickerId.slice(0, 32) : undefined;
        broadcastRoom(roomId, {
          type: 'room:reaction',
          emoji,
          ...(stickerId ? { stickerId } : {}),
          senderUid: client.uid,
          senderName: client.displayName,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        });
        return;
      }

      if (type === 'room:settings') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        if (!room) return;
        const actorRole = roleInRoom(room, client.uid);
        if (actorRole === 'member') {
          sendJson(ws, { type: 'error', message: 'Only the room owner or admin can update settings.' });
          return;
        }
        const patch = (msg.patch || {}) as Record<string, unknown>;
        const logChanges: string[] = [];
        if (typeof patch.title === 'string' && patch.title.trim().length >= 2) {
          room.title = patch.title.trim().slice(0, 60);
          logChanges.push(`renamed room to "${room.title}"`);
        }
        if ('coverUrl' in patch) {
          const validCover = isValidRoomCoverDataUrl(patch.coverUrl);
          if (validCover !== undefined) {
            room.coverUrl = validCover || undefined;
            logChanges.push(validCover ? 'updated room DP' : 'removed room DP');
          }
        }
        if (typeof patch.announcement === 'string') {
          room.announcement = patch.announcement.trim().slice(0, 160);
          logChanges.push('updated announcement');
        }
        if (typeof patch.mode === 'string' && ['normal', 'auction', 'video', 'games'].includes(patch.mode)) {
          room.mode = patch.mode as RoomState['mode'];
          logChanges.push(`set mode to ${patch.mode}`);
        }
        if (typeof patch.category === 'string' && ['party', 'music', 'game', 'chill'].includes(patch.category)) {
          room.category = patch.category as RoomCategory;
          logChanges.push(`set tag to ${patch.category}`);
        }
        if (typeof patch.backgroundTheme === 'string' && ['dynamic', 'midnight', 'ocean', 'royal', 'sunset'].includes(patch.backgroundTheme)) {
          room.backgroundTheme = patch.backgroundTheme as RoomState['backgroundTheme'];
          logChanges.push(`changed background to ${patch.backgroundTheme}`);
        }
        if (typeof patch.highQuality === 'boolean') room.highQuality = patch.highQuality;
        if (typeof patch.partnerSeatEnabled === 'boolean') room.partnerSeatEnabled = patch.partnerSeatEnabled;
        if (typeof patch.banText === 'boolean') {
          room.banText = patch.banText;
          logChanges.push(patch.banText ? 'paused text chat' : 'enabled text chat');
        }
        if (typeof patch.banPhoto === 'boolean') {
          room.banPhoto = patch.banPhoto;
          logChanges.push(patch.banPhoto ? 'paused photos' : 'enabled photos');
        }
        if (typeof patch.banRedPacket === 'boolean') {
          room.banRedPacket = patch.banRedPacket;
          logChanges.push(patch.banRedPacket ? 'paused red packets' : 'enabled red packets');
        }
        if (typeof patch.manageEvent === 'boolean' && actorRole === 'owner') room.manageEvent = patch.manageEvent;
        if (typeof patch.membershipFee === 'number') {
          room.membershipFee = Math.max(0, Math.min(50000, Math.floor(patch.membershipFee)));
        }
        if (patch.passwordEnabled === false) {
          room.password = undefined;
          room.isLocked = false;
          logChanges.push('removed room password');
        } else if (patch.passwordEnabled === true && typeof patch.password === 'string') {
          const pin = patch.password.replace(/\D/g, '').slice(0, 6);
          if (pin.length >= 4) {
            room.password = pin;
            room.isLocked = true;
            logChanges.push('updated room password');
          }
        }
        if (logChanges.length > 0) {
          room.operationLog = room.operationLog || [];
          room.operationLog.unshift({
            id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            actor: client.displayName,
            action: logChanges.join(', '),
            createdAt: new Date().toISOString(),
          });
          if (room.operationLog.length > 30) room.operationLog.pop();
        }
        if (room.roomTier === 'advanced') savePermanentRooms();
        broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) });
        broadcastAll({ type: 'rooms:list', rooms: Array.from(rooms.values()).map(serializeRoom) });
        return;
      }

      if (type === 'room:redpacket:send') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        if (!room) return;
        if (roleInRoom(room, client.uid) === 'member' && !isRoomOwnerOrAdminOnline(room)) {
          sendJson(ws, { type: 'error', message: 'Room is closed. Wait until the Owner or an Admin comes online.' });
          return;
        }
        if (room.banRedPacket && roleInRoom(room, client.uid) === 'member') {
          sendJson(ws, { type: 'error', message: 'Red Packets are disabled in this room.' });
          return;
        }
        const amount = Math.max(50, Math.min(100000, Math.floor(Number(msg.amount) || 600)));
        const count = Math.max(1, Math.min(20, Math.floor(Number(msg.count) || 5)));
        const kind = msg.kind === 'code' ? 'code' : 'normal';
        const message = filterText(String(msg.message || 'Best wishes!'), client.safeChatFilter).slice(0, 50);
        const packet = {
          id: `rp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          senderUid: client.uid,
          senderName: client.displayName,
          senderEmoji: client.avatarEmoji,
          amount,
          count,
          kind: kind as 'normal' | 'code',
          message,
          expiresAt: Date.now() + 90_000,
          claimedBy: [],
        };
        room.redPacket = packet;
        room.contributions = room.contributions || {};
        const prev = room.contributions[client.uid];
        room.contributions[client.uid] = {
          uid: client.uid,
          name: client.displayName,
          emoji: client.avatarEmoji,
          color: client.avatarColor,
          photoUrl: client.avatarPhotoUrl,
          total: (prev?.total || 0) + amount,
        };
        const rpMsg: ChatMsg = {
          id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          roomId,
          senderId: 'system',
          senderName: 'system',
          type: 'system',
          text: `${client.displayName} dropped a ${amount.toLocaleString()} Gold Red Packet! Tap the envelope to grab 🧧`,
          createdAt: new Date().toISOString(),
        };
        room.messages.push(rpMsg);
        if (room.messages.length > 120) room.messages.shift();
        broadcastRoom(roomId, { type: 'room:message', message: rpMsg });
        broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) });
        broadcastRoom(roomId, { type: 'room:redpacket', packet });
        return;
      }

      if (type === 'room:redpacket:grab') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        if (!room || !room.redPacket) return;
        if (roleInRoom(room, client.uid) === 'member' && !isRoomOwnerOrAdminOnline(room)) {
          sendJson(ws, { type: 'error', message: 'Room is closed. Wait until the Owner or an Admin comes online.' });
          return;
        }
        const p = room.redPacket;
        if (p.id !== String(msg.packetId || '') || p.expiresAt <= Date.now()) {
          sendJson(ws, { type: 'error', message: 'Red Packet has expired.' });
          return;
        }
        if (p.claimedBy.includes(client.uid)) {
          sendJson(ws, { type: 'error', message: 'You already grabbed this Red Packet.' });
          return;
        }
        if (p.claimedBy.length >= p.count) {
          sendJson(ws, { type: 'error', message: 'All Red Packets were already claimed.' });
          return;
        }
        p.claimedBy.push(client.uid);
        const share = Math.max(10, Math.floor(p.amount / p.count));
        sendJson(ws, { type: 'room:redpacket:reward', amount: share, senderName: p.senderName });
        const cMsg: ChatMsg = {
          id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          roomId,
          senderId: 'system',
          senderName: 'system',
          type: 'system',
          text: `${client.displayName} grabbed ${share.toLocaleString()} Gold from ${p.senderName}'s Red Packet 🧧`,
          createdAt: new Date().toISOString(),
        };
        room.messages.push(cMsg);
        if (room.messages.length > 120) room.messages.shift();
        if (p.claimedBy.length >= p.count) room.redPacket = null;
        broadcastRoom(roomId, { type: 'room:message', message: cMsg });
        broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) });
        return;
      }

      if (type === 'room:pk') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        if (!room) return;
        const action = String(msg.action || '');
        if (action === 'start') {
          if (roleInRoom(room, client.uid) === 'member') {
            sendJson(ws, { type: 'error', message: 'Only owner or admin can start a PK Battle.' });
            return;
          }
          const pkMode = msg.mode === 'multi' || msg.mode === 'clash' ? msg.mode : '1v1';
          const pkRule = msg.rule === 'votes' ? 'votes' : 'gifts';
          const durationMin = [3, 5, 10, 25].includes(Number(msg.durationMin)) ? Number(msg.durationMin) : 5;
          room.pk = {
            active: true,
            mode: pkMode,
            rule: pkRule,
            endsAt: Date.now() + durationMin * 60_000,
            scoreA: 0,
            scoreB: 0,
            labelA: 'Red Team',
            labelB: 'Blue Team',
          };
          const pkMsg: ChatMsg = {
            id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            roomId,
            senderId: 'system',
            senderName: 'system',
            type: 'system',
            text: `PK Battle started! (${pkMode.toUpperCase()} · ${durationMin} min · ${pkRule === 'gifts' ? 'By Gifts' : 'By Votes'})`,
            createdAt: new Date().toISOString(),
          };
          room.messages.push(pkMsg);
          if (room.messages.length > 120) room.messages.shift();
          broadcastRoom(roomId, { type: 'room:message', message: pkMsg });
        } else if (action === 'vote' && room.pk && room.pk.active && room.pk.endsAt > Date.now()) {
          if (msg.side === 'B') room.pk.scoreB += 10;
          else room.pk.scoreA += 10;
        } else if (action === 'end') {
          room.pk = null;
        }
        broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) });
        return;
      }

      if (type === 'room:moderate') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        if (!room) return;
        const actorRole = roleInRoom(room, client.uid);
        const action = String(msg.action || '');
        const targetUid = String(msg.targetUid || '');
        const allowMemberVideo = action === 'video' && !room.isLocked;
        if (actorRole === 'member' && !allowMemberVideo) {
          sendJson(ws, { type: 'error', message: 'Only the room owner or moderator can do that.' });
          return;
        }

        if (action === 'lock') {
          room.isLocked = Boolean(msg.value);
        } else if (action === 'announcement') {
          room.announcement = String(msg.value || '').trim().slice(0, 160);
        } else if (action === 'promote' && actorRole === 'owner' && targetUid) {
          if (!room.moderatorIds.includes(targetUid) && room.moderatorIds.length < 10) {
            room.moderatorIds.push(targetUid);
            const seat = room.seats.find((s) => s.userId === targetUid);
            if (seat) seat.role = 'moderator';
          }
        } else if (action === 'demote' && actorRole === 'owner' && targetUid) {
          room.moderatorIds = room.moderatorIds.filter((id) => id !== targetUid);
          const seat = room.seats.find((s) => s.userId === targetUid);
          if (seat) seat.role = 'member';
        } else if (action === 'mute' && targetUid && targetUid !== room.ownerId) {
          if (!room.mutedUserIds.includes(targetUid)) {
            room.mutedUserIds.push(targetUid);
          } else {
            room.mutedUserIds = room.mutedUserIds.filter((id) => id !== targetUid);
          }
          const seat = room.seats.find((s) => s.userId === targetUid);
          if (seat) seat.muted = room.mutedUserIds.includes(targetUid);
        } else if (action === 'kick' && targetUid && targetUid !== room.ownerId) {
          room.seats = room.seats.filter((s) => s.userId !== targetUid);
        } else if (action === 'lockSeat') {
          const payload = (msg.value || {}) as { seatIndex?: number; locked?: boolean };
          const seatIdx = Number(payload.seatIndex);
          if (Number.isInteger(seatIdx) && seatIdx >= 1 && seatIdx < room.maxSeats) {
            const list = room.lockedSeatIndices || (room.lockedSeatIndices = []);
            const isCurrentlyLocked = list.includes(seatIdx);
            const nextLocked = typeof payload.locked === 'boolean' ? payload.locked : !isCurrentlyLocked;
            if (nextLocked && !isCurrentlyLocked) {
              list.push(seatIdx);
              list.sort((a, b) => a - b);
              room.seats = room.seats.filter((s) => s.seatIndex !== seatIdx || s.userId === room.ownerId);
            } else if (!nextLocked && isCurrentlyLocked) {
              room.lockedSeatIndices = list.filter((i) => i !== seatIdx);
            }
            const seatMsg: ChatMsg = {
              id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              roomId,
              senderId: 'system',
              senderName: 'system',
              type: 'system',
              text: `${actorRole === 'owner' ? 'Owner' : 'Admin'} ${nextLocked ? 'closed' : 'opened'} seat #${seatIdx + 1}`,
              createdAt: new Date().toISOString(),
            };
            room.messages.push(seatMsg);
            if (room.messages.length > 120) room.messages.shift();
            broadcastRoom(roomId, { type: 'room:message', message: seatMsg });
          }
        } else if (action === 'muteSeat') {
          const payload = (msg.value || {}) as { seatIndex?: number; muted?: boolean };
          const seatIdx = Number(payload.seatIndex);
          if (Number.isInteger(seatIdx) && seatIdx >= 1 && seatIdx < room.maxSeats) {
            const list = room.mutedSeatIndices || (room.mutedSeatIndices = []);
            const isCurrentlyMuted = list.includes(seatIdx);
            const nextMuted = typeof payload.muted === 'boolean' ? payload.muted : !isCurrentlyMuted;
            if (nextMuted && !isCurrentlyMuted) {
              list.push(seatIdx);
              list.sort((a, b) => a - b);
            } else if (!nextMuted && isCurrentlyMuted) {
              room.mutedSeatIndices = list.filter((i) => i !== seatIdx);
            }
            const seat = room.seats.find((s) => s.seatIndex === seatIdx);
            if (seat && seat.userId !== room.ownerId) {
              seat.muted = nextMuted;
            }
            const seatMsg: ChatMsg = {
              id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              roomId,
              senderId: 'system',
              senderName: 'system',
              type: 'system',
              text: `${actorRole === 'owner' ? 'Owner' : 'Admin'} ${nextMuted ? 'muted' : 'unmuted'} seat #${seatIdx + 1}`,
              createdAt: new Date().toISOString(),
            };
            room.messages.push(seatMsg);
            if (room.messages.length > 120) room.messages.shift();
            broadcastRoom(roomId, { type: 'room:message', message: seatMsg });
          }
        } else if (action === 'inviteSeat') {
          const payload = (msg.value || {}) as { seatIndex?: number; targetName?: string };
          const seatIdx = Number(payload.seatIndex);
          const targetName = String(payload.targetName || 'guest').trim().slice(0, 40) || 'guest';
          if (Number.isInteger(seatIdx) && seatIdx >= 1 && seatIdx < room.maxSeats) {
            const inviteMsg: ChatMsg = {
              id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              roomId,
              senderId: 'system',
              senderName: 'system',
              type: 'system',
              text: `${actorRole === 'owner' ? 'Owner' : 'Admin'} invited ${targetName} to seat #${seatIdx + 1}`,
              createdAt: new Date().toISOString(),
            };
            room.messages.push(inviteMsg);
            if (room.messages.length > 120) room.messages.shift();
            broadcastRoom(roomId, { type: 'room:message', message: inviteMsg });
          }
        } else if (action === 'mode') {
          const nextMode = String(msg.value || '');
          if (['normal', 'auction', 'video', 'games'].includes(nextMode)) {
            room.mode = nextMode as RoomState['mode'];
            const modeMsg: ChatMsg = {
              id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              roomId,
              senderId: 'system',
              senderName: 'system',
              type: 'system',
              text: `${actorRole === 'owner' ? 'Owner' : 'Admin'} changed the mode`,
              createdAt: new Date().toISOString(),
            };
            room.messages.push(modeMsg);
            if (room.messages.length > 120) room.messages.shift();
            broadcastRoom(roomId, { type: 'room:message', message: modeMsg });
          }
        } else if (action === 'category') {
          const nextCat = String(msg.value || '');
          if (['party', 'music', 'game', 'chill'].includes(nextCat)) {
            room.category = nextCat as RoomCategory;
            const tagMsg: ChatMsg = {
              id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              roomId,
              senderId: 'system',
              senderName: 'system',
              type: 'system',
              text: `${actorRole === 'owner' ? 'Owner' : 'Admin'} changed the tag`,
              createdAt: new Date().toISOString(),
            };
            room.messages.push(tagMsg);
            if (room.messages.length > 120) room.messages.shift();
            broadcastRoom(roomId, { type: 'room:message', message: tagMsg });
          }
        } else if (action === 'video') {
          const v = (msg.value || {}) as { url?: string; title?: string };
          room.videoUrl = String(v.url || '').trim().slice(0, 180) || undefined;
          room.videoTitle = String(v.title || '').trim().slice(0, 80) || undefined;
          const vMsg: ChatMsg = {
            id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            roomId,
            senderId: 'system',
            senderName: 'system',
            type: 'system',
            text: room.videoUrl ? `Added a video to watch together` : `Cleared the room video`,
            createdAt: new Date().toISOString(),
          };
          room.messages.push(vMsg);
          if (room.messages.length > 120) room.messages.shift();
          broadcastRoom(roomId, { type: 'room:message', message: vMsg });
        } else if (action === 'auctionSubMode') {
          room.auctionSubMode = msg.value === 'relationship' ? 'relationship' : 'bidding';
        } else if (action === 'auctionRelationship') {
          room.auctionRelationship = String(msg.value || '').trim().slice(0, 40);
        } else if (action === 'auctionPrice') {
          room.auctionPrice = Math.max(0, Math.min(999999, Number(msg.value) || 0));
          room.auctionTopBidder = '';
        }
        if (room.roomTier === 'advanced') savePermanentRooms();
        broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) });
        broadcastAll({ type: 'rooms:list', rooms: Array.from(rooms.values()).map(serializeRoom) });
        return;
      }

      if (type === 'room:follow') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        if (!room) return;
        const list = room.followerIds || (room.followerIds = []);
        const idx = list.indexOf(client.uid);
        if (idx >= 0) {
          list.splice(idx, 1);
        } else {
          list.push(client.uid);
          room.expToday = (room.expToday || 0) + 1;
        }
        if (room.roomTier === 'advanced') savePermanentRooms();
        broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) });
        broadcastAll({ type: 'rooms:list', rooms: Array.from(rooms.values()).map(serializeRoom) });
        return;
      }

      if (type === 'room:member:join') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        if (!room) return;
        const list = room.memberIds || (room.memberIds = [room.ownerId]);
        if (!list.includes(client.uid)) {
          list.push(client.uid);
          room.expToday = (room.expToday || 0) + 2;
          const joinMsg: ChatMsg = {
            id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            roomId,
            senderId: 'system',
            senderName: 'system',
            type: 'system',
            text: `${client.displayName} joined ${room.title}!`,
            createdAt: new Date().toISOString(),
          };
          room.messages.push(joinMsg);
          if (room.messages.length > 120) room.messages.shift();
          broadcastRoom(roomId, { type: 'room:message', message: joinMsg });
          if (room.roomTier === 'advanced') savePermanentRooms();
        }
        broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) });
        broadcastAll({ type: 'rooms:list', rooms: Array.from(rooms.values()).map(serializeRoom) });
        return;
      }

      if (type === 'room:auction:bid') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        if (!room) return;
        const amount = Math.max(10, Math.min(999999, Number(msg.amount) || 0));
        if (amount > (room.auctionPrice || 0)) {
          room.auctionPrice = amount;
          room.auctionTopBidder = client.displayName;
          const bidMsg: ChatMsg = {
            id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            roomId,
            senderId: 'system',
            senderName: 'system',
            type: 'system',
            text: `${client.displayName} bid ${amount.toLocaleString()} coins!`,
            createdAt: new Date().toISOString(),
          };
          room.messages.push(bidMsg);
          if (room.messages.length > 120) room.messages.shift();
          broadcastRoom(roomId, { type: 'room:message', message: bidMsg });
          broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) });
        }
        return;
      }

      if (type === 'room:music') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        const room = rooms.get(roomId);
        if (!room) return;
        if (!room.music) {
          room.music = {
            current: null,
            isPlaying: false,
            startedAt: 0,
            queue: [],
            history: [],
            volume: 0.8,
          };
        }
        const m = room.music;
        const action = String(msg.action || '');
        const emitSystem = (text: string) => {
          const sysMsg: ChatMsg = {
            id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            roomId,
            senderId: 'system',
            senderName: 'system',
            type: 'system',
            text,
            createdAt: new Date().toISOString(),
          };
          room.messages.push(sysMsg);
          if (room.messages.length > 120) room.messages.shift();
          broadcastRoom(roomId, { type: 'room:message', message: sysMsg });
        };

        if (action === 'play') {
          const song = sanitizeSong(msg.song, client.displayName);
          if (!song) return;
          if (m.current && m.current.id !== song.id) {
            m.history = [m.current, ...m.history].slice(0, 20);
          }
          m.current = song;
          m.isPlaying = true;
          m.startedAt = Date.now();
          emitSystem(`Now playing: ${song.title} — ${song.artist} (${client.displayName})`);
        } else if (action === 'toggle') {
          if (!m.current) return;
          m.isPlaying = !m.isPlaying;
          if (m.isPlaying) m.startedAt = Date.now();
        } else if (action === 'queue') {
          const song = sanitizeSong(msg.song, client.displayName);
          if (!song) return;
          if (!m.current) {
            m.current = song;
            m.isPlaying = true;
            m.startedAt = Date.now();
            emitSystem(`Now playing: ${song.title} — ${song.artist} (${client.displayName})`);
          } else if (m.queue.length < 40) {
            m.queue.push(song);
          }
        } else if (action === 'remove') {
          const idx = Number(msg.index);
          if (Number.isInteger(idx) && idx >= 0 && idx < m.queue.length) {
            m.queue.splice(idx, 1);
          }
        } else if (action === 'next') {
          if (m.queue.length > 0) {
            if (m.current) m.history = [m.current, ...m.history].slice(0, 20);
            const nextSong = m.queue.shift()!;
            m.current = nextSong;
            m.isPlaying = true;
            m.startedAt = Date.now();
            emitSystem(`Up next: ${nextSong.title} — ${nextSong.artist}`);
          } else {
            m.isPlaying = false;
            m.startedAt = 0;
          }
        } else if (action === 'prev') {
          if (m.history.length > 0) {
            if (m.current) m.queue.unshift(m.current);
            const prevSong = m.history.shift()!;
            m.current = prevSong;
            m.isPlaying = true;
            m.startedAt = Date.now();
          } else if (m.current) {
            m.startedAt = Date.now();
            m.isPlaying = true;
          }
        } else if (action === 'clear') {
          m.current = null;
          m.isPlaying = false;
          m.startedAt = 0;
        } else if (action === 'volume') {
          const vol = Number(msg.volume);
          if (Number.isFinite(vol)) {
            m.volume = Math.max(0, Math.min(1, vol));
          }
        }

        broadcastRoom(roomId, { type: 'room:state', room: serializeRoom(room) });
        return;
      }

      if (type === 'dm:send') {
        const toUid = String(msg.toUid || '').slice(0, 128);
        if (!toUid) return;
        const threadId = makePairId(client.uid, toUid);
        const allowed = ['text', 'emoji', 'gift', 'invite_voice', 'invite_spy'];
        const rawType = String(msg.msgType || 'text');
        const msgType = (allowed.includes(rawType) ? rawType : 'text') as ChatMsg['type'];
        const cleanText = msgType === 'gift'
          ? `sent ${String(msg.giftName || 'a gift').slice(0, 40)}`
          : msgType === 'invite_voice'
          ? "I'm having fun in Voice Room, join me."
          : msgType === 'invite_spy'
          ? "I'm playing Who's the Spy, come and play with me."
          : filterText(String(msg.text || ''), true);
        if (!cleanText) return;
        const chatMsg: ChatMsg = {
          id: `dm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          threadId,
          senderId: client.uid,
          senderName: client.displayName,
          senderEmoji: client.avatarEmoji,
          senderColor: client.avatarColor,
          type: msgType,
          text: cleanText,
          giftId: msg.giftId ? String(msg.giftId).slice(0, 40) : undefined,
          giftEmoji: msg.giftEmoji ? String(msg.giftEmoji).slice(0, 12) : undefined,
          giftValue: msg.giftValue ? Number(msg.giftValue) : undefined,
          inviteRoomId: msg.inviteRoomId ? String(msg.inviteRoomId).slice(0, 64) : undefined,
          inviteRoomTitle: msg.inviteRoomTitle ? String(msg.inviteRoomTitle).slice(0, 80) : undefined,
          inviteMeta: msg.inviteMeta ? String(msg.inviteMeta).slice(0, 80) : undefined,
          inviteThumb: msg.inviteThumb ? String(msg.inviteThumb).slice(0, 300) : undefined,
          createdAt: new Date().toISOString(),
        };
        const arr = dmHistory.get(threadId) || [];
        arr.push(chatMsg);
        if (arr.length > 100) arr.shift();
        dmHistory.set(threadId, arr);

        sendJson(ws, { type: 'dm:message', toUid, message: chatMsg });
        for (const other of clientsBySocket.values()) {
          if (other.uid === toUid && other.ws.readyState === WebSocket.OPEN) {
            sendJson(other.ws, { type: 'dm:message', toUid: client.uid, message: chatMsg });
          }
        }
        return;
      }

      /* === WHO'S THE SPY REALTIME ROOM EVENTS === */
      if (type === 'spy:join') {
        const roomId = String(msg.roomId || '').trim().toUpperCase();
        const room = spyRooms.get(roomId);
        if (!room) {
          sendJson(ws, { type: 'error', message: `Spy room ${roomId} was not found.` });
          return;
        }
        const isHost = room.ownerId === client.uid;
        if (room.isLocked && !isHost) {
          if (!room.password || String(msg.password || '') !== room.password) {
            sendJson(ws, { type: 'error', message: room.password ? 'Incorrect room password.' : 'This Spy room is locked.' });
            return;
          }
        }
        if (client.currentSpyRoomId && client.currentSpyRoomId !== roomId) {
          removeClientFromSpyRoom(client);
        }
        client.currentSpyRoomId = roomId;

        if (!room.seats.some((s) => s.userId === client.uid)) {
          let targetIdx = isHost ? 0 : -1;
          if (targetIdx === -1) {
            for (let i = 0; i < room.maxPlayers; i++) {
              if (!room.seats.some((s) => s.seatIndex === i)) {
                targetIdx = i;
                break;
              }
            }
          }
          if (targetIdx >= 0 && !room.seats.some((s) => s.seatIndex === targetIdx)) {
            room.seats.push({
              seatIndex: targetIdx,
              userId: client.uid,
              displayName: client.displayName,
              avatarEmoji: client.avatarEmoji,
              avatarColor: client.avatarColor,
              avatarPhotoUrl: client.avatarPhotoUrl,
              ready: false,
              muted: false,
              speaking: false,
              isOwner: isHost,
            });
            room.seats.sort((a, b) => a.seatIndex - b.seatIndex);
          }
        }

        const joinPill: SpyMsgState = {
          id: `spypill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          roomId,
          senderId: 'system',
          senderName: 'System',
          type: 'pill',
          text: `${client.displayName} joined the room`,
          createdAt: new Date().toISOString(),
        };
        room.messages.push(joinPill);
        if (room.seats.length >= room.maxPlayers) {
          room.messages.push({
            id: `spyjudge-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            roomId,
            senderId: 'judge',
            senderName: 'Judge',
            type: 'judge',
            text: 'The room is full, please get ready!',
            createdAt: new Date().toISOString(),
          });
        }
        if (room.messages.length > 100) room.messages.splice(0, room.messages.length - 100);

        sendJson(ws, {
          type: 'spy:joined',
          room: serializeSpyRoom(room),
          messages: room.messages.slice(-60),
        });
        broadcastSpyRoom(roomId, { type: 'spy:message', message: joinPill }, client.uid);
        broadcastSpyRoom(roomId, { type: 'spy:state', room: serializeSpyRoom(room) }, client.uid);
        return;
      }

      if (type === 'spy:leave') {
        removeClientFromSpyRoom(client);
        return;
      }

      if (type === 'spy:ready') {
        const room = spyRooms.get(String(msg.roomId || client.currentSpyRoomId || ''));
        if (!room) return;
        const seat = room.seats.find((s) => s.userId === client.uid);
        if (!seat) return;
        seat.ready = !seat.ready;
        const readyCount = room.seats.filter((s) => s.ready).length;
        if (seat.ready && room.seats.length >= 2 && readyCount === room.seats.length) {
          const jMsg: SpyMsgState = {
            id: `spyjudge-${Date.now()}`,
            roomId: room.id,
            senderId: 'judge',
            senderName: 'Judge',
            type: 'judge',
            text: 'Everyone is ready! The host can tap Start Game now.',
            createdAt: new Date().toISOString(),
          };
          room.messages.push(jMsg);
          broadcastSpyRoom(room.id, { type: 'spy:message', message: jMsg });
        }
        broadcastSpyRoom(room.id, { type: 'spy:state', room: serializeSpyRoom(room) });
        return;
      }

      if (type === 'spy:seat') {
        const room = spyRooms.get(String(msg.roomId || client.currentSpyRoomId || ''));
        if (!room) return;
        const seatIndex = Number(msg.seatIndex);
        if (Number.isNaN(seatIndex) || seatIndex < 0 || seatIndex >= room.maxPlayers) return;
        if (client.uid === room.ownerId && seatIndex !== 0) {
          sendJson(ws, { type: 'error', message: 'Host seat #1 is locked.' });
          return;
        }
        if (room.seats.some((s) => s.seatIndex === seatIndex && s.userId !== client.uid)) {
          sendJson(ws, { type: 'error', message: 'Seat is already occupied.' });
          return;
        }
        const prev = room.seats.find((s) => s.userId === client.uid);
        room.seats = room.seats.filter((s) => s.userId !== client.uid);
        room.seats.push({
          seatIndex,
          userId: client.uid,
          displayName: client.displayName,
          avatarEmoji: client.avatarEmoji,
          avatarColor: client.avatarColor,
          avatarPhotoUrl: client.avatarPhotoUrl,
          ready: prev?.ready || false,
          muted: prev?.muted || false,
          speaking: false,
          isOwner: client.uid === room.ownerId,
        });
        room.seats.sort((a, b) => a.seatIndex - b.seatIndex);
        broadcastSpyRoom(room.id, { type: 'spy:state', room: serializeSpyRoom(room) });
        return;
      }

      if (type === 'spy:lock') {
        const room = spyRooms.get(String(msg.roomId || client.currentSpyRoomId || ''));
        if (!room || room.ownerId !== client.uid) return;
        room.isLocked = Boolean(msg.isLocked);
        broadcastSpyRoom(room.id, { type: 'spy:state', room: serializeSpyRoom(room) });
        return;
      }

      if (type === 'spy:mic') {
        const room = spyRooms.get(String(msg.roomId || client.currentSpyRoomId || ''));
        if (!room) return;
        const seat = room.seats.find((s) => s.userId === client.uid);
        if (!seat) return;
        seat.muted = Boolean(msg.muted);
        seat.speaking = !seat.muted && Boolean(msg.speaking);
        broadcastSpyRoom(room.id, { type: 'spy:state', room: serializeSpyRoom(room) });
        return;
      }

      if (type === 'spy:chat') {
        const room = spyRooms.get(String(msg.roomId || client.currentSpyRoomId || ''));
        if (!room) return;
        const msgType = msg.msgType === 'emoji' ? 'emoji' : 'text';
        const cleanText = filterText(String(msg.text || ''), client.safeChatFilter);
        if (!cleanText) return;
        const sm: SpyMsgState = {
          id: `spymsg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          roomId: room.id,
          senderId: client.uid,
          senderName: client.displayName,
          senderEmoji: client.avatarEmoji,
          type: msgType,
          text: cleanText,
          createdAt: new Date().toISOString(),
        };
        room.messages.push(sm);
        if (room.messages.length > 100) room.messages.shift();
        broadcastSpyRoom(room.id, { type: 'spy:message', message: sm });
        return;
      }

      if (type === 'spy:kick') {
        const room = spyRooms.get(String(msg.roomId || client.currentSpyRoomId || ''));
        if (!room || room.ownerId !== client.uid) return;
        const targetUid = String(msg.targetUid || '');
        if (!targetUid || targetUid === room.ownerId) return;
        const target = room.seats.find((s) => s.userId === targetUid);
        if (!target) return;
        room.seats = room.seats.filter((s) => s.userId !== targetUid);
        const kickPill: SpyMsgState = {
          id: `spypill-${Date.now()}`,
          roomId: room.id,
          senderId: 'system',
          senderName: 'System',
          type: 'pill',
          text: `${target.displayName} was kicked out of the room`,
          createdAt: new Date().toISOString(),
        };
        room.messages.push(kickPill);
        broadcastSpyRoom(room.id, { type: 'spy:message', message: kickPill });
        broadcastSpyRoom(room.id, { type: 'spy:state', room: serializeSpyRoom(room) });
        return;
      }

      if (type === 'spy:start') {
        const room = spyRooms.get(String(msg.roomId || client.currentSpyRoomId || ''));
        if (!room || room.ownerId !== client.uid) return;
        if (room.seats.length < 2) {
          const jMsg: SpyMsgState = {
            id: `spyjudge-${Date.now()}`,
            roomId: room.id,
            senderId: 'judge',
            senderName: 'Judge',
            type: 'judge',
            text: 'Invite at least 1 more player to start the Spy round!',
            createdAt: new Date().toISOString(),
          };
          room.messages.push(jMsg);
          broadcastSpyRoom(room.id, { type: 'spy:message', message: jMsg });
          return;
        }
        const pair = spyQuestions[Math.floor(Math.random() * spyQuestions.length)];
        const spySeat = room.seats[Math.floor(Math.random() * room.seats.length)];
        room.status = 'playing';
        room.round += 1;
        room.spyUid = spySeat.userId;
        room.civilianWord = pair.civilianWord;
        room.spyWord = room.mode === 'wordless' ? '(No Word — You are the Spy!)' : pair.spyWord;
        room.countdownEndsAt = Date.now() + 60_000;

        const startMsg: SpyMsgState = {
          id: `spyjudge-${Date.now()}`,
          roomId: room.id,
          senderId: 'judge',
          senderName: 'Judge',
          type: 'judge',
          text: `Round ${room.round} started! Secret words have been dealt. Describe your word without saying it!`,
          createdAt: new Date().toISOString(),
        };
        room.messages.push(startMsg);
        broadcastSpyRoom(room.id, { type: 'spy:message', message: startMsg });
        broadcastSpyRoom(room.id, { type: 'spy:state', room: serializeSpyRoom(room) });

        for (const c of clientsBySocket.values()) {
          if (c.currentSpyRoomId === room.id && c.ws.readyState === WebSocket.OPEN) {
            const isSpy = c.uid === room.spyUid;
            sendJson(c.ws, {
              type: 'spy:word',
              word: isSpy ? room.spyWord : room.civilianWord,
              role: isSpy ? 'spy' : 'villager',
            });
          }
        }
        return;
      }

      if (type === 'spy:end') {
        const room = spyRooms.get(String(msg.roomId || client.currentSpyRoomId || ''));
        if (!room || room.ownerId !== client.uid) return;
        const endMsg: SpyMsgState = {
          id: `spyjudge-${Date.now()}`,
          roomId: room.id,
          senderId: 'judge',
          senderName: 'Judge',
          type: 'judge',
          text: `Round ${room.round} ended! Villager word: "${room.civilianWord}" · Spy word: "${room.spyWord}".`,
          createdAt: new Date().toISOString(),
        };
        room.status = 'waiting';
        room.countdownEndsAt = null;
        room.spyUid = null;
        room.seats.forEach((s) => { s.ready = false; });
        room.messages.push(endMsg);
        broadcastSpyRoom(room.id, { type: 'spy:message', message: endMsg });
        broadcastSpyRoom(room.id, { type: 'spy:state', room: serializeSpyRoom(room) });
        broadcastSpyRoom(room.id, { type: 'spy:word', word: '', role: null });
        return;
      }

      if (type === 'rtc:offer' || type === 'rtc:answer' || type === 'rtc:ice') {
        const targetUid = String(msg.targetUid || '');
        const roomId = String(msg.roomId || client.currentRoomId || '');
        if (!targetUid || !roomId) return;
        for (const other of clientsBySocket.values()) {
          if (other.uid === targetUid && other.currentRoomId === roomId) {
            sendJson(other.ws, {
              type,
              roomId,
              fromUid: client.uid,
              payload: msg.payload,
            });
          }
        }
        return;
      }

      if (type === 'game:event') {
        const roomId = String(msg.roomId || client.currentRoomId || '');
        if (!roomId) return;
        broadcastRoom(roomId, {
          type: 'game:event',
          roomId,
          fromUid: client.uid,
          fromName: client.displayName,
          event: msg.event,
        }, client.uid);
      }
    });

    ws.on('close', () => {
      rateLimitBySocket.delete(ws);
      const client = clientsBySocket.get(ws);
      if (client) {
        removeClientFromRoom(client);
        removeClientFromSpyRoom(client);
        clientsBySocket.delete(ws);
        broadcastRoomsAffectedByUser(client.uid);
        broadcastAll({ type: 'presence:list', presence: getPresenceList() });
      }
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(
        express.static(distPath, {
          setHeaders: (res, filePath) => {
            if (
              filePath.endsWith('index.html') ||
              filePath.endsWith('sw.js') ||
              filePath.endsWith('registerSW.js') ||
              filePath.endsWith('manifest.webmanifest')
            ) {
              res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
            }
          },
        })
      );
      app.get('/assets/*', (_req, res) => {
        res.status(404).type('text/plain').send('Asset not found');
      });
      app.get('*', (_req, res) => {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ITACHI WORLD listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
