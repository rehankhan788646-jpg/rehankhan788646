import { useState } from 'react';
import { ChevronLeft, Crown, Shield, Gift, X, Users, HelpCircle, ArrowLeftRight } from 'lucide-react';
import { DailyTaskDef, GuardEntry, PresenceUser, TaskProgress, UserProfile, VoiceRoom } from '../types';
import {
  CHARM_LEVEL_TIERS,
  DAILY_TASKS,
  GUARD_SHIFT_COST,
  MAX_DAILY_FREE_GOLD,
  getCharmBadge,
} from '../lib/catalog';
import { Avatar } from './Avatar';

/* ============ CHARM LEVELS & ACTIVE LEVELS SCREEN ============ */
export function CharmLevelsModal({
  open,
  onClose,
  profile,
}: {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
}) {
  const [tab, setTab] = useState<'charm' | 'active'>('charm');
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden animate-soft-pop">
      <div className="bg-gradient-to-b from-[#9c6bff] via-[#b794ff] to-white pb-6 shrink-0">
        <header className="h-14 px-4 flex items-center justify-between text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="w-10 h-10 -ml-2 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setTab('charm')}
              className={`font-display font-bold text-base pb-1 border-b-2 transition-colors cursor-pointer ${
                tab === 'charm' ? 'text-white border-white' : 'text-white/70 border-transparent'
              }`}
            >
              Charm Levels
            </button>
            <button
              type="button"
              onClick={() => setTab('active')}
              className={`font-display font-bold text-base pb-1 border-b-2 transition-colors cursor-pointer ${
                tab === 'active' ? 'text-white border-white' : 'text-white/70 border-transparent'
              }`}
            >
              Active Levels
            </button>
          </div>
          <div className="w-8" />
        </header>
      </div>

      <main className="flex-1 overflow-y-auto px-5 pb-10 max-w-xl w-full mx-auto space-y-6">
        {tab === 'charm' ? (
          <>
            <div className="space-y-2">
              <h2 className="font-display font-extrabold text-xl text-slate-900">Charm Levels</h2>
              <p className="text-sm text-slate-500 leading-relaxed">
                Charm reflects your popularity in ITACHI WORLD. Receiving gifts and cheering in voice rooms upgrades your Charm emblem beside your name.
              </p>
              <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between">
                {['⭐', '💎', '👑', '🏅', '🌟', '🔥', '🛡️'].map((ic, i) => (
                  <span key={i} className="w-9 h-9 rounded-full bg-white shadow-xs flex items-center justify-center text-lg">
                    {ic}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-display font-bold text-lg text-slate-900">How to Increase Charm</h3>
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <Gift className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm text-slate-900">Send &amp; Receive Gifts</p>
                  <p className="text-xs text-slate-500">
                    Your current Charm:{' '}
                    <strong className="text-indigo-600 tabular-nums">
                      {(profile.rankingScore || 0).toLocaleString()}
                    </strong>{' '}
                    · Diamonds:{' '}
                    <strong className="text-cyan-600 tabular-nums">
                      {profile.diamonds.toLocaleString()}
                    </strong>
                  </p>
                  {(() => {
                    const c = getCharmBadge(profile.rankingScore || 0);
                    return (
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-slate-700">
                            {c.icon} {c.label}
                          </span>
                          <span className="text-indigo-600 tabular-nums">
                            {c.current.toLocaleString()} / {c.nextThreshold.toLocaleString()}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-cyan-500 transition-all"
                            style={{ width: `${Math.max(4, c.pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-display font-bold text-lg text-slate-900">Charm Icons</h3>
              <div className="rounded-2xl border border-slate-100 overflow-hidden">
                <div className="grid grid-cols-2 bg-slate-50 px-5 py-3 text-xs font-semibold text-slate-500">
                  <span>Charm</span>
                  <span className="text-right">Icon</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {CHARM_LEVEL_TIERS.map((tier) => (
                    <div key={tier.level} className="grid grid-cols-2 items-center px-5 py-3">
                      <span className="text-sm font-semibold text-slate-700 tabular-nums">{tier.threshold}</span>
                      <span className="flex items-center justify-end gap-1.5">
                        <span className="text-2xl leading-none">{tier.icon}</span>
                        <span className={`text-xs font-display font-extrabold tabular-nums ${tier.color}`}>
                          Lv.{tier.level}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <h2 className="font-display font-extrabold text-xl text-slate-900">Active Levels</h2>
            <p className="text-sm text-slate-500">
              Play party games, claim daily tasks, and stay active in voice rooms to earn XP and raise your level.
            </p>
            <div className="rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-500 p-5 text-white space-y-2">
              <p className="text-xs text-white/85">Current Active Level</p>
              <p className="font-display font-extrabold text-3xl tabular-nums">Lv.{profile.level}</p>
              <p className="text-xs text-white/90 tabular-nums">{profile.xp.toLocaleString()} total XP · {profile.wins} wins</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

/* ============ ROYAL PURPLE RANKING PODIUM SCREEN ============ */
export function GuardRankingModal({
  open,
  onClose,
  profile,
  players,
  guards = [],
  onShiftGuard,
  onGoReceiveGift,
}: {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  players: PresenceUser[];
  guards?: GuardEntry[];
  onShiftGuard?: (target: PresenceUser, existingGuardId?: string) => Promise<boolean>;
  onGoReceiveGift?: () => void;
}) {
  const [boardTab, setBoardTab] = useState<'Popularity' | 'VIP' | 'Couple' | 'Room' | 'BFF' | 'Guard List'>('Popularity');
  const [rangeTab, setRangeTab] = useState<'Today' | 'Yesterday' | 'Celebrity' | 'Annual'>('Yesterday');
  const [showHelp, setShowHelp] = useState(false);
  const [pickingGuardId, setPickingGuardId] = useState<string | 'new' | null>(null);

  if (!open) return null;

  // Include current profile if not already in players so real rankings always reflect the user
  const mergedMap = new Map<string, PresenceUser>();
  for (const p of players) {
    mergedMap.set(p.uid, p);
  }
  if (!mergedMap.has(profile.uid)) {
    mergedMap.set(profile.uid, {
      uid: profile.uid,
      displayName: profile.displayName,
      handle: profile.handle || '',
      bio: profile.bio || '',
      avatarEmoji: profile.avatarEmoji,
      avatarColor: profile.avatarColor,
      avatarPhotoUrl: profile.avatarPhotoUrl,
      avatarFrame: profile.avatarFrame,
      vipTier: profile.vipTier,
      level: profile.level,
      wins: profile.wins,
      rankingScore: profile.rankingScore || 0,
      country: profile.country,
      online: true,
    });
  }

  const ranked = [...mergedMap.values()].sort((a, b) => {
    if (boardTab === 'VIP') {
      const vipWeight = (v?: string) => (v === 'diamond' ? 3 : v === 'gold' ? 2 : v === 'silver' ? 1 : 0);
      const diff = vipWeight(b.vipTier) - vipWeight(a.vipTier);
      if (diff !== 0) return diff;
    }
    return (b.rankingScore || 0) - (a.rankingScore || 0);
  });

  const first = ranked[0];
  const second = ranked[1];
  const third = ranked[2];
  const rest = ranked.slice(3, 25);
  const myIndex = ranked.findIndex((u) => u.uid === profile.uid);
  const myRank = myIndex >= 0 ? myIndex + 1 : null;
  const myCharm = getCharmBadge(profile.rankingScore || 0);

  const PodiumShield = ({
    user,
    rank,
    variant,
  }: {
    user?: PresenceUser;
    rank: 1 | 2 | 3;
    variant: 'gold' | 'silver' | 'bronze';
  }) => {
    if (!user) {
      return <div className="flex-1 h-40 rounded-t-3xl bg-white/5 border border-white/10" />;
    }
    const charm = getCharmBadge(user.rankingScore || 0);
    const styles =
      variant === 'gold'
        ? {
            wrap: 'z-10 -mt-5',
            ring: 'from-amber-300 via-yellow-200 to-rose-400',
            shield: 'from-[#17987e] via-[#128474] to-[#0f645d] border-amber-300/80',
            crown: 'bg-gradient-to-b from-amber-200 to-amber-500 text-amber-950',
            name: 'text-amber-100',
          }
        : variant === 'silver'
          ? {
              wrap: 'mt-3',
              ring: 'from-sky-300 via-slate-200 to-indigo-400',
              shield: 'from-[#2878c8] via-[#225ea3] to-[#1a3e7a] border-sky-200/70',
              crown: 'bg-gradient-to-b from-slate-100 to-slate-400 text-slate-900',
              name: 'text-amber-200',
            }
          : {
              wrap: 'mt-4',
              ring: 'from-orange-300 via-amber-200 to-rose-300',
              shield: 'from-[#c79579] via-[#a9765f] to-[#7c5043] border-orange-200/70',
              crown: 'bg-gradient-to-b from-orange-200 to-amber-700 text-white',
              name: 'text-orange-100',
            };

    return (
      <div className={`flex-1 flex flex-col items-center min-w-0 ${styles.wrap}`}>
        {/* Crown + DP */}
        <div className="relative z-10 -mb-5 flex flex-col items-center">
          <span
            className={`px-2.5 py-0.5 rounded-t-xl text-[11px] font-display font-black shadow-md mb-[-6px] z-10 ${styles.crown}`}
          >
            👑 {rank}
          </span>
          <div className={`p-1 rounded-full bg-gradient-to-tr ${styles.ring} shadow-xl`}>
            <Avatar
              name={user.displayName}
              emoji={user.avatarEmoji}
              color={user.avatarColor}
              photoUrl={user.avatarPhotoUrl}
              frame={user.avatarFrame}
              size={rank === 1 ? 'lg' : 'md'}
            />
          </div>
        </div>
        {/* Shield Body */}
        <div
          className={`w-full rounded-t-2xl rounded-b-[28px] border-2 bg-gradient-to-b ${styles.shield} pt-7 pb-3.5 px-1.5 text-center shadow-2xl flex flex-col items-center gap-1`}
        >
          <p className={`text-[11px] font-display font-bold truncate max-w-full ${styles.name}`}>
            {user.displayName}
          </p>
          <span className="px-1.5 py-0.5 rounded-full bg-black/25 text-[10px] font-bold text-amber-200 inline-flex items-center gap-0.5">
            {charm.icon} {charm.shortCount || 0}
          </span>
          <p className="font-display font-extrabold text-sm text-white tabular-nums leading-tight">
            {(user.rankingScore || 0).toLocaleString()}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#6e2de0] via-[#341463] to-[#1a0b33] text-white flex flex-col overflow-hidden animate-soft-pop">
      {/* Top Bar */}
      <header className="h-14 px-4 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="w-9 h-9 -ml-1 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6 text-white" />
        </button>
        <h2 className="font-display font-bold text-lg tracking-wide text-white">Ranking</h2>
        <button
          type="button"
          onClick={() => setShowHelp((v) => !v)}
          aria-label="Charm rules"
          className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
        >
          <HelpCircle className="w-5 h-5 text-white/90" />
        </button>
      </header>

      {/* Primary Category Tabs */}
      <div className="px-4 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar shrink-0">
        {(['Popularity', 'VIP', 'Couple', 'Room', 'BFF', 'Guard List'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setBoardTab(t)}
            className={`px-2 py-1.5 text-sm font-display whitespace-nowrap transition-colors cursor-pointer ${
              boardTab === t ? 'text-white font-extrabold text-base' : 'text-white/65 font-medium hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Timeframe Sub-Tabs */}
      <div className="px-4 pt-2 pb-4 shrink-0">
        <div className="rounded-full bg-white/10 border border-white/15 p-1 flex items-center justify-between gap-1 text-xs">
          {(['Today', 'Yesterday', 'Celebrity', 'Annual'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRangeTab(r)}
              className={`flex-1 py-1.5 rounded-full font-semibold transition-all cursor-pointer ${
                rangeTab === r ? 'bg-white text-[#3b1566] shadow-sm' : 'text-white/80 hover:text-white'
              }`}
            >
              {r}
            </button>
          ))}
          <span className="px-2.5 text-white/75 font-semibold border-l border-white/15 shrink-0">
            Global
          </span>
        </div>
      </div>

      {showHelp && (
        <div className="mx-4 mb-3 rounded-2xl bg-black/35 border border-amber-300/35 px-3.5 py-2.5 text-xs text-amber-100 leading-relaxed shrink-0">
          <strong className="text-amber-300">Charm Progression:</strong> Send &amp; receive gifts to earn return Gold + Charm.
          1,000 ⭐ 1 Star · 4,000 ⭐ 2 Stars · 12,000 ⭐ 3 Stars · 30,000 💎 1 Diamond · 70,000 💎 2 Diamonds · 160k 💎 3 Diamonds · 300k+ 👑 Crown!
        </div>
      )}

      {/* Main Scroll Area */}
      <main className="flex-1 overflow-y-auto px-3 pb-24 max-w-xl w-full mx-auto space-y-5">
        {boardTab === 'Guard List' ? (
          <div className="space-y-4 pt-2">
            <div className="rounded-3xl bg-white/10 border border-amber-300/35 p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display font-extrabold text-base text-amber-200 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 fill-amber-300 text-amber-300" />
                  Guard List &amp; Shifting
                </p>
                <p className="text-xs text-white/80 mt-0.5">
                  Activate or shift a Guard slot anytime for{' '}
                  <strong className="text-amber-300">{GUARD_SHIFT_COST.toLocaleString()} Gold</strong> (30 Days).
                </p>
                <p className="text-[11px] text-white/65 mt-0.5 tabular-nums">
                  Your Balance: {profile.coins.toLocaleString()} Gold
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickingGuardId('new')}
                className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 font-display font-extrabold text-xs shrink-0 cursor-pointer hover:brightness-105"
              >
                + Add Guard
              </button>
            </div>

            {guards.length === 0 ? (
              <div className="rounded-3xl bg-[#270f47]/85 border border-white/10 p-8 text-center space-y-2">
                <p className="text-3xl">🛡️</p>
                <p className="font-display font-bold text-sm text-white">No Active Guards Yet</p>
                <p className="text-xs text-white/65">
                  Tap &ldquo;+ Add Guard&rdquo; to protect a player for {GUARD_SHIFT_COST.toLocaleString()} Gold.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {guards.map((g) => {
                  const daysLeft = Math.max(
                    0,
                    Math.ceil((new Date(g.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                  );
                  return (
                    <div
                      key={g.id}
                      className="rounded-3xl bg-[#270f47]/90 border border-amber-300/25 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          name={g.targetName}
                          emoji={g.targetEmoji}
                          color={g.targetColor}
                          photoUrl={g.targetPhotoUrl}
                          size="md"
                        />
                        <div className="min-w-0">
                          <p className="font-display font-bold text-sm text-white truncate">
                            {g.targetName}
                          </p>
                          <p className="text-[11px] text-amber-200 tabular-nums">
                            {daysLeft}d left · Shifted {g.shiftCount || 0}×
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPickingGuardId(g.id)}
                        className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-amber-200 text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        Shift (3k)
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Top 3 Crown Podium */}
            <div className="flex items-end justify-center gap-2 pt-7 px-1">
              <PodiumShield user={second} rank={2} variant="silver" />
              <PodiumShield user={first} rank={1} variant="gold" />
              <PodiumShield user={third} rank={3} variant="bronze" />
            </div>

            {/* #4+ List */}
            <div className="rounded-3xl bg-[#270f47]/85 border border-white/10 overflow-hidden shadow-inner">
              {rest.length > 0 ? (
                <div className="divide-y divide-white/8">
                  {rest.map((u, idx) => {
                    const charm = getCharmBadge(u.rankingScore || 0);
                    return (
                      <div key={u.uid} className="px-4 py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-6 text-center font-display font-bold text-sm text-white/85 tabular-nums shrink-0">
                            {idx + 4}
                          </span>
                          <Avatar
                            name={u.displayName}
                            emoji={u.avatarEmoji}
                            color={u.avatarColor}
                            photoUrl={u.avatarPhotoUrl}
                            frame={u.avatarFrame}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-display font-bold text-sm text-white truncate">
                                {u.displayName}
                              </span>
                              <span className="text-xs leading-none shrink-0" title={charm.label}>
                                {charm.icon}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-display font-bold text-sm text-white tabular-nums leading-tight">
                            {(u.rankingScore || 0).toLocaleString()}
                          </p>
                          <p className="text-[10px] text-white/60">Charm</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="px-4 py-6 text-center text-xs text-white/60">
                  Send gifts in Voice Rooms to climb the {boardTab} ranking!
                </p>
              )}
            </div>
          </>
        )}
      </main>

      {pickingGuardId && (
        <div
          className="fixed inset-0 z-[70] bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setPickingGuardId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm bg-white text-slate-900 rounded-t-[28px] sm:rounded-[28px] p-5 space-y-3 max-h-[75vh] flex flex-col animate-soft-pop"
          >
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-display font-extrabold text-base">
                  {pickingGuardId === 'new' ? 'Activate Guard' : 'Shift Guard Slot'}
                </h4>
                <p className="text-[11px] text-slate-500">
                  Cost: <strong>{GUARD_SHIFT_COST.toLocaleString()} Gold</strong> · 30 Days
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickingGuardId(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {ranked
                .filter((p) => p.uid !== profile.uid && p.uid !== 'official-saanu')
                .map((peer) => (
                  <button
                    key={peer.uid}
                    type="button"
                    onClick={async () => {
                      const ok = await onShiftGuard?.(
                        peer,
                        pickingGuardId === 'new' ? undefined : pickingGuardId
                      );
                      if (ok) setPickingGuardId(null);
                    }}
                    className="w-full py-2.5 px-1 flex items-center justify-between gap-2 hover:bg-slate-50 rounded-xl cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar
                        name={peer.displayName}
                        emoji={peer.avatarEmoji}
                        color={peer.avatarColor}
                        photoUrl={peer.avatarPhotoUrl}
                        size="sm"
                      />
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {peer.displayName}
                      </span>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold shrink-0">
                      3,000 🪙
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Sticky Bottom Self Bar */}
      <footer className="fixed bottom-0 inset-x-0 z-10 bg-[#2f234c]/95 backdrop-blur-md border-t border-white/10 px-4 py-3 pb-safe">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-5 text-center text-sm font-display font-bold text-white/75 tabular-nums shrink-0">
              {myRank && myRank <= 99 ? myRank : '-'}
            </span>
            <Avatar
              name={profile.displayName}
              emoji={profile.avatarEmoji}
              color={profile.avatarColor}
              photoUrl={profile.avatarPhotoUrl}
              frame={profile.avatarFrame}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="font-display font-bold text-sm text-white truncate">
                  {profile.displayName}
                </p>
                <span className="text-xs shrink-0" title={myCharm.label}>
                  {myCharm.icon}
                </span>
              </div>
              <p className="text-[11px] text-white/75 tabular-nums">
                Charm <strong className="text-white">{(profile.rankingScore || 0).toLocaleString()}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoReceiveGift || onClose}
            className="px-4 py-2.5 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#6d28d9] hover:brightness-110 text-white font-display font-bold text-xs shadow-lg shrink-0 cursor-pointer"
          >
            Go Receive Gift
          </button>
        </div>
      </footer>
    </div>
  );
}

/* ============ ADVANCED ROOM SCREEN ============ */
export function AdvancedRoomModal({
  open,
  onClose,
  profile,
  rooms,
  onJoinRoom,
}: {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  rooms: VoiceRoom[];
  onJoinRoom: (roomId: string) => void;
}) {
  if (!open) return null;
  const myRooms = rooms.filter((r) => r.ownerId === profile.uid);
  const joinedRooms = rooms.filter((r) => r.ownerId !== profile.uid);

  const RoomRow = ({ room }: { room: VoiceRoom }) => (
    <button
      type="button"
      onClick={() => {
        onClose();
        onJoinRoom(room.id);
      }}
      className="w-full py-3 flex items-center justify-between gap-3 hover:bg-slate-50 -mx-2 px-2 rounded-2xl cursor-pointer text-left"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${room.themeColor} text-white flex items-center justify-center shrink-0 shadow-xs`}
        >
          <span className="text-2xl">🎙️</span>
        </div>
        <div className="min-w-0 space-y-1">
          <p className="font-display font-bold text-base text-slate-900 truncate">{room.title}</p>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-semibold capitalize">
              {room.category}
            </span>
            <span className="text-xs text-slate-400 inline-flex items-center gap-1 tabular-nums">
              <Users className="w-3.5 h-3.5" /> {room.listenerCount > 0 ? room.listenerCount : 'Open'}
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <span className="w-7 h-7 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center">
          <Shield className="w-4 h-4 fill-current" />
        </span>
      </div>
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden animate-soft-pop">
      <header className="h-14 px-4 border-b border-slate-100 flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="w-10 h-10 -ml-2 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6 text-slate-700" />
        </button>
        <h2 className="font-display font-bold text-lg text-slate-900">Advanced Room</h2>
      </header>

      <main className="flex-1 overflow-y-auto px-5 py-5 max-w-xl w-full mx-auto space-y-6">
        <section className="space-y-2">
          <h3 className="font-display font-bold text-base text-slate-900">My Room</h3>
          {myRooms.length > 0 ? (
            myRooms.map((r) => <RoomRow key={r.id} room={r} />)
          ) : (
            <p className="text-xs text-slate-400 py-2">Create a room from the Voice Room tab to see it here.</p>
          )}
        </section>

        <section className="space-y-2">
          <h3 className="font-display font-bold text-base text-slate-900">The Voice Room I Joined</h3>
          <div className="divide-y divide-slate-100">
            {joinedRooms.map((r) => (
              <RoomRow key={r.id} room={r} />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

/* ============ VOICE ROOM TREASURE BOX DAILY TASK SHEET ============ */
export function TreasureTaskSheet({
  open,
  onClose,
  tasks,
  vipActive,
  freeBoxClaimedToday = false,
  freeGoldEarnedToday = 0,
  onClaimFreeBox,
  onClaimTask,
}: {
  open: boolean;
  onClose: () => void;
  tasks: Record<string, TaskProgress>;
  vipActive: boolean;
  freeBoxClaimedToday?: boolean;
  freeGoldEarnedToday?: number;
  onClaimFreeBox?: () => void;
  onClaimTask: (task: DailyTaskDef) => void;
}) {
  if (!open) return null;
  const pctCap = Math.min(100, Math.round((freeGoldEarnedToday / MAX_DAILY_FREE_GOLD) * 100));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-[#2a2d36] text-white rounded-t-3xl sm:rounded-3xl p-5 space-y-4 animate-soft-pop"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display font-extrabold text-xl mx-auto pl-6">Daily Task Gold &amp; Free Gifts</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-amber-500/15 border border-amber-400/35 px-3.5 py-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-amber-200">Free Gold Today (Tasks Only)</span>
            <span className="text-amber-300 tabular-nums">
              {freeGoldEarnedToday} / {MAX_DAILY_FREE_GOLD}
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-400 transition-all"
              style={{ width: `${pctCap}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2.5">
          {DAILY_TASKS.map((t) => {
            const p = tasks[t.id];
            const claimed = Boolean(p?.claimed);
            const ready = Boolean(p && p.progress >= t.target && !claimed);
            return (
              <button
                key={t.id}
                type="button"
                disabled={!ready}
                onClick={() => onClaimTask(t)}
                className={`rounded-2xl p-2.5 flex flex-col items-center gap-1 border transition-colors ${
                  claimed
                    ? 'bg-white/5 border-white/10 opacity-60'
                    : ready
                    ? 'bg-cyan-500/20 border-cyan-400 cursor-pointer'
                    : 'bg-white/5 border-white/10'
                }`}
              >
                <span className="text-3xl leading-none">{claimed ? '📭' : '🧰'}</span>
                <span className="text-[10px] font-semibold text-amber-200 whitespace-nowrap tabular-nums">
                  {claimed ? 'Claimed' : ready ? 'Open!' : `+${t.rewardCoins}`}
                </span>
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl bg-amber-400/15 border border-amber-300/30 p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">👑</span>
            <div>
              <p className="text-xs font-bold text-amber-200">VIP Only Bonus Box</p>
              <p className="text-[11px] text-amber-100/75">
                {vipActive ? 'VIP perks unlocked for your account' : 'Activate VIP to unlock golden chests'}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          {DAILY_TASKS.map((t) => {
            const p = tasks[t.id];
            const done = Boolean(p && p.progress >= t.target);
            return (
              <div key={t.id} className="flex items-center justify-between gap-3 py-1.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{t.title}</p>
                  <p className="text-[10px] text-emerald-300/90 truncate">
                    +{t.rewardCoins} Gold
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!done || Boolean(p?.claimed)}
                  onClick={() => onClaimTask(t)}
                  className={`px-4 py-1 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 ${
                    p?.claimed
                      ? 'border-white/20 text-slate-400'
                      : done
                      ? 'border-cyan-400 bg-cyan-500 text-white cursor-pointer'
                      : 'border-white/25 text-slate-300'
                  }`}
                >
                  {p?.claimed ? 'Done' : done ? 'Claim' : `${p?.progress || 0}/${t.target}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
