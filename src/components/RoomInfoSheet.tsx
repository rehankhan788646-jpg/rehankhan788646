import { useState } from 'react';
import {
  Check,
  ChevronRight,
  Copy,
  Crown,
  Heart,
  Plus,
  Settings,
  Share2,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { PresenceUser, RoomCategory, UserProfile, VoiceRoom } from '../types';
import { Avatar } from './Avatar';
import { sound } from '../lib/sound';

function categoryBadge(cat: RoomCategory): { label: string; cls: string } {
  switch (cat) {
    case 'party':
      return { label: 'Friends', cls: 'bg-rose-50 text-rose-500' };
    case 'music':
      return { label: 'Music', cls: 'bg-sky-50 text-sky-500' };
    case 'game':
      return { label: 'Game', cls: 'bg-amber-50 text-amber-600' };
    default:
      return { label: 'Chats', cls: 'bg-emerald-50 text-emerald-600' };
  }
}

export function RoomInfoSheet({
  open,
  onClose,
  room,
  profile,
  presence = [],
  shortCode,
  isOwner,
  canModerate,
  onOpenSettings,
  onToggleFollow,
  onJoinMember,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  room: VoiceRoom;
  profile: UserProfile;
  presence?: PresenceUser[];
  shortCode: string;
  isOwner: boolean;
  canModerate: boolean;
  onOpenSettings: () => void;
  onToggleFollow: () => void;
  onJoinMember: () => void;
  onToast?: (msg: string) => void;
}) {
  const [listView, setListView] = useState<'online' | 'members' | null>(null);

  if (!open) return null;

  const cat = categoryBadge(room.category);
  const followerIds = room.followerIds || [];
  const memberIds = room.memberIds || [room.ownerId];
  const isFollowing = followerIds.includes(profile.uid);
  const isMember = isOwner || memberIds.includes(profile.uid);
  const expToday = room.expToday || 0;
  const levelNum = Math.max(1, Math.min(99, Math.floor(expToday / 10) + 1));
  const expPct = Math.min(100, (expToday % 10) * 10 || (expToday > 0 ? 100 : 8));
  const onlineCount = Math.max(1, room.listenerCount || room.seats.length || 1);
  const fansCount = followerIds.length;
  const membersCount = Math.max(1, memberIds.length);
  const regionLabel = room.region || profile.country || 'India';

  // Build real staff list (Owner + real Admins/Moderators from seats or presence)
  const ownerSeat = room.seats.find((s) => s.userId === room.ownerId);
  const ownerPresence = presence.find((p) => p.uid === room.ownerId);
  const staff: Array<{
    uid: string;
    name: string;
    emoji: string;
    color: string;
    photoUrl?: string;
    role: 'owner' | 'admin';
  }> = [
    {
      uid: room.ownerId,
      name: isOwner ? profile.displayName : ownerSeat?.displayName || ownerPresence?.displayName || room.ownerName,
      emoji: isOwner ? profile.avatarEmoji : ownerSeat?.avatarEmoji || ownerPresence?.avatarEmoji || '👑',
      color: isOwner ? profile.avatarColor : ownerSeat?.avatarColor || ownerPresence?.avatarColor || '#0ea5e9',
      photoUrl: isOwner ? profile.avatarPhotoUrl : ownerSeat?.avatarPhotoUrl || ownerPresence?.avatarPhotoUrl,
      role: 'owner',
    },
  ];

  for (const modId of room.moderatorIds) {
    if (modId === room.ownerId) continue;
    const s = room.seats.find((x) => x.userId === modId);
    const p = presence.find((x) => x.uid === modId);
    staff.push({
      uid: modId,
      name: s?.displayName || p?.displayName || 'Admin',
      emoji: s?.avatarEmoji || p?.avatarEmoji || '🛡️',
      color: s?.avatarColor || p?.avatarColor || '#38bdf8',
      photoUrl: s?.avatarPhotoUrl || p?.avatarPhotoUrl,
      role: 'admin',
    });
  }

  const onlineUsers = presence.filter((p) => p.currentRoomId === room.id);
  const displayOnline =
    onlineUsers.length > 0
      ? onlineUsers
      : [
          {
            uid: profile.uid,
            displayName: profile.displayName,
            avatarEmoji: profile.avatarEmoji,
            avatarColor: profile.avatarColor,
            avatarPhotoUrl: profile.avatarPhotoUrl,
            level: profile.level,
          },
        ];

  const handleCopyId = () => {
    sound.tap();
    navigator.clipboard?.writeText(`I${shortCode}`).catch(() => {});
    onToast?.(`Room ID I${shortCode} copied!`);
  };

  const handleShare = () => {
    sound.tap();
    navigator.clipboard
      ?.writeText(`Join "${room.title}" on ITACHI WORLD! Room ID: I${shortCode}`)
      .catch(() => {});
    onToast?.('Room invite copied!');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-end justify-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg relative pt-10 animate-soft-pop"
      >
        {/* Overlapping Rounded-Square Room Avatar */}
        <div className="absolute top-0 left-5 z-20 w-[82px] h-[82px] rounded-[22px] border-[3px] border-white shadow-xl overflow-hidden bg-slate-900 flex items-center justify-center">
          {staff[0]?.photoUrl ? (
            <img
              src={staff[0].photoUrl}
              alt={room.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className={`w-full h-full bg-gradient-to-br ${room.themeColor} flex items-center justify-center text-4xl`}>
              {room.category === 'music' ? '🎧' : room.category === 'game' ? '🎮' : '🎙️'}
            </div>
          )}
        </div>

        {/* White Bottom Sheet */}
        <div className="bg-white text-slate-900 rounded-t-[28px] shadow-2xl max-h-[78vh] flex flex-col overflow-hidden">
          {/* Top-right Action Icons */}
          <div className="px-5 pt-3.5 flex items-center justify-end gap-2">
            {canModerate && (
              <button
                type="button"
                onClick={() => {
                  sound.tap();
                  onClose();
                  onOpenSettings();
                }}
                aria-label="Room settings"
                className="w-9 h-9 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-700 flex items-center justify-center cursor-pointer"
              >
                <Settings className="w-[18px] h-[18px]" />
              </button>
            )}
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share room"
              className="w-9 h-9 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <Share2 className="w-[17px] h-[17px]" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="px-5 pt-3 pb-5 overflow-y-auto space-y-5">
            {/* Title + Room DP + Level/Exp Right Badge */}
            <div className="flex items-start justify-between gap-3">
              {room.coverUrl && (
                <img
                  src={room.coverUrl}
                  alt={room.title}
                  className="w-14 h-14 rounded-2xl object-cover shadow-xs ring-1 ring-slate-200 shrink-0"
                />
              )}
              <div className="min-w-0 flex-1 space-y-2">
                <h3 className="font-display font-extrabold text-[22px] leading-tight text-slate-900 uppercase truncate">
                  {room.title}
                </h3>
                <div className="flex items-center flex-wrap gap-1.5 text-[11px]">
                  <span className={`px-2 py-0.5 rounded-md font-bold ${cat.cls}`}>
                    {cat.label}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 font-semibold">
                    {room.roomTier === 'advanced' ? 'Advanced Room' : 'Normal Room'}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 font-medium tabular-nums cursor-pointer"
                  >
                    ID: I{shortCode}
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Right Diamond Level & Exp Today */}
              <div className="flex items-center gap-2 shrink-0 pl-2 pr-3 py-1.5 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="w-9 h-9 rotate-45 rounded-lg bg-gradient-to-br from-sky-300 via-cyan-400 to-blue-600 flex items-center justify-center shadow-sm shrink-0">
                  <span className="-rotate-45 font-display font-black text-sm text-white">
                    {levelNum}
                  </span>
                </span>
                <div className="pl-1">
                  <p className="text-[10px] font-medium text-slate-400 leading-tight whitespace-nowrap">
                    Exp Today
                  </p>
                  <p className="text-xs font-extrabold text-sky-500 tabular-nums leading-tight mt-0.5">
                    {expToday}
                  </p>
                  <div className="w-12 h-1 rounded-full bg-slate-200 overflow-hidden mt-1">
                    <div
                      className="h-full rounded-full bg-sky-400"
                      style={{ width: `${expPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Staff Row (Owner + Admins) */}
            <div className="flex items-start gap-3 overflow-x-auto pb-1 no-scrollbar">
              {staff.map((person) => (
                <div
                  key={person.uid}
                  className="flex flex-col items-center gap-1.5 w-[72px] shrink-0"
                >
                  <div className={`rounded-full p-[2px] ${person.role === 'owner' ? 'ring-2 ring-amber-400' : 'ring-1 ring-slate-200'}`}>
                    <Avatar
                      name={person.name}
                      emoji={person.emoji}
                      color={person.color}
                      photoUrl={person.photoUrl}
                      frame="none"
                      size="md"
                    />
                  </div>
                  <span className="text-[11px] font-bold text-slate-800 truncate max-w-full">
                    {person.name}
                  </span>
                  {person.role === 'owner' ? (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-600 text-[10px] font-bold inline-flex items-center gap-0.5">
                      <Crown className="w-2.5 h-2.5 fill-current" /> Owner
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-500 text-[10px] font-bold inline-flex items-center gap-0.5">
                      <Shield className="w-2.5 h-2.5 fill-current" /> Admin
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Online & Members Stat Cards */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  sound.tap();
                  setListView((v) => (v === 'online' ? null : 'online'));
                }}
                className="rounded-2xl bg-[#f1faf5] hover:bg-[#e5f6ec] px-4 py-3.5 flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold text-emerald-500">Online</p>
                  <p className="font-display font-extrabold text-lg text-emerald-600 tabular-nums mt-0.5">
                    {onlineCount}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-emerald-500" />
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.tap();
                  setListView((v) => (v === 'members' ? null : 'members'));
                }}
                className="rounded-2xl bg-[#fff6eb] hover:bg-[#ffedd6] px-4 py-3.5 flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold text-amber-500">Members</p>
                  <p className="font-display font-extrabold text-lg text-amber-600 tabular-nums mt-0.5">
                    {membersCount}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-500" />
              </button>
            </div>

            {/* Expandable Online / Members Drawer */}
            {listView && (
              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-700 inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-cyan-500" />
                    {listView === 'online' ? `Online (${onlineCount})` : `Members (${membersCount})`}
                  </p>
                  <button
                    type="button"
                    onClick={() => setListView(null)}
                    className="w-6 h-6 rounded-full hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5 text-slate-500" />
                  </button>
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {(listView === 'online' ? displayOnline : staff.map((s) => ({
                    uid: s.uid,
                    displayName: s.name,
                    avatarEmoji: s.emoji,
                    avatarColor: s.color,
                    avatarPhotoUrl: s.photoUrl,
                    level: 1,
                  }))).map((u) => (
                    <div key={u.uid} className="flex items-center gap-2.5 bg-white rounded-xl px-2.5 py-1.5">
                      <Avatar
                        name={u.displayName}
                        emoji={u.avatarEmoji}
                        color={u.avatarColor}
                        photoUrl={u.avatarPhotoUrl}
                        frame="none"
                        size="xs"
                      />
                      <span className="text-xs font-bold text-slate-800 truncate flex-1">
                        {u.displayName}
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-500">
                        {listView === 'online' ? 'Live' : 'Member'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Fans / Region / Notice Rows */}
            <div className="divide-y divide-slate-100 text-sm">
              <div className="flex items-center justify-between py-3">
                <span className="text-slate-500 font-medium">Fans</span>
                <span className="font-bold text-slate-900 tabular-nums">{fansCount}</span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="text-slate-500 font-medium">Region</span>
                <span className="font-bold text-slate-900">{regionLabel}</span>
              </div>
              {room.announcement && (
                <div className="py-3 space-y-1">
                  <span className="text-slate-500 font-medium block">Notice</span>
                  <p className="text-xs text-slate-700 leading-relaxed">{room.announcement}</p>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Sticky Follow + Join Buttons (Screenshot 1 — shown for non-owners) */}
          {!isOwner && (
            <div className="px-5 pt-3 pb-safe pb-4 border-t border-slate-100 bg-white grid grid-cols-2 gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.tap();
                  onToggleFollow();
                  onToast?.(isFollowing ? 'Unfollowed room' : 'Following room!');
                }}
                className={`h-11 rounded-full font-display font-extrabold text-sm flex items-center justify-center gap-1.5 border-[1.75px] cursor-pointer transition-all ${
                  isFollowing
                    ? 'border-rose-300 bg-rose-50 text-rose-500'
                    : 'border-cyan-400 bg-white text-cyan-500 hover:bg-cyan-50'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFollowing ? 'fill-current' : ''}`} />
                {isFollowing ? 'Following' : 'Follow'}
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.success();
                  onJoinMember();
                  onToast?.(isMember ? 'You are already a member!' : `Joined ${room.title}!`);
                }}
                className={`h-11 rounded-full font-display font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  isMember
                    ? 'bg-emerald-500 text-white'
                    : 'bg-gradient-to-r from-cyan-400 to-sky-500 text-white shadow-md hover:brightness-105'
                }`}
              >
                {isMember ? (
                  <>
                    <Check className="w-4 h-4 stroke-[2.5]" /> Joined
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 stroke-[2.5]" /> Join
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
