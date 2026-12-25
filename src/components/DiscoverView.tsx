import { useEffect, useState } from 'react';
import {
  ChevronRight,
  MapPin,
  Search,
  Shield,
  Shuffle,
  Trophy,
  UserPlus,
  UserCheck,
  MessageCircle,
  Heart,
} from 'lucide-react';
import { FriendshipRecord, PresenceUser, UserProfile } from '../types';
import { Avatar } from './Avatar';
import { MomentsModal } from './MomentsModal';

interface DiscoverViewProps {
  myUid: string;
  myProfile?: UserProfile;
  initialSubTab?: 'people' | 'leaderboard' | 'friends';
  players: PresenceUser[];
  friends: FriendshipRecord[];
  followingIds: string[];
  blockedIds: string[];
  onSelectUser: (u: PresenceUser) => void;
  onAddFriend: (u: PresenceUser) => void;
  onAcceptFriend: (req: FriendshipRecord) => void;
  onToggleFollow: (u: PresenceUser) => void;
  onMessageUser: (u: PresenceUser) => void;
  onOpenIntimateSpace?: () => void;
  onOpenVoiceRooms?: () => void;
  onToast?: (msg: string) => void;
}

export function DiscoverView({
  myUid,
  myProfile,
  initialSubTab = 'people',
  players,
  friends,
  followingIds,
  blockedIds,
  onSelectUser,
  onAddFriend,
  onAcceptFriend,
  onToggleFollow,
  onMessageUser,
  onOpenIntimateSpace,
  onOpenVoiceRooms,
  onToast,
}: DiscoverViewProps) {
  const [subTab, setSubTab] = useState<'people' | 'leaderboard' | 'friends'>(initialSubTab);
  const [query, setQuery] = useState('');
  const [momentsOpen, setMomentsOpen] = useState(false);
  const [momentCount, setMomentCount] = useState(0);

  useEffect(() => {
    fetch('/api/moments')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.moments)) setMomentCount(data.moments.length);
      })
      .catch(() => {});
  }, [momentsOpen]);

  const visiblePlayers = players.filter((p) => {
    if (blockedIds.includes(p.uid)) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      p.displayName.toLowerCase().includes(q) ||
      p.handle.toLowerCase().includes(q) ||
      p.country.toLowerCase().includes(q)
    );
  });

  const ranked = [...visiblePlayers].sort((a, b) => b.rankingScore - a.rankingScore);
  const acceptedFriendIds = new Set(
    friends.filter((f) => f.status === 'accepted').map((f) => f.peerId)
  );
  const pendingIncoming = friends.filter(
    (f) => f.status === 'pending' && f.requesterId !== myUid
  );
  const acceptedList = friends.filter((f) => f.status === 'accepted');

  const effectiveProfile: UserProfile =
    myProfile || {
      uid: myUid,
      displayName: 'Player',
      handle: 'player',
      avatarColor: '#e0f2fe',
      avatarEmoji: '⭐',
      avatarPhotoUrl: '',
      avatarFrame: 'none',
      bio: '',
      country: 'India',
      level: 1,
      xp: 0,
      coins: 0,
      diamonds: 0,
      rankingScore: 0,
      wins: 0,
      vipTier: 'none',
      streakDays: 0,
      lastDailyClaim: '',
      role: 'member',
    };

  return (
    <div className="space-y-5 pb-8">
      {/* WePlay Screenshot 1 Header: Discover + Moments Card + church / family / nearby Tiles */}
      <section className="space-y-3.5">
        <h2 className="font-display font-extrabold text-[28px] tracking-tight text-slate-900">
          Discover
        </h2>

        {/* Rainbow Ring Moments Entry Row */}
        <button
          type="button"
          onClick={() => setMomentsOpen(true)}
          className="w-full rounded-[22px] bg-white border border-slate-100 shadow-[0_6px_22px_-12px_rgba(15,23,42,0.12)] px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors cursor-pointer text-left"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span
              className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center shadow-xs"
              style={{
                background:
                  'conic-gradient(from 0deg, #ff5d8f, #ffbe0b, #38ef7d, #38bdf8, #818cf8, #c084fc, #ff5d8f)',
              }}
            >
              <span className="w-5 h-5 rounded-full bg-white block" />
            </span>
            <div className="min-w-0">
              <p className="font-display font-bold text-[17px] text-slate-900 leading-tight">
                Moments
              </p>
              <p className="text-[11px] text-slate-400">
                {momentCount > 0
                  ? `${momentCount} live post${momentCount === 1 ? '' : 's'} — tap to view & post`
                  : 'See all player posts & share yours'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
        </button>

        {/* 3 Square Shortcut Tiles: church | family | nearby */}
        <div className="grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => {
              if (onOpenIntimateSpace) onOpenIntimateSpace();
              else onToast?.('Open Me → Intimate Space for CP & Weddings!');
            }}
            className="rounded-[22px] bg-white border border-slate-100 shadow-[0_6px_18px_-12px_rgba(15,23,42,0.12)] py-4 px-2 flex flex-col items-center justify-center gap-2 hover:-translate-y-0.5 transition-transform cursor-pointer"
          >
            <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-100 via-rose-200 to-fuchsia-200 flex items-center justify-center text-2xl shadow-inner">
              💍
            </span>
            <span className="font-display font-semibold text-sm text-slate-800">church</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (onOpenVoiceRooms) onOpenVoiceRooms();
              else setSubTab('friends');
            }}
            className="rounded-[22px] bg-white border border-slate-100 shadow-[0_6px_18px_-12px_rgba(15,23,42,0.12)] py-4 px-2 flex flex-col items-center justify-center gap-2 hover:-translate-y-0.5 transition-transform cursor-pointer"
          >
            <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-100 via-orange-200 to-rose-200 text-amber-600 flex items-center justify-center shadow-inner">
              <Shield className="w-6 h-6 fill-amber-400 text-amber-600" />
            </span>
            <span className="font-display font-semibold text-sm text-slate-800">family</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubTab('people');
              setQuery('');
            }}
            className="rounded-[22px] bg-white border border-slate-100 shadow-[0_6px_18px_-12px_rgba(15,23,42,0.12)] py-4 px-2 flex flex-col items-center justify-center gap-2 hover:-translate-y-0.5 transition-transform cursor-pointer"
          >
            <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-100 via-teal-200 to-cyan-200 text-emerald-700 flex items-center justify-center shadow-inner">
              <MapPin className="w-6 h-6 fill-emerald-500 text-white" />
            </span>
            <span className="font-display font-semibold text-sm text-slate-800">nearby</span>
          </button>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-xs font-semibold text-slate-500">
          Meet players, climb rankings, and manage friendships
        </p>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          {(['people', 'leaderboard', 'friends'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setSubTab(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer whitespace-nowrap transition-colors ${
                subTab === tab ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search players by name, handle, or country..."
          className="w-full h-11 pl-10 pr-4 rounded-2xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
        />
      </div>

      {subTab === 'people' && (
        <div className="space-y-4">
          {(() => {
            const others = visiblePlayers.filter((p) => p.uid !== myUid);
            const onlineOthers = others.filter((p) => p.online);
            const pool = onlineOthers.length > 0 ? onlineOthers : others;
            return (
              <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white p-4 shadow-md flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display font-extrabold text-sm sm:text-base flex items-center gap-1.5">
                    <Shuffle className="w-4 h-4 shrink-0" />
                    Random Connect
                  </p>
                  <p className="text-[11px] text-white/85 mt-0.5">
                    {onlineOthers.length > 0
                      ? `${onlineOthers.length} real player${onlineOthers.length === 1 ? '' : 's'} online — meet someone new!`
                      : pool.length > 0
                        ? `${pool.length} player${pool.length === 1 ? '' : 's'} ready to connect!`
                        : 'Share your app link so friends & random players join live!'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={pool.length === 0}
                    onClick={() => {
                      const picked = pool[Math.floor(Math.random() * pool.length)];
                      if (picked) onSelectUser(picked);
                    }}
                    className="px-3.5 py-2 rounded-full bg-white text-indigo-700 text-xs font-display font-extrabold shadow-xs hover:bg-indigo-50 cursor-pointer disabled:opacity-50"
                  >
                    Open ID
                  </button>
                  <button
                    type="button"
                    disabled={pool.length === 0}
                    onClick={() => {
                      const picked = pool[Math.floor(Math.random() * pool.length)];
                      if (picked) onMessageUser(picked);
                    }}
                    className="px-3 py-2 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-display font-bold cursor-pointer disabled:opacity-50"
                  >
                    Say Hi
                  </button>
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visiblePlayers.map((p) => {
            const isSelf = p.uid === myUid;
            const isFriend = acceptedFriendIds.has(p.uid);
            const isFollowing = followingIds.includes(p.uid);
            return (
              <div
                key={p.uid}
                className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 space-y-3"
              >
                <button
                  type="button"
                  onClick={() => onSelectUser(p)}
                  className="w-full flex items-center gap-3 text-left cursor-pointer"
                >
                  <Avatar
                    name={p.displayName}
                    emoji={p.avatarEmoji}
                    color={p.avatarColor}
                    photoUrl={p.avatarPhotoUrl}
                    frame={p.avatarFrame}
                    vipTier={p.vipTier}
                    size="md"
                    online={p.online}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-bold text-base text-slate-900 truncate">
                      {p.displayName} {isSelf ? '(You)' : ''}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      Lv.{p.level} · {p.country} · {p.online ? 'Online' : 'Offline'}
                    </p>
                  </div>
                </button>
                <p className="text-xs text-slate-600 line-clamp-2 min-h-[2rem]">
                  {p.bio || 'Ready to play party games and meet new friends.'}
                </p>
                {!isSelf && (
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onAddFriend(p)}
                      disabled={isFriend}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        isFriend
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-sky-500 text-white hover:bg-sky-600'
                      }`}
                    >
                      {isFriend ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                      {isFriend ? 'Friends' : 'Add'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFollow(p)}
                      aria-label={isFollowing ? 'Unfollow' : 'Follow'}
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${
                        isFollowing ? 'border-rose-200 bg-rose-50 text-rose-500' : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isFollowing ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMessageUser(p)}
                      aria-label="Message"
                      className="w-9 h-9 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {visiblePlayers.length === 0 && (
            <div className="col-span-full bg-white rounded-3xl border border-slate-100 p-10 text-center text-sm text-slate-500">
              No matching players found.
            </div>
          )}
          </div>
        </div>
      )}

      {subTab === 'leaderboard' && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-display font-bold text-lg text-slate-900">Global leaderboard</h3>
              <p className="text-xs text-slate-500">Ranked by live party game score</p>
            </div>
            <Trophy className="w-5 h-5 text-amber-500" />
          </div>
          <div className="divide-y divide-slate-100">
            {ranked.map((p, idx) => (
              <button
                key={p.uid}
                type="button"
                onClick={() => onSelectUser(p)}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors cursor-pointer text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 text-center font-display font-extrabold text-sm tabular-nums ${
                      idx === 0
                        ? 'text-amber-500'
                        : idx === 1
                        ? 'text-slate-500'
                        : idx === 2
                        ? 'text-orange-500'
                        : 'text-slate-400'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <Avatar
                    name={p.displayName}
                    emoji={p.avatarEmoji}
                    color={p.avatarColor}
                    photoUrl={p.avatarPhotoUrl}
                    frame={p.avatarFrame}
                    vipTier={p.vipTier}
                    size="sm"
                    online={p.online}
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900 truncate">
                      {p.displayName} {p.uid === myUid ? '(You)' : ''}
                    </p>
                    <p className="text-xs text-slate-500">
                      Lv.{p.level} · {p.wins} wins
                    </p>
                  </div>
                </div>
                <span className="font-display font-bold text-sm text-slate-900 tabular-nums">
                  {p.rankingScore.toLocaleString()} pts
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {subTab === 'friends' && (
        <div className="space-y-4">
          {pendingIncoming.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-slate-900">Friend requests</h3>
              <div className="divide-y divide-slate-100">
                {pendingIncoming.map((req) => (
                  <div key={req.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={req.peerName} emoji={req.peerEmoji} size="sm" />
                      <p className="font-semibold text-sm text-slate-900">{req.peerName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAcceptFriend(req)}
                      className="px-3.5 py-2 rounded-xl bg-sky-500 text-white text-xs font-semibold hover:bg-sky-600 cursor-pointer"
                    >
                      Accept
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-slate-900">
              My friends ({acceptedList.length})
            </h3>
            {acceptedList.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                No friends added yet. Switch to People to connect with players online.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {acceptedList.map((fr) => {
                  const found = players.find((p) => p.uid === fr.peerId) || {
                    uid: fr.peerId,
                    displayName: fr.peerName,
                    handle: 'friend',
                    avatarEmoji: fr.peerEmoji,
                    avatarColor: '#0ea5e9',
                    level: 1,
                    country: 'Global',
                    bio: '',
                    rankingScore: 0,
                    wins: 0,
                    online: false,
                  };
                  return (
                    <div key={fr.id} className="py-3 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectUser(found)}
                        className="flex items-center gap-3 text-left cursor-pointer"
                      >
                        <Avatar
                          name={found.displayName}
                          emoji={found.avatarEmoji}
                          color={found.avatarColor}
                          size="sm"
                          online={found.online}
                        />
                        <div>
                          <p className="font-semibold text-sm text-slate-900">{found.displayName}</p>
                          <p className="text-xs text-slate-500">{found.online ? 'Online' : 'Offline'}</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onMessageUser(found)}
                        className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                      >
                        Chat
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
      {/* Full-Screen Live Moments Feed & Composer */}
      <MomentsModal
        open={momentsOpen}
        onClose={() => setMomentsOpen(false)}
        myProfile={effectiveProfile}
        onOpenUserProfile={onSelectUser}
        onToast={onToast}
      />
    </div>
  );
}
