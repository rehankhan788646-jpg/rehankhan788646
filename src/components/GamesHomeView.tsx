import { useState } from 'react';
import {
  Crown,
  CheckSquare,
  Star,
  DoorOpen,
  Sparkles,
  Plus,
  X,
  CheckCircle2,
  Users,
  Radio,
} from 'lucide-react';
import {
  DailyTaskDef,
  GameDef,
  GameId,
  PresenceUser,
  TaskProgress,
  UserProfile,
  VoiceRoom,
} from '../types';
import { DAILY_TASKS, GAMES_CATALOG } from '../lib/catalog';
import { Avatar } from './Avatar';
import { GameIcon } from './GameIcon';

interface GamesHomeViewProps {
  profile: UserProfile;
  isSignedIn: boolean;
  onSignIn: () => void;
  tasks: Record<string, TaskProgress>;
  onClaimTask: (task: DailyTaskDef) => void;
  onClaimDailyLogin: () => void;
  dailyClaimedToday: boolean;
  friends: PresenceUser[];
  rooms: VoiceRoom[];
  userRank: number;
  recentlyPlayed: GameId[];
  onLaunchGame: (id: GameId) => void;
  onOpenGameRoom: () => void;
  onJoinRoom: (roomId: string) => void;
  onOpenLeaderboard: () => void;
  onOpenWallet: () => void;
  onOpenVip: () => void;
  onOpenFriends: () => void;
  onOpenProfile: () => void;
  onSelectUser: (u: PresenceUser) => void;
}

interface BannerTheme {
  gradient: string;
  outerRim: string;
  innerRim: string;
  notchColor: string;
  badge?: string;
}

const BANNER_THEMES: Record<GameId, BannerTheme> = {
  'mimic-party': {
    gradient: 'from-[#d97c65] via-[#cf6d53] to-[#b5553d]',
    outerRim: '#e9c89d',
    innerRim: 'rgba(255, 244, 224, 0.55)',
    notchColor: '#f8e6c8',
    badge: 'New',
  },
  'whos-the-spy': {
    gradient: 'from-[#3eb4ff] via-[#1c9af2] to-[#0a76d1]',
    outerRim: '#a9dcff',
    innerRim: 'rgba(255, 255, 255, 0.52)',
    notchColor: '#d9f0ff',
  },
  'word-battle': {
    gradient: 'from-[#ffbf45] via-[#f79d1e] to-[#df7c06]',
    outerRim: '#ffe09b',
    innerRim: 'rgba(255, 250, 232, 0.55)',
    notchColor: '#fff2cf',
  },
  'paint-to-hide': {
    gradient: 'from-[#ffd54f] via-[#f6b11e] to-[#e48a09]',
    outerRim: '#ffe79e',
    innerRim: 'rgba(255, 251, 232, 0.6)',
    notchColor: '#fff6d8',
    badge: 'New',
  },
  bingo: {
    gradient: 'from-[#b87163] via-[#9e4f42] to-[#7c372d]',
    outerRim: '#ecc89e',
    innerRim: 'rgba(255, 240, 218, 0.5)',
    notchColor: '#f7e5c6',
  },
  'hide-and-seek': {
    gradient: 'from-[#28d3cc] via-[#12b7b1] to-[#069492]',
    outerRim: '#a2f2ee',
    innerRim: 'rgba(232, 255, 253, 0.55)',
    notchColor: '#d5faf8',
  },
  'truth-or-dare': {
    gradient: 'from-[#9d6bff] via-[#7c4dff] to-[#5b30d9]',
    outerRim: '#d7c3ff',
    innerRim: 'rgba(248, 242, 255, 0.5)',
    notchColor: '#ede4ff',
  },
  'quiz-game': {
    gradient: 'from-[#70d64d] via-[#47bc2e] to-[#2e991a]',
    outerRim: '#c3f2b0',
    innerRim: 'rgba(240, 255, 235, 0.55)',
    notchColor: '#e2fad9',
  },
};

function TicketBanner({
  game,
  wide = false,
  onClick,
}: {
  game: GameDef;
  wide?: boolean;
  onClick: () => void;
}) {
  const theme = BANNER_THEMES[game.id];
  const [imgErr, setImgErr] = useState(false);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative w-full text-left cursor-pointer transition-transform duration-150 active:scale-[0.98] ${
        wide ? 'h-[104px] sm:h-[114px] mt-3' : 'h-[106px] sm:h-[114px] mt-2.5'
      }`}
    >
      {/* Ornate Ticket Outer Frame with concave side notches */}
      <div
        className={`relative w-full h-full rounded-[22px] bg-gradient-to-r ${theme.gradient} banner-gloss shadow-[0_7px_16px_-8px_rgba(15,23,42,0.38)] overflow-visible`}
        style={{
          border: `3px solid ${theme.outerRim}`,
        }}
      >
        {/* Subtle inner double-stroke ticket frame */}
        <div
          className="absolute inset-[4px] rounded-[16px] pointer-events-none"
          style={{ border: `1.5px solid ${theme.innerRim}` }}
        />

        {/* Decorative left & right ticket notches */}
        <span
          aria-hidden="true"
          className="w-3.5 h-3.5 rounded-full bg-white absolute -left-[9px] top-1/2 -translate-y-1/2 shadow-[inset_-1px_0_2px_rgba(0,0,0,0.08)]"
          style={{ border: `2px solid ${theme.outerRim}` }}
        />
        <span
          aria-hidden="true"
          className="w-3.5 h-3.5 rounded-full bg-white absolute -right-[9px] top-1/2 -translate-y-1/2 shadow-[inset_1px_0_2px_rgba(0,0,0,0.08)]"
          style={{ border: `2px solid ${theme.outerRim}` }}
        />

        {/* Subtle geometric watermarks inside banner */}
        <span
          aria-hidden="true"
          className="absolute right-[38%] top-3 w-7 h-7 rounded-full border-[3px] border-white/15 pointer-events-none"
        />
        <span
          aria-hidden="true"
          className="absolute right-[26%] bottom-2.5 w-4 h-4 rounded-md rotate-12 bg-white/15 pointer-events-none"
        />

        {/* "New" corner ribbon */}
        {theme.badge && (
          <span className="absolute -top-2.5 -left-1 z-20 px-2.5 py-0.5 rounded-full rounded-bl-sm bg-gradient-to-r from-[#ff7a45] to-[#ff4d6d] text-white text-[11px] font-display font-bold shadow-sm">
            {theme.badge}
          </span>
        )}

        {/* Title Zone */}
        <div
          className={`relative z-10 h-full flex flex-col justify-center ${
            wide ? 'pl-6 sm:pl-8 pr-32 sm:pr-44' : 'pl-3.5 pr-[68px] sm:pl-4 sm:pr-24'
          }`}
        >
          <span
            className={`font-display font-extrabold text-white leading-[1.1] drop-shadow-[0_2px_3px_rgba(0,0,0,0.2)] ${
              wide ? 'text-2xl sm:text-[26px]' : 'text-[15px] sm:text-[19px]'
            }`}
          >
            {game.title}
          </span>
          {wide && (
            <span className="text-xs font-medium text-white/90 mt-1 truncate">
              {game.subtitle} · {game.players}
            </span>
          )}
        </div>

        {/* Pop-out 3D Artwork on the right */}
        <div
          className={`pointer-events-none absolute right-1.5 sm:right-4 bottom-1 z-20 transition-transform duration-200 group-hover:-translate-y-1 group-hover:scale-[1.05] ${
            wide ? 'w-[104px] h-[104px] sm:w-[116px] sm:h-[116px]' : 'w-[68px] h-[68px] sm:w-[88px] sm:h-[88px]'
          }`}
        >
          {game.imageUrl && !imgErr ? (
            <img
              src={game.imageUrl}
              alt={game.title}
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className="w-full h-full object-cover rounded-[24px] shadow-[0_10px_18px_-6px_rgba(15,23,42,0.45)] ring-2 ring-white/80 rotate-[4deg]"
            />
          ) : (
            <div className="w-full h-full rounded-[24px] overflow-hidden shadow-[0_10px_18px_-6px_rgba(15,23,42,0.4)] ring-2 ring-white/80 rotate-[4deg]">
              <GameIcon game={game} size="lg" />
            </div>
          )}
        </div>
      </div>
    </button>
  );
}

export function GamesHomeView({
  profile,
  isSignedIn,
  onSignIn,
  tasks,
  onClaimTask,
  onClaimDailyLogin,
  dailyClaimedToday,
  friends,
  rooms,
  userRank,
  recentlyPlayed,
  onLaunchGame,
  onOpenGameRoom,
  onJoinRoom,
  onOpenLeaderboard,
  onOpenWallet,
  onOpenVip,
  onOpenFriends,
  onOpenProfile,
  onSelectUser,
}: GamesHomeViewProps) {
  const [tasksModalOpen, setTasksModalOpen] = useState(false);

  const claimableTasks = DAILY_TASKS.filter((t) => {
    const prog = tasks[t.id];
    return prog && prog.progress >= t.target && !prog.claimed;
  }).length;

  const recentGames: GameDef[] = (
    recentlyPlayed.length > 0 ? recentlyPlayed : (['mimic-party', 'bingo', 'quiz-game'] as GameId[])
  )
    .map((id) => GAMES_CATALOG.find((g) => g.id === id))
    .filter((g): g is GameDef => Boolean(g));

  const mimic = GAMES_CATALOG.find((g) => g.id === 'mimic-party')!;
  const spy = GAMES_CATALOG.find((g) => g.id === 'whos-the-spy')!;
  const gridGames = GAMES_CATALOG.filter((g) => g.id !== 'mimic-party' && g.id !== 'whos-the-spy');

  const topFriend = friends[0];

  const renderTasksList = () => (
    <div className="divide-y divide-slate-100">
      {DAILY_TASKS.map((task) => {
        const prog = tasks[task.id] || { progress: 0, claimed: false };
        const done = prog.progress >= task.target;
        const pct = Math.min(100, Math.round((prog.progress / task.target) * 100));
        return (
          <div key={task.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-semibold text-slate-900 truncate">{task.title}</p>
              <p className="text-xs text-slate-500 tabular-nums">
                {prog.progress}/{task.target} · +{task.rewardCoins} coins · +{task.rewardXp} XP
              </p>
              <div className="h-1.5 w-full max-w-[200px] bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ${
                    done ? 'bg-emerald-500' : 'bg-sky-500'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
            <button
              type="button"
              disabled={!done || prog.claimed}
              onClick={() => onClaimTask(task)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-colors ${
                prog.claimed
                  ? 'bg-slate-100 text-slate-400 cursor-default'
                  : done
                  ? 'bg-emerald-500 text-white hover:bg-emerald-600 cursor-pointer'
                  : 'bg-slate-100 text-slate-500 cursor-not-allowed'
              }`}
            >
              {prog.claimed ? 'Claimed' : done ? 'Claim' : 'Play'}
            </button>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pb-10">
      {/* PRIMARY COLUMN: Faithful WePlay-Inspired White Home Canvas */}
      <div className="lg:col-span-8 bg-white lg:rounded-[32px] lg:border lg:border-slate-100 lg:shadow-sm px-4 sm:px-6 pt-3 pb-6 space-y-5 relative overflow-x-clip">
        {/* Soft sky aura right behind top row */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-sky-50/70 via-white to-white -z-0"
        />

        {/* 1. Top User Bar: Avatar + Coin Balance Pill + Annual/Events Shortcuts */}
        <div className="relative z-10 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Open profile"
              className="shrink-0 cursor-pointer active:scale-95 transition-transform"
            >
              <Avatar
                name={profile.displayName}
                emoji={profile.avatarEmoji}
                color={profile.avatarColor}
                photoUrl={profile.avatarPhotoUrl}
                frame="none"
                size="md"
              />
            </button>

            <button
              type="button"
              onClick={onOpenWallet}
              className="h-10 pl-1.5 pr-2.5 rounded-full bg-slate-100/95 hover:bg-amber-50 flex items-center gap-2 cursor-pointer transition-colors shrink-0"
            >
              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500 flex items-center justify-center shadow-sm ring-1 ring-white">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-amber-100/90" />
              </span>
              <span className="font-display font-bold text-base text-slate-900 tabular-nums">
                {profile.coins.toLocaleString()}
              </span>
              <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenVip}
              className="flex flex-col items-center justify-center min-w-[46px] cursor-pointer group"
            >
              <span className="w-9 h-9 rounded-full bg-gradient-to-br from-fuchsia-500 via-purple-500 to-indigo-500 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <Sparkles className="w-4 h-4" />
              </span>
              <span className="text-[10px] font-semibold text-slate-700 leading-tight mt-0.5 whitespace-nowrap">
                VIP Event
              </span>
            </button>

            <button
              type="button"
              onClick={onClaimDailyLogin}
              className="relative flex flex-col items-center justify-center min-w-[46px] cursor-pointer group"
            >
              <span className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-400 to-sky-500 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <Star className="w-4 h-4 fill-current" />
              </span>
              {!dailyClaimedToday && (
                <span className="absolute top-0 right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
              <span className="text-[10px] font-semibold text-slate-700 leading-tight mt-0.5 whitespace-nowrap">
                {dailyClaimedToday ? 'Claimed' : 'Rewards'}
              </span>
            </button>
          </div>
        </div>

        {/* 2. Three Ornate Crest Badges: Ranking, Tasks, Friends */}
        <div className="relative z-10 grid grid-cols-3 gap-3 pt-2 pb-1">
          {/* Ranking Crest */}
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex flex-col items-center gap-2 cursor-pointer group"
          >
            <div className="relative">
              <div className="crest-badge w-[72px] h-[72px] sm:w-[78px] sm:h-[78px] p-[4px] bg-gradient-to-b from-fuchsia-400 via-purple-500 to-indigo-600 group-hover:scale-105 transition-transform">
                <div className="w-full h-full rounded-[inherit] bg-white flex items-center justify-center overflow-hidden p-0.5">
                  <Avatar
                    name={profile.displayName}
                    emoji={profile.avatarEmoji}
                    color={profile.avatarColor}
                    photoUrl={profile.avatarPhotoUrl}
                    frame="none"
                    size="lg"
                  />
                </div>
              </div>
              <span className="absolute -top-2.5 -left-1.5 -rotate-18 w-7 h-7 rounded-full bg-amber-400 text-white flex items-center justify-center shadow-sm ring-2 ring-white">
                <Crown className="w-4 h-4 fill-current" />
              </span>
            </div>
            <span className="font-display font-semibold text-sm text-slate-900">Ranking</span>
          </button>

          {/* Tasks Crest */}
          <button
            type="button"
            onClick={() => setTasksModalOpen(true)}
            className="flex flex-col items-center gap-2 cursor-pointer group"
          >
            <div className="relative">
              <div className="crest-badge w-[72px] h-[72px] sm:w-[78px] sm:h-[78px] p-[4px] bg-gradient-to-b from-sky-300 via-cyan-400 to-blue-500 group-hover:scale-105 transition-transform">
                <div className="w-full h-full rounded-[inherit] bg-sky-50 flex items-center justify-center">
                  <div className="w-11 h-12 rounded-xl bg-gradient-to-b from-amber-300 to-amber-400 p-1 shadow-sm flex items-center justify-center">
                    <div className="w-full h-full rounded-lg bg-white flex items-center justify-center text-rose-500">
                      <CheckSquare className="w-6 h-6 stroke-[2.5]" />
                    </div>
                  </div>
                </div>
              </div>
              {claimableTasks > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-white tabular-nums">
                  {claimableTasks}
                </span>
              )}
            </div>
            <span className="font-display font-semibold text-sm text-slate-900">Tasks</span>
          </button>

          {/* Friends Crest */}
          <button
            type="button"
            onClick={onOpenFriends}
            className="flex flex-col items-center gap-2 cursor-pointer group"
          >
            <div className="crest-badge w-[72px] h-[72px] sm:w-[78px] sm:h-[78px] p-[4px] bg-gradient-to-b from-emerald-300 via-teal-400 to-cyan-500 group-hover:scale-105 transition-transform">
              <div className="w-full h-full rounded-[inherit] bg-teal-50 flex items-center justify-center overflow-hidden p-0.5">
                {topFriend ? (
                  <Avatar
                    name={topFriend.displayName}
                    emoji={topFriend.avatarEmoji}
                    color={topFriend.avatarColor}
                    photoUrl={topFriend.avatarPhotoUrl}
                    frame="none"
                    size="lg"
                  />
                ) : (
                  <Users className="w-8 h-8 text-teal-600" />
                )}
              </div>
            </div>
            <span className="font-display font-semibold text-sm text-slate-900">Friends</span>
          </button>
        </div>

        {/* 3. Games Title + Game Room Button */}
        <div className="relative z-10 flex items-center justify-between gap-3 pt-1">
          <h1 className="font-display font-extrabold text-3xl tracking-tight text-slate-900">
            Games
          </h1>

          <button
            type="button"
            onClick={onOpenGameRoom}
            className="relative h-10 px-4 rounded-full bg-white hover:bg-slate-50 border border-slate-200/90 shadow-sm inline-flex items-center gap-2 text-sm font-display font-bold text-slate-900 cursor-pointer transition-colors whitespace-nowrap"
          >
            <DoorOpen className="w-4 h-4 text-slate-800" />
            Game Room
            {rooms.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
            )}
          </button>
        </div>

        {/* 4. Recently Played Horizontal Chips */}
        <div className="relative z-10 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
            Recently played :
          </span>
          {recentGames.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => onLaunchGame(g.id)}
              className="h-9 pl-1.5 pr-3 rounded-xl bg-slate-100/90 hover:bg-slate-200/80 inline-flex items-center gap-2 text-xs font-semibold text-slate-800 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
            >
              <GameIcon game={g} size="xs" />
              {g.title}
            </button>
          ))}
        </div>

        {/* 5. Signature Ornate Game Banners (2 Full-Width + 6 in 2-Column Grid) */}
        <div className="relative z-10 space-y-3.5 pt-1">
          <TicketBanner game={mimic} wide onClick={() => onLaunchGame(mimic.id)} />
          <TicketBanner game={spy} wide onClick={() => onLaunchGame(spy.id)} />

          <div className="grid grid-cols-2 gap-3.5 sm:gap-4 pt-0.5">
            {gridGames.map((g) => (
              <TicketBanner key={g.id} game={g} onClick={() => onLaunchGame(g.id)} />
            ))}
          </div>
        </div>

        {/* Subtle guest sign-in strip when not signed in */}
        {!isSignedIn && (
          <div className="relative z-10 mt-3 rounded-2xl bg-sky-50/80 border border-sky-100 p-3.5 flex items-center justify-between gap-3">
            <p className="text-xs text-slate-700 font-medium">
              Sign in with Google to save coins, rank, and friends.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold shrink-0 cursor-pointer whitespace-nowrap"
            >
              Sign in
            </button>
          </div>
        )}
      </div>

      {/* DESKTOP SIDEBAR: Live Rooms, Daily Tasks & Online Friends (clean balance on 1440px) */}
      <aside className="hidden lg:flex lg:col-span-4 flex-col gap-5 sticky top-18">
        {/* Monthly VIP Card Promo */}
        <button
          type="button"
          onClick={onOpenVip}
          className="w-full rounded-3xl bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 p-5 text-white text-left shadow-sm hover:brightness-105 transition-all cursor-pointer flex items-center justify-between gap-3"
        >
          <div className="space-y-1">
            <p className="text-xs font-semibold text-white/90">Monthly card</p>
            <h3 className="font-display font-extrabold text-xl">VIP Club Perks</h3>
            <p className="text-xs text-white/90">Bonus daily coins & glowing frames</p>
          </div>
          <span className="w-12 h-12 rounded-2xl bg-white/25 flex items-center justify-center shrink-0">
            <Crown className="w-7 h-7 fill-current" />
          </span>
        </button>

        {/* Live Voice Rooms Quick Join */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-slate-900">Active rooms</h3>
            <Radio className="w-4 h-4 text-sky-500" />
          </div>
          <div className="divide-y divide-slate-100">
            {rooms.slice(0, 4).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onJoinRoom(r.id)}
                className="w-full py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left hover:bg-slate-50 -mx-2 px-2 rounded-xl cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">{r.title}</p>
                  <p className="text-[11px] text-slate-500 capitalize">
                    {r.category} · {r.listenerCount} online
                  </p>
                </div>
                <span className="text-xs font-bold text-sky-600 shrink-0">Join</span>
              </button>
            ))}
          </div>
        </div>

        {/* Daily Tasks Summary */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-slate-900">Daily tasks</h3>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          {renderTasksList()}
        </div>

        {/* Online Friends */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-slate-900">Friends</h3>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">Rank #{userRank}</span>
          </div>
          {friends.length === 0 ? (
            <p className="text-xs text-slate-500">Add friends from Discover or voice rooms.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {friends.slice(0, 4).map((f) => (
                <button
                  key={f.uid}
                  type="button"
                  onClick={() => onSelectUser(f)}
                  className="w-full py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-50 -mx-2 px-2 rounded-xl cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      name={f.displayName}
                      emoji={f.avatarEmoji}
                      color={f.avatarColor}
                      photoUrl={f.avatarPhotoUrl}
                      size="xs"
                      online={f.online}
                    />
                    <span className="text-sm font-semibold text-slate-800 truncate">{f.displayName}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-sky-600">View</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Floating Monthly VIP Card shortcut (matches screenshot's compact corner card) */}
      <button
        type="button"
        onClick={onOpenVip}
        className="lg:hidden fixed right-3 bottom-16 z-30 flex flex-col items-center cursor-pointer active:scale-95 transition-transform"
        aria-label="Open Monthly VIP Card"
      >
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 shadow-lg ring-2 ring-white flex flex-col items-center justify-center text-white">
          <Crown className="w-4 h-4 fill-current" />
          <span className="font-display font-extrabold text-sm leading-none mt-0.5 tabular-nums">30</span>
          <span className="text-[8px] font-bold leading-none">Days</span>
        </div>
        <span className="mt-0.5 px-2 py-0.5 rounded-full bg-slate-900/85 text-white text-[9px] font-bold shadow-sm whitespace-nowrap">
          VIP Card
        </span>
      </button>

      {/* Tasks Modal Sheet (opened by tapping the Tasks crest) */}
      {tasksModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setTasksModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-4 animate-soft-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-900">Daily tasks</h3>
                <p className="text-xs text-slate-500">Complete tasks to collect coins & XP</p>
              </div>
              <button
                type="button"
                onClick={() => setTasksModalOpen(false)}
                aria-label="Close tasks"
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderTasksList()}
          </div>
        </div>
      )}
    </div>
  );
}
