import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Lock,
  Unlock,
  Users,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Smile,
  MessageSquare,
  Menu,
  Clock,
  Check,
  Coins,
  Plus,
  Send,
  Copy,
  UserMinus,
  Megaphone,
  Play,
  Square,
  X,
  Search,
  Crown,
} from 'lucide-react';
import { PresenceUser, RoomTier, SpyMessage, SpyMode, SpyRoom, UserProfile } from '../../types';
import { QUICK_EMOJIS } from '../../lib/catalog';
import { sound } from '../../lib/sound';
import { Avatar } from '../Avatar';

const LAST_SPY_ID_KEY = 'itachi_world_last_spy_id_v1';

interface SpyGameHubProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  players: PresenceUser[];
  spyRoom: SpyRoom | null;
  spyMessages: SpyMessage[];
  spyWord: string;
  spyRole: 'villager' | 'spy' | null;
  onCreateSpyRoom: (opts: {
    mode: SpyMode;
    maxPlayers: 6 | 8 | 10;
    password?: string;
    roomTier: RoomTier;
  }) => Promise<SpyRoom | null>;
  onJoinSpyRoom: (roomId: string, password?: string) => void;
  onLeaveSpyRoom: () => void;
  onToggleReady: () => void;
  onTakeSeat: (seatIndex: number) => void;
  onToggleLock: (locked: boolean) => void;
  onToggleMic: (muted: boolean, speaking?: boolean) => void;
  onSendChat: (text: string, msgType?: 'text' | 'emoji') => void;
  onKickPlayer: (targetUid: string) => void;
  onStartRound: () => void;
  onEndRound: () => void;
  onSendDmSpyInvite: (peer: PresenceUser, room: SpyRoom) => void;
  onContributeReward: (coins: number, civilianWord: string, spyWord: string) => void;
  onToast: (msg: string) => void;
}

function CitySkylineSvg() {
  return (
    <svg
      viewBox="0 0 400 220"
      preserveAspectRatio="xMidYMax slice"
      className="pointer-events-none fixed inset-x-0 bottom-0 w-full h-56 opacity-45 select-none"
      aria-hidden="true"
    >
      <path
        d="M0 220V145H28V122H50V145H66V92H88V72H106V92H118V130H140V108H166V138H184V64H198V42H214V64H228V120H252V96H278V128H296V86H320V104H338V140H362V110H386V146H400V220Z"
        fill="#2462d4"
      />
      <path
        d="M0 220V165H38V148H74V165H96V130H134V168H156V134H188V170H216V122H248V158H276V136H306V164H342V144H378V166H400V220Z"
        fill="#1e4db3"
      />
      <circle cx="80" cy="48" r="10" fill="#60a5fa" opacity="0.28" />
      <circle cx="318" cy="60" r="14" fill="#93c5fd" opacity="0.2" />
    </svg>
  );
}

export function SpyGameHub({
  open,
  onClose,
  profile,
  players,
  spyRoom,
  spyMessages,
  spyWord,
  spyRole,
  onCreateSpyRoom,
  onJoinSpyRoom,
  onLeaveSpyRoom,
  onToggleReady,
  onTakeSeat,
  onToggleLock,
  onToggleMic,
  onSendChat,
  onKickPlayer,
  onStartRound,
  onEndRound,
  onSendDmSpyInvite,
  onContributeReward,
  onToast,
}: SpyGameHubProps) {
  const [screen, setScreen] = useState<'lobby' | 'create' | 'voice'>('lobby');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchId, setSearchId] = useState('');
  const [lastRoomId, setLastRoomId] = useState(() => {
    try {
      return localStorage.getItem(LAST_SPY_ID_KEY) || '';
    } catch {
      return '';
    }
  });

  // Create form state
  const [createMode, setCreateMode] = useState<SpyMode>('classic');
  const [createPlayers, setCreatePlayers] = useState<6 | 8 | 10>(6);
  const [passwordEnabled, setPasswordEnabled] = useState(false);
  const [passwordValue, setPasswordValue] = useState('');
  const [advancedEnabled, setAdvancedEnabled] = useState(false);
  const [creating, setCreating] = useState(false);

  // Arena controls
  const [speakerOn, setSpeakerOn] = useState(true);
  const [micMuted, setMicMuted] = useState(false);
  const [chatText, setChatText] = useState('');
  const [showEmojis, setShowEmojis] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showContribute, setShowContribute] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showWordCard, setShowWordCard] = useState(true);
  const [civilianDraft, setCivilianDraft] = useState('');
  const [spyDraft, setSpyDraft] = useState('');
  const [submittingQ, setSubmittingQ] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [passwordPromptId, setPasswordPromptId] = useState<string | null>(null);
  const [joinPassword, setJoinPassword] = useState('');

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (spyRoom?.id) {
      setLastRoomId(spyRoom.id);
      try {
        localStorage.setItem(LAST_SPY_ID_KEY, spyRoom.id);
      } catch {
        // Ignore storage error
      }
    }
  }, [spyRoom?.id]);

  useEffect(() => {
    if (spyWord) setShowWordCard(true);
  }, [spyWord]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [spyMessages.length, screen]);

  useEffect(() => {
    if (!spyRoom?.countdownEndsAt) {
      setSecondsLeft(null);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((spyRoom.countdownEndsAt! - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [spyRoom?.countdownEndsAt]);

  if (!open) return null;

  const handleSearchConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchId.trim().toUpperCase();
    if (!clean) return;
    try {
      const res = await fetch(`/api/spy/rooms/${encodeURIComponent(clean)}`);
      if (!res.ok) {
        onToast(`Spy room ${clean} not found.`);
        return;
      }
      const json = await res.json();
      setSearchOpen(false);
      if (json.room?.hasPassword && json.room.ownerId !== profile.uid) {
        setPasswordPromptId(clean);
        setJoinPassword('');
        return;
      }
      onJoinSpyRoom(clean);
    } catch {
      onToast('Could not search Spy rooms right now.');
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (advancedEnabled && profile.coins < 1000) {
      sound.error();
      onToast('Not enough gold! Advanced Room costs 1,000 coins.');
      return;
    }
    setCreating(true);
    const created = await onCreateSpyRoom({
      mode: createMode,
      maxPlayers: createPlayers,
      password: passwordEnabled ? passwordValue.trim() : undefined,
      roomTier: advancedEnabled ? 'advanced' : 'normal',
    });
    setCreating(false);
    if (created) {
      setScreen('lobby');
      setPasswordValue('');
      setPasswordEnabled(false);
      setAdvancedEnabled(false);
    }
  };

  const handleContributeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!civilianDraft.trim() || !spyDraft.trim()) return;
    if (civilianDraft.trim().toLowerCase() === spyDraft.trim().toLowerCase()) {
      onToast('Please enter two different words.');
      return;
    }
    setSubmittingQ(true);
    try {
      const res = await fetch('/api/spy/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          civilianWord: civilianDraft.trim(),
          spyWord: spyDraft.trim(),
          authorName: profile.displayName,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const reward = Number(json.rewardCoins) || 50;
        sound.coin();
        onContributeReward(reward, civilianDraft.trim(), spyDraft.trim());
        setCivilianDraft('');
        setSpyDraft('');
        setShowContribute(false);
      } else {
        onToast('Could not save word pair.');
      }
    } catch {
      onToast('Network error submitting question.');
    }
    setSubmittingQ(false);
  };

  const handleChatSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText.trim(), 'text');
    setChatText('');
  };

  const handleQuickPlayMode = async (mode: SpyMode) => {
    sound.tap();
    try {
      const res = await fetch('/api/spy/rooms');
      if (res.ok) {
        const json = await res.json();
        const rooms = (json.rooms || []) as SpyRoom[];
        const openMatch = rooms.find(
          (r) => r.mode === mode && !r.hasPassword && !r.isLocked && r.seats.length < r.maxPlayers
        );
        if (openMatch) {
          onJoinSpyRoom(openMatch.id);
          return;
        }
      }
    } catch {
      // Fallback to creating a fresh room
    }
    await onCreateSpyRoom({ mode, maxPlayers: 6, roomTier: 'normal' });
  };

  /* ===================== 5. DEDICATED "WHO'S SPY VOICE" CHAT VIEW ===================== */
  if (spyRoom && screen === 'voice') {
    const mySeat = spyRoom.seats.find((s) => s.userId === profile.uid);
    return (
      <div className="fixed inset-0 z-50 bg-[#f4f5f7] flex flex-col text-slate-900">
        <header className="h-14 bg-white border-b border-slate-200 px-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setScreen('lobby')}
              aria-label="Back to Spy arena"
              className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6 text-slate-700" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                {spyRoom.isLocked ? (
                  <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                ) : (
                  <Unlock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
                <span className="font-display font-bold text-sm text-slate-900 truncate tabular-nums">
                  ID: {spyRoom.id}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate">Who&apos;s Spy Voice</p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowRules(true)}
              aria-label="Announcements"
              className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <Megaphone className="w-4.5 h-4.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowMembers(true)}
              aria-label="Seated players"
              className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <Users className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Sub-bar: seated count + Ready pill */}
        <div className="bg-white border-b border-slate-100 px-4 py-2.5 flex items-center justify-between shrink-0">
          <span className="text-xs font-semibold text-slate-600 tabular-nums">
            {spyRoom.seats.length}/{spyRoom.maxPlayers} seated
            {spyRoom.roomTier === 'advanced' && (
              <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-[10px] font-bold">ADV</span>
            )}
          </span>
          <button
            type="button"
            onClick={() => {
              sound.tap();
              onToggleReady();
            }}
            className={`px-5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
              mySeat?.ready
                ? 'bg-amber-400 text-slate-900'
                : 'bg-cyan-400 hover:bg-cyan-500 text-white'
            }`}
          >
            {mySeat?.ready ? 'Cancel' : 'Ready'}
          </button>
        </div>

        {/* Light Gray Chat Stream */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {spyMessages.map((m) => {
            if (m.type === 'pill') {
              return (
                <div key={m.id} className="flex justify-center">
                  <span className="px-3.5 py-1 rounded-full bg-slate-200/85 text-slate-600 text-[11px] font-medium">
                    {m.text}
                  </span>
                </div>
              );
            }
            if (m.type === 'judge' || m.type === 'system') {
              return (
                <div key={m.id} className="flex items-start gap-2.5 max-w-[88%]">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center text-xs font-extrabold shrink-0">
                    {m.type === 'judge' ? '⚖️' : 'S'}
                  </div>
                  <div className="bg-white rounded-2xl rounded-tl-sm px-3.5 py-2.5 shadow-xs border border-slate-100 space-y-0.5">
                    <p className="text-[11px] font-bold text-sky-600">{m.senderName}</p>
                    <p className="text-sm text-slate-800 leading-snug">{m.text}</p>
                  </div>
                </div>
              );
            }
            const mine = m.senderId === profile.uid;
            return (
              <div key={m.id} className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                {!mine && (
                  <span className="w-8 h-8 rounded-full bg-sky-100 text-base flex items-center justify-center shrink-0">
                    {m.senderEmoji || '🦊'}
                  </span>
                )}
                <div
                  className={`max-w-[75%] rounded-2xl px-3.5 py-2 ${
                    mine
                      ? 'bg-cyan-500 text-white rounded-br-sm'
                      : 'bg-white border border-slate-100 text-slate-800 rounded-bl-sm shadow-xs'
                  }`}
                >
                  {!mine && <p className="text-[10px] font-bold text-slate-400 mb-0.5">{m.senderName}</p>}
                  <p className={m.type === 'emoji' ? 'text-2xl leading-none' : 'text-sm break-words'}>{m.text}</p>
                </div>
              </div>
            );
          })}
          <div ref={chatEndRef} />
        </div>

        {showEmojis && (
          <div className="bg-white border-t border-slate-200 px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => {
                  onSendChat(em, 'emoji');
                  setShowEmojis(false);
                }}
                className="w-10 h-10 rounded-xl bg-slate-50 hover:bg-sky-50 text-xl shrink-0 cursor-pointer flex items-center justify-center"
              >
                {em}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleChatSend} className="bg-white border-t border-slate-200 px-3 py-2.5 pb-safe flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              const next = !micMuted;
              setMicMuted(next);
              onToggleMic(next, !next);
            }}
            aria-label="Toggle microphone"
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
              micMuted ? 'bg-slate-100 text-slate-500' : 'bg-emerald-50 text-emerald-600'
            }`}
          >
            {micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
          <input
            type="text"
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            placeholder="Say something in Spy Voice..."
            className="flex-1 h-10 px-4 rounded-full bg-slate-100 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-400"
          />
          <button
            type="button"
            onClick={() => setShowEmojis((v) => !v)}
            aria-label="Emoji"
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 shrink-0 cursor-pointer"
          >
            <Smile className="w-5 h-5" />
          </button>
          {chatText.trim() ? (
            <button
              type="submit"
              aria-label="Send"
              className="w-10 h-10 rounded-full bg-cyan-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowInviteModal(true)}
              aria-label="Invite friends"
              className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 shrink-0 cursor-pointer"
            >
              <Plus className="w-5 h-5" />
            </button>
          )}
        </form>
      </div>
    );
  }

  /* ===================== 4. LIVE MULTI-SEAT WHO'S THE SPY ARENA ===================== */
  if (spyRoom) {
    const isOwner = spyRoom.ownerId === profile.uid;
    const mySeat = spyRoom.seats.find((s) => s.userId === profile.uid);
    const half = Math.ceil(spyRoom.maxPlayers / 2);
    const leftIndexes = Array.from({ length: half }, (_, i) => i);
    const rightIndexes = Array.from({ length: spyRoom.maxPlayers - half }, (_, i) => i + half);
    const seatByIdx = (idx: number) => spyRoom.seats.find((s) => s.seatIndex === idx) || null;

    const renderSeat = (idx: number) => {
      const seat = seatByIdx(idx);
      const num = idx + 1;
      const isHostSlot = idx === 0;
      return (
        <button
          key={idx}
          type="button"
          onClick={() => {
            if (!seat) {
              sound.tap();
              onTakeSeat(idx);
            } else if (isOwner && seat.userId !== profile.uid) {
              setShowMembers(true);
            }
          }}
          className="flex flex-col items-center gap-1 cursor-pointer group focus:outline-none"
        >
          <div className="relative">
            <div
              className={`w-[60px] h-[60px] sm:w-[66px] sm:h-[66px] rounded-full flex items-center justify-center overflow-hidden border-[3px] transition-transform group-hover:scale-105 ${
                seat
                  ? seat.speaking
                    ? 'border-emerald-300 shadow-[0_0_16px_rgba(110,231,183,0.9)]'
                    : isHostSlot
                    ? 'border-amber-300 shadow-[0_4px_14px_rgba(251,191,36,0.45)]'
                    : 'border-white/90 shadow-lg'
                  : 'border-white/40 bg-[#1a4396]/55 border-dashed hover:bg-[#1a4396]/75'
              }`}
            >
              {seat ? (
                seat.avatarPhotoUrl ? (
                  <img
                    src={seat.avatarPhotoUrl}
                    alt={seat.displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center text-2xl"
                    style={{ backgroundColor: seat.avatarColor || '#0ea5e9' }}
                  >
                    {seat.avatarEmoji}
                  </div>
                )
              ) : (
                <Plus className="w-6 h-6 text-white/60" />
              )}
            </div>

            {/* Numbered badge (#1 host gold) */}
            <span
              className={`absolute -bottom-1 -left-1 min-w-[20px] h-5 px-1 rounded-full text-[10px] font-extrabold flex items-center justify-center ring-2 ring-[#2a6fe8] ${
                isHostSlot ? 'bg-amber-400 text-slate-900' : 'bg-white text-slate-800'
              }`}
            >
              {num}
            </span>

            {/* Ready checkmark */}
            {seat?.ready && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-emerald-400 text-white flex items-center justify-center ring-2 ring-white shadow-sm">
                <Check className="w-3 h-3 stroke-[3]" />
              </span>
            )}

            {/* Host lock icon on #1 */}
            {isHostSlot && seat?.isOwner && (
              <span className="absolute -top-1 -left-1 w-5 h-5 rounded-full bg-amber-400 text-white flex items-center justify-center ring-1 ring-white">
                <Crown className="w-2.5 h-2.5 fill-current" />
              </span>
            )}

            {/* Mic muted bubble */}
            {seat?.muted && (
              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-slate-900/90 text-rose-400 flex items-center justify-center ring-1 ring-white/60">
                <MicOff className="w-2.5 h-2.5" />
              </span>
            )}
          </div>

          <span className="text-[11px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] max-w-[74px] truncate">
            {seat ? seat.displayName : 'Empty'}
          </span>
        </button>
      );
    };

    return (
      <div className="fixed inset-0 z-50 flex flex-col overflow-hidden text-white bg-[linear-gradient(180deg,#1d5ed8_0%,#2f7bf0_48%,#1e4db3_100%)]">
        <CitySkylineSvg />

        {/* Top Bar with Hanging Riveted ID Sign */}
        <header className="relative z-20 px-3 pt-2 pb-1 flex items-start justify-between gap-2 shrink-0 max-w-2xl w-full mx-auto">
          <button
            type="button"
            onClick={() => setShowMenu((v) => !v)}
            aria-label="Room menu"
            className="w-10 h-10 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center cursor-pointer shrink-0 mt-1"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Riveted Hanging Sign */}
          <div className="relative flex flex-col items-center">
            <div className="flex gap-14 -mb-1">
              <span className="w-1.5 h-3 rounded-full bg-sky-200/80" />
              <span className="w-1.5 h-3 rounded-full bg-sky-200/80" />
            </div>
            <div className="px-4 py-1.5 rounded-2xl bg-[#102e70]/90 border-2 border-[#60a5fa]/65 shadow-[0_6px_18px_rgba(0,0,0,0.3)] flex flex-col items-center">
              <div className="flex items-center gap-1.5">
                {isOwner ? (
                  <button
                    type="button"
                    onClick={() => onToggleLock(!spyRoom.isLocked)}
                    aria-label="Toggle lock"
                    className="cursor-pointer text-amber-300"
                  >
                    {spyRoom.isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5 text-sky-200" />}
                  </button>
                ) : spyRoom.isLocked ? (
                  <Lock className="w-3.5 h-3.5 text-amber-300" />
                ) : null}
                <span className="font-display font-extrabold text-xs tracking-wide tabular-nums">
                  ID: {spyRoom.id}
                </span>
                {spyRoom.roomTier === 'advanced' && (
                  <span className="px-1 py-0.5 rounded bg-amber-400 text-slate-900 text-[8px] font-black">ADV</span>
                )}
              </div>
              <span className="text-[10px] font-semibold text-sky-200/90 leading-tight">
                {spyRoom.mode === 'wordless' ? 'Wordless Spy' : "Who's the Spy"} · {spyRoom.maxPlayers}P
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 mt-1">
            <button
              type="button"
              onClick={() => setShowRules(true)}
              aria-label="Rules"
              className="w-9 h-9 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center cursor-pointer"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setShowMembers(true)}
              aria-label="Players"
              className="w-9 h-9 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center cursor-pointer"
            >
              <Users className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Quick Menu Dropdown */}
        {showMenu && (
          <div className="fixed inset-0 z-50" onClick={() => setShowMenu(false)}>
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute top-14 left-3 w-44 rounded-2xl bg-[#0e2861] border border-sky-300/25 p-1.5 shadow-2xl space-y-1 animate-soft-pop"
            >
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(spyRoom.id).catch(() => {});
                  onToast(`Copied ID: ${spyRoom.id}`);
                  setShowMenu(false);
                }}
                className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold hover:bg-white/10 flex items-center gap-2 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Room ID
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMenu(false);
                  setScreen('voice');
                }}
                className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold hover:bg-white/10 flex items-center gap-2 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" /> Spy Voice Chat
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMenu(false);
                  onLeaveSpyRoom();
                }}
                className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold hover:bg-rose-500/25 text-rose-300 flex items-center gap-2 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Leave Room
              </button>
            </div>
          </div>
        )}

        {/* Timer Pill */}
        <div className="relative z-10 flex justify-center pt-1 pb-2 shrink-0">
          <div className="px-3.5 py-1 rounded-full bg-[#0f2c6b]/85 border border-sky-300/35 text-xs font-extrabold flex items-center gap-1.5 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-amber-300" />
            {secondsLeft !== null ? `${secondsLeft}s` : spyRoom.status === 'playing' ? 'LIVE' : 'Waiting'}
          </div>
        </div>

        {/* Center Stage: Left Seats — Controls / Secret Word — Right Seats */}
        <div className="relative z-10 flex-1 px-3 sm:px-6 flex items-center justify-between gap-2 max-w-2xl w-full mx-auto min-h-0">
          <div className="flex flex-col justify-center gap-3 shrink-0">{leftIndexes.map(renderSeat)}</div>

          <div className="flex-1 flex flex-col items-center justify-center gap-3 px-1">
            {spyRoom.status === 'playing' && spyWord && showWordCard && (
              <div className="w-full max-w-[190px] rounded-2xl bg-white text-slate-900 p-3 shadow-xl text-center space-y-1 animate-soft-pop">
                <p className={`text-[10px] font-extrabold uppercase tracking-wider ${spyRole === 'spy' ? 'text-rose-500' : 'text-sky-600'}`}>
                  {spyRole === 'spy' ? 'You are the Spy' : 'Your Secret Word'}
                </p>
                <p className="font-display font-black text-base leading-tight">{spyWord}</p>
                <button
                  type="button"
                  onClick={() => setShowWordCard(false)}
                  className="text-[10px] text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  Hide word
                </button>
              </div>
            )}

            {spyRoom.status === 'playing' && spyWord && !showWordCard && (
              <button
                type="button"
                onClick={() => setShowWordCard(true)}
                className="px-4 py-1.5 rounded-full bg-white/20 border border-white/40 text-xs font-bold cursor-pointer"
              >
                Show Word
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowInviteModal(true)}
              className="w-full max-w-[164px] py-2.5 rounded-full bg-gradient-to-r from-[#58a6ff] to-[#7c5cff] text-white font-display font-extrabold text-sm shadow-lg hover:brightness-105 active:scale-95 transition-all cursor-pointer"
            >
              Invite
            </button>

            <button
              type="button"
              onClick={() => {
                sound.tap();
                onToggleReady();
              }}
              className={`w-full max-w-[164px] py-2.5 rounded-full font-display font-extrabold text-sm shadow-lg active:scale-95 transition-all cursor-pointer ${
                mySeat?.ready
                  ? 'bg-amber-200 text-slate-900 hover:bg-amber-300'
                  : 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-900 hover:brightness-105'
              }`}
            >
              {mySeat?.ready ? 'Cancel' : 'Get Ready'}
            </button>

            {isOwner && (
              <button
                type="button"
                onClick={() => (spyRoom.status === 'playing' ? onEndRound() : onStartRound())}
                className={`w-full max-w-[164px] py-2 rounded-full font-display font-bold text-xs shadow-md flex items-center justify-center gap-1.5 cursor-pointer ${
                  spyRoom.status === 'playing'
                    ? 'bg-rose-500 hover:bg-rose-600 text-white'
                    : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                }`}
              >
                {spyRoom.status === 'playing' ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" /> End Round
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" /> Start Game
                  </>
                )}
              </button>
            )}
          </div>

          <div className="flex flex-col justify-center gap-3 shrink-0">{rightIndexes.map(renderSeat)}</div>
        </div>

        {/* Dark Navy System / Judge Log Box */}
        <div className="relative z-10 max-w-2xl w-full mx-auto px-3 pb-2 shrink-0">
          <div className="h-32 overflow-y-auto rounded-2xl bg-[#0d2254]/82 border border-sky-300/20 backdrop-blur-xs p-3 space-y-1.5">
            {spyMessages.slice(-20).map((m) => (
              <p key={m.id} className="text-xs leading-snug">
                {m.type === 'judge' ? (
                  <>
                    <span className="font-bold text-amber-300 mr-1">Judge:</span>
                    <span className="text-white/95">{m.text}</span>
                  </>
                ) : m.type === 'system' || m.type === 'pill' ? (
                  <>
                    <span className="font-bold text-sky-300 mr-1">System:</span>
                    <span className="text-sky-100/90">{m.text}</span>
                  </>
                ) : (
                  <>
                    <span className="font-bold text-cyan-300 mr-1">{m.senderName}:</span>
                    <span className="text-white/95">{m.text}</span>
                  </>
                )}
              </p>
            ))}
            <div ref={chatEndRef} />
          </div>
        </div>

        {/* Bottom Arena Control Bar */}
        <footer className="relative z-20 px-4 pt-1 pb-safe max-w-2xl w-full mx-auto shrink-0">
          <div className="flex items-center justify-around pb-2.5">
            <button
              type="button"
              onClick={() => setSpeakerOn((v) => !v)}
              aria-label="Speaker"
              className="w-11 h-11 rounded-full bg-[#0d2254]/75 border border-white/15 flex items-center justify-center cursor-pointer"
            >
              {speakerOn ? <Volume2 className="w-5 h-5 text-white" /> : <VolumeX className="w-5 h-5 text-rose-300" />}
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !micMuted;
                setMicMuted(next);
                onToggleMic(next, !next);
              }}
              aria-label="Mic"
              className={`w-11 h-11 rounded-full border flex items-center justify-center cursor-pointer ${
                micMuted ? 'bg-[#0d2254]/75 border-white/15 text-white/75' : 'bg-emerald-500 border-emerald-300 text-white'
              }`}
            >
              {micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => setShowEmojis((v) => !v)}
              aria-label="Emoji"
              className="w-11 h-11 rounded-full bg-[#0d2254]/75 border border-white/15 flex items-center justify-center cursor-pointer"
            >
              <Smile className="w-5 h-5 text-white" />
            </button>
            <button
              type="button"
              onClick={() => setScreen('voice')}
              aria-label="Who's Spy Voice Chat"
              className="w-11 h-11 rounded-full bg-[#0d2254]/75 border border-white/15 flex items-center justify-center cursor-pointer"
            >
              <MessageSquare className="w-5 h-5 text-white" />
            </button>
          </div>
        </footer>

        {showEmojis && (
          <div className="fixed inset-x-0 bottom-18 z-30 flex justify-center px-3">
            <div className="bg-[#0d2254]/95 border border-sky-300/25 rounded-2xl p-2 flex gap-1.5 overflow-x-auto max-w-md shadow-xl">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => {
                    onSendChat(em, 'emoji');
                    setShowEmojis(false);
                  }}
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-xl flex items-center justify-center shrink-0 cursor-pointer"
                >
                  {em}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Members / Kick Sheet */}
        {showMembers && (
          <div className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setShowMembers(false)}>
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-sm bg-white text-slate-900 rounded-t-3xl sm:rounded-3xl p-5 space-y-3 animate-soft-pop"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base">
                  Players ({spyRoom.seats.length}/{spyRoom.maxPlayers})
                </h3>
                <button type="button" onClick={() => setShowMembers(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {spyRoom.seats.map((s) => (
                  <div key={s.userId} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={s.displayName} emoji={s.avatarEmoji} color={s.avatarColor} photoUrl={s.avatarPhotoUrl} size="xs" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">
                          #{s.seatIndex + 1} {s.displayName}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {s.isOwner ? 'Host' : s.ready ? 'Ready' : 'Waiting'}
                        </p>
                      </div>
                    </div>
                    {isOwner && !s.isOwner && (
                      <button
                        type="button"
                        onClick={() => onKickPlayer(s.userId)}
                        className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <UserMinus className="w-3 h-3" /> Kick
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Invite Friends / Copy Room ID Modal */}
        {showInviteModal && (
          <div className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setShowInviteModal(false)}>
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-sm bg-white text-slate-900 rounded-t-3xl sm:rounded-3xl p-5 space-y-4 animate-soft-pop"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base">Invite to Who&apos;s the Spy</h3>
                <button type="button" onClick={() => setShowInviteModal(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(spyRoom.id).catch(() => {});
                  onToast(`Copied room ID ${spyRoom.id}!`);
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-sky-50 text-sky-700 text-xs font-bold flex items-center justify-between cursor-pointer"
              >
                <span className="tabular-nums">Room ID: {spyRoom.id}</span>
                <Copy className="w-4 h-4" />
              </button>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {players.filter((p) => p.uid !== profile.uid).length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">
                    Share room ID <strong>{spyRoom.id}</strong> with friends to join!
                  </p>
                ) : (
                  players
                    .filter((p) => p.uid !== profile.uid)
                    .map((p) => (
                      <div key={p.uid} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50">
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar name={p.displayName} emoji={p.avatarEmoji} color={p.avatarColor} photoUrl={p.avatarPhotoUrl} size="xs" online={p.online} />
                          <span className="text-xs font-bold truncate">{p.displayName}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSendDmSpyInvite(p, spyRoom);
                            onToast(`Sent Spy invite to ${p.displayName}!`);
                          }}
                          className="px-3 py-1 rounded-full bg-cyan-500 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Invite
                        </button>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Rules Modal */}
        {showRules && (
          <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4" onClick={() => setShowRules(false)}>
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xs bg-white text-slate-900 rounded-3xl p-5 space-y-3 animate-soft-pop">
              <h3 className="font-display font-bold text-base">How to Play Who&apos;s the Spy</h3>
              <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4">
                <li><strong>Who&apos;s the Spy:</strong> Spies receive a slightly different word from villagers.</li>
                <li><strong>Wordless Spy:</strong> Spies receive no word and must bluff from others&apos; clues!</li>
                <li>Describe your word each round without saying it out loud, then vote out the Spy.</li>
              </ul>
              <button type="button" onClick={() => setShowRules(false)} className="w-full py-2.5 rounded-xl bg-cyan-500 text-white text-xs font-bold cursor-pointer">
                Got it
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ===================== 3. CREATE ROOM SCREEN ===================== */
  if (screen === 'create') {
    return (
      <div className="fixed inset-0 z-50 bg-[#f6f7f9] flex flex-col text-slate-900">
        <header className="h-14 bg-white border-b border-slate-100 px-3 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setScreen('lobby')}
            aria-label="Back"
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6 text-slate-800" />
          </button>
          <h2 className="font-display font-extrabold text-lg text-slate-900">Create Room</h2>
        </header>

        <form onSubmit={handleCreateSubmit} className="flex-1 flex flex-col overflow-y-auto">
          <div className="p-4 space-y-3 max-w-md w-full mx-auto flex-1">
            {/* Mode */}
            <div className="bg-white rounded-2xl p-4 space-y-3 shadow-xs">
              <p className="text-sm font-bold text-slate-800">Mode</p>
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    { id: 'classic', label: "Who's the Spy" },
                    { id: 'wordless', label: 'Wordless spy' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setCreateMode(m.id)}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      createMode === m.id
                        ? 'border-cyan-400 bg-cyan-50 text-cyan-600'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Players */}
            <div className="bg-white rounded-2xl p-4 space-y-3 shadow-xs">
              <p className="text-sm font-bold text-slate-800">Players</p>
              <div className="grid grid-cols-3 gap-2.5">
                {([6, 8, 10] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setCreatePlayers(cnt)}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
                      createPlayers === cnt
                        ? 'border-cyan-400 bg-cyan-50 text-cyan-600'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    {cnt} persons
                  </button>
                ))}
              </div>
            </div>

            {/* Password Toggle */}
            <div className="bg-white rounded-2xl p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-800">Password</span>
                <button
                  type="button"
                  onClick={() => setPasswordEnabled((v) => !v)}
                  role="switch"
                  aria-checked={passwordEnabled}
                  className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer ${
                    passwordEnabled ? 'bg-cyan-400' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                      passwordEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              {passwordEnabled && (
                <input
                  type="text"
                  maxLength={12}
                  value={passwordValue}
                  onChange={(e) => setPasswordValue(e.target.value)}
                  placeholder="Enter room password..."
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
              )}
            </div>

            {/* Advanced Room (1,000 Gold) Toggle */}
            <div className="bg-white rounded-2xl p-4 space-y-2 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-slate-800">Advanced Room</span>
                    <span className="text-[11px] font-semibold text-amber-600 inline-flex items-center">
                      Features <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-600 font-semibold mt-0.5 inline-flex items-center gap-1 tabular-nums">
                    <Coins className="w-3.5 h-3.5 text-amber-500" />
                    1,000 Gold (Balance: {profile.coins.toLocaleString()})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAdvancedEnabled((v) => !v)}
                  role="switch"
                  aria-checked={advancedEnabled}
                  className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                    advancedEnabled ? 'bg-amber-400' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                      advancedEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              {advancedEnabled && (
                <p className="text-[11px] text-slate-500 bg-amber-50 rounded-xl px-3 py-2">
                  Includes ADV badge, priority room listing, and custom host controls.
                </p>
              )}
            </div>
          </div>

          <div className="p-4 bg-white border-t border-slate-100 pb-safe shrink-0">
            <button
              type="submit"
              disabled={creating}
              className="w-full max-w-md mx-auto block py-3.5 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 text-white font-display font-extrabold text-sm shadow-md hover:brightness-105 disabled:opacity-60 cursor-pointer"
            >
              {creating ? 'Creating...' : advancedEnabled ? 'Create Room (1,000 Gold)' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  /* ===================== 1. WHO'S THE SPY MODE SELECTOR LOBBY ===================== */
  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden text-white bg-[linear-gradient(180deg,#1d5ed8_0%,#2f7bf0_55%,#1a49aa_100%)]">
      <CitySkylineSvg />

      {/* Top Bar */}
      <header className="relative z-20 px-4 pt-3 pb-2 flex items-center justify-between shrink-0 max-w-md w-full mx-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back to Games"
          className="w-10 h-10 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="text-center">
          <h1 className="font-display font-black text-xl tracking-wide drop-shadow">WHO IS THE SPY</h1>
          <p className="text-[11px] font-semibold text-sky-100/85">Spot the undercover player</p>
        </div>
        <button
          type="button"
          onClick={() => setShowRules(true)}
          aria-label="How to play"
          className="w-10 h-10 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center cursor-pointer"
        >
          <HelpCircle className="w-5 h-5" />
        </button>
      </header>

      <div className="relative z-10 flex-1 overflow-y-auto px-5 py-5 max-w-md w-full mx-auto flex flex-col justify-center gap-4">
        {/* Gold Who's the Spy Card */}
        <button
          type="button"
          onClick={() => handleQuickPlayMode('classic')}
          className="w-full rounded-3xl p-5 bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-slate-900 shadow-[0_12px_28px_-8px_rgba(245,158,11,0.65)] text-left flex items-center justify-between gap-4 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
        >
          <div className="space-y-1">
            <h2 className="font-display font-black text-2xl leading-tight">Who&apos;s the Spy</h2>
            <p className="text-xs font-semibold text-amber-950/85">
              Spies have different words from villagers
            </p>
          </div>
          <span className="w-14 h-14 rounded-2xl bg-white/30 flex items-center justify-center text-3xl shrink-0">
            🕵️
          </span>
        </button>

        {/* Cyan Wordless Spy Card */}
        <button
          type="button"
          onClick={() => handleQuickPlayMode('wordless')}
          className="w-full rounded-3xl p-5 bg-gradient-to-br from-cyan-300 via-cyan-400 to-sky-500 text-slate-900 shadow-[0_12px_28px_-8px_rgba(6,182,212,0.6)] text-left flex items-center justify-between gap-4 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
        >
          <div className="space-y-1">
            <h2 className="font-display font-black text-2xl leading-tight">Wordless Spy</h2>
            <p className="text-xs font-semibold text-sky-950/85">Spies have no words</p>
          </div>
          <span className="w-14 h-14 rounded-2xl bg-white/30 flex items-center justify-center text-3xl shrink-0">
            🤐
          </span>
        </button>

        {/* Side-by-side Search Room & Create Room Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              sound.tap();
              setSearchId(lastRoomId);
              setSearchOpen(true);
            }}
            className="py-3.5 rounded-full bg-white text-[#1d5ed8] font-display font-extrabold text-sm shadow-lg inline-flex items-center justify-center gap-1.5 hover:bg-sky-50 cursor-pointer"
          >
            <Search className="w-4 h-4" /> Search Room
          </button>
          <button
            type="button"
            onClick={() => {
              sound.tap();
              setScreen('create');
            }}
            className="py-3.5 rounded-full bg-gradient-to-r from-[#58e1ff] to-[#36c9f6] text-slate-900 font-display font-extrabold text-sm shadow-lg inline-flex items-center justify-center gap-1.5 hover:brightness-105 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.8]" /> Create Room
          </button>
        </div>

        {/* Bottom Gold Reward Banner */}
        <button
          type="button"
          onClick={() => setShowContribute(true)}
          className="mt-4 w-full rounded-2xl bg-[#102e70]/80 border border-amber-300/45 px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#102e70] cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5" />
            </span>
            <div>
              <p className="text-xs font-extrabold text-amber-300">Gold Reward · +50 Gold</p>
              <p className="text-[11px] text-sky-100/85">Contribute Questions to the game</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-sky-200" />
        </button>
      </div>

      {/* 2. Search Game Room Dialog */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4" onClick={() => setSearchOpen(false)}>
          <form
            onSubmit={handleSearchConfirm}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs bg-white text-slate-900 rounded-3xl p-5 space-y-4 animate-soft-pop shadow-2xl"
          >
            <h3 className="font-display font-extrabold text-lg text-center">Search Game Room</h3>
            <div className="space-y-1.5">
              <input
                type="text"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value.toUpperCase())}
                placeholder="Enter room ID (e.g. IF6232843)"
                className="w-full h-11 px-4 rounded-xl bg-slate-100 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-400 tabular-nums"
              />
              {lastRoomId && (
                <button
                  type="button"
                  onClick={() => setSearchId(lastRoomId)}
                  className="text-[11px] text-slate-500 hover:text-cyan-600 font-medium cursor-pointer"
                >
                  Last room ID: <strong className="tabular-nums">{lastRoomId}</strong>
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="py-2.5 rounded-full border-2 border-cyan-400 text-cyan-500 text-xs font-extrabold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="py-2.5 rounded-full bg-cyan-400 hover:bg-cyan-500 text-white text-xs font-extrabold cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Password prompt for locked Spy rooms */}
      {passwordPromptId && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4" onClick={() => setPasswordPromptId(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onJoinSpyRoom(passwordPromptId, joinPassword);
              setPasswordPromptId(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs bg-white text-slate-900 rounded-3xl p-5 space-y-4 animate-soft-pop"
          >
            <h3 className="font-display font-bold text-base text-center">Enter Room Password</h3>
            <input
              type="password"
              value={joinPassword}
              onChange={(e) => setJoinPassword(e.target.value)}
              placeholder="Password"
              className="w-full h-11 px-4 rounded-xl bg-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => setPasswordPromptId(null)} className="py-2.5 rounded-full border border-slate-200 text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="py-2.5 rounded-full bg-cyan-500 text-white text-xs font-bold cursor-pointer">
                Join
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Contribute Questions Modal */}
      {showContribute && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4" onClick={() => setShowContribute(false)}>
          <form
            onSubmit={handleContributeSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs bg-white text-slate-900 rounded-3xl p-5 space-y-3.5 animate-soft-pop"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Contribute Questions</h3>
              <button type="button" onClick={() => setShowContribute(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">Add a pair of similar words and earn <strong>+50 Gold</strong>!</p>
            <input
              type="text"
              required
              maxLength={32}
              value={civilianDraft}
              onChange={(e) => setCivilianDraft(e.target.value)}
              placeholder="Villager word (e.g. Orange)"
              className="w-full h-10 px-3.5 rounded-xl bg-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
            />
            <input
              type="text"
              required
              maxLength={32}
              value={spyDraft}
              onChange={(e) => setSpyDraft(e.target.value)}
              placeholder="Spy word (e.g. Tangerine)"
              className="w-full h-10 px-3.5 rounded-xl bg-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
            />
            <button
              type="submit"
              disabled={submittingQ}
              className="w-full py-2.5 rounded-full bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-extrabold cursor-pointer disabled:opacity-60"
            >
              {submittingQ ? 'Submitting...' : 'Submit & Earn +50 Gold'}
            </button>
          </form>
        </div>
      )}

      {/* Rules Modal */}
      {showRules && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4" onClick={() => setShowRules(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xs bg-white text-slate-900 rounded-3xl p-5 space-y-3 animate-soft-pop">
            <h3 className="font-display font-bold text-base">Who&apos;s the Spy Rules</h3>
            <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4">
              <li><strong>Who&apos;s the Spy:</strong> Spies get a close but different secret word.</li>
              <li><strong>Wordless Spy:</strong> Spies get no word at all and bluff!</li>
              <li>Invite friends using your Room ID (e.g. IF6232843) or via private chat cards.</li>
            </ul>
            <button type="button" onClick={() => setShowRules(false)} className="w-full py-2.5 rounded-xl bg-cyan-500 text-white text-xs font-bold cursor-pointer">
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
