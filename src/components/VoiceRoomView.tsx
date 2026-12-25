import { useState, useRef, useEffect } from 'react';
import {
  ChevronLeft,
  MoreHorizontal,
  Plus,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Smile,
  Gift,
  Briefcase,
  LayoutGrid,
  Music,
  Bell,
  Lock,
  Unlock,
  Shield,
  ShieldAlert,
  Crown,
  UserMinus,
  X,
  Send,
  Sparkles,
  Search,
  User as UserIcon,
  Dices,
  Hand,
  Coins,
  Zap,
  Waves,
  Trophy,
  Palette,
  Ticket,
  Package,
  Flame,
  Volume1,
  ListOrdered,
  Star,
  CheckCircle2,
  Power,
  Tv,
  Gavel,
  Home,
  Gamepad2,
  UserPlus,
  Settings,
  Flag,
  LogOut,
  Upload,
  Heart,
  Image as ImageIcon,
  Copy,
  Ban,
  Camera,
  Trash2,
  Check,
} from 'lucide-react';
import { compressImageToDataUrl } from '../lib/imageCompress';
import {
  ChatMessage,
  DailyTaskDef,
  GameId,
  PresenceUser,
  RoomCategory,
  RoomMode,
  RoomSeat,
  RoomTier,
  TaskProgress,
  UserProfile,
  VoiceRoom,
} from '../types';
import { ROOM_STICKER_PACK, calcGiftReturns } from '../lib/catalog';
import { getShowcaseCharacterForUser } from '../lib/characters';
import { sound } from '../lib/sound';
import { Avatar } from './Avatar';
import { TreasureTaskSheet } from './SocialModals';
import { FloatingReaction, IncomingGiftFx, SeatStickerOverlay } from '../hooks/useRealtime';
import {
  MusicControlAction,
  MusicProgress,
  RoomMusicDrawer,
  RoomMusicPill,
} from './RoomMusicDrawer';
import { RoomSong } from '../types';
import { YouTubeSafeBrowser } from './YouTubeSafeBrowser';
import { RoomInfoSheet } from './RoomInfoSheet';
import { EmoticonStickerDrawer, MASCOT_STICKERS, MascotStickerSvg } from './MascotStickers';
import { toShortUserId } from './ChatsAddOverlays';
import {
  BingoSetupModal,
  CreatePkModal,
  RedPacketGrabModal,
  RedPacketSendModal,
  RoomBingoCardPanel,
  RoomRankingSheet,
  RoomSettingsSheet,
} from './VoiceRoomExtras';

interface VoiceRoomViewProps {
  profile: UserProfile;
  rooms: VoiceRoom[];
  activeRoom: VoiceRoom | null;
  minimized?: boolean;
  onMinimize?: () => void;
  tasks?: Record<string, TaskProgress>;
  freeBoxClaimedToday?: boolean;
  freeGoldEarnedToday?: number;
  onClaimFreeBox?: () => void;
  onClaimTask?: (task: DailyTaskDef) => void;
  roomMessages: ChatMessage[];
  floatingReactions: FloatingReaction[];
  seatStickers?: Record<string, SeatStickerOverlay>;
  giftFx: IncomingGiftFx | null;
  micActive: boolean;
  micLevel: number;
  micError: string;
  onJoinRoom: (roomId: string, password?: string) => void;
  onLeaveRoom: () => void;
  onCreateRoom: (data: {
    title: string;
    category: RoomCategory;
    mode: RoomMode;
    roomTier: RoomTier;
    password?: string;
    announcement: string;
    maxSeats: number;
    coverUrl?: string;
  }) => Promise<boolean>;
  onTakeSeat: (seatIndex: number) => void;
  onLeaveSeat: () => void;
  onToggleMic: () => void;
  onSendMessage: (text: string, type?: 'text' | 'emoji' | 'image', imageUrl?: string) => void;
  onSendReaction: (emoji: string, stickerId?: string) => void;
  onOpenGiftPicker: (recipientName: string) => void;
  onLaunchGame: (id: GameId) => void;
  onOpenVip: () => void;
  onOpenAdvancedRoom?: () => void;
  onToast?: (msg: string) => void;
  onModerate: (
    action:
      | 'lock'
      | 'announcement'
      | 'promote'
      | 'demote'
      | 'mute'
      | 'kick'
      | 'lockSeat'
      | 'muteSeat'
      | 'inviteSeat'
      | 'mode'
      | 'category'
      | 'video'
      | 'auctionSubMode'
      | 'auctionRelationship'
      | 'auctionPrice',
    targetUid?: string,
    value?: unknown
  ) => void;
  onPlaceAuctionBid?: (amount: number) => void;
  onReportRoom: (room: VoiceRoom) => void;
  onReportSeatUser: (seat: RoomSeat) => void;
  onOpenSeatProfile?: (seat: RoomSeat) => void;
  onBanSeatUser?: (seat: RoomSeat) => void;
  roomSpeakerOn?: boolean;
  onSetRoomSpeakerOn?: (on: boolean) => void;
  musicProgress?: MusicProgress;
  localAudioMap?: Map<string, string>;
  onControlMusic?: (
    action: MusicControlAction,
    payload?: { song?: RoomSong; index?: number; volume?: number }
  ) => void;
  presence?: PresenceUser[];
  onToggleFollowRoom?: () => void;
  onJoinRoomMembership?: () => void;
  onUpdateRoomSettings?: (patch: Record<string, unknown>) => void;
  onSendRedPacket?: (amount: number, count: number, kind: 'normal' | 'code', message: string) => void;
  onGrabRedPacket?: (packetId: string) => void;
  onControlPk?: (
    action: 'start' | 'vote' | 'end',
    payload?: { mode?: '1v1' | 'multi' | 'clash'; rule?: 'gifts' | 'votes'; durationMin?: number; side?: 'A' | 'B' }
  ) => void;
  onDeductCoins?: (amount: number, note: string) => boolean;
  onAddCoins?: (amount: number, note: string) => void;
  equippedRingEmoji?: string;
  onOpenShop?: () => void;
  onOpenInventory?: () => void;
  friends?: PresenceUser[];
  onSendVoiceInvite?: (peer: PresenceUser, room: VoiceRoom) => void;
}

function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const m = trimmed.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function PulseConnector({
  active = false,
  compact = false,
  variant = 'pulse',
  onClick,
}: {
  active?: boolean;
  compact?: boolean;
  variant?: 'pulse' | 'shield' | 'bro';
  onClick?: () => void;
}) {
  const inner = (
    <div className="relative flex items-center justify-center">
      <svg
        viewBox="0 0 60 28"
        className={`${compact ? 'w-5 sm:w-7 h-6' : 'w-11 sm:w-14 h-8'} shrink-0 select-none ${
          active ? 'text-cyan-200' : 'text-cyan-200/70'
        }`}
        fill="none"
      >
        <path
          d="M0 14 H16 L21 14 L25 3 L31 25 L36 8 L40 16 L44 14 H60"
          stroke="currentColor"
          strokeWidth={compact ? '2.2' : '2.1'}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="drop-shadow-[0_0_5px_rgba(103,232,249,0.85)]"
        />
      </svg>
      {variant === 'shield' && (
        <span className="absolute w-6 h-6 rounded-md bg-gradient-to-b from-amber-300 to-amber-500 border border-yellow-100 shadow-md flex items-center justify-center text-[11px]">
          🛡️
        </span>
      )}
      {variant === 'bro' && (
        <span className="absolute w-6 h-6 rounded-full bg-gradient-to-br from-sky-400 to-cyan-500 border border-white/80 shadow-md flex items-center justify-center text-[11px]">
          🤜
        </span>
      )}
    </div>
  );
  if (!onClick) return inner;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="View seat relationship card"
      className="cursor-pointer hover:scale-110 transition-transform focus:outline-none"
    >
      {inner}
    </button>
  );
}

function SeatCircle({
  seat,
  seatIndex,
  large = false,
  compact = false,
  isOwnerSeat = false,
  isAdminSeat = false,
  locked = false,
  seatMuted = false,
  sticker,
  ringEmoji,
  onEmptyClick,
  onOccupiedClick,
}: {
  seat: RoomSeat | null;
  seatIndex: number;
  large?: boolean;
  compact?: boolean;
  isOwnerSeat?: boolean;
  isAdminSeat?: boolean;
  locked?: boolean;
  seatMuted?: boolean;
  sticker?: SeatStickerOverlay;
  ringEmoji?: string;
  onEmptyClick: (idx: number) => void;
  onOccupiedClick: (seat: RoomSeat) => void;
}) {
  const sizeClass = large
    ? 'w-[74px] h-[74px] sm:w-[84px] sm:h-[84px]'
    : compact
    ? 'w-[48px] h-[48px] sm:w-[54px] sm:h-[54px]'
    : 'w-[58px] h-[58px] sm:w-[66px] sm:h-[66px]';

  if (seat) {
    return (
      <button
        type="button"
        onClick={() => onOccupiedClick(seat)}
        className="flex flex-col items-center gap-1 cursor-pointer group focus:outline-none relative"
      >
        <div
          className={`${sizeClass} rounded-full p-[2px] relative transition-transform duration-150 group-hover:scale-105 ${
            seat.speaking
              ? 'ring-4 ring-cyan-300/80 shadow-[0_0_18px_rgba(103,232,249,0.75)]'
              : 'ring-[1.5px] ring-[#e3cea0]/90 shadow-[0_0_12px_rgba(227,206,160,0.22)]'
          }`}
        >
          <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-slate-900">
            {seat.avatarPhotoUrl ? (
              <img
                src={seat.avatarPhotoUrl}
                alt={seat.displayName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div
                className={`w-full h-full flex items-center justify-center text-white ${
                  large ? 'text-3xl' : compact ? 'text-lg' : 'text-2xl'
                }`}
                style={{ backgroundColor: seat.avatarColor || '#0ea5e9' }}
              >
                {seat.avatarEmoji}
              </div>
            )}
          </div>
          {/* Waving / Expressive Buddy Mascot Sticker Overlay DIRECTLY OVER DP */}
          {sticker && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center animate-soft-pop">
              <div className="animate-bounce drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]">
                <MascotStickerSvg
                  id={sticker.stickerId}
                  className={large ? 'w-[72px] h-[64px]' : compact ? 'w-[46px] h-[40px]' : 'w-[58px] h-[50px]'}
                />
              </div>
            </div>
          )}
          {seat.muted && (
            <span className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-slate-900/90 text-rose-400 flex items-center justify-center ring-1 ring-white/25 z-20">
              <MicOff className="w-2.5 h-2.5" />
            </span>
          )}
          {(seat.role === 'owner' || isOwnerSeat) && (
            <>
              <span className="absolute -top-1 -right-0.5 w-5 h-5 rounded-full bg-amber-400 text-white flex items-center justify-center ring-1 ring-white/80 z-20">
                <Crown className="w-3 h-3 fill-current" />
              </span>
              <span
                title="Host seat locked"
                className="absolute -bottom-0.5 -left-0.5 w-4.5 h-4.5 rounded-full bg-amber-500 text-slate-900 flex items-center justify-center ring-1 ring-white/90 z-20"
              >
                <Lock className="w-2.5 h-2.5 stroke-[2.6]" />
              </span>
            </>
          )}
          {seat.role === 'moderator' && !isOwnerSeat && (
            <span className="absolute -top-1 -right-0.5 w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center ring-1 ring-white/80 z-20">
              <Shield className="w-3 h-3" />
            </span>
          )}
        </div>
        <span className={`${compact ? 'text-[10px] max-w-[60px]' : 'text-[12px] max-w-[84px]'} font-display font-bold text-white tracking-tight truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] inline-flex items-center gap-0.5`}>
          {ringEmoji && <span className="text-[11px] leading-none shrink-0">{ringEmoji}</span>}
          <span className="truncate">{seat.displayName}</span>
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onEmptyClick(seatIndex)}
      aria-label={isOwnerSeat ? 'Owner seat (fixed)' : isAdminSeat ? 'Admin partner seat' : `Join seat ${seatIndex + 1}`}
      className="flex flex-col items-center gap-1 cursor-pointer group focus:outline-none relative"
    >
      <div
        className={`${sizeClass} rounded-full border-[1.75px] relative ${
          isOwnerSeat
            ? 'border-amber-300 bg-amber-500/20 text-amber-200'
            : isAdminSeat
              ? 'border-sky-300 bg-sky-500/20 text-sky-200'
              : 'border-[#e2cd9a]/85 bg-black/22 hover:bg-cyan-400/15 text-white/75'
        } backdrop-blur-[1px] flex items-center justify-center group-hover:text-white group-hover:scale-105 transition-all shadow-[0_0_12px_rgba(226,205,154,0.16)]`}
      >
        {isOwnerSeat ? (
          <Crown className={large ? 'w-7 h-7 fill-current' : 'w-5 h-5 fill-current'} />
        ) : locked ? (
          <Lock className={large ? 'w-7 h-7 text-amber-200/90' : compact ? 'w-4 h-4 text-amber-200/90' : 'w-5 h-5 text-amber-200/90'} />
        ) : isAdminSeat ? (
          <Shield className={large ? 'w-7 h-7' : 'w-5 h-5'} />
        ) : (
          <Plus className={large ? 'w-8 h-8 stroke-[1.6]' : compact ? 'w-5 h-5 stroke-[1.7]' : 'w-6 h-6 stroke-[1.7]'} />
        )}
        {isOwnerSeat && (
          <span className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-amber-400 text-slate-900 flex items-center justify-center ring-1 ring-white/90">
            <Lock className="w-2.5 h-2.5 stroke-[2.6]" />
          </span>
        )}
        {!isOwnerSeat && seatMuted && (
          <span
            title="Seat muted"
            className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-slate-900/90 text-rose-400 flex items-center justify-center ring-1 ring-white/40"
          >
            <MicOff className="w-2.5 h-2.5" />
          </span>
        )}
      </div>
      <span
        className={`h-[14px] text-[10px] font-display font-bold leading-none ${
          isOwnerSeat ? 'text-amber-200' : isAdminSeat ? 'text-sky-200' : 'text-white/0 select-none'
        }`}
      >
        {isOwnerSeat ? 'Owner' : isAdminSeat ? 'Admin' : '.'}
      </span>
    </button>
  );
}

export function VoiceRoomView({
  profile,
  rooms,
  activeRoom,
  minimized = false,
  onMinimize,
  tasks = {},
  freeBoxClaimedToday = false,
  freeGoldEarnedToday = 0,
  onClaimFreeBox,
  onClaimTask,
  roomMessages,
  floatingReactions,
  seatStickers = {},
  giftFx,
  micActive,
  micLevel,
  micError,
  onJoinRoom,
  onLeaveRoom,
  onCreateRoom,
  onTakeSeat,
  onLeaveSeat,
  onToggleMic,
  onSendMessage,
  onSendReaction,
  onOpenGiftPicker,
  onLaunchGame,
  onOpenVip,
  onOpenAdvancedRoom,
  onToast,
  onModerate,
  onPlaceAuctionBid,
  onReportRoom,
  onReportSeatUser,
  onOpenSeatProfile,
  onBanSeatUser,
  roomSpeakerOn,
  onSetRoomSpeakerOn,
  musicProgress,
  localAudioMap,
  onControlMusic,
  presence = [],
  onToggleFollowRoom,
  onJoinRoomMembership,
  onUpdateRoomSettings,
  onSendRedPacket,
  onGrabRedPacket,
  onControlPk,
  onDeductCoins,
  onAddCoins,
  equippedRingEmoji,
  onOpenShop,
  onOpenInventory,
  friends = [],
  onSendVoiceInvite,
}: VoiceRoomViewProps) {
  const [directoryTab, setDirectoryTab] = useState<'related' | 'all' | 'popular'>('related');
  const [directorySubTab, setDirectorySubTab] = useState<'recents' | 'joined' | 'following'>('recents');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [passwordPromptRoom, setPasswordPromptRoom] = useState<VoiceRoom | null>(null);
  const [joinPassword, setJoinPassword] = useState('');

  // Create Voice Room Form State
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<RoomCategory>('party');
  const [newMode, setNewMode] = useState<RoomMode>('normal');
  const [newTier, setNewTier] = useState<RoomTier>('normal');
  const [newPasswordEnabled, setNewPasswordEnabled] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [newAnnouncement, setNewAnnouncement] = useState('');
  const [newCoverUrl, setNewCoverUrl] = useState('');
  const newCoverInputRef = useRef<HTMLInputElement>(null);
  const [creatingRoom, setCreatingRoom] = useState(false);

  // Active Room UI State
  const [chatText, setChatText] = useState('');
  const [localSpeakerOn, setLocalSpeakerOn] = useState(true);
  const speakerOn = roomSpeakerOn ?? localSpeakerOn;
  const setSpeakerOn = (next: boolean | ((v: boolean) => boolean)) => {
    const val = typeof next === 'function' ? next(speakerOn) : next;
    if (onSetRoomSpeakerOn) onSetRoomSpeakerOn(val);
    else setLocalSpeakerOn(val);
  };
  const [showEmojis, setShowEmojis] = useState(false);
  const [showGamesDrawer, setShowGamesDrawer] = useState(false);
  const [showBagDrawer, setShowBagDrawer] = useState(false);
  const [showTreasureSheet, setShowTreasureSheet] = useState(false);
  const [showRoomMenu, setShowRoomMenu] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showPromoOrb, setShowPromoOrb] = useState(true);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showAuctionModal, setShowAuctionModal] = useState<'relation' | 'price' | 'bid' | null>(null);
  const [auctionDraft, setAuctionDraft] = useState('');
  const [pkMode, setPkMode] = useState(false);
  const [pkScores, setPkScores] = useState<[number, number]>([0, 0]);
  const [soundFxIndex, setSoundFxIndex] = useState(0);
  const [showMusicDrawer, setShowMusicDrawer] = useState(false);
  const [showRoomInfo, setShowRoomInfo] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerEmojisOpen, setComposerEmojisOpen] = useState(false);
  const [selectedSeat, setSelectedSeat] = useState<RoomSeat | null>(null);
  const [manageEmptySeatIndex, setManageEmptySeatIndex] = useState<number | null>(null);
  const [inviteSeatIndex, setInviteSeatIndex] = useState<number | null>(null);
  const [showFriendInviteModal, setShowFriendInviteModal] = useState(false);
  const [friendInviteQuery, setFriendInviteQuery] = useState('');
  const [invitedFriendIds, setInvitedFriendIds] = useState<Record<string, boolean>>({});
  const [announcementDraft, setAnnouncementDraft] = useState('');
  const [giftSoundsOn, setGiftSoundsOn] = useState(true);
  const [showSettingsSheet, setShowSettingsSheet] = useState(false);
  const [showRankingSheet, setShowRankingSheet] = useState(false);
  const [showRedPacketSend, setShowRedPacketSend] = useState(false);
  const [showRedPacketGrab, setShowRedPacketGrab] = useState(false);
  const [showBingoSetup, setShowBingoSetup] = useState(false);
  const [bingoPanelPrice, setBingoPanelPrice] = useState<number | null>(null);
  const [showCreatePk, setShowCreatePk] = useState(false);
  const [pkClockNow, setPkClockNow] = useState(Date.now());
  const [bondCardPair, setBondCardPair] = useState<{
    left: RoomSeat;
    right: RoomSeat;
    kind: 'apprentice' | 'bro' | 'cp';
  } | null>(null);

  useEffect(() => {
    if (!activeRoom?.pk?.active && !activeRoom?.redPacket) return;
    const t = window.setInterval(() => setPkClockNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [activeRoom?.pk?.active, activeRoom?.redPacket]);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const composerInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const fallbackLocalAudioMapRef = useRef<Map<string, string>>(new Map());
  const effectiveLocalAudioMap = localAudioMap || fallbackLocalAudioMapRef.current;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomMessages.length]);

  /* ===================== IMMERSIVE ACTIVE VOICE ROOM ===================== */
  if (activeRoom && !minimized) {
    const mySeat = activeRoom.seats.find((s) => s.userId === profile.uid);
    const isOwner = activeRoom.ownerId === profile.uid;
    const isMod = activeRoom.moderatorIds.includes(profile.uid);
    const canModerate = isOwner || isMod;
    const isRoomOpenForMe = canModerate || activeRoom.isOwnerOrAdminOnline !== false;
    const mode: RoomMode = activeRoom.mode || 'normal';
    const shortCode = activeRoom.id.replace(/[^a-zA-Z0-9]/g, '').slice(-7).toUpperCase();
    const seatByIndex = (idx: number) => activeRoom.seats.find((s) => s.seatIndex === idx) || null;
    const modeLabel = mode === 'auction' ? 'Auction' : mode === 'video' ? 'Video' : mode === 'games' ? 'Games' : 'Chats';

    const customBgMap: Record<string, string> = {
      midnight: 'bg-[radial-gradient(ellipse_at_30%_15%,#1e1b4b_0%,#0b1026_55%,#040611_100%)]',
      ocean: 'bg-[radial-gradient(ellipse_at_30%_18%,#0d9488_0%,#0e4f5c_48%,#05242d_100%)]',
      royal: 'bg-[radial-gradient(ellipse_at_50%_18%,#7e22ce_0%,#3b0764_50%,#140424_100%)]',
      sunset: 'bg-[radial-gradient(ellipse_at_45%_18%,#c2410c_0%,#7c2d12_48%,#250b07_100%)]',
    };
    const bgClass =
      (activeRoom.backgroundTheme && customBgMap[activeRoom.backgroundTheme]) ||
      (mode === 'auction'
        ? 'bg-[radial-gradient(ellipse_at_50%_18%,#5b21b6_0%,#2e1065_48%,#13072c_100%)]'
        : mode === 'normal'
        ? 'bg-[radial-gradient(ellipse_at_30%_15%,#172554_0%,#0c1230_52%,#060919_100%)]'
        : 'bg-[radial-gradient(ellipse_at_28%_18%,#0f787d_0%,#074e55_44%,#042d34_100%)]');

    const handleSend = (e: React.FormEvent) => {
      e.preventDefault();
      if (!isRoomOpenForMe) {
        sound.error();
        onToast?.('Room is closed until the Owner or an Admin comes online.');
        return;
      }
      if (!chatText.trim()) return;
      onSendMessage(chatText.trim(), 'text');
      setChatText('');
    };

    const handleSeatTap = (idx: number) => {
      if (!isRoomOpenForMe) {
        sound.error();
        onToast?.('Room is closed until the Owner or an Admin comes online.');
        return;
      }
      const isRoomAdmin = activeRoom.moderatorIds?.includes(profile.uid) || false;
      const isSeatLocked = Boolean(activeRoom.lockedSeatIndices?.includes(idx));
      // Owner or Admin tapping an empty seat #2..#10 opens Yappi-style seat management sheet.
      if (canModerate && idx >= 1) {
        setManageEmptySeatIndex(idx);
        return;
      }
      // Rule: Seat 0 is fixed for the Room Owner; Seat 1 (partner seat) is reserved for Admins (who may move anywhere else).
      if (isOwner && idx !== 0) {
        sound.error();
        onToast?.('Owner seat #1 is fixed and cannot be changed.');
        return;
      }
      if (!isOwner && idx === 0) {
        sound.error();
        onToast?.('Top seat #1 is fixed for the Room Owner only.');
        return;
      }
      if (isSeatLocked) {
        sound.error();
        onToast?.('This seat is closed by the room owner or admin.');
        return;
      }
      if (!isOwner && !isRoomAdmin && idx === 1) {
        sound.error();
        onToast?.('Partner seat beside Owner is reserved for Room Admins.');
        return;
      }
      onTakeSeat(idx);
    };

    const ytId = activeRoom.videoUrl ? extractYouTubeId(activeRoom.videoUrl) : null;

    return (
      <div className={`fixed inset-0 z-40 flex flex-col overflow-hidden text-white ${bgClass}`}>
        {/* Club Neon Sign Overlay for Normal Mode (original ITACHI CLUB branding) */}
        {mode === 'normal' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-20 left-4 z-0 opacity-50 -rotate-6 select-none"
          >
            <div className="px-4 py-1.5 rounded-2xl border-2 border-pink-400/70 shadow-[0_0_24px_rgba(244,114,182,0.45)]">
              <p className="font-display font-black text-base tracking-widest text-pink-200 leading-none">
                ITACHI
              </p>
              <p className="font-display font-black text-lg tracking-[0.25em] text-cyan-200 leading-none mt-0.5">
                CLUB
              </p>
            </div>
          </div>
        )}

        {/* Subtle Atmospheric Dots */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35 bg-[radial-gradient(#67e8f9_1px,transparent_1px)] [background-size:38px_38px]"
        />

        {/* Room Top Header */}
        <header className="relative z-20 px-3 sm:px-5 pt-3 pb-2 flex items-center justify-between gap-2 shrink-0 max-w-3xl w-full mx-auto">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => (onMinimize ? onMinimize() : onLeaveRoom())}
              aria-label={onMinimize ? 'Minimize voice room' : 'Leave voice room'}
              className="w-9 h-9 -ml-1 rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={() => {
                sound.tap();
                setShowRoomInfo(true);
              }}
              aria-label="Open room info"
              className="flex items-center gap-2 min-w-0 text-left rounded-xl px-1.5 py-0.5 -ml-1 hover:bg-white/10 transition-colors cursor-pointer"
            >
              {activeRoom.coverUrl && (
                <img
                  src={activeRoom.coverUrl}
                  alt={activeRoom.title}
                  className="w-8 h-8 rounded-xl object-cover ring-1 ring-white/40 shrink-0"
                />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded-md bg-gradient-to-br from-sky-300 to-blue-600 text-[10px] font-extrabold leading-none shadow-xs shrink-0">
                    {Math.max(1, Math.floor((activeRoom.expToday || 0) / 10) + 1)}
                  </span>
                  <h2 className="font-display font-extrabold text-[15px] sm:text-base tracking-tight truncate uppercase">
                    {activeRoom.title}
                  </h2>
                  {activeRoom.roomTier === 'advanced' && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-900 text-[9px] font-black leading-none shrink-0">
                      ADV
                    </span>
                  )}
                  {activeRoom.isLocked && <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                </div>
                <p className="text-[11px] text-cyan-100/75 truncate tabular-nums">
                  {modeLabel} · ID: I{shortCode}
                </p>
              </div>
            </button>

            {isOwner ? (
              <button
                type="button"
                onClick={() => {
                  sound.tap();
                  setShowRoomInfo(true);
                }}
                aria-label="Room info and settings"
                className="w-8 h-8 rounded-full bg-gradient-to-b from-amber-300 to-orange-500 text-white flex items-center justify-center shadow-md ring-2 ring-amber-200/50 shrink-0 cursor-pointer ml-1"
              >
                <Shield className="w-4 h-4 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  sound.tap();
                  setShowRoomInfo(true);
                }}
                aria-label="Follow or join room"
                className={`w-8 h-8 rounded-full flex items-center justify-center shadow-md ring-2 shrink-0 cursor-pointer ml-1 ${
                  (activeRoom.followerIds || []).includes(profile.uid)
                    ? 'bg-rose-500 ring-rose-200/60 text-white'
                    : 'bg-cyan-400 ring-cyan-200/60 text-white'
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${
                    (activeRoom.followerIds || []).includes(profile.uid) ? 'fill-current' : ''
                  }`}
                />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative">
              <Avatar
                name={profile.displayName}
                emoji={profile.avatarEmoji}
                color={profile.avatarColor}
                photoUrl={profile.avatarPhotoUrl}
                frame="none"
                size="xs"
              />
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1 rounded-full bg-amber-400 text-slate-900 text-[9px] font-extrabold leading-tight tabular-nums">
                {profile.level}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                sound.tap();
                setShowRankingSheet(true);
              }}
              aria-label="Open room ranking"
              className="h-7 min-w-[28px] px-2 rounded-full bg-black/30 hover:bg-black/45 text-white text-xs font-bold flex items-center justify-center tabular-nums cursor-pointer"
            >
              {Math.max(1, activeRoom.listenerCount)}
            </button>

            <button
              type="button"
              onClick={() => setShowRoomMenu(true)}
              aria-label="More room modes and functions"
              className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* === DARK ··· ROOM MODE, TAGS & FUNCTION SHEET (matches screenshot) === */}
        {showRoomMenu && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-start justify-center pt-0" onClick={() => setShowRoomMenu(false)}>
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-b-3xl bg-[#161b26] border-b border-white/10 shadow-2xl p-5 space-y-5 animate-soft-pop"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white/90">Room mode</h3>
                  <button
                    type="button"
                    onClick={() => setShowRoomMenu(false)}
                    className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2.5">
                  {(
                    [
                      { id: 'normal', label: 'Normal', icon: Home, grad: 'from-sky-400 to-blue-600' },
                      { id: 'auction', label: 'Auction', icon: Gavel, grad: 'from-fuchsia-500 to-purple-600', badge: 'NEW' },
                      { id: 'video', label: 'Video', icon: Tv, grad: 'from-rose-400 to-red-600' },
                      { id: 'games', label: 'Games', icon: Gamepad2, grad: 'from-emerald-400 to-cyan-500' },
                    ] as const
                  ).map((m) => {
                    const active = mode === m.id;
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          sound.tap();
                          if (canModerate) {
                            onModerate('mode', undefined, m.id);
                            onToast?.('Operation successful');
                          } else {
                            onToast?.('Only the room owner or admin can switch modes.');
                          }
                          setShowRoomMenu(false);
                        }}
                        className={`relative rounded-2xl p-2.5 flex flex-col items-center gap-1.5 cursor-pointer transition-colors ${
                          active ? 'bg-white/14 ring-1 ring-cyan-400/70' : 'hover:bg-white/8'
                        }`}
                      >
                        {'badge' in m && m.badge && (
                          <span className="absolute -top-1 right-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[8px] font-black">
                            {m.badge}
                          </span>
                        )}
                        <span className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${m.grad} flex items-center justify-center shadow-md`}>
                          <Icon className="w-5 h-5 text-white" />
                        </span>
                        <span className="text-[11px] font-semibold text-white/90">{m.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Room Tag Selector Row */}
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'party', label: 'Friends' },
                      { id: 'music', label: 'Music' },
                      { id: 'game', label: 'Game' },
                      { id: 'chill', label: 'Chats' },
                    ] as const
                  ).map((tag) => {
                    const active = activeRoom.category === tag.id;
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => {
                          if (!canModerate) {
                            onToast?.('Only owner or admin can change the tag.');
                            return;
                          }
                          onModerate('category', undefined, tag.id);
                          onToast?.(`Tag switched to ${tag.label}`);
                        }}
                        className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                          active
                            ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200'
                            : 'border-white/10 bg-white/5 text-white/75 hover:bg-white/10'
                        }`}
                      >
                        {tag.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-white/10">
                <h3 className="text-sm font-bold text-white/90">Room function</h3>
                <div className="grid grid-cols-4 gap-y-4 gap-x-2">
                  {[
                    {
                      label: 'Invite Friends',
                      icon: UserPlus,
                      onClick: () => {
                        setShowRoomMenu(false);
                        setFriendInviteQuery('');
                        setShowFriendInviteModal(true);
                      },
                    },
                    {
                      label: 'Songs',
                      icon: Music,
                      onClick: () => {
                        setShowRoomMenu(false);
                        setShowMusicDrawer(true);
                      },
                    },
                    {
                      label: 'YouTube',
                      icon: Tv,
                      onClick: () => {
                        setShowRoomMenu(false);
                        setShowVideoModal(true);
                      },
                    },
                    {
                      label: giftSoundsOn ? 'Gift Sounds' : 'Muted SFX',
                      icon: Volume1,
                      onClick: () => {
                        setGiftSoundsOn((v) => !v);
                        onToast?.(giftSoundsOn ? 'Gift sounds muted.' : 'Gift sounds enabled.');
                        setShowRoomMenu(false);
                      },
                    },
                    {
                      label: 'Report Room',
                      icon: ShieldAlert,
                      onClick: () => {
                        setShowRoomMenu(false);
                        onReportRoom(activeRoom);
                      },
                    },
                    {
                      label: 'Exit',
                      icon: LogOut,
                      danger: true,
                      onClick: () => {
                        setShowRoomMenu(false);
                        onLeaveRoom();
                      },
                    },
                    {
                      label: 'Settings',
                      icon: Settings,
                      onClick: () => {
                        setShowRoomMenu(false);
                        setShowSettingsSheet(true);
                      },
                    },
                    {
                      label: 'Recommend Card',
                      icon: Upload,
                      onClick: () => {
                        onSendMessage(`shared a Recommendation Card for ${activeRoom.title}!`, 'text');
                        onToast?.('Recommendation Card sent to room!');
                        setShowRoomMenu(false);
                      },
                    },
                    {
                      label: 'Rally Fans',
                      icon: Flag,
                      onClick: () => {
                        onSendReaction('📣');
                        onSendMessage('rallied all fans to the Voice Room! 📣', 'text');
                        setShowRoomMenu(false);
                      },
                    },
                  ].map((fn) => {
                    const Icon = fn.icon;
                    return (
                      <button
                        key={fn.label}
                        type="button"
                        onClick={fn.onClick}
                        className="flex flex-col items-center gap-1.5 cursor-pointer group"
                      >
                        <span className={`w-11 h-11 rounded-2xl flex items-center justify-center ${fn.danger ? 'bg-rose-500/20 text-rose-300' : 'bg-white/8 text-white/90 group-hover:bg-white/15'}`}>
                          <Icon className="w-5 h-5" />
                        </span>
                        <span className="text-[10px] font-medium text-white/80 text-center leading-tight">
                          {fn.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Incoming Gift Celebration Burst + Combo Pill Banner */}
        {giftFx && (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-24 z-30 flex flex-col items-center animate-soft-pop">
              <div className="relative">
                <div className="absolute -inset-6 rounded-full bg-gradient-to-tr from-amber-400/35 via-pink-500/35 to-cyan-400/35 blur-2xl" />
                <span className="relative text-7xl sm:text-8xl drop-shadow-[0_10px_25px_rgba(255,90,140,0.65)] block animate-bounce">
                  {giftFx.giftEmoji}
                </span>
              </div>
              {giftFx.giftValue && giftFx.giftValue >= 300 && (
                <span className="mt-1 px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-rose-500 text-white text-[11px] font-display font-black tracking-wide shadow-lg">
                  ✨ {giftFx.giftName} ✨
                </span>
              )}
            </div>
            <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 max-w-[92%] bg-gradient-to-r from-[#2c254a]/95 via-[#43234a]/95 to-[#1c3252]/95 border border-amber-300/50 backdrop-blur-md text-white pl-2 pr-3 py-1.5 rounded-full shadow-2xl flex items-center gap-2 animate-soft-pop">
              <span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-xl shrink-0">
                {giftFx.giftEmoji}
              </span>
              <div className="min-w-0 leading-tight">
                <p className="text-[11px] font-bold truncate">
                  {giftFx.senderName} <span className="text-pink-300">→ {giftFx.recipientName}</span>
                </p>
                <p className="text-[10px] text-amber-200 truncate">{giftFx.giftName}</p>
              </div>
              <span className="ml-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-slate-900 font-display font-black text-xs italic tabular-nums shrink-0 shadow">
                ×{giftFx.comboCount || 1}
              </span>
            </div>
            {/* Floating Tappable Combo Button (bottom-right) */}
            <button
              type="button"
              onClick={() => onOpenGiftPicker(giftFx.recipientName)}
              aria-label={`Send combo gift to ${giftFx.recipientName}`}
              className="fixed sm:absolute bottom-24 right-4 z-40 w-16 h-16 rounded-full bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 p-[3px] shadow-[0_6px_24px_rgba(251,146,60,0.6)] hover:scale-105 active:scale-95 transition-transform cursor-pointer animate-soft-pop"
            >
              <span className="w-full h-full rounded-full bg-gradient-to-b from-[#2f1d45] to-[#1a132c] flex flex-col items-center justify-center leading-none text-white">
                <span className="text-[10px] font-display font-bold tracking-wider uppercase text-amber-300">Combo</span>
                <span className="text-base font-display font-black italic tabular-nums">×{giftFx.comboCount || 1}</span>
              </span>
            </button>
          </>
        )}

        {/* Active Red Packet Broadcast Banner */}
        {activeRoom.redPacket && activeRoom.redPacket.expiresAt > pkClockNow && (
          <button
            type="button"
            onClick={() => setShowRedPacketGrab(true)}
            className="relative z-20 mx-auto mt-1 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-orange-500 via-rose-500 to-amber-500 text-white text-[11px] font-bold shadow-lg flex items-center gap-1.5 animate-soft-pop cursor-pointer"
          >
            <span>🧧</span>
            <span>{activeRoom.redPacket.senderName} dropped {activeRoom.redPacket.amount.toLocaleString()} Gold!</span>
            <span className="px-1.5 py-0.5 rounded-full bg-black/25 tabular-nums">
              {Math.max(0, Math.ceil((activeRoom.redPacket.expiresAt - pkClockNow) / 1000))}s
            </span>
          </button>
        )}

        {/* ===================== MODE-SPECIFIC STAGE ===================== */}
        <div className="relative z-10 shrink-0 max-w-2xl w-full mx-auto px-3 sm:px-5">
          <div className={!isRoomOpenForMe ? 'opacity-30 pointer-events-none select-none' : ''}>
        {mode === 'video' ? (
          <section className="relative z-10 max-w-2xl w-full mx-auto px-3 sm:px-5 pt-1 pb-2 shrink-0 space-y-3">
            {/* YouTube Watch-Together Panel */}
            <div className="w-full rounded-2xl bg-black/55 border border-white/12 overflow-hidden aspect-[16/9] max-h-52 flex flex-col items-center justify-center relative">
              {ytId ? (
                <>
                  <iframe
                    src={`https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1`}
                    title={activeRoom.videoTitle || 'Room video'}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                  <button
                    type="button"
                    onClick={() => setShowVideoModal(true)}
                    className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-black/75 hover:bg-black/90 text-[10px] font-bold text-white cursor-pointer flex items-center gap-1"
                  >
                    <Search className="w-3 h-3" /> Browse
                  </button>
                </>
              ) : (
                <div className="p-4 text-center space-y-3">
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 text-xs font-extrabold text-white">
                    <span className="px-1.5 py-0.5 rounded bg-red-600 text-[9px] font-black">▶</span> YouTube
                  </span>
                  <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[9px] font-bold">
                    Safe Mode
                  </span>
                  <p className="text-xs sm:text-sm font-medium text-white/90 max-w-xs mx-auto leading-snug">
                    Watch family-safe Hindi & English songs, videos, and full movies together
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowVideoModal(true)}
                    className="px-6 py-2 rounded-full bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow cursor-pointer"
                  >
                    Browse Videos & Movies
                  </button>
                </div>
              )}
            </div>

            {/* Compact 2x5 Seat Strip */}
            <div className="grid grid-cols-5 gap-y-2 gap-x-1 justify-items-center">
              {Array.from({ length: 10 }, (_, idx) => {
                const s = seatByIndex(idx);
                return (
                  <SeatCircle
                    key={idx}
                    seat={s}
                    seatIndex={idx}
                    compact
                    isOwnerSeat={s?.userId === activeRoom.ownerId}
                    locked={Boolean(activeRoom.lockedSeatIndices?.includes(idx))}
                    seatMuted={Boolean(activeRoom.mutedSeatIndices?.includes(idx))}
                    sticker={s ? seatStickers[s.userId] : undefined}
                    onEmptyClick={handleSeatTap}
                    onOccupiedClick={setSelectedSeat}
                  />
                );
              })}
            </div>
            <div className="flex justify-end pr-0.5">
              <RoomMusicPill music={activeRoom.music} onClick={() => setShowMusicDrawer(true)} />
            </div>
          </section>
        ) : mode === 'auction' ? (
          <section className="relative z-10 max-w-2xl w-full mx-auto px-3 sm:px-5 pt-1 pb-2 shrink-0 space-y-3">
            {/* Auction Top Switcher Bar */}
            <div className="flex items-center justify-between gap-2">
              <SeatCircle
                seat={seatByIndex(0)}
                seatIndex={0}
                compact
                isOwnerSeat={seatByIndex(0)?.userId === activeRoom.ownerId}
                onEmptyClick={handleSeatTap}
                onOccupiedClick={setSelectedSeat}
              />

              <div className="flex flex-col items-center gap-1.5">
                <p className="text-[10px] text-purple-200/80 font-medium">choose to switch the room mode</p>
                <div className="flex items-center gap-1 bg-black/35 p-1 rounded-full border border-white/10">
                  <button
                    type="button"
                    onClick={() => canModerate && onModerate('auctionSubMode', undefined, 'bidding')}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      (activeRoom.auctionSubMode || 'bidding') === 'bidding'
                        ? 'bg-indigo-500 text-white'
                        : 'text-purple-200/80'
                    }`}
                  >
                    Bidding
                  </button>
                  <button
                    type="button"
                    onClick={() => canModerate && onModerate('auctionSubMode', undefined, 'relationship')}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                      activeRoom.auctionSubMode === 'relationship'
                        ? 'bg-fuchsia-500 text-white'
                        : 'text-purple-200/80'
                    }`}
                  >
                    Relationship
                  </button>
                </div>
              </div>

              <span className="px-2 py-1 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-200 text-[10px] font-black flex flex-col items-center leading-none shrink-0">
                TOP
                <Crown className="w-3.5 h-3.5 fill-current mt-0.5" />
              </span>
            </div>

            {/* Auction Center Spotlight */}
            <div className="flex items-center justify-around gap-2 py-1">
              <button
                type="button"
                onClick={() => {
                  if (canModerate) {
                    setAuctionDraft(activeRoom.auctionRelationship || '');
                    setShowAuctionModal('relation');
                  }
                }}
                className="w-24 rounded-2xl border border-amber-200/35 bg-black/25 px-2 py-3 text-center cursor-pointer hover:bg-black/35"
              >
                <p className="text-[10px] text-amber-200 font-bold truncate">
                  {activeRoom.auctionRelationship || 'No relationship set'}
                </p>
              </button>

              <SeatCircle
                seat={seatByIndex(1)}
                seatIndex={1}
                large
                locked={Boolean(activeRoom.lockedSeatIndices?.includes(1))}
                seatMuted={Boolean(activeRoom.mutedSeatIndices?.includes(1))}
                onEmptyClick={handleSeatTap}
                onOccupiedClick={setSelectedSeat}
              />

              <button
                type="button"
                onClick={() => {
                  setAuctionDraft(String((activeRoom.auctionPrice || 0) + 50));
                  setShowAuctionModal(canModerate ? 'price' : 'bid');
                }}
                className="w-24 rounded-2xl border border-amber-200/35 bg-black/25 px-2 py-3 text-center cursor-pointer hover:bg-black/35"
              >
                <p className="text-[11px] text-amber-300 font-extrabold tabular-nums">
                  {activeRoom.auctionPrice ? `${activeRoom.auctionPrice} 🪙` : 'No price set'}
                </p>
                {activeRoom.auctionTopBidder && (
                  <p className="text-[9px] text-purple-200 truncate">{activeRoom.auctionTopBidder}</p>
                )}
              </button>
            </div>

            {/* Right-edge Room Music Pill (matches screenshot Auction stage) */}
            <div className="flex justify-end -mt-1">
              <RoomMusicPill music={activeRoom.music} onClick={() => setShowMusicDrawer(true)} />
            </div>

            {/* Glowing VIP 3-Seat Podium */}
            <div className="relative rounded-3xl border border-amber-300/60 bg-purple-950/65 px-4 pt-4 pb-2.5 shadow-[0_0_24px_rgba(251,191,36,0.18)]">
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-300 to-yellow-500 text-slate-900 text-[10px] font-black tracking-wider flex items-center gap-1 shadow">
                <Crown className="w-3 h-3 fill-current" /> VIP
              </span>
              <div className="flex items-center justify-around">
                {[2, 3, 4].map((idx) => (
                  <SeatCircle
                    key={idx}
                    seat={seatByIndex(idx)}
                    seatIndex={idx}
                    compact
                    locked={Boolean(activeRoom.lockedSeatIndices?.includes(idx))}
                    seatMuted={Boolean(activeRoom.mutedSeatIndices?.includes(idx))}
                    onEmptyClick={handleSeatTap}
                    onOccupiedClick={setSelectedSeat}
                  />
                ))}
              </div>
            </div>

            {/* 5-Seat Audience Row */}
            <div className="grid grid-cols-5 gap-1 justify-items-center">
              {[5, 6, 7, 8, 9].map((idx) => (
                <SeatCircle
                  key={idx}
                  seat={seatByIndex(idx)}
                  seatIndex={idx}
                  compact
                  locked={Boolean(activeRoom.lockedSeatIndices?.includes(idx))}
                  seatMuted={Boolean(activeRoom.mutedSeatIndices?.includes(idx))}
                  onEmptyClick={handleSeatTap}
                  onOccupiedClick={setSelectedSeat}
                />
              ))}
            </div>
          </section>
        ) : (
          /* NORMAL / GAMES STAGE */
          <section className="relative z-10 max-w-2xl w-full mx-auto px-3 sm:px-6 pt-3 pb-2 shrink-0 space-y-4">
            {/* Row 1: Top Host Spotlight Pair */}
            <div className="flex items-start justify-center relative">
              <div className="flex items-center justify-center gap-1 sm:gap-2">
                <SeatCircle
                  seat={seatByIndex(0)}
                  seatIndex={0}
                  large
                  isOwnerSeat
                  ringEmoji={seatByIndex(0)?.userId === profile.uid ? equippedRingEmoji : undefined}
                  sticker={seatByIndex(0) ? seatStickers[seatByIndex(0)!.userId] : undefined}
                  onEmptyClick={handleSeatTap}
                  onOccupiedClick={setSelectedSeat}
                />
                <div className="-mt-6">
                  <PulseConnector
                    active={Boolean(seatByIndex(0)?.speaking || seatByIndex(1)?.speaking)}
                    variant={seatByIndex(0) && seatByIndex(1) ? 'shield' : 'pulse'}
                    onClick={
                      seatByIndex(0) && seatByIndex(1)
                        ? () => setBondCardPair({ left: seatByIndex(0)!, right: seatByIndex(1)!, kind: 'cp' })
                        : undefined
                    }
                  />
                </div>
                <SeatCircle
                  seat={seatByIndex(1)}
                  seatIndex={1}
                  large
                  isAdminSeat
                  locked={Boolean(activeRoom.lockedSeatIndices?.includes(1))}
                  seatMuted={Boolean(activeRoom.mutedSeatIndices?.includes(1))}
                  ringEmoji={seatByIndex(1)?.userId === profile.uid ? equippedRingEmoji : undefined}
                  sticker={seatByIndex(1) ? seatStickers[seatByIndex(1)!.userId] : undefined}
                  onEmptyClick={handleSeatTap}
                  onOccupiedClick={setSelectedSeat}
                />
              </div>

              <RoomMusicPill
                music={activeRoom.music}
                onClick={() => setShowMusicDrawer(true)}
                className="absolute right-0 top-7"
              />
            </div>

            {(activeRoom.pk?.active && activeRoom.pk.endsAt > pkClockNow || pkMode) && (() => {
              const livePk = activeRoom.pk?.active && activeRoom.pk.endsAt > pkClockNow ? activeRoom.pk : null;
              const scoreA = livePk ? livePk.scoreA : pkScores[0];
              const scoreB = livePk ? livePk.scoreB : pkScores[1];
              const total = scoreA + scoreB;
              const leftPct = total === 0 ? 50 : Math.max(12, Math.min(88, Math.round((scoreA / total) * 100)));
              const remSec = livePk ? Math.max(0, Math.ceil((livePk.endsAt - pkClockNow) / 1000)) : 0;
              const mm = String(Math.floor(remSec / 60)).padStart(2, '0');
              const ss = String(remSec % 60).padStart(2, '0');
              return (
                <div className="max-w-sm mx-auto px-2 space-y-1 animate-soft-pop">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        sound.coin();
                        if (livePk) onControlPk?.('vote', { side: 'A' });
                        else setPkScores(([a, b]) => [a + 10, b]);
                      }}
                      className="text-rose-200 hover:text-white cursor-pointer tabular-nums"
                    >
                      RED · {scoreA} (+10)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (canModerate && livePk) onControlPk?.('end');
                      }}
                      className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[10px] font-extrabold tracking-wide tabular-nums cursor-pointer"
                    >
                      {livePk ? `PK ${mm}:${ss}` : 'PK'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.coin();
                        if (livePk) onControlPk?.('vote', { side: 'B' });
                        else setPkScores(([a, b]) => [a, b + 10]);
                      }}
                      className="text-sky-200 hover:text-white cursor-pointer tabular-nums"
                    >
                      (+10) {scoreB} · BLUE
                    </button>
                  </div>
                  <div className="h-2.5 rounded-full overflow-hidden flex bg-black/30 ring-1 ring-white/20">
                    <div className="bg-gradient-to-r from-rose-500 to-pink-400 transition-all duration-300" style={{ width: `${leftPct}%` }} />
                    <div className="bg-gradient-to-r from-sky-400 to-cyan-300 transition-all duration-300" style={{ width: `${100 - leftPct}%` }} />
                  </div>
                </div>
              );
            })()}

            {/* Rows 2 & 3: 4 Paired Seats (Seats 2–9) */}
            <div className="space-y-3">
              {[
                [2, 3, 4, 5],
                [6, 7, 8, 9],
              ].map((row, rowIdx) => (
                <div key={rowIdx} className="flex items-center justify-between sm:justify-around gap-2">
                  <div className="flex items-center">
                    <SeatCircle
                      seat={seatByIndex(row[0])}
                      seatIndex={row[0]}
                      locked={Boolean(activeRoom.lockedSeatIndices?.includes(row[0]))}
                      seatMuted={Boolean(activeRoom.mutedSeatIndices?.includes(row[0]))}
                      ringEmoji={seatByIndex(row[0])?.userId === profile.uid ? equippedRingEmoji : undefined}
                      sticker={seatByIndex(row[0]) ? seatStickers[seatByIndex(row[0])!.userId] : undefined}
                      onEmptyClick={handleSeatTap}
                      onOccupiedClick={setSelectedSeat}
                    />
                    <div className="-mt-5 -mx-1">
                      <PulseConnector
                        compact
                        active={Boolean(seatByIndex(row[0])?.speaking || seatByIndex(row[1])?.speaking)}
                        variant={seatByIndex(row[0]) && seatByIndex(row[1]) ? 'bro' : 'pulse'}
                        onClick={
                          seatByIndex(row[0]) && seatByIndex(row[1])
                            ? () => setBondCardPair({ left: seatByIndex(row[0])!, right: seatByIndex(row[1])!, kind: 'apprentice' })
                            : undefined
                        }
                      />
                    </div>
                    <SeatCircle
                      seat={seatByIndex(row[1])}
                      seatIndex={row[1]}
                      locked={Boolean(activeRoom.lockedSeatIndices?.includes(row[1]))}
                      seatMuted={Boolean(activeRoom.mutedSeatIndices?.includes(row[1]))}
                      ringEmoji={seatByIndex(row[1])?.userId === profile.uid ? equippedRingEmoji : undefined}
                      sticker={seatByIndex(row[1]) ? seatStickers[seatByIndex(row[1])!.userId] : undefined}
                      onEmptyClick={handleSeatTap}
                      onOccupiedClick={setSelectedSeat}
                    />
                  </div>

                  <div className="flex items-center">
                    <SeatCircle
                      seat={seatByIndex(row[2])}
                      seatIndex={row[2]}
                      locked={Boolean(activeRoom.lockedSeatIndices?.includes(row[2]))}
                      seatMuted={Boolean(activeRoom.mutedSeatIndices?.includes(row[2]))}
                      ringEmoji={seatByIndex(row[2])?.userId === profile.uid ? equippedRingEmoji : undefined}
                      sticker={seatByIndex(row[2]) ? seatStickers[seatByIndex(row[2])!.userId] : undefined}
                      onEmptyClick={handleSeatTap}
                      onOccupiedClick={setSelectedSeat}
                    />
                    <div className="-mt-5 -mx-1">
                      <PulseConnector
                        compact
                        active={Boolean(seatByIndex(row[2])?.speaking || seatByIndex(row[3])?.speaking)}
                        variant={seatByIndex(row[2]) && seatByIndex(row[3]) ? 'bro' : 'pulse'}
                        onClick={
                          seatByIndex(row[2]) && seatByIndex(row[3])
                            ? () => setBondCardPair({ left: seatByIndex(row[2])!, right: seatByIndex(row[3])!, kind: 'bro' })
                            : undefined
                        }
                      />
                    </div>
                    <SeatCircle
                      seat={seatByIndex(row[3])}
                      seatIndex={row[3]}
                      locked={Boolean(activeRoom.lockedSeatIndices?.includes(row[3]))}
                      seatMuted={Boolean(activeRoom.mutedSeatIndices?.includes(row[3]))}
                      ringEmoji={seatByIndex(row[3])?.userId === profile.uid ? equippedRingEmoji : undefined}
                      sticker={seatByIndex(row[3]) ? seatStickers[seatByIndex(row[3])!.userId] : undefined}
                      onEmptyClick={handleSeatTap}
                      onOccupiedClick={setSelectedSeat}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
          </div>

          {/* Closed Room Overlay: Mics unavailable + Active Recommended Rooms (matches WePlay screenshot) */}
          {!isRoomOpenForMe && (() => {
            const activeRecommended = rooms
              .filter((r) => r.id !== activeRoom.id && r.isOwnerOrAdminOnline !== false)
              .sort((a, b) => (b.listenerCount || 0) - (a.listenerCount || 0))
              .slice(0, 3);
            return (
              <div className="absolute inset-x-3 sm:inset-x-5 inset-y-1 z-30 rounded-3xl bg-black/55 backdrop-blur-[5px] border border-white/10 px-4 py-5 flex flex-col items-center justify-center text-center shadow-2xl">
                <p className="text-[13px] sm:text-sm font-medium text-white/95 leading-snug max-w-[300px]">
                  The room owner and admin / Co-owner have exited from the room. Mics are temporarily unavailable. Here are some recommended rooms
                </p>

                {activeRecommended.length > 0 ? (
                  <div className="mt-5 w-full grid grid-cols-3 gap-2.5 sm:gap-4 max-w-sm">
                    {activeRecommended.map((rec) => (
                      <button
                        key={rec.id}
                        type="button"
                        onClick={() => {
                          sound.tap();
                          onJoinRoom(rec.id);
                        }}
                        className="flex flex-col items-center gap-1.5 group cursor-pointer"
                      >
                        <div className={`w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full bg-gradient-to-br ${rec.themeColor} ring-2 ring-white/85 shadow-lg overflow-hidden flex items-center justify-center text-2xl transition-transform group-hover:scale-105 group-active:scale-95`}>
                          {rec.coverUrl ? (
                            <img src={rec.coverUrl} alt={rec.title} className="w-full h-full object-cover" />
                          ) : (
                            <span>{rec.category === 'music' ? '🎧' : rec.category === 'game' ? '🎮' : rec.category === 'party' ? '👑' : '🎙️'}</span>
                          )}
                        </div>
                        <span className="text-[12px] font-display font-bold text-white truncate max-w-full px-0.5 leading-tight">
                          {rec.title}
                        </span>
                        <span className="text-[11px] font-medium text-white/80 inline-flex items-center gap-1 tabular-nums leading-none">
                          {Math.max(1, rec.listenerCount || 1)} online
                          <svg viewBox="0 0 12 12" className="w-3 h-3 text-white/90" fill="currentColor" aria-hidden="true">
                            <rect x="1" y="6" width="2" height="5" rx="0.8" />
                            <rect x="5" y="2" width="2" height="9" rx="0.8" />
                            <rect x="9" y="4.5" width="2" height="6.5" rx="0.8" />
                          </svg>
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    <p className="text-xs text-white/65">
                      No other rooms are active right now.
                    </p>
                    <button
                      type="button"
                      onClick={() => (onMinimize ? onMinimize() : onLeaveRoom())}
                      className="px-4 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-display font-bold cursor-pointer"
                    >
                      Browse Rooms
                    </button>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {micError && (
          <p className="relative z-10 text-center text-xs text-rose-300 bg-black/30 rounded-xl mx-4 px-3 py-1.5">
            {micError}
          </p>
        )}

        {mySeat && (
          <div className="relative z-10 flex items-center justify-center gap-2 pb-1">
            <span className="text-[11px] text-cyan-200 font-medium tabular-nums">
              {micActive ? `Mic live · ${Math.round(micLevel * 100)}%` : isOwner ? 'Host seat locked · Tap mic to speak' : 'Seated · Tap mic to speak'}
            </span>
            {!isOwner && (
              <button
                type="button"
                onClick={onLeaveSeat}
                className="text-[11px] font-semibold text-amber-300 hover:underline cursor-pointer"
              >
                Step down
              </button>
            )}
          </div>
        )}

        {/* Floating Emoji Reactions */}
        <div className="pointer-events-none fixed inset-x-0 bottom-20 h-56 overflow-hidden z-20">
          {floatingReactions.map((r) => (
            <div key={r.id} style={{ left: `${r.leftPct}%` }} className="absolute bottom-0 text-3xl animate-float-up drop-shadow-md">
              {r.emoji}
            </div>
          ))}
        </div>

        {/* Right Floating Promo Orb + Red Packet + Gift Chest */}
        <div className="fixed right-3 bottom-24 z-20 flex flex-col items-center gap-3">
          {activeRoom.redPacket && activeRoom.redPacket.expiresAt > pkClockNow && (
            <button
              type="button"
              onClick={() => setShowRedPacketGrab(true)}
              aria-label="Grab Red Packet"
              className="relative w-12 h-12 rounded-2xl bg-gradient-to-b from-orange-400 to-rose-600 shadow-lg ring-2 ring-amber-200/80 flex flex-col items-center justify-center cursor-pointer animate-bounce"
            >
              <span className="text-xl leading-none">🧧</span>
              <span className="text-[9px] font-black text-amber-100 tabular-nums leading-none mt-0.5">
                {Math.max(0, Math.ceil((activeRoom.redPacket.expiresAt - pkClockNow) / 1000))}s
              </span>
            </button>
          )}
          {showPromoOrb && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  onLeaveRoom();
                  onOpenVip();
                }}
                aria-label="Open VIP Event"
                className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 via-fuchsia-500 to-amber-400 p-1 shadow-lg ring-2 ring-amber-200/80 flex items-center justify-center cursor-pointer"
              >
                <span className="w-full h-full rounded-full bg-black/25 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-amber-200" />
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowPromoOrb(false)}
                aria-label="Dismiss promo"
                className="absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowTreasureSheet(true)}
            aria-label="Open daily task treasure chest"
            className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-400 via-sky-500 to-emerald-400 p-0.5 shadow-lg ring-2 ring-white/50 flex items-center justify-center cursor-pointer"
          >
            <span className="w-full h-full rounded-[14px] bg-slate-900/20 flex items-center justify-center text-xl leading-none">
              🧰
            </span>
          </button>
        </div>

        {/* Live System Notices & Chat Stream */}
        <div className="relative z-10 flex-1 overflow-y-auto px-3 sm:px-5 pb-3 max-w-2xl w-full mx-auto space-y-2 pr-16">
          <div className="rounded-2xl bg-black/28 backdrop-blur-xs border border-white/5 px-3.5 py-2 text-[12px] leading-relaxed text-white/92">
            <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold mr-1">
              <Bell className="w-3.5 h-3.5 fill-current" /> system:
            </span>
            Welcome to ITACHI WORLD Voice Room. Keep voice chats respectful and age-appropriate.{' '}
            <button type="button" onClick={() => setShowRulesModal(true)} className="text-cyan-300 font-semibold underline cursor-pointer">
              Regulations
            </button>
          </div>

          {roomMessages
            .filter((m) => !m.id.startsWith(`sys-${activeRoom.id}-welcome`))
            .map((m) => (
              <div key={m.id}>
                {m.type === 'system' ? (
                  <div className="rounded-xl bg-black/28 px-3 py-1.5 text-xs text-cyan-100/90 inline-flex items-center gap-1">
                    <Bell className="w-3 h-3 text-amber-300 fill-current shrink-0" />
                    <span className="text-amber-300 font-semibold">system:</span>
                    {m.text}
                  </div>
                ) : m.type === 'gift' ? (
                  (() => {
                    const ret = calcGiftReturns(m.giftValue || 0);
                    const { eligibleForGold, returnCharm } = ret;
                    const goldMatch = String(m.text || '').match(/\(\+(\d+)\s*Gold\)/i);
                    const rolledGold = goldMatch ? Number(goldMatch[1]) : 0;
                    const cleanText = String(m.text || '').replace(/\s*\(\+\d+\s*Gold\)/i, '');
                    return (
                      <div className="rounded-2xl bg-[#09212a]/85 backdrop-blur-md border border-white/10 px-3.5 py-2.5 max-w-[285px] shadow-lg space-y-1.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0 text-[12.5px] leading-snug text-white/95">
                            Sent <strong className="text-white font-bold">{m.recipientName || 'Everyone'}</strong>{' '}
                            <span className="text-cyan-200 font-semibold">{cleanText}</span>!
                            <span className="block text-[11px] text-white/75 mt-0.5">You perform, I cheer!</span>
                          </div>
                          <span className="text-3xl leading-none shrink-0 drop-shadow-[0_4px_10px_rgba(251,191,36,0.45)]">
                            {m.giftEmoji || '🎁'}
                          </span>
                        </div>
                        <div className="pt-1 border-t border-white/10 text-[11px] font-semibold flex items-center gap-1.5 flex-wrap">
                          {rolledGold > 0 ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/25 text-emerald-300 font-extrabold tabular-nums">
                              +{rolledGold.toLocaleString()} Gold
                            </span>
                          ) : eligibleForGold ? (
                            <span className="text-emerald-300 tabular-nums">
                              Gold +{ret.luckyMinGold.toLocaleString()}–{ret.luckyMaxGold.toLocaleString()},
                            </span>
                          ) : null}
                          <span className="text-yellow-300 tabular-nums">Charm +{returnCharm.toLocaleString()}</span>
                        </div>
                      </div>
                    );
                  })()
                ) : m.type === 'image' && m.imageUrl ? (
                  <div className="rounded-2xl bg-black/32 p-2 inline-block max-w-[230px] space-y-1">
                    <span className="font-semibold text-cyan-300 text-xs block">{m.senderName}</span>
                    <img
                      src={m.imageUrl}
                      alt={m.text || 'Shared photo'}
                      referrerPolicy="no-referrer"
                      className="rounded-xl max-h-48 w-auto object-cover"
                    />
                  </div>
                ) : (() => {
                  const tagMatch = m.text.match(/^\[W:([A-Za-z0-9_-]+)\]\s*(.*)$/);
                  const matchedSticker = tagMatch
                    ? MASCOT_STICKERS.find((s) => s.tag.toLowerCase() === `[w:${tagMatch[1].toLowerCase()}]`)
                    : undefined;
                  if (matchedSticker) {
                    return (
                      <div className="rounded-2xl bg-black/28 px-3 py-2 text-[13px] inline-flex items-center gap-2 max-w-full">
                        <span className="font-semibold text-cyan-300">{m.senderName}:</span>
                        <MascotStickerSvg id={matchedSticker.id} className="w-8 h-7 shrink-0" />
                        <span className="text-xs text-white/90 font-medium">{matchedSticker.label}</span>
                      </div>
                    );
                  }
                  return (
                    <div className="rounded-2xl bg-black/28 px-3 py-2 text-[13px] inline-block max-w-full">
                      <span className="font-semibold text-cyan-300 mr-1.5">{m.senderName}:</span>
                      <span className={m.type === 'emoji' ? 'text-2xl align-middle' : 'text-white/95 break-words'}>
                        {m.text}
                      </span>
                    </div>
                  );
                })()}
              </div>
            ))}
          <div ref={chatEndRef} />
        </div>

        {/* Waving DP Mascot & Emoji Drawer */}
        {showEmojis && (
          <div className="relative z-30 max-w-2xl w-full mx-auto px-3 pb-2">
            <EmoticonStickerDrawer
              onClose={() => setShowEmojis(false)}
              onSelectSticker={(stk) => {
                onSendReaction(stk.emoji, stk.id);
                onSendMessage(`${stk.tag} ${stk.label}`, 'text');
              }}
              onSelectEmoji={(em) => {
                onSendReaction(em);
                onSendMessage(em, 'emoji');
              }}
              onAction={(act) => {
                if (act === 'dice') {
                  const roll = Math.floor(Math.random() * 6) + 1;
                  sound.spin();
                  onSendReaction('🎲');
                  onSendMessage(`rolled a 🎲 ${roll}!`, 'text');
                } else if (act === 'rps') {
                  const p = ['✊ Rock', '✋ Paper', '✌️ Scissors'][Math.floor(Math.random() * 3)];
                  onSendReaction(p.split(' ')[0]);
                  onSendMessage(`played ${p}`, 'text');
                } else if (act === 'coin') {
                  const side = Math.random() < 0.5 ? 'Heads 🪙' : 'Tails 🪙';
                  sound.coin();
                  onSendReaction('🪙');
                  onSendMessage(`tossed a coin: ${side}`, 'text');
                } else if (act === 'wave') {
                  onSendReaction('👋', 'wave');
                  onSendMessage('waved to everyone! 👋', 'text');
                } else {
                  sound.gift();
                  onSendReaction('✨', 'awesome');
                  onSendMessage('sent a light burst! ✨', 'text');
                }
              }}
            />
          </div>
        )}

        {/* Bottom Voice Room Bar */}
        <footer className="relative z-30 px-2.5 sm:px-5 pt-2 pb-safe max-w-2xl w-full mx-auto shrink-0">
          {(() => {
            const taskList = Object.values(tasks || {});
            const completedCount = taskList.filter((t) => t.claimed || t.progress >= 1).length;
            const ringPct =
              taskList.length > 0
                ? Math.max(0.18, Math.min(1, completedCount / Math.max(1, taskList.length)))
                : 0.52;
            const r = 19.25;
            const c = 2 * Math.PI * r;
            const dashOffset = c * (1 - ringPct);

            return (
              <form onSubmit={handleSend} className="flex items-center gap-1.5 sm:gap-2 pb-2">
                {/* Speaker */}
                <button
                  type="button"
                  onClick={() => setSpeakerOn((v) => !v)}
                  aria-label="Speaker"
                  className="w-10 h-10 rounded-full bg-[#072e36]/75 hover:bg-[#0a3c46]/85 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  {speakerOn ? (
                    <svg viewBox="0 0 24 24" className="w-[21px] h-[21px] text-white" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4.5 9.6C4.5 8.88 5.08 8.3 5.8 8.3H8.6L13.1 4.9C13.95 4.25 15.15 4.86 15.15 5.93V18.07C15.15 19.14 13.95 19.75 13.1 19.1L8.6 15.7H5.8C5.08 15.7 4.5 15.12 4.5 14.4V9.6Z" />
                      <path d="M18.3 9.2C19.35 10.65 19.35 13.35 18.3 14.8" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" className="w-[21px] h-[21px] text-rose-300" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4.5 9.6C4.5 8.88 5.08 8.3 5.8 8.3H8.6L13.1 4.9C13.95 4.25 15.15 4.86 15.15 5.93V18.07C15.15 19.14 13.95 19.75 13.1 19.1L8.6 15.7H5.8C5.08 15.7 4.5 15.12 4.5 14.4V9.6Z" />
                      <path d="M17.5 9.5L21 14.5M21 9.5L17.5 14.5" />
                    </svg>
                  )}
                </button>

                {/* Mic */}
                <button
                  type="button"
                  onClick={onToggleMic}
                  aria-label="Mic"
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    micActive
                      ? 'bg-emerald-500/90 text-white shadow-[0_0_14px_rgba(16,185,129,0.5)]'
                      : 'bg-[#072e36]/75 hover:bg-[#0a3c46]/85 text-white/75'
                  }`}
                >
                  {micActive ? (
                    <svg viewBox="0 0 24 24" className="w-[21px] h-[21px]" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="8.7" y="3.5" width="6.6" height="11" rx="3.3" />
                      <path d="M5.8 11.4C5.8 14.8 8.58 17.6 12 17.6C15.42 17.6 18.2 14.8 18.2 11.4" />
                      <path d="M12 17.6V20.5" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" className="w-[21px] h-[21px]" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9.6 6.2C9.6 4.7 10.67 3.5 12 3.5C13.33 3.5 14.4 4.7 14.4 6.2V11.2" />
                      <path d="M9.6 11.1V12.1C9.6 13.43 10.67 14.5 12 14.5" />
                      <path d="M17.8 11.4C17.8 14.55 15.2 17.1 12 17.1C9.65 17.1 7.62 15.72 6.7 13.72" />
                      <path d="M12 17.1V20.2" />
                      <path d="M4.5 4.2L19.5 19.6" strokeWidth="1.95" />
                    </svg>
                  )}
                </button>

                {/* Type... pill (opens exact white message composer bar) */}
                <button
                  type="button"
                  onClick={() => {
                    if (!isRoomOpenForMe) {
                      sound.error();
                      onToast?.('Room is closed until the Owner or an Admin comes online.');
                      return;
                    }
                    sound.tap();
                    setShowEmojis(false);
                    setComposerOpen(true);
                    setComposerEmojisOpen(false);
                    window.setTimeout(() => composerInputRef.current?.focus(), 40);
                  }}
                  className="flex-1 min-w-0 h-10 px-4 rounded-full bg-[#072e36]/75 hover:bg-[#0a3c46]/85 text-left text-[15px] font-medium text-white/55 truncate cursor-pointer transition-colors"
                >
                  {!isRoomOpenForMe ? 'Room Closed' : chatText.trim() || 'Type...'}
                </button>

                {/* Winking Smiley */}
                <button
                  type="button"
                  onClick={() => {
                    if (!isRoomOpenForMe) {
                      sound.error();
                      onToast?.('Room is closed until the Owner or an Admin comes online.');
                      return;
                    }
                    setShowEmojis((v) => !v);
                  }}
                  aria-label="Emojis"
                  className="w-10 h-10 rounded-full bg-[#072e36]/75 hover:bg-[#0a3c46]/85 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] text-white" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="8.6" />
                    <circle cx="9.1" cy="10.2" r="1" fill="currentColor" stroke="none" />
                    <path d="M15.9 9.1L14 10.2L15.9 11.3" strokeWidth="1.8" />
                    <path d="M8.5 14.3C9.4 15.8 10.65 16.5 12 16.5C13.35 16.5 14.6 15.8 15.5 14.3" />
                  </svg>
                </button>

                {/* Colorful 3D Gift Box */}
                <button
                  type="button"
                  onClick={() => {
                    if (!isRoomOpenForMe) {
                      sound.error();
                      onToast?.('Room is closed until the Owner or an Admin comes online.');
                      return;
                    }
                    onOpenGiftPicker(activeRoom.title);
                  }}
                  aria-label="Send gift"
                  className="w-10 h-10 rounded-full bg-[#072e36]/75 hover:bg-[#0a3c46]/85 flex items-center justify-center shrink-0 cursor-pointer transition-colors relative"
                >
                  <svg viewBox="0 0 32 32" className="w-[26px] h-[26px] drop-shadow-[0_2px_6px_rgba(255,95,143,0.45)]" aria-hidden="true">
                    <defs>
                      <linearGradient id="itachiGiftBox" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#ff5f96" />
                        <stop offset="100%" stopColor="#e11d74" />
                      </linearGradient>
                      <linearGradient id="itachiGiftLid" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#ff9a3c" />
                        <stop offset="100%" stopColor="#f43f8e" />
                      </linearGradient>
                      <linearGradient id="itachiGiftRibbon" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ffe566" />
                        <stop offset="100%" stopColor="#f59e0b" />
                      </linearGradient>
                    </defs>
                    {/* Bow */}
                    <path d="M16 9.5C13.2 5.2 9 6 9.6 8.8C10.1 10.6 13.5 10.6 16 9.5Z" fill="url(#itachiGiftRibbon)" />
                    <path d="M16 9.5C18.8 5.2 23 6 22.4 8.8C21.9 10.6 18.5 10.6 16 9.5Z" fill="url(#itachiGiftRibbon)" />
                    {/* Box body */}
                    <rect x="6" y="14" width="20" height="13.2" rx="2.6" fill="url(#itachiGiftBox)" />
                    {/* Vertical ribbon */}
                    <rect x="13.8" y="14" width="4.4" height="13.2" fill="url(#itachiGiftRibbon)" />
                    {/* Subtle shine */}
                    <rect x="6" y="14" width="20" height="2.2" fill="#000000" fillOpacity="0.14" />
                    {/* Lid */}
                    <rect x="4.5" y="9.2" width="23" height="5.4" rx="2" fill="url(#itachiGiftLid)" />
                    <rect x="13.4" y="9.2" width="5.2" height="5.4" fill="url(#itachiGiftRibbon)" />
                    {/* Gloss highlight */}
                    <rect x="7" y="10.4" width="4.5" height="1.2" rx="0.6" fill="#ffffff" fillOpacity="0.55" />
                  </svg>
                </button>

                {/* Treasure Chest with outer white radial progress ring */}
                <button
                  type="button"
                  onClick={() => setShowTreasureSheet(true)}
                  aria-label="Treasure chest and daily tasks"
                  className="w-10 h-10 rounded-full bg-[#072e36]/75 hover:bg-[#0a3c46]/85 flex items-center justify-center shrink-0 cursor-pointer transition-colors relative"
                >
                  <svg
                    viewBox="0 0 42 42"
                    className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="21"
                      cy="21"
                      r={r}
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="1.4"
                    />
                    <circle
                      cx="21"
                      cy="21"
                      r={r}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="1.55"
                      strokeLinecap="round"
                      strokeDasharray={c}
                      strokeDashoffset={dashOffset}
                    />
                  </svg>
                  <svg viewBox="0 0 24 24" className="w-[20px] h-[20px] text-white" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 10.2C5 7.7 7.1 5.8 9.6 5.8H14.4C16.9 5.8 19 7.7 19 10.2V16.6C19 17.7 18.1 18.6 17 18.6H7C5.9 18.6 5 17.7 5 16.6V10.2Z" />
                    <path d="M5.2 11.4H10.1M13.9 11.4H18.8" />
                    <circle cx="12" cy="11.4" r="1.8" />
                  </svg>
                </button>

                {/* 3 Rounded Squares + 1 Circle Grid */}
                <button
                  type="button"
                  onClick={() => setShowGamesDrawer(true)}
                  aria-label="Mini games"
                  className="w-10 h-10 rounded-full bg-[#072e36]/75 hover:bg-[#0a3c46]/85 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="w-[20px] h-[20px] text-white" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="4.5" y="4.5" width="5.8" height="5.8" rx="1.6" />
                    <rect x="13.7" y="4.5" width="5.8" height="5.8" rx="1.6" />
                    <rect x="4.5" y="13.7" width="5.8" height="5.8" rx="1.6" />
                    <circle cx="16.6" cy="16.6" r="2.95" />
                  </svg>
                </button>
              </form>
            );
          })()}
        </footer>

        {/* Exact White Message Composer Bar (matches user screenshot) */}
        {composerOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/25 flex flex-col justify-end"
            onClick={() => {
              setComposerOpen(false);
              setComposerEmojisOpen(false);
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-white text-slate-900 shadow-[0_-8px_30px_rgba(15,23,42,0.18)] pb-safe"
            >
              {/* Quick Emoji Bar inside composer */}
              {composerEmojisOpen && (
                <div className="px-3 pt-2.5 pb-1.5 border-b border-slate-100 flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {['😀', '😂', '❤️', '🔥', '🥰', '😎', '👏', '🎉', '😢', '🙌', '💯', '🌹', '✨', '🤝', '👑'].map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => {
                        sound.tap();
                        setChatText((t) => `${t}${em}`);
                        composerInputRef.current?.focus();
                      }}
                      className="w-9 h-9 rounded-full hover:bg-slate-100 text-2xl flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const txt = chatText.trim();
                  if (!txt) return;
                  sound.tap();
                  onSendMessage(txt, 'text');
                  setChatText('');
                  setComposerOpen(false);
                  setComposerEmojisOpen(false);
                }}
                className="max-w-2xl mx-auto px-3 py-2.5 flex items-center gap-2.5"
              >
                {/* Hidden Photo Input */}
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const img = new Image();
                      img.onload = () => {
                        const maxSide = 720;
                        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
                        const canvas = document.createElement('canvas');
                        canvas.width = Math.max(1, Math.round(img.width * scale));
                        canvas.height = Math.max(1, Math.round(img.height * scale));
                        const ctx = canvas.getContext('2d');
                        if (!ctx) return;
                        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
                        sound.success();
                        onSendMessage('Photo', 'image', dataUrl);
                        setComposerOpen(false);
                        setComposerEmojisOpen(false);
                      };
                      img.src = String(reader.result || '');
                    };
                    reader.readAsDataURL(file);
                  }}
                />

                {/* Left Gallery / Photo Button */}
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  aria-label="Send photo"
                  className="w-10 h-10 rounded-full hover:bg-slate-100 text-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <ImageIcon className="w-[24px] h-[24px] stroke-[1.8]" />
                </button>

                {/* Center Rounded Gray Input Pill with Inner Smiley Icon */}
                <div className="flex-1 min-w-0 h-11 rounded-full bg-[#f2f4f7] flex items-center pl-4 pr-1.5 gap-1.5">
                  <input
                    ref={composerInputRef}
                    type="text"
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder="Say something..."
                    className="flex-1 min-w-0 h-full bg-transparent text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      sound.tap();
                      setComposerEmojisOpen((v) => !v);
                    }}
                    aria-label="Insert emoji"
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      composerEmojisOpen ? 'bg-cyan-100 text-cyan-600' : 'text-slate-800 hover:bg-slate-200/70'
                    }`}
                  >
                    <Smile className="w-[22px] h-[22px] stroke-[1.9]" />
                  </button>
                </div>

                {/* Right Bright Cyan Send Pill */}
                <button
                  type="submit"
                  className="h-11 px-5 rounded-full bg-gradient-to-r from-[#22d3ee] to-[#06b6d4] hover:brightness-105 text-white font-display font-bold text-[15px] shadow-sm shrink-0 cursor-pointer transition-all"
                >
                  Send
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Family-Safe YouTube Songs, Videos & Full Movies Browser */}
        <YouTubeSafeBrowser
          open={showVideoModal}
          onClose={() => setShowVideoModal(false)}
          currentVideoUrl={activeRoom.videoUrl}
          onSelectVideo={({ url, title }) => {
            if (mode !== 'video' && canModerate) {
              onModerate('mode', undefined, 'video');
            }
            onModerate('video', undefined, { url, title });
            onToast?.('Playing in room for everyone!');
          }}
          onClearVideo={() => {
            onModerate('video', undefined, { url: '', title: '' });
            onToast?.('Video cleared.');
          }}
          onToast={onToast}
        />

        {/* Auction Relationship / Price / Bid Modal */}
        {showAuctionModal && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setShowAuctionModal(null)}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (showAuctionModal === 'relation') {
                  onModerate('auctionRelationship', undefined, auctionDraft.trim());
                } else if (showAuctionModal === 'price') {
                  onModerate('auctionPrice', undefined, Number(auctionDraft) || 0);
                } else {
                  onPlaceAuctionBid?.(Number(auctionDraft) || 0);
                }
                setShowAuctionModal(null);
              }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs bg-white text-slate-900 rounded-3xl p-5 space-y-3.5 animate-soft-pop"
            >
              <h3 className="font-display font-bold text-base">
                {showAuctionModal === 'relation'
                  ? 'Set Auction Relationship'
                  : showAuctionModal === 'price'
                  ? 'Set Starting Price'
                  : 'Place Your Bid'}
              </h3>
              <input
                type={showAuctionModal === 'relation' ? 'text' : 'number'}
                min={showAuctionModal === 'relation' ? undefined : 10}
                value={auctionDraft}
                onChange={(e) => setAuctionDraft(e.target.value)}
                placeholder={showAuctionModal === 'relation' ? 'e.g. Bestie, Partner, Guard' : 'Coins amount'}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-purple-600 text-white text-xs font-bold cursor-pointer">
                Confirm
              </button>
            </form>
          </div>
        )}

        {/* Floating White Seat Mini Profile Card (Screenshot 15:54:12) */}
        {selectedSeat && (() => {
          const seatPresence = presence.find((p) => p.uid === selectedSeat.userId);
          const seatShortId = toShortUserId(selectedSeat.userId);
          const seatPhoto = selectedSeat.avatarPhotoUrl || seatPresence?.avatarPhotoUrl;
          const seatLevel = seatPresence?.level ?? (selectedSeat.role === 'owner' ? 12 : 4);
          const isSelfSeat = selectedSeat.userId === profile.uid;
          const rankLabel =
            selectedSeat.role === 'owner'
              ? 'HOST'
              : selectedSeat.role === 'moderator'
              ? 'ADMIN'
              : 'DRACO';
          const seatChar = getShowcaseCharacterForUser(selectedSeat.userId, isSelfSeat);
          return (
            <div
              className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4"
              onClick={() => setSelectedSeat(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[330px] bg-white rounded-[28px] shadow-2xl overflow-hidden animate-soft-pop"
              >
                {/* Anime Character Showcase Top Banner (shows for ANY user's ID!) */}
                <button
                  type="button"
                  onClick={() => {
                    onOpenSeatProfile?.(selectedSeat);
                    setSelectedSeat(null);
                  }}
                  className={`w-full h-44 bg-gradient-to-b ${seatChar.backdropClass} relative flex items-end justify-center overflow-hidden cursor-pointer`}
                >
                  <img
                    src={seatChar.imageUrl}
                    alt={seatChar.name}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover object-top"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white via-white/60 to-transparent" />
                  <div className="relative z-10 mb-2 flex flex-col items-center">
                    <div className="p-0.5 rounded-full bg-white shadow-lg">
                      <Avatar
                        name={selectedSeat.displayName}
                        emoji={selectedSeat.avatarEmoji}
                        color={selectedSeat.avatarColor}
                        photoUrl={seatPhoto}
                        frame={selectedSeat.avatarFrame}
                        vipTier={selectedSeat.vipTier}
                        size="lg"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSeat(null);
                    }}
                    aria-label="Close card"
                    className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-slate-900/40 hover:bg-slate-900/60 text-white backdrop-blur-xs flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </button>

                {/* White Info Body */}
                <div className="px-5 pt-4 pb-5 space-y-4">
                  {/* Top badge strip + DP + Name/ID */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          onOpenSeatProfile?.(selectedSeat);
                          setSelectedSeat(null);
                        }}
                        className="shrink-0 cursor-pointer"
                      >
                        <Avatar
                          name={selectedSeat.displayName}
                          emoji={selectedSeat.avatarEmoji}
                          color={selectedSeat.avatarColor}
                          photoUrl={seatPhoto}
                          frame={selectedSeat.avatarFrame}
                          vipTier={selectedSeat.vipTier}
                          size="md"
                        />
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                            <Crown className="w-3 h-3" />
                          </span>
                          <p className="font-display font-extrabold text-base text-slate-900 truncate">
                            {selectedSeat.displayName}
                          </p>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                          <span className="px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-700 text-[10px] font-black tabular-nums">
                            💎 {seatLevel}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 text-white text-[9px] font-black tracking-wide uppercase">
                            {rankLabel}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(seatShortId).catch(() => {});
                            onToast?.(`Copied ID: ${seatShortId}`);
                          }}
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer tabular-nums"
                        >
                          ID:{seatShortId}
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 bg-amber-50/90 px-2 py-1 rounded-full shrink-0">
                      <span className="text-xs" title="Mic badge">🎙️</span>
                      <span className="text-xs" title="Verified badge">🛡️</span>
                      <span className="text-xs" title="Charm badge">🏅</span>
                    </div>
                  </div>

                  {/* Two Prominent Circular Buttons (Wave/Poke + Gift) */}
                  <div className="flex items-center justify-center gap-10 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onSendReaction('👋', 'wave');
                        onToast?.(`Waved at ${selectedSeat.displayName}!`);
                        setSelectedSeat(null);
                      }}
                      aria-label="Send quick wave reaction"
                      className="flex flex-col items-center gap-1 group cursor-pointer"
                    >
                      <span className="w-14 h-14 rounded-full bg-gradient-to-br from-[#4cc3ff] to-[#1da1f2] text-white shadow-lg shadow-sky-200 flex items-center justify-center group-active:scale-95 transition-transform">
                        <MascotStickerSvg id="wave" className="w-9 h-9" />
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500">Wave</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onOpenGiftPicker(selectedSeat.displayName);
                        setSelectedSeat(null);
                      }}
                      aria-label="Send Gift"
                      className="flex flex-col items-center gap-1 group cursor-pointer"
                    >
                      <span className="w-14 h-14 rounded-full bg-gradient-to-br from-[#ff8899] to-[#ff4f6d] text-white shadow-lg shadow-rose-200 flex items-center justify-center group-active:scale-95 transition-transform">
                        <Gift className="w-6 h-6" />
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500">Gift</span>
                    </button>
                  </div>

                  {/* Compact Footer Links: View Profile + Report (Under 13 / Abuse) + Mod Controls */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onOpenSeatProfile?.(selectedSeat);
                        setSelectedSeat(null);
                      }}
                      className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                    >
                      Profile
                    </button>
                    {!isSelfSeat && (
                      <button
                        type="button"
                        onClick={() => {
                          onReportSeatUser(selectedSeat);
                          setSelectedSeat(null);
                        }}
                        className="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" /> Report / Under 13
                      </button>
                    )}
                  </div>

                  {canModerate && !isSelfSeat && selectedSeat.role !== 'owner' && (
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onModerate('mute', selectedSeat.userId);
                          setSelectedSeat(null);
                        }}
                        className="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <VolumeX className="w-3.5 h-3.5" /> {selectedSeat.muted ? 'Unmute' : 'Mute'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onModerate('kick', selectedSeat.userId);
                          setSelectedSeat(null);
                        }}
                        className="py-2 px-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <UserMinus className="w-3.5 h-3.5" /> Kick Seat
                      </button>
                      {isOwner && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onModerate(
                                selectedSeat.role === 'moderator' ? 'demote' : 'promote',
                                selectedSeat.userId
                              );
                              setSelectedSeat(null);
                            }}
                            className="py-2 px-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Shield className="w-3.5 h-3.5" />{' '}
                            {selectedSeat.role === 'moderator' ? 'Remove Admin' : 'Make Admin'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onBanSeatUser?.(selectedSeat);
                              setSelectedSeat(null);
                            }}
                            className="py-2 px-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" /> Ban User
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Room Controls Drawer */}
        {showBagDrawer && (
          <div className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setShowBagDrawer(false)}>
            <div onClick={(e) => e.stopPropagation()} className="w-full sm:max-w-sm bg-[#06363c] border border-cyan-300/20 text-white rounded-t-3xl sm:rounded-3xl p-5 space-y-4 animate-soft-pop">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-lg">Room Controls</h3>
                <button type="button" onClick={() => setShowBagDrawer(false)} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="text-xs text-cyan-100/80 space-y-1">
                <p><strong>Owner:</strong> {activeRoom.ownerName}</p>
                <p><strong>Moderators:</strong> {activeRoom.moderatorIds.length}</p>
                <p><strong>Tier:</strong> {activeRoom.roomTier === 'advanced' ? 'Advance Room' : 'Normal Room'}</p>
              </div>
              {canModerate && (
                <div className="space-y-2.5">
                  <input type="text" maxLength={140} value={announcementDraft} onChange={(e) => setAnnouncementDraft(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-black/30 border border-white/15 text-sm text-white" />
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { onModerate('announcement', undefined, announcementDraft); setShowBagDrawer(false); }} className="flex-1 py-2.5 rounded-xl bg-cyan-500 text-white text-xs font-bold cursor-pointer">Save notice</button>
                    <button type="button" onClick={() => onModerate('lock', undefined, !activeRoom.isLocked)} className="px-4 py-2.5 rounded-xl bg-white/10 text-white text-xs font-bold cursor-pointer">{activeRoom.isLocked ? 'Unlock' : 'Lock'}</button>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowBagDrawer(false);
                  setShowMusicDrawer(true);
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-white/10 text-xs font-semibold flex items-center justify-between cursor-pointer"
              >
                <span className="inline-flex items-center gap-2"><Music className="w-4 h-4 text-cyan-300" /> Songs Player</span>
                <span className="text-cyan-200 truncate max-w-[140px]">
                  {activeRoom.music?.current?.title || 'Open Library'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Game Entertainment Sheet */}
        {showGamesDrawer && (
          <div className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setShowGamesDrawer(false)}>
            <div onClick={(e) => e.stopPropagation()} className="w-full sm:max-w-md bg-[#262932] text-white rounded-t-3xl sm:rounded-3xl p-5 space-y-5 animate-soft-pop">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base">Game Entertainment</h3>
                <button type="button" onClick={() => setShowGamesDrawer(false)} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-4 gap-y-4 gap-x-2">
                {[
                  { id: 'red-packets', label: 'Red Packets', icon: Gift, bg: 'from-rose-500 to-red-600', action: () => setShowRedPacketSend(true) },
                  { id: 'draw', label: 'Draw', icon: Palette, bg: 'from-emerald-400 to-teal-600', action: () => onLaunchGame('paint-to-hide') },
                  { id: 'quiz', label: 'Big Winner', icon: Trophy, bg: 'from-amber-400 to-orange-500', action: () => onLaunchGame('quiz-game') },
                  { id: 'bingo', label: 'Bingo', icon: Star, bg: 'from-indigo-400 to-purple-600', action: () => setShowBingoSetup(true) },
                  { id: 'lucky', label: 'Lucky Number', icon: Dices, bg: 'from-sky-400 to-blue-600', action: () => onSendMessage(`drew Lucky Number #${Math.floor(Math.random() * 99) + 1} 🎰`, 'text') },
                  { id: 'word', label: 'Word Battle', icon: Flame, bg: 'from-orange-400 to-rose-500', action: () => onLaunchGame('word-battle') },
                  { id: 'spy', label: "Who's Spy", icon: Shield, bg: 'from-cyan-400 to-sky-600', action: () => onLaunchGame('whos-the-spy') },
                  { id: 'bag', label: 'Inventory', icon: Package, bg: 'from-fuchsia-400 to-pink-600', action: () => (onOpenInventory ? onOpenInventory() : onOpenGiftPicker(activeRoom.title)) },
                ].map(({ id, label, icon: Icon, bg, action }) => (
                  <button key={id} type="button" onClick={() => { sound.tap(); setShowGamesDrawer(false); action(); }} className="flex flex-col items-center gap-1.5 cursor-pointer">
                    <span className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${bg} flex items-center justify-center shadow-md`}><Icon className="w-6 h-6 text-white" /></span>
                    <span className="text-[11px] text-slate-200 line-clamp-1">{label}</span>
                  </button>
                ))}
              </div>
              <div className="pt-3 border-t border-white/10 grid grid-cols-4 gap-3">
                {[
                  { label: 'Lottery', icon: Ticket, active: false, action: () => { onSendMessage('spun the lottery and won +50 Charm ✨', 'text'); setShowGamesDrawer(false); } },
                  { label: activeRoom.pk?.active ? 'PK Live' : 'PK', icon: Flame, active: Boolean(activeRoom.pk?.active || pkMode), action: () => { setShowGamesDrawer(false); if (canModerate) setShowCreatePk(true); else setPkMode((v) => !v); } },
                  { label: 'Music', icon: Music, active: false, action: () => { setShowGamesDrawer(false); setShowMusicDrawer(true); } },
                  { label: 'SFX', icon: Volume1, active: false, action: () => { sound.success(); setSoundFxIndex((i) => i + 1); onSendReaction(['👏', '🎉', '🔥'][soundFxIndex % 3]); } },
                  { label: 'Tasks', icon: CheckCircle2, active: false, action: () => { setShowGamesDrawer(false); setShowTreasureSheet(true); } },
                  { label: 'Order', icon: ListOrdered, active: false, action: () => { onSendMessage(activeRoom.seats.map((s) => `${s.seatIndex + 1}.${s.displayName}`).join(', ') || 'No speakers seated.', 'text'); setShowGamesDrawer(false); } },
                  { label: 'Ranking', icon: Trophy, active: false, action: () => { setShowGamesDrawer(false); setShowRankingSheet(true); } },
                  { label: 'Turn off', icon: Power, active: !speakerOn, action: () => setSpeakerOn((v) => !v) },
                ].map((t) => (
                  <button key={t.label} type="button" onClick={t.action} className="flex flex-col items-center gap-1 cursor-pointer">
                    <span className={`w-10 h-10 rounded-2xl flex items-center justify-center ${t.active ? 'bg-cyan-500 text-white' : 'bg-white/10 text-slate-200'}`}><t.icon className="w-4.5 h-4.5" /></span>
                    <span className="text-[10px] text-slate-300">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Apprentice LV1 / Relationship Bond Card Popup (matches WePlay screenshot) */}
        {bondCardPair && (
          <div
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setBondCardPair(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[310px] pt-4 animate-soft-pop"
            >
              <span
                className={`absolute top-0 left-1/2 -translate-x-1/2 z-10 px-5 py-1 rounded-full text-white text-xs font-display font-extrabold shadow-md border border-white/40 whitespace-nowrap ${
                  bondCardPair.kind === 'cp'
                    ? 'bg-gradient-to-r from-rose-400 to-pink-500'
                    : bondCardPair.kind === 'bro'
                      ? 'bg-gradient-to-r from-sky-400 to-indigo-500'
                      : 'bg-gradient-to-r from-amber-300 to-orange-400'
                }`}
              >
                {bondCardPair.kind === 'cp'
                  ? 'CP Bond LV1'
                  : bondCardPair.kind === 'bro'
                    ? 'Bro Bond LV1'
                    : 'Apprentice LV1'}
              </span>

              <div
                className={`rounded-3xl p-5 pt-7 shadow-2xl border border-white/35 text-white ${
                  bondCardPair.kind === 'cp'
                    ? 'bg-gradient-to-r from-rose-500 via-pink-400 to-fuchsia-500'
                    : bondCardPair.kind === 'bro'
                      ? 'bg-gradient-to-r from-sky-500 via-blue-400 to-indigo-500'
                      : 'bg-gradient-to-r from-[#f79447] via-[#f8b26a] to-[#f48b3c]'
                }`}
              >
                <div className="grid grid-cols-3 items-center gap-2">
                  <div className="flex flex-col items-center gap-1.5 min-w-0">
                    <div className="w-16 h-16 rounded-full overflow-hidden ring-2 ring-white/85 shadow-lg bg-slate-900">
                      {bondCardPair.left.avatarPhotoUrl ? (
                        <img
                          src={bondCardPair.left.avatarPhotoUrl}
                          alt={bondCardPair.left.displayName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center text-2xl"
                          style={{ backgroundColor: bondCardPair.left.avatarColor }}
                        >
                          {bondCardPair.left.avatarEmoji}
                        </div>
                      )}
                    </div>
                    <p className="text-[11px] font-display font-extrabold truncate max-w-full drop-shadow">
                      {bondCardPair.left.displayName}
                    </p>
                  </div>

                  <div className="flex flex-col items-center text-center gap-0.5">
                    <span className="text-4xl leading-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.3)]">
                      {bondCardPair.kind === 'cp' ? '💍' : bondCardPair.kind === 'bro' ? '🤜' : '📿'}
                    </span>
                    <p className="text-[10px] font-semibold text-white/95 leading-tight mt-0.5">
                      {bondCardPair.kind === 'cp'
                        ? 'Wedding Ring'
                        : bondCardPair.kind === 'bro'
                          ? 'Best Bros'
                          : 'Become Apprentice'}
                    </p>
                    <p className="text-xs font-display font-extrabold text-white tabular-nums">
                      Active
                    </p>
                  </div>

                  <div className="flex flex-col items-center gap-1.5 min-w-0">
                    <div className="w-16 h-16 rounded-full overflow-hidden ring-2 ring-white/85 shadow-lg bg-slate-900">
                      {bondCardPair.right.avatarPhotoUrl ? (
                        <img
                          src={bondCardPair.right.avatarPhotoUrl}
                          alt={bondCardPair.right.displayName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center text-2xl"
                          style={{ backgroundColor: bondCardPair.right.avatarColor }}
                        >
                          {bondCardPair.right.avatarEmoji}
                        </div>
                      )}
                    </div>
                    <p className="text-[11px] font-display font-extrabold truncate max-w-full drop-shadow">
                      {bondCardPair.right.displayName}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBondCardPair(null);
                      onOpenShop?.();
                    }}
                    className="px-4 py-1.5 rounded-full bg-white text-slate-900 text-[11px] font-display font-bold shadow cursor-pointer hover:bg-slate-50"
                  >
                    Open Rings &amp; Tokens
                  </button>
                  <button
                    type="button"
                    onClick={() => setBondCardPair(null)}
                    className="px-3.5 py-1.5 rounded-full bg-black/25 text-white text-[11px] font-bold cursor-pointer hover:bg-black/35"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* In-App Friend Invite Sheet (sends live DM Voice Room invites instead of copying link) */}
        {showFriendInviteModal && (() => {
          const fq = friendInviteQuery.trim().toLowerCase();
          const inRoomIds = new Set(activeRoom.seats.map((s) => s.userId));
          const mergedMap = new Map<string, { user: PresenceUser; isFriend: boolean }>();
          for (const f of friends) {
            if (f.uid !== profile.uid) mergedMap.set(f.uid, { user: f, isFriend: true });
          }
          for (const p of presence) {
            if (p.uid !== profile.uid && !mergedMap.has(p.uid)) {
              mergedMap.set(p.uid, { user: p, isFriend: false });
            }
          }
          const list = Array.from(mergedMap.values()).filter(({ user }) => {
            if (!fq) return true;
            return (
              user.displayName.toLowerCase().includes(fq) ||
              (user.handle || '').toLowerCase().includes(fq) ||
              toShortUserId(user.uid).toLowerCase().includes(fq)
            );
          });
          return (
            <div
              className="fixed inset-0 z-[74] bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
              onClick={() => setShowFriendInviteModal(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full sm:max-w-sm bg-white text-slate-900 rounded-t-[26px] sm:rounded-[26px] overflow-hidden shadow-2xl animate-soft-pop"
              >
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display font-extrabold text-base text-slate-900">
                      Invite Friends
                    </h3>
                    <p className="text-[11px] text-slate-500 truncate">
                      {activeRoom.title} · ID: I{shortCode}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(`I${shortCode}`).catch(() => {});
                        onToast?.(`Room ID I${shortCode} copied!`);
                      }}
                      title="Copy Room ID"
                      className="h-8 px-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> ID
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowFriendInviteModal(false)}
                      className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4 text-slate-600" />
                    </button>
                  </div>
                </div>

                <div className="p-3.5 pb-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={friendInviteQuery}
                      onChange={(e) => setFriendInviteQuery(e.target.value)}
                      placeholder="Search friend name or UID..."
                      className="w-full h-9 pl-9 pr-8 rounded-full bg-slate-100 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                    />
                    {friendInviteQuery && (
                      <button
                        type="button"
                        onClick={() => setFriendInviteQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="px-4 pb-5 max-h-72 overflow-y-auto space-y-2">
                  {list.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-500">
                      No matching friends found right now. Add friends from Discover or Chats to invite them here.
                    </p>
                  ) : (
                    list.map(({ user, isFriend }) => {
                      const alreadyInvited = Boolean(invitedFriendIds[user.uid]);
                      const alreadyOnStage = inRoomIds.has(user.uid);
                      return (
                        <div
                          key={user.uid}
                          className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-slate-50 border border-slate-100"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar
                              name={user.displayName}
                              emoji={user.avatarEmoji}
                              color={user.avatarColor}
                              photoUrl={user.avatarPhotoUrl}
                              size="sm"
                              online={user.online}
                            />
                            <div className="min-w-0">
                              <p className="font-display font-bold text-sm text-slate-900 truncate">
                                {user.displayName}
                              </p>
                              <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                                <span>{isFriend ? 'Friend' : 'Player'}</span>
                                <span>·</span>
                                <span className={user.online ? 'text-emerald-600 font-semibold' : 'text-slate-400'}>
                                  {user.online ? 'Online' : 'Offline'}
                                </span>
                              </p>
                            </div>
                          </div>
                          {alreadyOnStage ? (
                            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600 text-[11px] font-bold shrink-0">
                              In room
                            </span>
                          ) : alreadyInvited ? (
                            <span className="px-3 py-1.5 rounded-full bg-slate-200 text-slate-600 text-[11px] font-bold inline-flex items-center gap-1 shrink-0">
                              <Check className="w-3 h-3" /> Sent
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (onSendVoiceInvite) {
                                  onSendVoiceInvite(user, activeRoom);
                                } else {
                                  onToast?.(`Invite sent to ${user.displayName}!`);
                                }
                                setInvitedFriendIds((prev) => ({ ...prev, [user.uid]: true }));
                              }}
                              className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-cyan-500 to-sky-500 hover:brightness-105 text-white text-xs font-bold shrink-0 cursor-pointer"
                            >
                              Invite
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Owner / Admin Empty Seat Action Sheet (Close seat / Mute / Invite / Cancel) */}
        {manageEmptySeatIndex !== null && (() => {
          const seatIdx = manageEmptySeatIndex;
          const isSeatLocked = Boolean(activeRoom.lockedSeatIndices?.includes(seatIdx));
          const isSeatMuted = Boolean(activeRoom.mutedSeatIndices?.includes(seatIdx));
          return (
            <div
              className="fixed inset-0 z-[70] bg-black/50 flex items-end justify-center"
              onClick={() => setManageEmptySeatIndex(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg bg-[#f3f4f6] rounded-t-[26px] overflow-hidden animate-soft-pop pb-safe"
              >
                <div className="bg-white divide-y divide-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      onModerate('lockSeat', undefined, { seatIndex: seatIdx, locked: !isSeatLocked });
                      onToast?.(isSeatLocked ? `Seat #${seatIdx + 1} opened` : `Seat #${seatIdx + 1} closed`);
                      setManageEmptySeatIndex(null);
                    }}
                    className="w-full py-4 text-center text-[16px] font-display font-semibold text-slate-900 hover:bg-slate-50 active:bg-slate-100 cursor-pointer"
                  >
                    {isSeatLocked ? 'Open seat' : 'Close seat'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onModerate('muteSeat', undefined, { seatIndex: seatIdx, muted: !isSeatMuted });
                      onToast?.(isSeatMuted ? `Seat #${seatIdx + 1} unmuted` : `Seat #${seatIdx + 1} muted`);
                      setManageEmptySeatIndex(null);
                    }}
                    className="w-full py-4 text-center text-[16px] font-display font-semibold text-slate-900 hover:bg-slate-50 active:bg-slate-100 cursor-pointer"
                  >
                    {isSeatMuted ? 'Unmute' : 'Mute'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setManageEmptySeatIndex(null);
                      setInviteSeatIndex(seatIdx);
                    }}
                    className="w-full py-4 text-center text-[16px] font-display font-semibold text-slate-900 hover:bg-slate-50 active:bg-slate-100 cursor-pointer"
                  >
                    Invite
                  </button>
                  {!isOwner && !isSeatLocked && (
                    <button
                      type="button"
                      onClick={() => {
                        onTakeSeat(seatIdx);
                        setManageEmptySeatIndex(null);
                      }}
                      className="w-full py-3.5 text-center text-[15px] font-display font-semibold text-cyan-600 hover:bg-cyan-50 active:bg-cyan-100 cursor-pointer"
                    >
                      Take seat
                    </button>
                  )}
                </div>
                <div className="h-2 bg-[#eceef1]" />
                <button
                  type="button"
                  onClick={() => setManageEmptySeatIndex(null)}
                  className="w-full py-4 bg-white text-center text-[16px] font-display font-semibold text-slate-500 hover:bg-slate-50 active:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          );
        })()}

        {/* Invite Online User to Seat Sheet */}
        {inviteSeatIndex !== null && (() => {
          const seatedIds = new Set(activeRoom.seats.map((s) => s.userId));
          const candidates = presence.filter((p) => p.uid !== profile.uid && !seatedIds.has(p.uid));
          return (
            <div
              className="fixed inset-0 z-[72] bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
              onClick={() => setInviteSeatIndex(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full sm:max-w-sm bg-white text-slate-900 rounded-t-[26px] sm:rounded-[26px] overflow-hidden shadow-2xl animate-soft-pop"
              >
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="font-display font-extrabold text-base text-slate-900">
                    Invite to Seat #{inviteSeatIndex + 1}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setInviteSeatIndex(null)}
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4 text-slate-600" />
                  </button>
                </div>
                <div className="p-4 max-h-72 overflow-y-auto space-y-2">
                  {candidates.length === 0 ? (
                    <div className="py-6 text-center space-y-2">
                      <p className="text-sm font-medium text-slate-500">No unseated users online right now.</p>
                      <button
                        type="button"
                        onClick={() => {
                          onModerate('inviteSeat', undefined, {
                            seatIndex: inviteSeatIndex,
                            targetName: 'everyone',
                          });
                          onToast?.(`Seat #${inviteSeatIndex + 1} open invite posted in chat!`);
                          setInviteSeatIndex(null);
                        }}
                        className="px-4 py-2 rounded-full bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Post Open Invite in Chat
                      </button>
                    </div>
                  ) : (
                    candidates.map((u) => (
                      <div
                        key={u.uid}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-slate-50 border border-slate-100"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar
                            name={u.displayName}
                            emoji={u.avatarEmoji}
                            color={u.avatarColor}
                            photoUrl={u.avatarPhotoUrl}
                            size="sm"
                            online
                          />
                          <div className="min-w-0">
                            <p className="font-display font-bold text-sm text-slate-900 truncate">
                              {u.displayName}
                            </p>
                            <p className="text-[11px] text-slate-500">Lv.{u.level || 1}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onModerate('inviteSeat', u.uid, {
                              seatIndex: inviteSeatIndex,
                              targetName: u.displayName,
                            });
                            onToast?.(`Invited ${u.displayName} to seat #${inviteSeatIndex + 1}!`);
                            setInviteSeatIndex(null);
                          }}
                          className="px-3.5 py-1.5 rounded-full bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold shrink-0 cursor-pointer"
                        >
                          Invite
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        <RoomMusicDrawer
          open={showMusicDrawer}
          onClose={() => setShowMusicDrawer(false)}
          music={activeRoom.music}
          speakerOn={speakerOn}
          progress={musicProgress || { currentTime: 0, duration: 0 }}
          localAudioMap={effectiveLocalAudioMap}
          onControl={(action, payload) => onControlMusic?.(action, payload)}
          onToast={onToast}
        />

        <RoomInfoSheet
          open={showRoomInfo}
          onClose={() => setShowRoomInfo(false)}
          room={activeRoom}
          profile={profile}
          presence={presence}
          shortCode={shortCode}
          isOwner={isOwner}
          canModerate={canModerate}
          onOpenSettings={() => setShowSettingsSheet(true)}
          onToggleFollow={() => onToggleFollowRoom?.()}
          onJoinMember={() => onJoinRoomMembership?.()}
          onToast={onToast}
        />

        <RoomSettingsSheet
          open={showSettingsSheet}
          onClose={() => setShowSettingsSheet(false)}
          room={activeRoom}
          canModerate={canModerate}
          isOwner={isOwner}
          shortCode={shortCode}
          onSaveSettings={(patch) => onUpdateRoomSettings?.(patch)}
          onToast={onToast}
        />

        <RoomRankingSheet
          open={showRankingSheet}
          onClose={() => setShowRankingSheet(false)}
          room={activeRoom}
          profile={profile}
          presence={presence}
        />

        <RedPacketSendModal
          open={showRedPacketSend}
          onClose={() => setShowRedPacketSend(false)}
          coins={profile.coins}
          onToast={onToast}
          onSend={(amount, count, kind, message) => {
            if (onDeductCoins && !onDeductCoins(amount, 'Sent Red Packet')) return;
            onSendRedPacket?.(amount, count, kind, message);
            onToast?.(`Dropped ${amount.toLocaleString()} Gold Red Packet!`);
          }}
        />

        <RedPacketGrabModal
          packet={showRedPacketGrab ? activeRoom.redPacket || null : null}
          myUid={profile.uid}
          onClose={() => setShowRedPacketGrab(false)}
          onGrab={(packetId) => onGrabRedPacket?.(packetId)}
        />

        <BingoSetupModal
          open={showBingoSetup}
          onClose={() => setShowBingoSetup(false)}
          onStart={({ price }) => setBingoPanelPrice(price)}
        />

        {bingoPanelPrice !== null && (
          <RoomBingoCardPanel
            price={bingoPanelPrice}
            coins={profile.coins}
            onClose={() => setBingoPanelPrice(null)}
            onPlay={(cost) => {
              if (!onDeductCoins) return true;
              return onDeductCoins(cost, 'Room Bingo ticket');
            }}
            onWin={(prize) => {
              onAddCoins?.(prize, 'Room Bingo win');
              onSendMessage(`won BINGO (+${prize} Gold)! 🎉`, 'text');
              onToast?.(`BINGO! +${prize} Gold!`);
            }}
          />
        )}

        <CreatePkModal
          open={showCreatePk}
          onClose={() => setShowCreatePk(false)}
          onStart={(opts) => {
            onControlPk?.('start', opts);
            onToast?.(`PK Battle started (${opts.durationMin} min)!`);
          }}
        />

        <TreasureTaskSheet
          open={showTreasureSheet}
          onClose={() => setShowTreasureSheet(false)}
          tasks={tasks}
          vipActive={profile.vipTier !== 'none'}
          freeBoxClaimedToday={freeBoxClaimedToday}
          freeGoldEarnedToday={freeGoldEarnedToday}
          onClaimFreeBox={onClaimFreeBox}
          onClaimTask={(t) => onClaimTask?.(t)}
        />

        {showRulesModal && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setShowRulesModal(false)}>
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-white text-slate-900 rounded-3xl p-5 space-y-3 animate-soft-pop">
              <h3 className="font-display font-bold text-lg">Regulations of the Voice Room</h3>
              <ul className="text-sm text-slate-600 space-y-2 list-disc pl-5">
                <li>Treat everyone with respect; harassment is prohibited.</li>
                <li>Keep voice chats and text messages safe and age-appropriate.</li>
                <li>Room owner seat #1 stays fixed; everyone else may move to any open seat.</li>
              </ul>
              <button type="button" onClick={() => setShowRulesModal(false)} className="w-full py-2.5 rounded-xl bg-sky-500 text-white text-sm font-semibold cursor-pointer">Got it</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ===================== VOICE ROOM DIRECTORY ===================== */
  const roomShortCode = (room: VoiceRoom) =>
    room.id.replace(/[^a-zA-Z0-9]/g, '').slice(-7).toUpperCase();
  const roomMatchesQuery = (room: VoiceRoom, rawQuery: string) => {
    const qLower = rawQuery.trim().toLowerCase();
    if (!qLower) return true;
    const stripped = qLower.replace(/^[#i\s]+/, '');
    const sc = roomShortCode(room).toLowerCase();
    const fullSc = `i${sc}`;
    const ownerUid = (room.ownerId || '').toLowerCase();
    const ownerShort = toShortUserId(room.ownerId || '').toLowerCase();
    return (
      room.title.toLowerCase().includes(qLower) ||
      room.category.toLowerCase().includes(qLower) ||
      room.ownerName.toLowerCase().includes(qLower) ||
      room.id.toLowerCase().includes(qLower) ||
      sc.includes(stripped || qLower) ||
      fullSc.includes(qLower) ||
      ownerUid.includes(qLower) ||
      ownerShort.includes(stripped || qLower)
    );
  };
  const q = searchQuery.trim().toLowerCase();
  const baseRooms = rooms.filter((r) => roomMatchesQuery(r, q));
  const sortedRooms = [...baseRooms].sort((a, b) => (directoryTab === 'popular' ? b.listenerCount - a.listenerCount : 0));
  const featuredRoom = sortedRooms.find((r) => r.listenerCount > 0) || sortedRooms[0] || null;
  const listRooms =
    directorySubTab === 'joined'
      ? sortedRooms.filter(
          (r) =>
            r.ownerId === profile.uid ||
            (r.memberIds || []).includes(profile.uid) ||
            r.seats.some((s) => s.userId === profile.uid)
        )
      : directorySubTab === 'following'
      ? sortedRooms.filter((r) => (r.followerIds || []).includes(profile.uid))
      : sortedRooms;

  const categoryChipStyle = (cat: RoomCategory) => {
    switch (cat) {
      case 'party': return { label: 'Friends', cls: 'bg-rose-50 text-rose-500' };
      case 'music': return { label: 'Music', cls: 'bg-sky-50 text-sky-500' };
      case 'game': return { label: 'Game', cls: 'bg-amber-50 text-amber-600' };
      default: return { label: 'Chats', cls: 'bg-emerald-50 text-emerald-600' };
    }
  };

  const isRoomStaff = (room: VoiceRoom) =>
    room.ownerId === profile.uid || room.moderatorIds.includes(profile.uid);

  const handleRoomCardClick = (room: VoiceRoom) => {
    if (room.hasPassword && !isRoomStaff(room)) {
      setPasswordPromptRoom(room);
      setJoinPassword('');
      return;
    }
    onJoinRoom(room.id);
  };

  const handleNewCoverPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 512, 0.8);
      setNewCoverUrl(dataUrl);
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Could not load room DP image.');
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitle.trim().length < 2) return;
    setCreatingRoom(true);
    const ok = await onCreateRoom({
      title: newTitle.trim(),
      category: newCategory,
      mode: newMode,
      roomTier: newTier,
      password: newPasswordEnabled ? newPassword.trim() : undefined,
      announcement: newAnnouncement.trim() || 'Welcome! Say hello and grab a seat.',
      maxSeats: 10,
      coverUrl: newCoverUrl || undefined,
    });
    setCreatingRoom(false);
    if (ok) {
      setNewTitle('');
      setNewPassword('');
      setNewPasswordEnabled(false);
      setNewAnnouncement('');
      setNewCoverUrl('');
      setNewTier('normal');
      setCreateOpen(false);
    }
  };

  return (
    <div className="bg-white min-h-[calc(100vh-80px)] pb-24 -mx-4 sm:mx-0 -mt-4 sm:mt-0 sm:rounded-3xl sm:border sm:border-slate-100 overflow-x-clip">
      <div className="bg-gradient-to-b from-[#d8f6f2] via-[#eefbf9] to-white px-4 sm:px-6 pt-4 pb-3 space-y-4">
        <div className="flex items-center justify-between gap-3 relative">
          <div className="flex items-center gap-5">
            {([{ id: 'related', label: 'Related' }, { id: 'all', label: 'All' }, { id: 'popular', label: 'Popular' }] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => { sound.tap(); setDirectoryTab(t.id); }}
                className={`font-display transition-all cursor-pointer whitespace-nowrap ${
                  directoryTab === t.id ? 'text-[24px] font-extrabold text-slate-900 tracking-tight' : 'text-[19px] font-bold text-slate-500 hover:text-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <button type="button" onClick={() => setSearchOpen((v) => !v)} aria-label="Search voice rooms" className="w-9 h-9 rounded-full hover:bg-white/70 flex items-center justify-center text-slate-800 cursor-pointer">
              <Search className="w-5 h-5" />
            </button>
            <button type="button" onClick={() => setPlusMenuOpen((v) => !v)} aria-label="Create or enter room" className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-400 to-sky-500 text-white shadow-sm flex items-center justify-center cursor-pointer active:scale-95">
              <Plus className="w-5 h-5 stroke-[2.8]" />
            </button>

            {/* + Popover Menu */}
            {plusMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setPlusMenuOpen(false)} />
                <div className="absolute right-0 top-11 z-40 w-52 rounded-2xl bg-white shadow-xl border border-slate-100 py-1.5 animate-soft-pop">
                  <button
                    type="button"
                    onClick={() => {
                      setPlusMenuOpen(false);
                      if (onOpenAdvancedRoom) onOpenAdvancedRoom();
                      else { setNewTier('advanced'); setCreateOpen(true); }
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-800 hover:bg-amber-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Crown className="w-4 h-4 text-amber-500" /> Enter advanced room
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlusMenuOpen(false);
                      setNewTier('normal');
                      setCreateOpen(true);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-800 hover:bg-cyan-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-cyan-500" /> Create temporary room
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {searchOpen && (() => {
          const suggestions = q ? baseRooms.slice(0, 6) : [];
          const handleSearchOpenRoom = () => {
            const cleaned = q.replace(/^[#i\s]+/, '');
            if (!cleaned) {
              onToast?.('Room ID, UID ya room name dalein.');
              return;
            }
            const exact =
              rooms.find((r) => {
                const sc = roomShortCode(r).toLowerCase();
                return (
                  r.id.toLowerCase() === q ||
                  sc === cleaned ||
                  `i${sc}` === q ||
                  r.ownerId.toLowerCase() === q ||
                  toShortUserId(r.ownerId).toLowerCase() === cleaned
                );
              }) || baseRooms[0];
            if (exact) {
              sound.tap();
              handleRoomCardClick(exact);
            } else {
              sound.error();
              onToast?.('Is Room ID / UID ka koi room nahi mila.');
            }
          };
          return (
            <div className="relative animate-soft-pop space-y-2 z-20">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSearchOpenRoom();
                }}
                className="flex items-center gap-2 rounded-full bg-white border-2 border-cyan-400 pl-3.5 pr-1.5 py-1 shadow-xs"
              >
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter Room ID, UID or room name..."
                  className="flex-1 min-w-0 h-8 bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="w-7 h-7 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  aria-label="Open matching room"
                  className="w-9 h-9 rounded-full bg-rose-500 hover:bg-rose-600 active:scale-95 text-white flex items-center justify-center shadow-sm cursor-pointer shrink-0"
                >
                  <Check className="w-5 h-5 stroke-[2.8]" />
                </button>
              </form>

              {q && (
                <div className="rounded-2xl bg-white border border-slate-100 shadow-xl overflow-hidden divide-y divide-slate-100">
                  {suggestions.length === 0 ? (
                    <p className="px-4 py-3 text-xs text-slate-500 text-center">
                      No room found for &ldquo;{searchQuery.trim()}&rdquo;
                    </p>
                  ) : (
                    suggestions.map((r) => {
                      const sc = roomShortCode(r);
                      const isOpen = r.isOwnerOrAdminOnline !== false;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            sound.tap();
                            handleRoomCardClick(r);
                          }}
                          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-cyan-50/70 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${r.themeColor} shrink-0 overflow-hidden flex items-center justify-center text-white text-base`}>
                              {r.coverUrl ? (
                                <img src={r.coverUrl} alt={r.title} className="w-full h-full object-cover" />
                              ) : (
                                '🎙️'
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-display font-bold text-sm text-slate-900 truncate">
                                {r.title}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                ID: <strong className="text-slate-700">I{sc}</strong> · Host: {r.ownerName}
                              </p>
                            </div>
                          </div>
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${isOpen ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                            {isOpen ? 'Open' : 'Offline'}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {featuredRoom && (() => {
          const chip = categoryChipStyle(featuredRoom.category);
          const isOpen = featuredRoom.isOwnerOrAdminOnline !== false;
          return (
            <button type="button" onClick={() => handleRoomCardClick(featuredRoom)} className="w-full relative rounded-2xl bg-white shadow-[0_6px_24px_-10px_rgba(15,23,42,0.14)] border border-white/80 p-3 flex items-center gap-3.5 text-left cursor-pointer hover:shadow-md overflow-hidden">
              <span className={`absolute top-0 right-0 px-2.5 py-0.5 rounded-bl-xl text-white text-[10px] font-bold ${isOpen ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : 'bg-slate-400'}`}>
                {isOpen ? 'Open' : 'Offline'}
              </span>
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${featuredRoom.themeColor} shrink-0 flex items-center justify-center text-white text-2xl shadow-xs overflow-hidden relative`}>
                {featuredRoom.coverUrl ? (
                  <img src={featuredRoom.coverUrl} alt={featuredRoom.title} className="w-full h-full object-cover" />
                ) : (
                  <span>{featuredRoom.category === 'music' ? '🎵' : featuredRoom.category === 'game' ? '🎮' : '🎙️'}</span>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1.5 pr-12">
                <h3 className="font-display font-extrabold text-[17px] text-slate-900 truncate">{featuredRoom.title}</h3>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${chip.cls}`}>{chip.label}</span>
                  {featuredRoom.roomTier === 'advanced' && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-[10px] font-bold">ADV</span>}
                  {isOpen && (
                    <span className="text-xs text-slate-500 tabular-nums">
                      {featuredRoom.listenerCount > 0 ? `${featuredRoom.listenerCount} online` : 'Open stage'}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })()}
      </div>

      {/* All Rooms Count & Join Random Room Action */}
      <div className="px-4 sm:px-6 pt-2 pb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
          {([
            { id: 'recents', label: `All Rooms (${sortedRooms.length})` },
            { id: 'joined', label: 'I joined' },
            { id: 'following', label: 'Following' },
          ] as const).map((sub) => {
            const isActive = directorySubTab === sub.id;
            return (
              <button key={sub.id} type="button" onClick={() => { sound.tap(); setDirectorySubTab(sub.id); }} className={`relative pb-2 font-display text-[16px] cursor-pointer whitespace-nowrap ${isActive ? 'font-extrabold text-slate-900' : 'font-semibold text-slate-400'}`}>
                {sub.label}
                {isActive && (
                  <svg viewBox="0 0 36 10" className="w-8 h-2.5 text-cyan-400 absolute left-1/2 -translate-x-1/2 -bottom-0.5" fill="none">
                    <path d="M2 2 Q18 11 34 2" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>

        {sortedRooms.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const openUnlockedRooms = sortedRooms.filter(
                (r) => r.isOwnerOrAdminOnline !== false && !r.hasPassword && !r.isLocked
              );
              const myAccessibleRooms = sortedRooms.filter((r) => isRoomStaff(r));
              const pool = openUnlockedRooms.length > 0 ? openUnlockedRooms : myAccessibleRooms;
              if (pool.length === 0) {
                sound.error();
                onToast?.('All rooms are closed right now. Wait for an Owner or Admin to come online.');
                return;
              }
              const picked = pool[Math.floor(Math.random() * pool.length)];
              if (picked) handleRoomCardClick(picked);
            }}
            className="px-3 py-1.5 rounded-full bg-gradient-to-r from-cyan-500 to-indigo-600 text-white text-[11px] font-display font-bold whitespace-nowrap shrink-0 cursor-pointer shadow-xs hover:brightness-105"
          >
            Random Room
          </button>
        )}
      </div>

      {/* Room List */}
      <div className="px-4 sm:px-6 divide-y divide-slate-100/80">
        {listRooms.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="font-display font-bold text-slate-700">No rooms here yet</p>
            <p className="text-xs text-slate-400">Create a room or switch tabs to browse active voice rooms.</p>
          </div>
        ) : (
          listRooms.map((room, idx) => {
            const chip = categoryChipStyle(room.category);
            const isOpen = room.isOwnerOrAdminOnline !== false;
            return (
              <button key={room.id} type="button" onClick={() => handleRoomCardClick(room)} className="w-full py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 -mx-2 px-2 rounded-2xl transition-colors text-left cursor-pointer">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${room.themeColor} text-white shrink-0 flex items-center justify-center text-2xl shadow-xs relative overflow-hidden`}>
                    {room.coverUrl ? (
                      <img src={room.coverUrl} alt={room.title} className="w-full h-full object-cover" />
                    ) : (
                      <span>{room.category === 'music' ? '🎧' : room.category === 'game' ? '⚔️' : room.category === 'party' ? '👑' : '✨'}</span>
                    )}
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <h3 className="font-display font-bold text-[16px] text-slate-900 truncate">{room.title}</h3>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${chip.cls}`}>{chip.label}</span>
                      {room.roomTier === 'advanced' && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-[10px] font-bold">ADV</span>}
                      {isOpen ? (
                        <span className="text-xs text-slate-500 inline-flex items-center gap-1 tabular-nums">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          <UserIcon className="w-3.5 h-3.5" /> {room.listenerCount > 0 ? room.listenerCount : 0}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 font-medium">Offline</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {idx % 2 === 0 ? (
                    <span className="w-7 h-7 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center"><Shield className="w-4 h-4 fill-current" /></span>
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-500 flex items-center justify-center"><Crown className="w-4 h-4 fill-current" /></span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Password Join Modal */}
      {passwordPromptRoom && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setPasswordPromptRoom(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onJoinRoom(passwordPromptRoom.id, joinPassword);
              setPasswordPromptRoom(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs bg-white rounded-3xl p-5 space-y-4 animate-soft-pop"
          >
            <h3 className="font-display font-bold text-base text-slate-900 text-center">Password Required</h3>
            <p className="text-xs text-slate-500 text-center">{passwordPromptRoom.title}</p>
            <input type="password" required value={joinPassword} onChange={(e) => setJoinPassword(e.target.value)} placeholder="Enter room password" className="w-full h-11 px-4 rounded-xl bg-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400" />
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => setPasswordPromptRoom(null)} className="py-2.5 rounded-full border border-slate-200 text-xs font-bold cursor-pointer">Cancel</button>
              <button type="submit" className="py-2.5 rounded-full bg-cyan-500 text-white text-xs font-bold cursor-pointer">Join</button>
            </div>
          </form>
        </div>
      )}

      {/* Full-Screen Create Voice Room Modal (Normal Free vs Advance Room 1,000 Gold) */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-[#f6f7f9] flex flex-col text-slate-900">
          <header className="h-14 bg-white border-b border-slate-100 px-3 flex items-center justify-between shrink-0">
            <button type="button" onClick={() => setCreateOpen(false)} aria-label="Back" className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer">
              <ChevronLeft className="w-6 h-6" />
            </button>
            <h2 className="font-display font-extrabold text-lg">Create Voice Room</h2>
            <span className="text-xs font-bold text-amber-600 inline-flex items-center gap-1 tabular-nums">
              <Coins className="w-3.5 h-3.5" /> {profile.coins.toLocaleString()}
            </span>
          </header>

          <form onSubmit={handleCreateSubmit} className="flex-1 flex flex-col overflow-y-auto">
            <div className="p-4 space-y-3.5 max-w-md w-full mx-auto flex-1">
              {/* Normal vs Advance Room (1,000 Gold) */}
              <div className="bg-white rounded-2xl p-4 space-y-2.5 shadow-xs">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Room Type</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button type="button" onClick={() => setNewTier('normal')} className={`p-3 rounded-xl border text-left cursor-pointer ${newTier === 'normal' ? 'border-cyan-400 bg-cyan-50' : 'border-slate-200'}`}>
                    <p className="font-display font-bold text-sm text-slate-900">Normal Room</p>
                    <p className="text-[11px] text-emerald-600 font-bold mt-0.5">Free</p>
                  </button>
                  <button type="button" onClick={() => setNewTier('advanced')} className={`p-3 rounded-xl border text-left cursor-pointer ${newTier === 'advanced' ? 'border-amber-400 bg-amber-50' : 'border-slate-200'}`}>
                    <p className="font-display font-bold text-sm text-slate-900 flex items-center gap-1">Advance <Crown className="w-3.5 h-3.5 text-amber-500" /></p>
                    <p className="text-[11px] text-amber-600 font-bold mt-0.5 tabular-nums">1,000 Gold</p>
                  </button>
                </div>
              </div>

              {/* Room DP / Cover Photo Picker */}
              <div className="bg-white rounded-2xl p-4 flex items-center gap-3.5 shadow-xs">
                <input ref={newCoverInputRef} type="file" accept="image/*" onChange={handleNewCoverPick} className="hidden" />
                <button
                  type="button"
                  onClick={() => newCoverInputRef.current?.click()}
                  className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-100 to-sky-100 border border-dashed border-cyan-400 flex items-center justify-center overflow-hidden shrink-0 cursor-pointer"
                >
                  {newCoverUrl ? (
                    <img src={newCoverUrl} alt="Room DP preview" className="w-full h-full object-cover" />
                  ) : (
                    <Camera className="w-6 h-6 text-cyan-600" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-bold text-sm text-slate-900">Room DP / Cover Photo</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Optional photo shown on room cards &amp; profile list</p>
                  <div className="mt-2 flex items-center gap-2">
                    <button type="button" onClick={() => newCoverInputRef.current?.click()} className="px-3 py-1 rounded-full bg-cyan-50 text-cyan-700 text-[11px] font-bold cursor-pointer">
                      {newCoverUrl ? 'Change DP' : 'Upload DP'}
                    </button>
                    {newCoverUrl && (
                      <button type="button" onClick={() => setNewCoverUrl('')} className="p-1 rounded-full bg-rose-50 text-rose-500 cursor-pointer" aria-label="Remove DP">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 space-y-3 shadow-xs">
                <input type="text" required minLength={2} maxLength={60} value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Room title (e.g. PK Battle Lounge)" className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400" />
                <input type="text" maxLength={140} value={newAnnouncement} onChange={(e) => setNewAnnouncement(e.target.value)} placeholder="Announcement (optional)" className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400" />
              </div>

              {/* Room Mode Selector */}
              <div className="bg-white rounded-2xl p-4 space-y-2.5 shadow-xs">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Room mode</p>
                <div className="grid grid-cols-4 gap-2">
                  {([
                    { id: 'normal', label: 'Normal', icon: Home },
                    { id: 'auction', label: 'Auction', icon: Gavel, badge: 'NEW' },
                    { id: 'video', label: 'Video', icon: Tv },
                    { id: 'games', label: 'Games', icon: Gamepad2 },
                  ] as const).map((m) => {
                    const Icon = m.icon;
                    return (
                      <button key={m.id} type="button" onClick={() => setNewMode(m.id)} className={`relative py-2.5 rounded-xl border flex flex-col items-center gap-1 cursor-pointer ${newMode === m.id ? 'border-cyan-400 bg-cyan-50 text-cyan-700' : 'border-slate-200 text-slate-600'}`}>
                        {'badge' in m && m.badge && <span className="absolute -top-1.5 right-1 px-1 rounded bg-rose-500 text-white text-[8px] font-black">{m.badge}</span>}
                        <Icon className="w-4 h-4" />
                        <span className="text-[10px] font-bold">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Room Tag */}
              <div className="bg-white rounded-2xl p-4 space-y-2.5 shadow-xs">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Room Tag</p>
                <div className="grid grid-cols-4 gap-2">
                  {([{ id: 'party', label: 'Friends' }, { id: 'music', label: 'Music' }, { id: 'game', label: 'Game' }, { id: 'chill', label: 'Chats' }] as const).map((cat) => (
                    <button key={cat.id} type="button" onClick={() => setNewCategory(cat.id)} className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${newCategory === cat.id ? 'border-cyan-400 bg-cyan-50 text-cyan-700' : 'border-slate-200 text-slate-600'}`}>
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Password Switch */}
              <div className="bg-white rounded-2xl p-4 space-y-2.5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-800">Password</span>
                  <button type="button" role="switch" aria-checked={newPasswordEnabled} onClick={() => setNewPasswordEnabled((v) => !v)} className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer ${newPasswordEnabled ? 'bg-cyan-400' : 'bg-slate-200'}`}>
                    <span className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${newPasswordEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </div>
                {newPasswordEnabled && (
                  <input type="text" maxLength={16} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Set room password" className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm" />
                )}
              </div>
            </div>

            <div className="p-4 bg-white border-t border-slate-100 pb-safe shrink-0">
              <button type="submit" disabled={creatingRoom} className={`w-full max-w-md mx-auto block py-3.5 rounded-full text-white font-display font-extrabold text-sm shadow-md cursor-pointer disabled:opacity-60 ${newTier === 'advanced' ? 'bg-gradient-to-r from-amber-500 to-orange-500' : 'bg-gradient-to-r from-cyan-400 to-sky-500'}`}>
                {creatingRoom ? 'Opening...' : newTier === 'advanced' ? 'Create Advance Room (1,000 Gold)' : 'Create Normal Room (Free)'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
