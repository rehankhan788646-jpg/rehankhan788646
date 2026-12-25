export type TabId = 'games' | 'voice' | 'chats' | 'discover' | 'me';

export type GameId =
  | 'mimic-party'
  | 'whos-the-spy'
  | 'bingo'
  | 'paint-to-hide'
  | 'hide-and-seek'
  | 'truth-or-dare'
  | 'quiz-game'
  | 'word-battle';

export type VipTier = 'none' | 'silver' | 'gold' | 'diamond';
export type AvatarFrame = 'none' | 'sky' | 'coral' | 'gold' | 'royal';
export type UserRole = 'member' | 'moderator' | 'owner';
export type AgeGroup = 'teen_13_17' | 'adult_18_plus';
export type ChatPrivacy = 'everyone' | 'friends' | 'nobody';
export type RoomCategory = 'party' | 'music' | 'game' | 'chill';

export interface UserProfile {
  uid: string;
  displayName: string;
  handle: string;
  avatarColor: string;
  avatarEmoji: string;
  avatarPhotoUrl: string;
  avatarFrame: AvatarFrame;
  bio: string;
  country: string;
  level: number;
  xp: number;
  coins: number;
  diamonds: number;
  rankingScore: number;
  wins: number;
  vipTier: VipTier;
  vipExpiresAt?: string;
  vipLastDailyClaim?: string;
  streakDays: number;
  lastDailyClaim: string;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
}

export type CpTierId = 'classic' | 'royal' | 'eternal';

export interface GuardEntry {
  id: string;
  targetUid: string;
  targetName: string;
  targetEmoji: string;
  targetColor: string;
  targetPhotoUrl?: string;
  costGold: number;
  activatedAt: string;
  expiresAt: string;
  shiftCount: number;
}

export interface GuardRecord {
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

export interface TopupOrder {
  id: string;
  userId: string;
  userName: string;
  kind: 'coins' | 'vip' | 'tenth_special';
  packId: string;
  label: string;
  priceInr: number;
  coinsAwarded: number;
  diamondsAwarded?: number;
  vipTier?: Exclude<VipTier, 'none'>;
  vipDays?: number;
  paymentMethod: 'UPI' | 'Google Pay' | 'PhonePe' | 'Paytm';
  utrRef: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  resolvedAt?: string;
}

export interface UserPrivateSettings {
  uid: string;
  email?: string;
  phone?: string;
  ageGroup: AgeGroup;
  privacyChatFrom: ChatPrivacy;
  safeChatFilter: boolean;
  showOnlineStatus: boolean;
  allowVoiceInvites: boolean;
}

export interface WalletTransaction {
  id: string;
  uid: string;
  type: 'daily' | 'task' | 'game' | 'gift_sent' | 'gift_received' | 'vip' | 'topup' | 'guard' | 'cp';
  currency: 'coins' | 'diamonds';
  amount: number;
  note: string;
  createdAt: string;
}

export interface DailyTaskDef {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  rewardXp: number;
}

export interface TaskProgress {
  taskId: string;
  dayKey: string;
  progress: number;
  claimed: boolean;
}

export interface GiftItem {
  id: string;
  name: string;
  emoji: string;
  cost: number;
  diamondsAwarded: number;
  accent: string;
}

export interface RoomSeat {
  seatIndex: number;
  userId: string;
  displayName: string;
  avatarEmoji: string;
  avatarColor: string;
  avatarPhotoUrl?: string;
  avatarFrame?: AvatarFrame;
  vipTier?: VipTier;
  muted: boolean;
  speaking: boolean;
  role: UserRole;
}

export type RoomMode = 'normal' | 'auction' | 'video' | 'games';
export type RoomTier = 'normal' | 'advanced';

export type SongCategory =
  | 'all'
  | 'hindi'
  | 'bollywood'
  | 'english'
  | 'urdu'
  | 'marwadi'
  | 'custom';

export interface RoomSong {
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

export interface RoomMusicState {
  current: RoomSong | null;
  isPlaying: boolean;
  startedAt: number;
  queue: RoomSong[];
  volume: number;
}

export interface RoomContribution {
  uid: string;
  name: string;
  emoji: string;
  color: string;
  photoUrl?: string;
  total: number;
}

export interface RoomRedPacket {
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
}

export interface RoomPkState {
  active: boolean;
  mode: '1v1' | 'multi' | 'clash';
  rule: 'gifts' | 'votes';
  endsAt: number;
  scoreA: number;
  scoreB: number;
  labelA?: string;
  labelB?: string;
}

export interface RoomOperationLogEntry {
  id: string;
  actor: string;
  action: string;
  createdAt: string;
}

export interface VoiceRoom {
  id: string;
  title: string;
  category: RoomCategory;
  mode?: RoomMode;
  roomTier?: RoomTier;
  hasPassword?: boolean;
  gameType: GameId | 'free-chat';
  ownerId: string;
  ownerName: string;
  announcement: string;
  maxSeats: number;
  moderatorIds: string[];
  mutedUserIds: string[];
  lockedSeatIndices?: number[];
  mutedSeatIndices?: number[];
  isLocked: boolean;
  isOwnerOrAdminOnline?: boolean;
  coverUrl?: string;
  seats: RoomSeat[];
  listenerCount: number;
  themeColor: string;
  videoUrl?: string;
  videoTitle?: string;
  auctionSubMode?: 'bidding' | 'relationship';
  auctionPrice?: number;
  auctionRelationship?: string;
  auctionTopBidder?: string;
  music?: RoomMusicState;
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
  operationLog?: RoomOperationLogEntry[];
  contributions?: Record<string, RoomContribution>;
  redPacket?: RoomRedPacket | null;
  pk?: RoomPkState | null;
}

export interface ChatMessage {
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

export type SpyMode = 'classic' | 'wordless';

export interface SpySeat {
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

export interface SpyMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderEmoji?: string;
  type: 'system' | 'judge' | 'pill' | 'text' | 'emoji';
  text: string;
  createdAt: string;
}

export interface SpyRoom {
  id: string;
  mode: SpyMode;
  roomTier: RoomTier;
  maxPlayers: 6 | 8 | 10;
  hasPassword: boolean;
  isLocked: boolean;
  ownerId: string;
  ownerName: string;
  status: 'waiting' | 'playing';
  round: number;
  countdownEndsAt: number | null;
  seats: SpySeat[];
  createdAt: string;
}

export interface SpyQuestion {
  id: string;
  civilianWord: string;
  spyWord: string;
  authorName: string;
  createdAt: string;
}

export interface DirectThread {
  id: string;
  peerId: string;
  peerName: string;
  peerHandle: string;
  peerEmoji: string;
  peerColor: string;
  peerPhotoUrl?: string;
  lastMessage: string;
  lastSenderId: string;
  updatedAt: string;
  unread?: number;
}

export interface PresenceUser {
  uid: string;
  displayName: string;
  handle: string;
  avatarEmoji: string;
  avatarColor: string;
  avatarPhotoUrl?: string;
  avatarFrame?: AvatarFrame;
  vipTier?: VipTier;
  level: number;
  country: string;
  bio: string;
  rankingScore: number;
  wins: number;
  currentRoomId?: string | null;
  online: boolean;
}

export interface FriendshipRecord {
  id: string;
  userA: string;
  userB: string;
  requesterId: string;
  peerId: string;
  peerName: string;
  peerEmoji: string;
  status: 'pending' | 'accepted';
}

export interface BlockRecord {
  id: string;
  blockerId: string;
  blockedId: string;
  blockedName: string;
}

export interface GameDef {
  id: GameId;
  title: string;
  subtitle: string;
  players: string;
  category: 'voice' | 'strategy' | 'casual';
  rewardCoins: number;
  accentBg: string;
  accentText: string;
  imageUrl?: string;
}

export interface GameResultPayload {
  gameType: GameId;
  score: number;
  won: boolean;
  coinsEarned: number;
  xpEarned: number;
  summary: string;
}
