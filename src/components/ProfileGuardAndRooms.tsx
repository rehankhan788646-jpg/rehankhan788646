import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  Crown,
  HelpCircle,
  Heart,
  Mic,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import { GuardRecord, PresenceUser, VoiceRoom } from '../types';
import { GUARD_DURATION_DAYS, GUARD_SHIFT_COST } from '../lib/catalog';
import { Avatar } from './Avatar';

const ROOM_CATEGORY_EMOJI: Record<VoiceRoom['category'], string> = {
  party: '🎉',
  music: '🎵',
  game: '🎮',
  chill: '🌙',
};

const ROOM_THUMB_GRADIENTS = [
  'from-indigo-500 via-purple-500 to-fuchsia-500',
  'from-sky-500 via-cyan-500 to-teal-500',
  'from-rose-500 via-pink-500 to-amber-400',
  'from-emerald-500 via-teal-500 to-cyan-600',
  'from-violet-600 via-indigo-600 to-blue-600',
];

function getRoomGradient(room: VoiceRoom): string {
  let hash = 0;
  for (let i = 0; i < room.id.length; i += 1) {
    hash = (hash * 31 + room.id.charCodeAt(i)) % 997;
  }
  return ROOM_THUMB_GRADIENTS[hash % ROOM_THUMB_GRADIENTS.length];
}

interface ProfileGuardModalProps {
  open: boolean;
  onClose: () => void;
  targetUser: PresenceUser;
  isSelf: boolean;
  myUid: string;
  myCoins: number;
  guardsForUser: GuardRecord[];
  onProtectUser: (target: PresenceUser) => Promise<boolean>;
  onSendGift: (target: PresenceUser) => void;
  onOpenProfile?: (user: PresenceUser) => void;
}

export function ProfileGuardModal({
  open,
  onClose,
  targetUser,
  isSelf,
  myUid,
  myCoins,
  guardsForUser,
  onProtectUser,
  onSendGift,
  onOpenProfile,
}: ProfileGuardModalProps) {
  const [showRules, setShowRules] = useState(false);
  const [protecting, setProtecting] = useState(false);

  const sortedGuards = useMemo(() => {
    return [...guardsForUser].sort(
      (a, b) => b.points - a.points || (b.isProtected ? 1 : 0) - (a.isProtected ? 1 : 0)
    );
  }, [guardsForUser]);

  if (!open) return null;

  const myGuardRecord = sortedGuards.find((g) => g.guardianUid === myUid);
  const isProtectedByMe = Boolean(myGuardRecord?.isProtected);
  const myScore = isSelf ? sortedGuards[0]?.points || 0 : myGuardRecord?.points || 0;
  const top1 = sortedGuards[0] || null;
  const top2 = sortedGuards[1] || null;
  const top3 = sortedGuards[2] || null;
  const rest = sortedGuards.slice(3);

  const canProtect = !isSelf && !isProtectedByMe && !protecting;
  const insufficientCoins = !isSelf && !isProtectedByMe && myCoins < GUARD_SHIFT_COST;

  const handleProtectClick = async () => {
    if (!canProtect) return;
    setProtecting(true);
    try {
      await onProtectUser(targetUser);
    } finally {
      setProtecting(false);
    }
  };

  const openGuardian = (g: GuardRecord) => {
    if (!onOpenProfile || g.guardianUid === targetUser.uid) return;
    onOpenProfile({
      uid: g.guardianUid,
      displayName: g.guardianName,
      handle: g.guardianName.toLowerCase().replace(/[^a-z0-9]/g, ''),
      avatarEmoji: g.guardianEmoji,
      avatarColor: g.guardianColor,
      avatarPhotoUrl: g.guardianPhotoUrl,
      level: 1,
      country: 'India',
      bio: '',
      rankingScore: g.points,
      wins: 0,
      online: true,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl overflow-hidden max-h-[92vh] h-[88vh] sm:h-[680px] flex flex-col animate-soft-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Bright-White Header */}
        <div className="h-14 px-4 flex items-center justify-between bg-white shrink-0 border-b border-slate-100">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h2 className="font-display font-bold text-[18px] text-slate-900">Guard</h2>
          <button
            type="button"
            onClick={() => setShowRules((v) => !v)}
            aria-label="Guard Rules"
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 pb-24 space-y-5 bg-white">
          {showRules && (
            <div className="mt-3 rounded-2xl bg-[#fff4f7] border border-[#ffd6e0] px-3.5 py-3 text-xs text-slate-700 space-y-1">
              <p className="font-display font-bold text-[#e6486e]">How Guard Works</p>
              <p>
                • Tap <strong>Protect</strong> ({GUARD_SHIFT_COST.toLocaleString()} Gold / {GUARD_DURATION_DAYS} days) to
                become an official Guardian.
              </p>
              <p>• Sending gifts adds Guard Ranking points for this ID in real time.</p>
              <p>• Top 3 protectors appear on the Gold, Silver &amp; Bronze shield podium.</p>
            </div>
          )}

          {/* Top Summary Card ("My Guard" / Target Name) */}
          <div className="mt-3 rounded-2xl bg-[#f4f5f9] px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar
                name={isSelf && top1 ? top1.guardianName : targetUser.displayName}
                emoji={isSelf && top1 ? top1.guardianEmoji : targetUser.avatarEmoji}
                color={isSelf && top1 ? top1.guardianColor : targetUser.avatarColor}
                photoUrl={isSelf && top1 ? top1.guardianPhotoUrl : targetUser.avatarPhotoUrl}
                size="md"
              />
              <div className="min-w-0">
                <p className="font-display font-bold text-[15px] text-slate-800 truncate">
                  {isSelf ? 'My Guard' : targetUser.displayName}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm font-display font-extrabold text-[#ff6b8b] tabular-nums">
                  <span className="text-base leading-none">🌱</span>
                  <span>{myScore.toLocaleString()}</span>
                  {isProtectedByMe && (
                    <span className="ml-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-full">
                      Protected
                    </span>
                  )}
                </p>
              </div>
            </div>

            {!isSelf ? (
              <button
                type="button"
                onClick={handleProtectClick}
                disabled={isProtectedByMe || protecting}
                title={
                  isProtectedByMe
                    ? 'You are already protecting this ID'
                    : insufficientCoins
                      ? `Need ${GUARD_SHIFT_COST.toLocaleString()} Gold`
                      : `Protect for ${GUARD_SHIFT_COST.toLocaleString()} Gold`
                }
                className={`px-5 py-2 rounded-full text-sm font-display font-bold text-white shrink-0 transition-all ${
                  isProtectedByMe || protecting
                    ? 'bg-[#a3a6ad] cursor-not-allowed'
                    : 'bg-[#ff6b8b] hover:bg-[#ff5278] shadow-sm cursor-pointer active:scale-95'
                }`}
              >
                {protecting ? '...' : isProtectedByMe ? 'Protected' : 'Protect'}
              </button>
            ) : (
              <span className="px-3.5 py-1.5 rounded-full bg-white text-slate-500 text-xs font-bold border border-slate-200 shrink-0 tabular-nums">
                {sortedGuards.length} Guards
              </span>
            )}
          </div>

          {!isSelf && !isProtectedByMe && (
            <p className="-mt-3 px-1 text-[11px] text-slate-400">
              Protect costs <span className="font-bold text-slate-600">{GUARD_SHIFT_COST.toLocaleString()} Gold</span>{' '}
              for {GUARD_DURATION_DAYS} days
              {insufficientCoins ? ` · You have ${myCoins.toLocaleString()} Gold` : ''}.
            </p>
          )}

          {/* Guard Ranking Heading */}
          <div className="space-y-3">
            <h3 className="font-display font-extrabold text-[17px] text-slate-900">
              Guard Ranking
            </h3>

            {/* Pastel Shield Podium (#2 | #1 | #3) */}
            <div className="grid grid-cols-3 gap-2 items-end pt-2">
              <GuardShieldSlot
                rank={2}
                entry={top2}
                onSelect={openGuardian}
              />
              <GuardShieldSlot
                rank={1}
                entry={top1}
                onSelect={openGuardian}
              />
              <GuardShieldSlot
                rank={3}
                entry={top3}
                onSelect={openGuardian}
              />
            </div>
          </div>

          {/* Ranked List #4+ */}
          {rest.length > 0 ? (
            <div className="divide-y divide-slate-100 pt-1">
              {rest.map((g, idx) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => openGuardian(g)}
                  className="w-full py-3 px-1 flex items-center justify-between gap-3 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 text-center font-display font-extrabold text-sm text-slate-800 tabular-nums shrink-0">
                      {idx + 4}
                    </span>
                    <Avatar
                      name={g.guardianName}
                      emoji={g.guardianEmoji}
                      color={g.guardianColor}
                      photoUrl={g.guardianPhotoUrl}
                      size="sm"
                    />
                    <span className="font-display font-bold text-[15px] text-slate-900 truncate">
                      {g.guardianName}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-display font-extrabold text-[15px] text-[#ff6b8b] tabular-nums leading-tight">
                      {g.points.toLocaleString()}
                    </p>
                    <p className="text-[11px] font-medium text-slate-400 leading-tight mt-0.5">
                      {g.isProtected ? 'Guard' : 'Supporter'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : sortedGuards.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 border border-slate-100 px-4 py-6 text-center space-y-1.5">
              <Shield className="w-7 h-7 text-rose-300 mx-auto" />
              <p className="font-display font-bold text-sm text-slate-700">No guards yet</p>
              <p className="text-xs text-slate-400">
                {isSelf
                  ? 'Ask friends to Protect your ID or send gifts to appear on your Guard Ranking.'
                  : 'Be the first to Protect this ID or send a gift to take #1 on the shield podium!'}
              </p>
            </div>
          ) : null}
        </div>

        {/* Sticky Bottom Pink "Send Gift" Pill */}
        <div className="p-4 pt-2.5 bg-gradient-to-t from-white via-white to-white/90 shrink-0 pb-safe">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSendGift(targetUser);
            }}
            className="w-full h-12 rounded-full bg-[#ff6b8b] hover:bg-[#ff5278] text-white font-display font-bold text-[15px] shadow-[0_8px_20px_rgba(255,107,139,0.38)] active:scale-[0.98] transition-all cursor-pointer"
          >
            Send Gift
          </button>
        </div>
      </div>
    </div>
  );
}

function GuardShieldSlot({
  rank,
  entry,
  onSelect,
}: {
  rank: 1 | 2 | 3;
  entry: GuardRecord | null;
  onSelect: (g: GuardRecord) => void;
}) {
  const isFirst = rank === 1;
  const theme =
    rank === 1
      ? {
          shell: 'from-[#ffe49e] via-[#ffd77a] to-[#f7c55c] border-[#f5b942]',
          inner: 'from-[#fff6da] to-[#ffe7a8]',
          crownColor: 'text-amber-500 fill-amber-400',
          gem: 'text-amber-500',
          height: 'min-h-[178px]',
        }
      : rank === 2
        ? {
            shell: 'from-[#e5efff] via-[#d7e5fb] to-[#c7daf6] border-[#bdd2f0]',
            inner: 'from-[#f4f8ff] to-[#e4eefc]',
            crownColor: 'text-violet-400 fill-slate-200',
            gem: 'text-indigo-400',
            height: 'min-h-[154px]',
          }
        : {
            shell: 'from-[#f7ddd4] via-[#f0cbc0] to-[#e5b5a7] border-[#dfa999]',
            inner: 'from-[#fdf2ee] to-[#f5dfd8]',
            crownColor: 'text-orange-400 fill-amber-200',
            gem: 'text-sky-400',
            height: 'min-h-[154px]',
          };

  return (
    <button
      type="button"
      disabled={!entry}
      onClick={() => entry && onSelect(entry)}
      className={`relative rounded-t-2xl rounded-b-[42px] bg-gradient-to-b ${theme.shell} border p-1.5 shadow-sm flex flex-col items-center justify-between transition-transform ${theme.height} ${
        entry ? 'cursor-pointer hover:-translate-y-0.5' : 'cursor-default opacity-85'
      }`}
    >
      {/* Top Crown */}
      <Crown className={`w-6 h-6 -mt-4 drop-shadow-xs shrink-0 ${theme.crownColor}`} />

      {/* Inner Shield Surface */}
      <div
        className={`w-full flex-1 rounded-t-xl rounded-b-[34px] bg-gradient-to-b ${theme.inner} px-1.5 py-2.5 flex flex-col items-center justify-between`}
      >
        {entry ? (
          <>
            <div className={`rounded-full p-0.5 bg-white shadow-sm ${isFirst ? 'scale-105' : ''}`}>
              <Avatar
                name={entry.guardianName}
                emoji={entry.guardianEmoji}
                color={entry.guardianColor}
                photoUrl={entry.guardianPhotoUrl}
                size={isFirst ? 'md' : 'sm'}
              />
            </div>
            <div className="w-full text-center mt-2">
              <p className="font-display font-extrabold text-[12px] text-slate-900 truncate leading-tight">
                {entry.guardianName}
              </p>
              <p className="font-display font-extrabold text-[12px] text-[#ff6b8b] tabular-nums mt-0.5">
                {entry.points.toLocaleString()}
              </p>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-1.5 text-slate-400">
            <span className="w-10 h-10 rounded-full bg-white/80 border border-dashed border-slate-300 flex items-center justify-center text-xs font-bold">
              #{rank}
            </span>
            <span className="text-[10px] font-bold">Empty</span>
          </div>
        )}
      </div>

      {/* Bottom Diamond Sparkle */}
      <Sparkles className={`w-3.5 h-3.5 -mb-2.5 bg-white rounded-full p-0.5 shadow-xs ${theme.gem}`} />
    </button>
  );
}

interface ProfileRoomsModalProps {
  open: boolean;
  onClose: () => void;
  user: PresenceUser;
  ownedRooms: VoiceRoom[];
  joinedRooms: VoiceRoom[];
  followedRooms: VoiceRoom[];
  onJoinRoom?: (roomId: string) => void;
}

export function ProfileRoomsModal({
  open,
  onClose,
  user,
  ownedRooms,
  joinedRooms,
  followedRooms,
  onJoinRoom,
}: ProfileRoomsModalProps) {
  const [filter, setFilter] = useState<'all' | 'owned' | 'joined' | 'followed'>('all');

  const combined = useMemo(() => {
    const map = new Map<
      string,
      { room: VoiceRoom; tags: Array<'Owner' | 'Joined' | 'Followed'> }
    >();
    const add = (r: VoiceRoom, tag: 'Owner' | 'Joined' | 'Followed') => {
      const existing = map.get(r.id);
      if (existing) {
        if (!existing.tags.includes(tag)) existing.tags.push(tag);
      } else {
        map.set(r.id, { room: r, tags: [tag] });
      }
    };
    ownedRooms.forEach((r) => add(r, 'Owner'));
    joinedRooms.forEach((r) => add(r, 'Joined'));
    followedRooms.forEach((r) => add(r, 'Followed'));
    return Array.from(map.values());
  }, [ownedRooms, joinedRooms, followedRooms]);

  if (!open) return null;

  const list =
    filter === 'owned'
      ? ownedRooms.map((room) => ({ room, tags: ['Owner' as const] }))
      : filter === 'joined'
        ? joinedRooms.map((room) => ({ room, tags: ['Joined' as const] }))
        : filter === 'followed'
          ? followedRooms.map((room) => ({ room, tags: ['Followed' as const] }))
          : combined;

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl overflow-hidden max-h-[88vh] flex flex-col animate-soft-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="h-14 px-4 flex items-center justify-between bg-white border-b border-slate-100 shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="text-center min-w-0">
            <h2 className="font-display font-bold text-[16px] text-slate-900 truncate">
              Room List
            </h2>
            <p className="text-[10px] text-slate-400 truncate">{user.displayName}</p>
          </div>
          <span className="w-9" />
        </div>

        {/* Filter Pills */}
        <div className="px-4 py-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-100 shrink-0">
          {(
            [
              { id: 'all', label: `All (${combined.length})` },
              { id: 'owned', label: `Owned (${ownedRooms.length})` },
              { id: 'joined', label: `Joined (${joinedRooms.length})` },
              { id: 'followed', label: `Followed (${followedRooms.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-display font-bold whitespace-nowrap cursor-pointer transition-colors ${
                filter === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Room List Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {list.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-2xl">
                🎙️
              </div>
              <p className="font-display font-bold text-sm text-slate-700">No rooms here yet</p>
              <p className="text-xs text-slate-400 max-w-[230px] mx-auto">
                {filter === 'followed'
                  ? `${user.displayName} hasn't followed any rooms yet.`
                  : filter === 'joined'
                    ? `${user.displayName} hasn't joined any rooms yet.`
                    : filter === 'owned'
                      ? `${user.displayName} doesn't own a room yet.`
                      : 'Join or follow a Voice Room to see it listed here.'}
              </p>
            </div>
          ) : (
            list.map(({ room, tags }) => {
              const isOwned = tags.includes('Owner');
              return (
                <div
                  key={room.id}
                  className="rounded-2xl bg-slate-50/90 border border-slate-100 p-3 flex items-center gap-3"
                >
                  <div
                    className={`relative w-14 h-14 rounded-2xl bg-gradient-to-br ${getRoomGradient(room)} flex items-center justify-center text-2xl shrink-0 shadow-xs overflow-hidden`}
                  >
                    {room.coverUrl ? (
                      <img src={room.coverUrl} alt={room.title} className="w-full h-full object-cover" />
                    ) : (
                      <span>{ROOM_CATEGORY_EMOJI[room.category] || '🎙️'}</span>
                    )}
                    {isOwned && (
                      <span
                        title="Room Owner"
                        className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-amber-400 border-2 border-white flex items-center justify-center shadow-xs"
                      >
                        <Crown className="w-2.5 h-2.5 text-amber-950 fill-amber-950" />
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-display font-bold text-sm text-slate-900 truncate">
                      {room.title}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                      {tags.map((tag) => (
                        <span
                          key={tag}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-0.5 ${
                            tag === 'Owner'
                              ? 'bg-amber-100 text-amber-800'
                              : tag === 'Followed'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-indigo-100 text-indigo-700'
                          }`}
                        >
                          {tag === 'Followed' && <Heart className="w-2.5 h-2.5 fill-current" />}
                          {tag}
                        </span>
                      ))}
                      {room.roomTier === 'advanced' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                          Permanent
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 inline-flex items-center gap-0.5 tabular-nums">
                        <Users className="w-3 h-3" />
                        {room.listenerCount}
                      </span>
                    </div>
                  </div>
                  {onJoinRoom && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onJoinRoom(room.id);
                      }}
                      className="px-3.5 py-2 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#6366f1] text-white text-xs font-display font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer shadow-xs hover:brightness-105"
                    >
                      <Mic className="w-3 h-3" />
                      Join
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
}
