import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Gift,
  Send,
  MessageCircle,
  UserPlus,
  Plus,
  Lock,
  MoreHorizontal,
  Radio,
  Gamepad2,
  Mic,
  ShieldAlert,
  MessageSquarePlus,
  MessageSquare,
  ScanLine,
} from 'lucide-react';
import spyIconImg from '../assets/images/icon_whos_the_spy_1797786951326.jpg';
import { ChatMessage, DirectThread, PresenceUser, RoomCategory, SpyRoom, UserProfile, VoiceRoom } from '../types';
import { QUICK_EMOJIS } from '../lib/catalog';
import { makePairId } from '../lib/firebase';
import { Avatar } from './Avatar';
import {
  AddFriendsScreen,
  CreateGroupModal,
  MyQrCodeModal,
  ScanAddModal,
  SearchGroupModal,
  toShortUserId,
} from './ChatsAddOverlays';
import {
  OFFICIAL_ACCOUNT_AVATAR,
  OFFICIAL_ACCOUNT_NAME,
  OFFICIAL_ACCOUNT_SUBTITLE,
  OFFICIAL_ACCOUNT_UID,
  OfficialControlPanel,
} from './OfficialControlPanel';

interface ChatsViewProps {
  myUid: string;
  threads: DirectThread[];
  presence: PresenceUser[];
  activePeer: PresenceUser | null;
  activeVoiceRoom?: VoiceRoom | null;
  voiceRooms?: VoiceRoom[];
  activeSpyRoom?: SpyRoom | null;
  onSelectPeer: (peer: PresenceUser | null) => void;
  dmMessagesByThread: Record<string, ChatMessage[]>;
  onSendMessage: (peer: PresenceUser, text: string, msgType?: 'text' | 'emoji') => void;
  onSendInvite?: (
    peer: PresenceUser,
    kind: 'invite_voice' | 'invite_spy',
    invite: { roomId: string; roomTitle: string; meta: string; thumb?: string }
  ) => void;
  onOpenGiftPicker: (peer: PresenceUser) => void;
  onReportPeer: (peer: PresenceUser) => void;
  onLoadHistory: (threadId: string) => void;
  onOpenDiscover: () => void;
  onJoinRoom?: (roomId: string) => void;
  onJoinSpyRoom?: (roomId: string) => void;
  onOpenSpyLobby?: () => void;
  myProfile?: UserProfile;
  onAddFriend?: (peer: PresenceUser) => void;
  onCreateGroupRoom?: (title: string, category: RoomCategory) => Promise<void>;
  onOpenUserProfile?: (peer: PresenceUser) => void;
  onToast?: (msg: string) => void;
  isOfficialAdmin?: boolean;
}

function formatChatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hhmm = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const ts = d.getTime();
  if (ts >= startOfToday) return hhmm;
  if (ts >= startOfYesterday) return `${hhmm} yesterday`;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function BroomIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3v5" />
      <path d="M7.5 11.5h9a1 1 0 0 1 1 1l1 6.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1l1-6.5a1 1 0 0 1 1-1Z" />
      <path d="M9.5 8h5l1 3.5h-7L9.5 8Z" />
      <path d="M10 16v4" />
      <path d="M14 16v4" />
    </svg>
  );
}

export function ChatsView({
  myUid,
  threads,
  presence,
  activePeer,
  activeVoiceRoom,
  voiceRooms = [],
  activeSpyRoom,
  onSelectPeer,
  dmMessagesByThread,
  onSendMessage,
  onSendInvite,
  onOpenGiftPicker,
  onReportPeer,
  onLoadHistory,
  onOpenDiscover,
  onJoinRoom,
  onJoinSpyRoom,
  onOpenSpyLobby,
  myProfile,
  onAddFriend,
  onCreateGroupRoom,
  onOpenUserProfile,
  onToast,
  isOfficialAdmin = false,
}: ChatsViewProps) {
  const [text, setText] = useState('');
  const [showEmojis, setShowEmojis] = useState(false);
  const [showInviteTray, setShowInviteTray] = useState(false);
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [addFriendsOpen, setAddFriendsOpen] = useState(false);
  const [myQrOpen, setMyQrOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [searchGroupOpen, setSearchGroupOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [clearedUnreadIds, setClearedUnreadIds] = useState<string[]>([]);
  const endRef = useRef<HTMLDivElement | null>(null);

  const threadId = activePeer ? makePairId(myUid, activePeer.uid) : '';
  const messages = threadId ? dmMessagesByThread[threadId] || [] : [];

  useEffect(() => {
    if (threadId) onLoadHistory(threadId);
  }, [threadId, onLoadHistory]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeer || !text.trim()) return;
    onSendMessage(activePeer, text.trim(), 'text');
    setText('');
  };

  const onlinePeers = presence.filter((p) => p.uid !== myUid);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[72vh] pb-8">
      {/* Crisp White WePlay-Style Chats List */}
      <aside
        className={`lg:col-span-5 bg-white lg:rounded-3xl lg:border lg:border-slate-100 lg:shadow-sm overflow-hidden flex flex-col ${
          activePeer ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="px-4 py-3 flex items-center justify-between border-b border-slate-100 relative">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display font-extrabold text-[26px] tracking-tight text-slate-900">
              Chats
            </h2>
            <button
              type="button"
              onClick={() => {
                setClearedUnreadIds((prev) => Array.from(new Set([...prev, ...threads.map((t) => t.id)])));
                onToast?.('All chats marked as read');
              }}
              aria-label="Mark all read"
              title="Mark all as read"
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-600 flex items-center justify-center transition cursor-pointer"
            >
              <BroomIcon className="w-[17px] h-[17px]" />
            </button>
          </div>
          <div className="flex items-center gap-1 relative">
            <button
              type="button"
              onClick={() => {
                setPlusMenuOpen(false);
                setAddFriendsOpen(true);
              }}
              aria-label="Add friends"
              className="w-10 h-10 rounded-full hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <UserPlus className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setPlusMenuOpen((v) => !v)}
              aria-label="More chat actions"
              className="w-10 h-10 rounded-full hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-6 h-6" />
            </button>

            {/* Exact + Dropdown Popover Menu (matches Screenshot 1) */}
            {plusMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setPlusMenuOpen(false)}
                />
                <div className="absolute right-0 top-12 z-50 w-48 rounded-2xl bg-white shadow-[0_14px_40px_rgba(15,23,42,0.16)] border border-slate-100 py-2 animate-soft-pop">
                  <button
                    type="button"
                    onClick={() => {
                      setPlusMenuOpen(false);
                      setAddFriendsOpen(true);
                    }}
                    className="w-full px-4 py-3 flex items-center gap-3 text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <UserPlus className="w-[18px] h-[18px] text-slate-700 stroke-[1.9]" />
                    Add Friend
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlusMenuOpen(false);
                      setSearchGroupOpen(true);
                    }}
                    className="w-full px-4 py-3 flex items-center gap-3 text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <MessageSquarePlus className="w-[18px] h-[18px] text-slate-700 stroke-[1.9]" />
                    Search Group
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlusMenuOpen(false);
                      setCreateGroupOpen(true);
                    }}
                    className="w-full px-4 py-3 flex items-center gap-3 text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <MessageSquare className="w-[18px] h-[18px] text-slate-700 stroke-[1.9]" />
                    Create Group
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlusMenuOpen(false);
                      setScanOpen(true);
                    }}
                    className="w-full px-4 py-3 flex items-center gap-3 text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <ScanLine className="w-[18px] h-[18px] text-slate-700 stroke-[1.9]" />
                    Scan
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Conversation + Online Friends Rows */}
        <div className="flex-1 divide-y divide-slate-50 overflow-y-auto">
          {/* Pinned Official Admin & Support Account (SAANU) */}
          <div
            className={`px-4 py-3 flex items-center gap-3.5 transition-colors border-b border-slate-100 ${
              activePeer?.uid === OFFICIAL_ACCOUNT_UID ? 'bg-purple-50/70' : 'hover:bg-slate-50'
            }`}
          >
            <button
              type="button"
              onClick={() =>
                onSelectPeer({
                  uid: OFFICIAL_ACCOUNT_UID,
                  displayName: OFFICIAL_ACCOUNT_NAME,
                  handle: 'saanu_official',
                  avatarEmoji: '🌸',
                  avatarColor: '#7c3aed',
                  avatarPhotoUrl: OFFICIAL_ACCOUNT_AVATAR,
                  vipTier: 'diamond',
                  level: 99,
                  country: 'India',
                  bio: 'Official Admin & Safety Control Account',
                  rankingScore: 99999,
                  wins: 0,
                  currentRoomId: null,
                  online: true,
                })
              }
              className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
            >
              <div className="relative shrink-0">
                <img
                  src={OFFICIAL_ACCOUNT_AVATAR}
                  alt={OFFICIAL_ACCOUNT_NAME}
                  className="w-12 h-12 rounded-full object-cover ring-2 ring-purple-300/70"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-purple-600 text-white text-[9px] font-black flex items-center justify-center ring-2 ring-white">
                  ✓
                </span>
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 min-w-0">
                    <p className="font-display font-bold text-[15px] text-slate-900 truncate">
                      {OFFICIAL_ACCOUNT_NAME}
                    </p>
                    <span className="text-xs shrink-0" aria-hidden="true">🌸</span>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">14:15</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-slate-500 truncate">
                    {OFFICIAL_ACCOUNT_SUBTITLE}
                  </p>
                  {isOfficialAdmin && (
                    <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[9px] font-bold uppercase shrink-0">
                      Control
                    </span>
                  )}
                </div>
              </div>
            </button>
          </div>

          {threads.map((t) => {
            const peerObj = presence.find((p) => p.uid === t.peerId) || {
              uid: t.peerId,
              displayName: t.peerName,
              handle: t.peerHandle || 'player',
              avatarEmoji: t.peerEmoji,
              avatarColor: t.peerColor,
              avatarPhotoUrl: t.peerPhotoUrl,
              level: 1,
              country: 'Global',
              bio: '',
              rankingScore: 0,
              wins: 0,
              online: false,
              currentRoomId: null,
            };
            const isSelected = activePeer?.uid === t.peerId;
            const peerRoom = peerObj.currentRoomId
              ? voiceRooms.find((r) => r.id === peerObj.currentRoomId)
              : undefined;
            const unreadCount = clearedUnreadIds.includes(t.id) ? 0 : t.unread || 0;
            const previewText =
              peerRoom && (!t.lastMessage || t.lastMessage.startsWith('[Voice Room]'))
                ? `[Voice Room] ${peerRoom.title}`
                : t.lastMessage;
            const isRoomLocked = Boolean(peerRoom?.isLocked || peerRoom?.hasPassword);
            return (
              <div
                key={t.id}
                className={`px-4 py-3 flex items-center gap-3.5 transition-colors ${
                  isSelected ? 'bg-sky-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (unreadCount > 0) {
                      setClearedUnreadIds((prev) => (prev.includes(t.id) ? prev : [...prev, t.id]));
                    }
                    onSelectPeer(peerObj);
                  }}
                  className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div className="relative shrink-0">
                    <Avatar
                      name={t.peerName}
                      emoji={t.peerEmoji}
                      color={t.peerColor}
                      photoUrl={t.peerPhotoUrl}
                      size="md"
                      online={peerObj.online}
                    />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white tabular-nums">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display font-bold text-[15px] text-slate-900 truncate">
                        {t.peerName}
                      </p>
                      <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                        {formatChatTime(t.updatedAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-xs truncate ${unreadCount > 0 ? 'text-slate-700 font-medium' : 'text-slate-500'}`}>
                        {previewText}
                      </p>
                      {peerObj.currentRoomId && onJoinRoom && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onJoinRoom(peerObj.currentRoomId!);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-600 text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {isRoomLocked && <Lock className="w-2.5 h-2.5 shrink-0" />}
                          <span>In Voice Room</span>
                        </button>
                      )}
                    </div>
                  </div>
                </button>
              </div>
            );
          })}

          {/* Show other live online users ready to chat right inside the clean list */}
          {onlinePeers
            .filter((p) => !threads.some((t) => t.peerId === p.uid))
            .map((p) => {
              const peerRoom = p.currentRoomId
                ? voiceRooms.find((r) => r.id === p.currentRoomId)
                : undefined;
              const isRoomLocked = Boolean(peerRoom?.isLocked || peerRoom?.hasPassword);
              return (
                <div
                  key={p.uid}
                  className="px-4 py-3 flex items-center gap-3.5 hover:bg-slate-50 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectPeer(p)}
                    className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <Avatar
                      name={p.displayName}
                      emoji={p.avatarEmoji}
                      color={p.avatarColor}
                      photoUrl={p.avatarPhotoUrl}
                      frame={p.avatarFrame}
                      size="md"
                      online
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display font-bold text-[15px] text-slate-900 truncate">
                          {p.displayName}
                        </p>
                        <span className="text-[11px] text-emerald-500 font-semibold shrink-0">Online</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-slate-400 truncate">
                          {p.currentRoomId
                            ? `[Voice Room] ${peerRoom?.title || 'Active now'}`
                            : 'Tap to say hello'}
                        </p>
                        {p.currentRoomId && onJoinRoom && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onJoinRoom(p.currentRoomId!);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-600 text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {isRoomLocked && <Lock className="w-2.5 h-2.5 shrink-0" />}
                            <span>In Voice Room</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}

          {threads.length === 0 && onlinePeers.length === 0 && (
            <div className="p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-cyan-50 text-cyan-500 mx-auto flex items-center justify-center">
                <MessageCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-800">No messages yet</p>
                <p className="text-xs text-slate-500">
                  Add friends by User ID or join a live Voice Room to start chatting.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAddFriendsOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Add Friends
                </button>
                <button
                  type="button"
                  onClick={() => setSearchGroupOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  Search Group
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Active Conversation Panel */}
      <section
        className={`lg:col-span-7 bg-white lg:rounded-3xl lg:border lg:border-slate-100 lg:shadow-sm overflow-hidden flex flex-col min-h-[64vh] ${
          activePeer ? 'flex' : 'hidden lg:flex'
        }`}
      >
        {activePeer?.uid === OFFICIAL_ACCOUNT_UID ? (
          <OfficialControlPanel
            myUid={myUid}
            myName={myProfile?.displayName || 'Player'}
            isAdmin={isOfficialAdmin}
            onBack={() => onSelectPeer(null)}
            onToast={onToast}
            onJoinRoom={onJoinRoom}
          />
        ) : activePeer ? (
          <>
            <header className="p-3.5 border-b border-slate-100 flex items-center justify-between gap-3 bg-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => onSelectPeer(null)}
                  className="lg:hidden w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  aria-label="Back to chats"
                >
                  <ArrowLeft className="w-5 h-5 text-slate-700" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenUserProfile?.(activePeer)}
                  title={`Open ${activePeer.displayName}'s ID`}
                  className="flex items-center gap-2.5 min-w-0 text-left rounded-xl px-1.5 py-1 -mx-1 hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer"
                >
                  <Avatar
                    name={activePeer.displayName}
                    emoji={activePeer.avatarEmoji}
                    color={activePeer.avatarColor}
                    photoUrl={activePeer.avatarPhotoUrl}
                    size="sm"
                    online={activePeer.online}
                  />
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[15px] text-slate-900 truncate flex items-center gap-1.5">
                      <span className="truncate">{activePeer.displayName}</span>
                      <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-full shrink-0">
                        ID
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {activePeer.online ? 'Online' : 'Offline'} · @{activePeer.handle}
                    </p>
                  </div>
                </button>
              </div>
              <button
                type="button"
                onClick={() => onReportPeer(activePeer)}
                aria-label="More options"
                className="w-9 h-9 rounded-full hover:bg-slate-100 text-slate-500 hover:text-rose-500 flex items-center justify-center cursor-pointer"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#f5f6f8] max-h-[440px]">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-1">
                  <p className="text-sm font-semibold text-slate-700">Say hello to {activePeer.displayName}</p>
                  <p className="text-xs text-slate-400">Tap + below to send a Voice Room or Who&apos;s the Spy invite.</p>
                </div>
              ) : (
                messages.map((m) => {
                  const mine = m.senderId === myUid;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      {m.type === 'gift' ? (
                        <div className="px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center gap-2">
                          <span className="text-2xl">{m.giftEmoji}</span>
                          <span>
                            {mine ? 'You' : m.senderName} {m.text}
                          </span>
                        </div>
                      ) : m.type === 'invite_voice' ? (
                        <button
                          type="button"
                          onClick={() => m.inviteRoomId && onJoinRoom?.(m.inviteRoomId)}
                          className="w-[248px] text-left rounded-2xl bg-white border border-slate-100 shadow-xs overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                        >
                          <div className="px-3.5 pt-2.5 pb-1.5 text-xs font-medium text-slate-700">
                            {m.text}
                          </div>
                          <div className="mx-3 mb-3 p-2.5 rounded-xl bg-sky-50/75 border border-sky-100 flex items-center gap-2.5">
                            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-teal-400 to-cyan-600 text-white flex items-center justify-center shrink-0">
                              <Radio className="w-5 h-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-display font-bold text-xs text-slate-900 truncate">
                                {m.inviteRoomTitle || 'Voice Room'}
                              </p>
                              <p className="text-[10px] text-slate-500 truncate mt-0.5 tabular-nums">
                                {m.inviteMeta || `Voice · ID: ${m.inviteRoomId || ''}`}
                              </p>
                            </div>
                          </div>
                        </button>
                      ) : m.type === 'invite_spy' ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (m.inviteRoomId && onJoinSpyRoom) onJoinSpyRoom(m.inviteRoomId);
                            else onOpenSpyLobby?.();
                          }}
                          className="w-[248px] text-left rounded-2xl bg-white border border-slate-100 shadow-xs overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                        >
                          <div className="px-3.5 pt-2.5 pb-1.5 text-xs font-medium text-slate-700">
                            {m.text}
                          </div>
                          <div className="mx-3 mb-3 p-2.5 rounded-xl bg-indigo-50/75 border border-indigo-100 flex items-center gap-2.5">
                            <img
                              src={spyIconImg}
                              alt="Who's the Spy"
                              referrerPolicy="no-referrer"
                              className="w-11 h-11 rounded-xl object-cover shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-display font-bold text-xs text-slate-900 truncate">
                                {m.inviteRoomTitle || "Who's the Spy"}
                              </p>
                              <p className="text-[10px] text-indigo-600 font-semibold truncate mt-0.5 tabular-nums">
                                {m.inviteRoomId || m.inviteMeta || 'Tap to play'}
                              </p>
                            </div>
                          </div>
                        </button>
                      ) : (
                        <div
                          className={`px-3.5 py-2.5 rounded-2xl max-w-[78%] ${
                            mine
                              ? 'bg-cyan-500 text-white rounded-br-sm'
                              : 'bg-white border border-slate-100 text-slate-800 rounded-bl-sm shadow-xs'
                          }`}
                        >
                          <p className={m.type === 'emoji' ? 'text-3xl leading-none' : 'text-sm break-words'}>
                            {m.text}
                          </p>
                          <p className={`text-[10px] mt-1 tabular-nums ${mine ? 'text-white/75' : 'text-slate-400'}`}>
                            {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            {showEmojis && (
              <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {QUICK_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => {
                      onSendMessage(activePeer, em, 'emoji');
                      setShowEmojis(false);
                    }}
                    className="w-10 h-10 rounded-xl bg-white hover:bg-sky-50 text-xl shrink-0 cursor-pointer flex items-center justify-center border border-slate-100"
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}

            {/* + Invite Card Tray */}
            {showInviteTray && onSendInvite && (
              <div className="px-4 py-3 border-t border-slate-100 bg-white grid grid-cols-3 gap-3 animate-soft-pop">
                <button
                  type="button"
                  onClick={() => {
                    const targetRoom = activeVoiceRoom || voiceRooms[0];
                    if (!targetRoom) return;
                    const shortId = targetRoom.id.replace(/[^a-zA-Z0-9]/g, '').slice(-7).toUpperCase();
                    onSendInvite(activePeer, 'invite_voice', {
                      roomId: targetRoom.id,
                      roomTitle: targetRoom.title,
                      meta: `${targetRoom.category} · ID: ${shortId}`,
                    });
                    setShowInviteTray(false);
                  }}
                  className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl bg-sky-50 hover:bg-sky-100 cursor-pointer"
                >
                  <span className="w-10 h-10 rounded-xl bg-cyan-500 text-white flex items-center justify-center">
                    <Radio className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-bold text-slate-700">Voice Room</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSendInvite(activePeer, 'invite_spy', {
                      roomId: activeSpyRoom?.id || '',
                      roomTitle: activeSpyRoom?.mode === 'wordless' ? 'Wordless Spy' : "Who's the Spy",
                      meta: activeSpyRoom ? `ID: ${activeSpyRoom.id}` : 'Tap to join game',
                    });
                    setShowInviteTray(false);
                  }}
                  className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 cursor-pointer"
                >
                  <span className="w-10 h-10 rounded-xl bg-indigo-500 text-white flex items-center justify-center">
                    <Gamepad2 className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-bold text-slate-700">Who&apos;s Spy</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowInviteTray(false);
                    onReportPeer(activePeer);
                  }}
                  className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl bg-rose-50 hover:bg-rose-100 cursor-pointer"
                >
                  <span className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center">
                    <ShieldAlert className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-bold text-slate-700">Report</span>
                </button>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="px-3 py-2.5 border-t border-slate-100 bg-white flex items-center gap-2 pb-safe"
            >
              <button
                type="button"
                onClick={() => {
                  setShowEmojis(false);
                  setShowInviteTray((v) => !v);
                }}
                className="w-9 h-9 rounded-full hover:bg-slate-100 text-slate-700 shrink-0 cursor-pointer flex items-center justify-center"
                aria-label="More invite and photo options"
              >
                <Plus className="w-5 h-5" />
              </button>

              <div className="flex-1 min-w-0 h-10 rounded-full bg-[#f2f4f7] flex items-center pl-4 pr-1 gap-1.5">
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Say something..."
                  className="flex-1 min-w-0 h-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setShowInviteTray(false);
                    setShowEmojis((v) => !v);
                  }}
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer text-base transition-colors ${
                    showEmojis ? 'bg-cyan-100' : 'hover:bg-slate-200/70'
                  }`}
                  aria-label="Insert emoji"
                >
                  😊
                </button>
              </div>

              <button
                type="button"
                onClick={() => onOpenGiftPicker(activePeer)}
                className="w-9 h-9 rounded-full bg-gradient-to-br from-[#ff7a6b] to-[#ff4d6d] text-white shrink-0 cursor-pointer flex items-center justify-center shadow-xs"
                aria-label="Send gift"
              >
                <Gift className="w-4 h-4" />
              </button>

              <button
                type="submit"
                disabled={!text.trim()}
                className="h-10 px-4 rounded-full bg-gradient-to-r from-[#22d3ee] to-[#06b6d4] hover:brightness-105 disabled:opacity-45 text-white font-display font-bold text-sm shrink-0 cursor-pointer shadow-xs transition-all"
              >
                Send
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
              <MessageCircle className="w-7 h-7" />
            </div>
            <h3 className="font-display font-bold text-lg text-slate-900">Select a chat</h3>
            <p className="text-xs text-slate-500 max-w-xs">
              Tap any player in the list to open a real-time chat or send Voice Room &amp; Who&apos;s the Spy invites.
            </p>
          </div>
        )}
      </section>
      {/* Full-Screen Add Friends Screen + QR / Scan / Group Modals */}
      {myProfile && (
        <>
          <AddFriendsScreen
            open={addFriendsOpen}
            onClose={() => setAddFriendsOpen(false)}
            profile={myProfile}
            presence={presence}
            onAddFriend={(peer) => onAddFriend?.(peer)}
            onMessagePeer={(peer) => onSelectPeer(peer)}
            onOpenUserProfile={(peer) => onOpenUserProfile?.(peer)}
            onOpenMyQr={() => setMyQrOpen(true)}
            onOpenScan={() => setScanOpen(true)}
            onToast={onToast}
          />
          <MyQrCodeModal
            open={myQrOpen}
            onClose={() => setMyQrOpen(false)}
            profile={myProfile}
            onToast={onToast}
          />
        </>
      )}
      <ScanAddModal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onSearchId={(id) => {
          const found = presence.find(
            (p) =>
              p.uid !== myUid &&
              (toShortUserId(p.uid) === id.trim() ||
                p.uid.toLowerCase().includes(id.toLowerCase()) ||
                p.displayName.toLowerCase().includes(id.toLowerCase()) ||
                p.handle.toLowerCase().includes(id.toLowerCase()))
          );
          if (found) {
            onSelectPeer(found);
          } else {
            setAddFriendsOpen(true);
            onToast?.(`Searching User ID: ${id}`);
          }
        }}
      />
      <SearchGroupModal
        open={searchGroupOpen}
        onClose={() => setSearchGroupOpen(false)}
        rooms={voiceRooms}
        onJoinRoom={(id) => onJoinRoom?.(id)}
      />
      <CreateGroupModal
        open={createGroupOpen}
        onClose={() => setCreateGroupOpen(false)}
        onCreate={async (title, category) => {
          if (onCreateGroupRoom) await onCreateGroupRoom(title, category);
        }}
      />
    </div>
  );
}
