import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Gift,
  MessageCircle,
  MoreHorizontal,
  UserPlus,
  UserCheck,
  Heart,
  Crown,
  Mic,
  Share2,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { GuardEntry, GuardRecord, PresenceUser, VoiceRoom } from '../types';
import { getCharmBadge } from '../lib/catalog';
import {
  SHOWCASE_CHARACTERS,
  ShowcaseCharacter,
  getShowcaseCharacterForUser,
  saveShowcaseCharacterId,
} from '../lib/characters';
import { Avatar } from './Avatar';
import { toShortUserId } from './ChatsAddOverlays';
import { ProfileGuardModal, ProfileRoomsModal } from './ProfileGuardAndRooms';
import {
  RELATION_TAGS,
  RelationTagDef,
  RelationTagRecord,
  getRelationTagDef,
} from '../lib/relationTags';
import { MomentsModal } from './MomentsModal';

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

interface UserProfileModalProps {
  user: PresenceUser | null;
  onClose: () => void;
  isSelf: boolean;
  isFriend: boolean;
  isFollowing: boolean;
  isBlocked?: boolean;
  myUid?: string;
  myName?: string;
  myEmoji?: string;
  myColor?: string;
  myPhotoUrl?: string;
  myLevel?: number;
  myCoins?: number;
  rooms?: VoiceRoom[];
  localGuards?: GuardEntry[];
  onProtectUser?: (target: PresenceUser) => Promise<boolean>;
  onAddFriend: (u: PresenceUser) => void;
  onToggleFollow: (u: PresenceUser) => void;
  onToggleBlock?: (u: PresenceUser) => void;
  onMessage: (u: PresenceUser) => void;
  onGift: (u: PresenceUser) => void;
  onJoinRoom?: (roomId: string) => void;
  onReport: (u: PresenceUser) => void;
}

export function UserProfileModal({
  user,
  onClose,
  isSelf,
  isFriend,
  isFollowing,
  isBlocked = false,
  myUid = '',
  myName = 'Me',
  myEmoji = '⭐',
  myColor = '#e0f2fe',
  myPhotoUrl = '',
  myLevel = 1,
  myCoins = 0,
  rooms = [],
  localGuards = [],
  onProtectUser,
  onAddFriend,
  onToggleFollow,
  onToggleBlock,
  onMessage,
  onGift,
  onJoinRoom,
  onReport,
}: UserProfileModalProps) {
  const [copied, setCopied] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [alias, setAlias] = useState('');
  const [editingAlias, setEditingAlias] = useState(false);
  const [charVersion, setCharVersion] = useState(0);
  const [showGuardModal, setShowGuardModal] = useState(false);
  const [showRoomsModal, setShowRoomsModal] = useState(false);
  const [serverGuards, setServerGuards] = useState<GuardRecord[]>([]);
  const [relationTags, setRelationTags] = useState<RelationTagRecord[]>([]);
  const [showTagPicker, setShowTagPicker] = useState(false);
  const [tagFeedback, setTagFeedback] = useState('');
  const [showMomentsModal, setShowMomentsModal] = useState(false);
  const [userMomentsCount, setUserMomentsCount] = useState(0);

  const targetUid = user?.uid || '';

  useEffect(() => {
    setShowGuardModal(false);
    setShowRoomsModal(false);
    setShowMomentsModal(false);
    setShowTagPicker(false);
    setTagFeedback('');
    if (!targetUid) {
      setServerGuards([]);
      setRelationTags([]);
      setUserMomentsCount(0);
      return;
    }
    fetch(`/api/moments?authorUid=${encodeURIComponent(targetUid)}`)
      .then((res) => (res.ok ? res.json() : { moments: [] }))
      .then((data) => {
        if (Array.isArray(data.moments)) setUserMomentsCount(data.moments.length);
      })
      .catch(() => {});
    let cancelled = false;
    fetch(`/api/guards?targetUid=${encodeURIComponent(targetUid)}`)
      .then((res) => (res.ok ? res.json() : { guards: [] }))
      .then((data) => {
        if (!cancelled && Array.isArray(data.guards)) {
          setServerGuards(data.guards);
        }
      })
      .catch(() => {
        // fallback cleanly to localGuards
      });
    fetch(`/api/relation-tags?uid=${encodeURIComponent(targetUid)}`)
      .then((res) => (res.ok ? res.json() : { tags: [] }))
      .then((data) => {
        if (!cancelled && Array.isArray(data.tags)) {
          setRelationTags(data.tags);
        }
      })
      .catch(() => {});
    if (!isSelf && myUid && targetUid !== myUid) {
      fetch('/api/visitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUid,
          visitorUid: myUid,
          visitorName: myName,
          visitorHandle: myName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24) || 'player',
          visitorEmoji: myEmoji,
          visitorColor: myColor,
          visitorPhotoUrl: myPhotoUrl,
          visitorLevel: myLevel,
        }),
      }).catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [targetUid, localGuards.length, isSelf, myUid, myName, myEmoji, myColor, myPhotoUrl, myLevel]);

  const mergedGuards = useMemo<GuardRecord[]>(() => {
    if (!user) return [];
    const byGuardian = new Map<string, GuardRecord>();
    for (const g of serverGuards) {
      if (g.targetUid === user.uid) {
        byGuardian.set(g.guardianUid, g);
      }
    }
    // Include current user's local guard entry if server wasn't reached yet
    if (myUid) {
      const localMatch = localGuards.find(
        (lg) => lg.targetUid === user.uid && new Date(lg.expiresAt).getTime() > Date.now()
      );
      if (localMatch && !byGuardian.has(myUid)) {
        byGuardian.set(myUid, {
          id: localMatch.id,
          guardianUid: myUid,
          guardianName: myName,
          guardianEmoji: myEmoji,
          guardianColor: myColor,
          guardianPhotoUrl: myPhotoUrl,
          targetUid: user.uid,
          targetName: user.displayName,
          targetEmoji: user.avatarEmoji,
          targetColor: user.avatarColor,
          targetPhotoUrl: user.avatarPhotoUrl,
          points: 100,
          costGold: localMatch.costGold,
          isProtected: true,
          activatedAt: localMatch.activatedAt,
          expiresAt: localMatch.expiresAt,
          shiftCount: localMatch.shiftCount,
        });
      }
    }
    return Array.from(byGuardian.values()).sort(
      (a, b) => b.points - a.points || (b.isProtected ? 1 : 0) - (a.isProtected ? 1 : 0)
    );
  }, [serverGuards, localGuards, myUid, myName, myEmoji, myColor, myPhotoUrl, user]);

  const { ownedRooms, joinedRooms, followedRooms, previewRooms, totalRoomCount } = useMemo(() => {
    if (!user) {
      return {
        ownedRooms: [] as VoiceRoom[],
        joinedRooms: [] as VoiceRoom[],
        followedRooms: [] as VoiceRoom[],
        previewRooms: [] as Array<{ room: VoiceRoom; isOwned: boolean }>,
        totalRoomCount: 0,
      };
    }
    const owned = rooms.filter((r) => r.ownerId === user.uid);
    const joined = rooms.filter(
      (r) =>
        r.ownerId !== user.uid &&
        ((r.memberIds || []).includes(user.uid) ||
          r.seats.some((s) => s.userId === user.uid) ||
          user.currentRoomId === r.id)
    );
    const followed = rooms.filter((r) => (r.followerIds || []).includes(user.uid));

    const uniqueMap = new Map<string, { room: VoiceRoom; isOwned: boolean }>();
    owned.forEach((r) => uniqueMap.set(r.id, { room: r, isOwned: true }));
    joined.forEach((r) => {
      if (!uniqueMap.has(r.id)) uniqueMap.set(r.id, { room: r, isOwned: false });
    });
    followed.forEach((r) => {
      if (!uniqueMap.has(r.id)) uniqueMap.set(r.id, { room: r, isOwned: false });
    });

    const allUnique = Array.from(uniqueMap.values());
    return {
      ownedRooms: owned,
      joinedRooms: joined,
      followedRooms: followed,
      previewRooms: allUnique.slice(0, 3),
      totalRoomCount: allUnique.length,
    };
  }, [rooms, user]);

  if (!user) return null;

  const shortId = toShortUserId(user.uid);
  const savedAlias = alias.trim() || localStorage.getItem(`itachi_alias_${user.uid}`) || '';
  const shownName = savedAlias || user.displayName;
  const charm = getCharmBadge(user.rankingScore || 0);
  const showcaseChar: ShowcaseCharacter = getShowcaseCharacterForUser(user.uid, isSelf);
  void charVersion;
  const vipLabel =
    user.vipTier === 'diamond' ? 'V3' : user.vipTier === 'gold' ? 'V2' : user.vipTier === 'silver' ? 'V1' : null;
  const countryName = user.country || 'India';
  const countryFlag = /india/i.test(countryName)
    ? '🇮🇳'
    : /pakistan/i.test(countryName)
      ? '🇵🇰'
      : /bangladesh/i.test(countryName)
        ? '🇧🇩'
        : /nepal/i.test(countryName)
          ? '🇳🇵'
          : '🌍';
  const tierLabel =
    user.level >= 25 ? 'Emerald' : user.level >= 15 ? 'Sapphire' : user.level >= 8 ? 'Ruby' : 'Rising Star';
  const tierClass =
    user.level >= 25
      ? 'from-emerald-400 to-teal-600'
      : user.level >= 15
        ? 'from-sky-400 to-blue-600'
        : user.level >= 8
          ? 'from-rose-400 to-pink-600'
          : 'from-violet-400 to-indigo-600';
  const giftCount = Math.max(0, Math.floor((user.rankingScore || 0) / 15));
  const starCount = Math.max(0, Math.floor((user.rankingScore || 0) / 1000));
  const badgeCount = charm.badgeKind === 'crown' ? charm.level : charm.badgeKind === 'diamond' ? charm.level - 3 : 0;

  const copyId = () => {
    navigator.clipboard?.writeText(shortId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  const shareProfile = () => {
    const shareText = `${shownName} · ID ${shortId} on ITACHI WORLD`;
    navigator.clipboard?.writeText(shareText).catch(() => {});
    setSharedCopied(true);
    setTimeout(() => setSharedCopied(false), 1400);
  };

  if (showSettings && !isSelf) {
    return (
      <div
        className="fixed inset-0 z-[60] bg-slate-900/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
        onClick={() => {
          setShowSettings(false);
          onClose();
        }}
      >
        <div
          className="w-full sm:max-w-md bg-[#f5f6fa] rounded-t-[28px] sm:rounded-[28px] shadow-2xl overflow-hidden animate-soft-pop"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bg-white h-14 px-4 flex items-center justify-between border-b border-slate-100">
            <button
              type="button"
              onClick={() => setShowSettings(false)}
              aria-label="Back to profile"
              className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-base text-slate-900">Settings</h3>
            <span className="w-9" />
          </div>

          <div className="mt-3 bg-white divide-y divide-slate-100 border-y border-slate-100">
            <div className="px-5 py-4">
              <button
                type="button"
                onClick={() => setEditingAlias((v) => !v)}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <span className="text-sm font-medium text-slate-800">Change name</span>
                <span className="text-xs text-slate-400 inline-flex items-center gap-1">
                  {savedAlias || 'Default'}
                  <ChevronRight className="w-4 h-4" />
                </span>
              </button>
              {editingAlias && (
                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="text"
                    value={alias}
                    onChange={(e) => setAlias(e.target.value.slice(0, 32))}
                    placeholder={user.displayName}
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-300"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = alias.trim();
                      if (clean) localStorage.setItem(`itachi_alias_${user.uid}`, clean);
                      else localStorage.removeItem(`itachi_alias_${user.uid}`);
                      setEditingAlias(false);
                    }}
                    className="px-4 py-2 rounded-xl bg-sky-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              )}
            </div>

            <div className="px-5 py-4 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-800">Block</span>
              <button
                type="button"
                onClick={() => onToggleBlock?.(user)}
                aria-label="Toggle block"
                className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer ${
                  isBlocked ? 'bg-rose-500' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                    isBlocked ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowSettings(false);
                onClose();
                onReport(user);
              }}
              className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-50 cursor-pointer"
            >
              <span className="text-sm font-medium text-rose-600">Report this user</span>
              <ChevronRight className="w-4 h-4 text-slate-300" />
            </button>
          </div>

          {isFriend && (
            <div className="mt-4 bg-white border-y border-slate-100">
              <button
                type="button"
                onClick={() => {
                  onToggleBlock?.(user);
                  setShowSettings(false);
                  onClose();
                }}
                className="w-full py-4 text-sm font-semibold text-rose-500 hover:bg-rose-50/40 cursor-pointer"
              >
                Delete Friend
              </button>
            </div>
          )}

          <div className="h-6 pb-safe" />
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-[32px] sm:rounded-[32px] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col animate-soft-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Full Anime Character Showcase Header */}
        <div className={`h-72 bg-gradient-to-b ${showcaseChar.backdropClass} relative shrink-0 overflow-hidden`}>
          <img
            src={showcaseChar.imageUrl}
            alt={showcaseChar.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top"
          />
          {/* Smooth bottom fade into white sheet */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white via-white/75 to-transparent" />
          <Sparkles className="w-5 h-5 text-white/80 absolute top-14 left-10 pointer-events-none drop-shadow" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="absolute top-3.5 left-3.5 w-9 h-9 rounded-full bg-slate-900/40 hover:bg-slate-900/60 text-white flex items-center justify-center backdrop-blur-xs cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Top-right circular action stack */}
          <div className="absolute top-3.5 right-3.5 flex flex-col gap-2">
            {!isSelf && (
              <button
                type="button"
                onClick={() => {
                  setAlias(localStorage.getItem(`itachi_alias_${user.uid}`) || '');
                  setShowSettings(true);
                }}
                aria-label="User settings and report"
                className="w-9 h-9 rounded-full bg-slate-900/40 hover:bg-slate-900/60 text-white flex items-center justify-center backdrop-blur-xs cursor-pointer"
              >
                <MoreHorizontal className="w-4.5 h-4.5" />
              </button>
            )}
            {!isSelf && (
              <button
                type="button"
                onClick={() => onAddFriend(user)}
                disabled={isFriend}
                aria-label={isFriend ? 'Friends' : 'Add friend'}
                className={`w-9 h-9 rounded-full text-white flex items-center justify-center backdrop-blur-xs cursor-pointer ${
                  isFriend ? 'bg-emerald-500/85' : 'bg-slate-900/40 hover:bg-slate-900/60'
                }`}
              >
                {isFriend ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={shareProfile}
              aria-label="Share profile"
              className="w-9 h-9 rounded-full bg-slate-900/40 hover:bg-slate-900/60 text-white flex items-center justify-center backdrop-blur-xs cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>
            {sharedCopied && (
              <span className="text-[10px] font-bold text-emerald-700 bg-white/95 rounded-full px-2 py-0.5 shadow text-center">
                Copied
              </span>
            )}
          </div>

          {/* Tucked DP Badge & Character Label */}
          <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-3">
            <div className="flex items-end gap-2.5">
              <div className="p-0.5 rounded-full bg-white shadow-lg">
                <Avatar
                  name={shownName}
                  emoji={user.avatarEmoji}
                  color={user.avatarColor}
                  photoUrl={user.avatarPhotoUrl}
                  frame={user.avatarFrame}
                  vipTier={user.vipTier}
                  size="md"
                  online={user.online}
                />
              </div>
              <span className="mb-1 px-2.5 py-0.5 rounded-full bg-slate-900/55 backdrop-blur-xs text-[11px] font-display font-bold text-white shadow-xs">
                {showcaseChar.name}
              </span>
            </div>
            <span className="mb-1 px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur-xs text-[11px] font-display font-bold text-indigo-700 shadow-xs">
              {charm.icon} {charm.label}
            </span>
          </div>
        </div>

        {/* Profile Sheet Body */}
        <div className="flex-1 overflow-y-auto px-5 pb-6 -mt-2 space-y-4 relative z-10 bg-white rounded-t-[26px]">
          <div className="pt-3 flex items-start justify-between gap-2">
            <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
              <span className="text-sky-500 font-bold text-base leading-none">♂</span>
              <h3 className="font-display font-extrabold text-[22px] leading-tight text-rose-500 truncate">
                {shownName}
              </h3>
              {vipLabel && (
                <span className="px-1.5 py-0.5 rounded-lg bg-gradient-to-br from-sky-300 via-indigo-400 to-blue-600 text-white text-[10px] font-display font-black inline-flex items-center gap-0.5 shadow-2xs shrink-0">
                  <Crown className="w-2.5 h-2.5 fill-current" />
                  {vipLabel}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={copyId}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer tabular-nums shrink-0 mt-1"
            >
              ID {shortId}
              <Copy className="w-3.5 h-3.5" />
              {copied && <span className="text-emerald-600 font-bold">✓</span>}
            </button>
          </div>

          {/* Badges Row: Lv + Dynamic Charm Star/Diamond + Rank Tier + Country */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-orange-400 to-rose-400 text-white text-[11px] font-display font-bold tabular-nums shadow-2xs">
                Lv.{user.level}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full bg-gradient-to-r ${charm.pillClass} text-[11px] font-display font-bold tabular-nums inline-flex items-center gap-1 shadow-2xs`}
              >
                <span>{charm.icon}</span>
                {charm.shortCount > 0 && <span className="text-[10px] opacity-85">{charm.shortCount}</span>}
                <span>{(user.rankingScore || 0).toLocaleString()}</span>
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full bg-gradient-to-r ${tierClass} text-white text-[11px] font-display font-bold inline-flex items-center gap-1 shadow-2xs`}
              >
                <span>🛡️</span>
                {tierLabel}
              </span>
            </div>
            <span className="text-xs font-medium text-slate-600 inline-flex items-center gap-1 shrink-0">
              <span>{countryFlag}</span>
              <span>{countryName}</span>
            </span>
          </div>

          {/* Achievements Row */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-display font-bold text-slate-900 text-sm">
                Achievements <span className="text-indigo-500 ml-1 tabular-nums">{Math.max(1, Math.min(7, (user.wins || 0) + 1))}</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-300" />
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {['👑', '🎤', '🎁', '💖', '🫶', '🐱', '🛡️'].map((ic, i) => (
                <span key={i} className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-lg shrink-0 shadow-2xs">
                  {ic}
                </span>
              ))}
            </div>
          </div>

          {/* Titles Row */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-display font-bold text-slate-900 text-sm">
                Titles <span className="text-indigo-500 ml-1">3</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-300" />
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <span className="px-3 py-1 rounded-xl bg-gradient-to-r from-amber-800/90 to-amber-600/90 border border-amber-300 text-amber-50 text-[11px] font-bold whitespace-nowrap shadow-2xs">
                ✨ Star Collector
              </span>
              <span className="px-3 py-1 rounded-xl bg-gradient-to-r from-emerald-100 to-teal-50 border border-emerald-300 text-emerald-800 text-[11px] font-bold whitespace-nowrap">
                🎁 Gift Curator
              </span>
              <span className="px-3 py-1 rounded-xl bg-gradient-to-r from-rose-900/90 to-amber-700/90 border border-amber-300 text-amber-100 text-[11px] font-bold whitespace-nowrap shadow-2xs">
                🎙️ Stage Master
              </span>
            </div>
          </div>

          {/* Moments Row */}
          <button
            type="button"
            onClick={() => setShowMomentsModal(true)}
            className="w-full flex items-center justify-between py-1 hover:bg-slate-50 rounded-xl px-1 -mx-1 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2.5 text-sm">
              <span className="font-display font-bold text-slate-900">Moments</span>
              <span className="text-xs font-medium text-indigo-500 tabular-nums">
                {userMomentsCount > 0
                  ? `${userMomentsCount} post${userMomentsCount === 1 ? '' : 's'}`
                  : 'Nothing yet'}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300" />
          </button>

          {/* Gift Wall Dark Starry Card */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-display font-bold text-slate-900 text-sm">
                Gift wall <span className="text-indigo-500 ml-1 tabular-nums">Lv {charm.level}</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-300" />
            </div>
            <div className="rounded-2xl bg-gradient-to-br from-[#231942] via-[#342056] to-[#1a1333] p-4 text-white relative overflow-hidden shadow-md">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-10 h-10 rounded-xl bg-white/10 border border-amber-300/30 flex items-center justify-center text-2xl">
                    🎆
                  </span>
                  <span className="w-10 h-10 rounded-xl bg-white/10 border border-cyan-300/30 flex items-center justify-center text-2xl">
                    {charm.badgeKind === 'crown' ? '👑' : charm.badgeKind === 'diamond' ? '💎' : '🎁'}
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white/12 text-[10px] font-bold text-amber-200 tabular-nums">
                  {charm.pct}% to next tier
                </span>
              </div>
              <div className="grid grid-cols-3 text-center pt-1 border-t border-white/10">
                <div>
                  <p className="font-display font-extrabold text-xl tabular-nums leading-tight">{giftCount}</p>
                  <p className="text-[11px] text-white/65">Gifts</p>
                </div>
                <div className="border-x border-white/10">
                  <p className="font-display font-extrabold text-xl tabular-nums leading-tight text-amber-300">{starCount}</p>
                  <p className="text-[11px] text-white/65">Stars</p>
                </div>
                <div>
                  <p className="font-display font-extrabold text-xl tabular-nums leading-tight text-cyan-300">{badgeCount}</p>
                  <p className="text-[11px] text-white/65">Badges</p>
                </div>
              </div>
              <div className="mt-3 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 transition-all"
                  style={{ width: `${Math.max(4, charm.pct)}%` }}
                />
              </div>
              <p className="mt-1.5 text-[10px] text-white/65 tabular-nums flex items-center justify-between">
                <span>Charm {(user.rankingScore || 0).toLocaleString()}</span>
                <span>Target {charm.nextThreshold.toLocaleString()}</span>
              </p>
            </div>
          </div>

          {/* Guard & Advanced Room (Room List) Rows — WePlay Screenshot Layout */}
          <div className="divide-y divide-slate-100 border-y border-slate-100 -mx-5 px-5 bg-white">
            {/* Guard Row */}
            <button
              type="button"
              onClick={() => setShowGuardModal(true)}
              className="w-full py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors cursor-pointer text-left"
            >
              <span className="font-display font-bold text-[15px] text-slate-900 shrink-0">
                Guard
              </span>
              <div className="flex items-center gap-2 min-w-0">
                {mergedGuards.length > 0 ? (
                  <div className="flex items-center gap-1.5">
                    {mergedGuards.slice(0, 3).map((g) => (
                      <div
                        key={g.id}
                        className="rounded-full ring-2 ring-white shadow-xs shrink-0"
                        title={`${g.guardianName} · ${g.points.toLocaleString()}`}
                      >
                        <Avatar
                          name={g.guardianName}
                          emoji={g.guardianEmoji}
                          color={g.guardianColor}
                          photoUrl={g.guardianPhotoUrl}
                          size="sm"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs text-slate-400 font-medium">
                    {isSelf ? 'See guards' : 'Protect ID'}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
              </div>
            </button>

            {/* Advanced Room / Room List Row */}
            <button
              type="button"
              onClick={() => setShowRoomsModal(true)}
              className="w-full py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors cursor-pointer text-left"
            >
              <span className="font-display font-bold text-[15px] text-slate-900 shrink-0">
                Advanced Room
              </span>
              <div className="flex items-center gap-2 min-w-0">
                {previewRooms.length > 0 ? (
                  <div className="flex items-center gap-1.5">
                    {previewRooms.map((item, idx) => {
                      const extraCount = idx === 2 && totalRoomCount > 3 ? totalRoomCount - 2 : 0;
                      const showDividerAfterOwned =
                        item.isOwned && idx === 0 && previewRooms.length > 1 && !previewRooms[1].isOwned;
                      return (
                        <div key={item.room.id} className="flex items-center gap-1.5">
                          <div
                            className={`relative w-11 h-11 rounded-xl bg-gradient-to-br ${getRoomGradient(item.room)} flex items-center justify-center text-lg shadow-xs overflow-hidden shrink-0`}
                            title={item.room.title}
                          >
                            {item.room.coverUrl ? (
                              <img src={item.room.coverUrl} alt={item.room.title} className="w-full h-full object-cover" />
                            ) : (
                              <span>{ROOM_CATEGORY_EMOJI[item.room.category] || '🎙️'}</span>
                            )}
                            {item.isOwned && extraCount === 0 && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-amber-300 border border-white flex items-center justify-center shadow-xs">
                                <UserRound className="w-2.5 h-2.5 text-amber-900" />
                              </span>
                            )}
                            {extraCount > 0 && (
                              <span className="absolute inset-0 bg-slate-900/60 flex items-center justify-center text-white text-[11px] font-display font-extrabold tabular-nums">
                                +{extraCount}
                              </span>
                            )}
                          </div>
                          {showDividerAfterOwned && (
                            <span className="w-px h-7 bg-slate-200 shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <span className="text-xs text-slate-400 font-medium">No rooms yet</span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
              </div>
            </button>
          </div>

          {/* Relationship Tags Row (CP/Love, Brother, Sister, Bro & Sis, Dost, Bestie, Best Friend, Chai, Coffee) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-bold text-slate-900 text-sm">
                Relation Tags{' '}
                <span className="text-indigo-500 ml-1 tabular-nums">{relationTags.length}</span>
              </span>
              {!isSelf && (
                <button
                  type="button"
                  onClick={() => {
                    setTagFeedback('');
                    setShowTagPicker((v) => !v);
                  }}
                  className="px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-display font-bold cursor-pointer"
                >
                  {showTagPicker ? 'Done' : '+ Tag'}
                </button>
              )}
            </div>

            {relationTags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {relationTags.map((rel) => {
                  const def = getRelationTagDef(rel.tagId);
                  if (!def) return null;
                  const partnerName = rel.fromUid === user.uid ? rel.toName : rel.fromName;
                  return (
                    <span
                      key={rel.id}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-display font-bold ${def.chipClass}`}
                    >
                      <span>{def.icon}</span>
                      <span>{def.label}</span>
                      <span className="opacity-65 font-medium truncate max-w-[82px]">
                        · {partnerName}
                      </span>
                    </span>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                No tags yet — link CP/Love, Brother, Sister, Dost, Bestie, Chai or Coffee!
              </p>
            )}

            {showTagPicker && !isSelf && (
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-2">
                <p className="text-[11px] font-semibold text-slate-600">
                  Choose a tag for <strong className="text-slate-900">{shownName}</strong>:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {RELATION_TAGS.map((tag: RelationTagDef) => {
                    const active = relationTags.some(
                      (r) => r.fromUid === myUid && r.toUid === user.uid && r.tagId === tag.id
                    );
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={async () => {
                          if (!myUid) return;
                          if (tag.paidCp && !active) {
                            setTagFeedback('💍 CP / Love uses Gold rates (5,000 / 10,000 / 20,000). Open Me → Intimate Space to activate CP!');
                            return;
                          }
                          if (active) {
                            await fetch('/api/relation-tags', {
                              method: 'DELETE',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ fromUid: myUid, tagId: tag.id }),
                            }).catch(() => {});
                            setRelationTags((prev) =>
                              prev.filter((r) => !(r.fromUid === myUid && r.tagId === tag.id))
                            );
                            setTagFeedback(`Removed ${tag.label} tag.`);
                          } else {
                            const res = await fetch('/api/relation-tags', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                tagId: tag.id,
                                fromUid: myUid,
                                fromName: myName,
                                fromEmoji: myEmoji,
                                fromColor: myColor,
                                fromPhotoUrl: myPhotoUrl,
                                toUid: user.uid,
                                toName: user.displayName,
                                toEmoji: user.avatarEmoji,
                                toColor: user.avatarColor,
                                toPhotoUrl: user.avatarPhotoUrl,
                                points: 120,
                              }),
                            }).catch(() => null);
                            if (res?.ok) {
                              const data = await res.json();
                              if (data?.tag) {
                                setRelationTags((prev) => [
                                  data.tag,
                                  ...prev.filter((r) => !(r.fromUid === myUid && r.tagId === tag.id)),
                                ]);
                              }
                            }
                            setTagFeedback(`${tag.icon} Tagged ${shownName} as ${tag.label}!`);
                          }
                        }}
                        className={`px-2.5 py-1.5 rounded-full text-[11px] font-display font-bold border transition-all cursor-pointer inline-flex items-center gap-1 ${
                          active
                            ? `bg-gradient-to-r ${tag.gradient} text-white border-transparent shadow-xs`
                            : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <span>{tag.icon}</span>
                        <span>{tag.label}</span>
                      </button>
                    );
                  })}
                </div>
                {tagFeedback && (
                  <p className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 rounded-xl px-2.5 py-1.5">
                    {tagFeedback}
                  </p>
                )}
              </div>
            )}
          </div>

          <p className="text-xs text-slate-600 bg-slate-50 rounded-2xl px-3.5 py-2.5">
            {user.bio || 'Ready for party games, songs, and voice rooms!'}
          </p>

          {isSelf && (
            <div className="space-y-2">
              <span className="font-display font-bold text-slate-900 text-sm block">
                Showcase Character
              </span>
              <div className="grid grid-cols-4 gap-2">
                {SHOWCASE_CHARACTERS.map((char) => {
                  const active = char.id === showcaseChar.id;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      onClick={() => {
                        saveShowcaseCharacterId(char.id);
                        setCharVersion((v) => v + 1);
                      }}
                      className={`rounded-2xl overflow-hidden border-2 transition-all cursor-pointer bg-slate-50 ${
                        active
                          ? 'border-indigo-500 ring-2 ring-indigo-200 scale-[1.03]'
                          : 'border-slate-200/80 hover:border-slate-300'
                      }`}
                    >
                      <div className="aspect-[3/4] w-full overflow-hidden">
                        <img
                          src={char.imageUrl}
                          alt={char.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <span className="block py-1 px-1 text-[10px] font-display font-bold text-slate-800 truncate">
                        {char.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Friend & Follow quick row */}
          {!isSelf && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onAddFriend(user)}
                disabled={isFriend}
                className={`py-2.5 px-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  isFriend ? 'bg-emerald-50 text-emerald-700' : 'bg-cyan-500 text-white hover:bg-cyan-600 shadow-xs'
                }`}
              >
                {isFriend ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                {isFriend ? 'Friends' : 'Add Friend'}
              </button>
              <button
                type="button"
                onClick={() => onToggleFollow(user)}
                className={`py-2.5 px-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  isFollowing ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFollowing ? 'fill-current' : ''}`} />
                {isFollowing ? 'Following' : 'Follow'}
              </button>
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Bar (matches Screenshot 15:29:40: In voice room pill + Chat + Gift) */}
        {!isSelf && (
          <div className="p-4 pt-2.5 border-t border-slate-100 bg-white flex items-center gap-2.5 shrink-0 pb-safe">
            {user.currentRoomId && onJoinRoom ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onJoinRoom(user.currentRoomId!);
                }}
                className="flex-1 h-12 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#6366f1] text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 shadow-md hover:brightness-105 cursor-pointer"
              >
                <Mic className="w-4.5 h-4.5" />
                In voice room
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onMessage(user);
                }}
                className="flex-1 h-12 rounded-full bg-gradient-to-r from-[#38d0ff] to-[#1aaef7] text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 shadow-md hover:brightness-105 cursor-pointer"
              >
                <MessageCircle className="w-4.5 h-4.5" />
                Chat &amp; Invite
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onMessage(user);
              }}
              aria-label="Chat"
              className="w-12 h-12 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <MessageCircle className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onGift(user);
              }}
              aria-label="Send Gift"
              className="w-12 h-12 rounded-full bg-gradient-to-br from-[#ff7a8a] to-[#ff5470] text-white flex items-center justify-center shrink-0 shadow-sm cursor-pointer"
            >
              <Gift className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      {/* Integrated Bright-White Guard Ranking Modal */}
      <ProfileGuardModal
        open={showGuardModal}
        onClose={() => setShowGuardModal(false)}
        targetUser={user}
        isSelf={isSelf}
        myUid={myUid}
        myCoins={myCoins}
        guardsForUser={mergedGuards}
        onProtectUser={async (target) => {
          if (!onProtectUser) return false;
          const ok = await onProtectUser(target);
          if (ok) {
            fetch(`/api/guards?targetUid=${encodeURIComponent(target.uid)}`)
              .then((res) => (res.ok ? res.json() : null))
              .then((data) => {
                if (data && Array.isArray(data.guards)) setServerGuards(data.guards);
              })
              .catch(() => {});
          }
          return ok;
        }}
        onSendGift={(target) => {
          onClose();
          onGift(target);
        }}
      />

      {/* Integrated Room List Modal (Owned / Joined / Followed) */}
      <ProfileRoomsModal
        open={showRoomsModal}
        onClose={() => setShowRoomsModal(false)}
        user={user}
        ownedRooms={ownedRooms}
        joinedRooms={joinedRooms}
        followedRooms={followedRooms}
        onJoinRoom={(roomId) => {
          setShowRoomsModal(false);
          onClose();
          onJoinRoom?.(roomId);
        }}
      />

      {/* User's Real Posted Moments */}
      <MomentsModal
        open={showMomentsModal}
        onClose={() => setShowMomentsModal(false)}
        filterAuthorUid={user.uid}
        filterAuthorName={shownName}
        myProfile={{
          uid: myUid,
          displayName: myName,
          handle: myName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24) || 'player',
          avatarColor: myColor,
          avatarEmoji: myEmoji,
          avatarPhotoUrl: myPhotoUrl,
          avatarFrame: 'none',
          bio: '',
          country: 'India',
          level: myLevel,
          xp: 0,
          coins: myCoins,
          diamonds: 0,
          rankingScore: 0,
          wins: 0,
          vipTier: 'none',
          streakDays: 0,
          lastDailyClaim: '',
          role: 'member',
        }}
      />
    </div>
  );
}
