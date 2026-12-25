import { DailyTaskDef, GameDef, GiftItem, VipTier, AvatarFrame } from '../types';

export const HERO_BANNER_URL = '/src/assets/images/hero_banner_itachi_1797786948481.jpg';

export const GAMES_CATALOG: GameDef[] = [
  {
    id: 'mimic-party',
    title: 'Mimic Party',
    subtitle: 'Act, sound & guess',
    players: '2–8 players',
    category: 'voice',
    rewardCoins: 180,
    accentBg: 'bg-rose-500',
    accentText: 'text-rose-600',
    imageUrl: '/src/assets/images/icon_mimic_party_1797786950930.jpg',
  },
  {
    id: 'whos-the-spy',
    title: "Who's the Spy",
    subtitle: 'Spot the hidden word',
    players: '4–8 players',
    category: 'strategy',
    rewardCoins: 240,
    accentBg: 'bg-sky-500',
    accentText: 'text-sky-600',
    imageUrl: '/src/assets/images/icon_whos_the_spy_1797786951326.jpg',
  },
  {
    id: 'bingo',
    title: 'Bingo',
    subtitle: 'Fast 5×5 line rush',
    players: '2–12 players',
    category: 'casual',
    rewardCoins: 200,
    accentBg: 'bg-indigo-500',
    accentText: 'text-indigo-600',
    imageUrl: '/src/assets/images/icon_bingo_club_1797786950406.jpg',
  },
  {
    id: 'paint-to-hide',
    title: 'Paint to Hide',
    subtitle: 'Sketch & camouflage',
    players: '2–6 players',
    category: 'casual',
    rewardCoins: 220,
    accentBg: 'bg-emerald-500',
    accentText: 'text-emerald-600',
    imageUrl: '/src/assets/images/icon_paint_to_hide_1797786952961.jpg',
  },
  {
    id: 'word-battle',
    title: 'Word Battle',
    subtitle: 'Chain & blitz letters',
    players: '2–4 players',
    category: 'strategy',
    rewardCoins: 260,
    accentBg: 'bg-amber-500',
    accentText: 'text-amber-600',
    imageUrl: '/src/assets/images/icon_word_battle_1797786951586.jpg',
  },
  {
    id: 'hide-and-seek',
    title: 'Hide and Seek',
    subtitle: 'Pick & spot the room',
    players: '3–8 players',
    category: 'casual',
    rewardCoins: 190,
    accentBg: 'bg-teal-500',
    accentText: 'text-teal-600',
  },
  {
    id: 'truth-or-dare',
    title: 'Truth or Dare',
    subtitle: 'Spin the party wheel',
    players: '2–10 players',
    category: 'voice',
    rewardCoins: 140,
    accentBg: 'bg-fuchsia-500',
    accentText: 'text-fuchsia-600',
  },
  {
    id: 'quiz-game',
    title: 'Quiz Game',
    subtitle: 'Beat the streak clock',
    players: '1–10 players',
    category: 'strategy',
    rewardCoins: 210,
    accentBg: 'bg-blue-600',
    accentText: 'text-blue-600',
  },
];

export const MAX_DAILY_FREE_GOLD = 100;

export const DAILY_TASKS: DailyTaskDef[] = [
  {
    id: 'play-game',
    title: 'Play a party game',
    description: 'Finish any round in the games hub.',
    target: 1,
    rewardCoins: 30,
    rewardXp: 80,
  },
  {
    id: 'send-chat',
    title: 'Send 2 chat messages',
    description: 'Say hello in a voice room or private chat.',
    target: 2,
    rewardCoins: 25,
    rewardXp: 60,
  },
  {
    id: 'send-gift',
    title: 'Send a party gift',
    description: 'Cheer up a room seat or friend.',
    target: 1,
    rewardCoins: 25,
    rewardXp: 70,
  },
  {
    id: 'join-voice',
    title: 'Join a voice room',
    description: 'Drop into any active room stage.',
    target: 1,
    rewardCoins: 20,
    rewardXp: 50,
  },
];

export interface FreeGiftDrop {
  giftId: string;
  qty: number;
  label: string;
  emoji: string;
}

export const DEFAULT_STARTER_FREE_GIFTS: Record<string, number> = {};

export const TASK_FREE_GIFT_DROPS: Record<string, FreeGiftDrop> = {};

export const DAILY_FREE_BOX_REWARD = {
  coins: 0,
  gifts: [] as FreeGiftDrop[],
};

export type GiftTag = 'Leaf' | 'Lottery' | 'Event' | 'Gallery' | 'Family' | 'Endorse' | 'HOT' | 'NEW' | 'All';

export interface ExtendedGiftItem extends GiftItem {
  tab: 'leaf' | 'gift' | 'special' | 'member' | 'vip';
  charmValue: number;
  tag?: GiftTag;
}

export const GIFT_CATALOG: ExtendedGiftItem[] = [
  // Leaf Village / Shinobi Pack (every gift returns Gold + Charm!)
  { id: 'shuriken', name: 'Shuriken', emoji: '✴️', cost: 1, diamondsAwarded: 1, charmValue: 1, tab: 'leaf', tag: 'Leaf', accent: 'bg-slate-50 text-slate-700' },
  { id: 'kunai', name: 'Shadow Kunai', emoji: '🗡️', cost: 3, diamondsAwarded: 2, charmValue: 2, tab: 'leaf', tag: 'Leaf', accent: 'bg-indigo-50 text-indigo-700' },
  { id: 'onigiri', name: 'Rice Ball', emoji: '🍙', cost: 5, diamondsAwarded: 3, charmValue: 3, tab: 'leaf', tag: 'Leaf', accent: 'bg-emerald-50 text-emerald-700' },
  { id: 'ramen', name: 'Ichiraku Ramen', emoji: '🍜', cost: 10, diamondsAwarded: 5, charmValue: 6, tab: 'leaf', tag: 'HOT', accent: 'bg-amber-50 text-amber-700' },
  { id: 'dango', name: 'Sweet Dango', emoji: '🍡', cost: 15, diamondsAwarded: 8, charmValue: 8, tab: 'leaf', tag: 'Leaf', accent: 'bg-pink-50 text-pink-600' },
  { id: 'headband', name: 'Leaf Headband', emoji: '🍃', cost: 20, diamondsAwarded: 10, charmValue: 12, tab: 'leaf', tag: 'Leaf', accent: 'bg-emerald-50 text-emerald-700' },
  { id: 'jonin-vest', name: 'Jonin Vest', emoji: '🦺', cost: 30, diamondsAwarded: 15, charmValue: 18, tab: 'leaf', tag: 'Leaf', accent: 'bg-green-50 text-green-700' },
  { id: 'copy-book', name: 'Ninja Novel', emoji: '📘', cost: 50, diamondsAwarded: 25, charmValue: 28, tab: 'leaf', tag: 'NEW', accent: 'bg-sky-50 text-sky-700' },
  { id: 'scroll', name: 'Secret Scroll', emoji: '📜', cost: 99, diamondsAwarded: 50, charmValue: 48, tab: 'leaf', tag: 'Leaf', accent: 'bg-amber-50 text-amber-700' },
  { id: 'smoke-bomb', name: 'Smoke Bomb', emoji: '💨', cost: 150, diamondsAwarded: 75, charmValue: 70, tab: 'leaf', tag: 'Event', accent: 'bg-cyan-50 text-cyan-700' },
  { id: 'nine-tail', name: 'Nine-Tail Spirit', emoji: '🦊', cost: 999, diamondsAwarded: 500, charmValue: 450, tab: 'leaf', tag: 'HOT', accent: 'bg-orange-50 text-orange-600' },
  { id: 'chidori', name: 'Lightning Blade', emoji: '⚡', cost: 1200, diamondsAwarded: 600, charmValue: 550, tab: 'leaf', tag: 'Event', accent: 'bg-sky-50 text-sky-600' },
  { id: 'sharingan', name: 'Crimson Eye', emoji: '👁️', cost: 1888, diamondsAwarded: 950, charmValue: 860, tab: 'leaf', tag: 'Gallery', accent: 'bg-rose-50 text-rose-600' },
  { id: 'rasengan', name: 'Wind Sphere', emoji: '🌀', cost: 2500, diamondsAwarded: 1250, charmValue: 1100, tab: 'leaf', tag: 'Lottery', accent: 'bg-cyan-50 text-cyan-700' },
  { id: 'hokage-cloak', name: 'Hokage Cloak', emoji: '🔥', cost: 5200, diamondsAwarded: 2600, charmValue: 2300, tab: 'leaf', tag: 'Endorse', accent: 'bg-orange-50 text-orange-700' },
  { id: 'susanoo', name: 'Spirit Armor', emoji: '⚔️', cost: 9999, diamondsAwarded: 5000, charmValue: 4500, tab: 'leaf', tag: 'HOT', accent: 'bg-purple-50 text-purple-700' },

  // Core Gift Tab — Big Gifts (100, 150, 300, 500, 5000+) shown prominently first!
  { id: 'lucky-star', name: 'Lucky Star', emoji: '🌟', cost: 100, diamondsAwarded: 50, charmValue: 40, tab: 'gift', tag: 'HOT', accent: 'bg-amber-50 text-amber-600' },
  { id: 'lantern', name: 'Shinobi Lantern', emoji: '🏮', cost: 100, diamondsAwarded: 50, charmValue: 40, tab: 'gift', tag: 'NEW', accent: 'bg-rose-50 text-rose-600' },
  { id: 'royal-rose', name: 'Royal Bouquet', emoji: '💐', cost: 150, diamondsAwarded: 75, charmValue: 65, tab: 'gift', tag: 'HOT', accent: 'bg-pink-50 text-pink-600' },
  { id: 'feather', name: 'Calligraphy Feather', emoji: '🪶', cost: 150, diamondsAwarded: 75, charmValue: 65, tab: 'gift', tag: 'NEW', accent: 'bg-rose-50 text-rose-600' },
  { id: 'sphinx', name: 'Sphinx', emoji: '🦁', cost: 300, diamondsAwarded: 150, charmValue: 120, tab: 'gift', tag: 'Lottery', accent: 'bg-purple-50 text-purple-600' },
  { id: 'lamp', name: 'Magic Lamp', emoji: '🪔', cost: 300, diamondsAwarded: 150, charmValue: 120, tab: 'gift', tag: 'Event', accent: 'bg-indigo-50 text-indigo-600' },
  { id: 'sail', name: 'Sail of Memories', emoji: '⛵', cost: 300, diamondsAwarded: 150, charmValue: 120, tab: 'gift', tag: 'Lottery', accent: 'bg-sky-50 text-sky-600' },
  { id: 'golden-tiger', name: 'Golden Tiger', emoji: '🐅', cost: 300, diamondsAwarded: 150, charmValue: 120, tab: 'gift', tag: 'HOT', accent: 'bg-amber-50 text-amber-600' },
  { id: 'diamond-heart', name: 'Diamond Heart', emoji: '💖', cost: 500, diamondsAwarded: 260, charmValue: 200, tab: 'gift', tag: 'HOT', accent: 'bg-rose-50 text-rose-600' },
  { id: 'dragon-throne', name: 'Dragon Throne', emoji: '🐉', cost: 5000, diamondsAwarded: 2500, charmValue: 2200, tab: 'gift', tag: 'Endorse', accent: 'bg-amber-50 text-amber-600' },
  { id: 'royal-phoenix', name: 'Royal Phoenix', emoji: '🦚', cost: 5000, diamondsAwarded: 2500, charmValue: 2200, tab: 'gift', tag: 'HOT', accent: 'bg-cyan-50 text-cyan-600' },
  { id: 'imperial-castle', name: 'Imperial Castle', emoji: '🏰', cost: 5000, diamondsAwarded: 2500, charmValue: 2200, tab: 'gift', tag: 'Gallery', accent: 'bg-violet-50 text-violet-600' },
  { id: 'diamond-yacht', name: 'Diamond Yacht', emoji: '🛥️', cost: 5000, diamondsAwarded: 2500, charmValue: 2200, tab: 'gift', tag: 'NEW', accent: 'bg-sky-50 text-sky-600' },
  { id: 'golden-sovereign', name: 'Golden Sovereign', emoji: '👑', cost: 9000, diamondsAwarded: 4500, charmValue: 4000, tab: 'gift', tag: 'HOT', accent: 'bg-amber-50 text-amber-600' },
  { id: 'cheer', name: 'Cheer', emoji: '🎉', cost: 110, diamondsAwarded: 55, charmValue: 45, tab: 'gift', tag: 'All', accent: 'bg-cyan-50 text-cyan-600' },
  { id: 'chocolate', name: 'Chocolate', emoji: '🍫', cost: 120, diamondsAwarded: 60, charmValue: 50, tab: 'gift', accent: 'bg-amber-50 text-amber-700' },
  { id: 'beer', name: 'Beer', emoji: '🍺', cost: 120, diamondsAwarded: 60, charmValue: 50, tab: 'gift', accent: 'bg-yellow-50 text-amber-600' },
  { id: 'sailing-ship', name: 'Sailing Ship', emoji: '🚢', cost: 200, diamondsAwarded: 100, charmValue: 80, tab: 'gift', tag: 'Event', accent: 'bg-sky-50 text-sky-600' },
  { id: 'flying-watch', name: 'Flying Watch', emoji: '⌚', cost: 200, diamondsAwarded: 100, charmValue: 80, tab: 'gift', tag: 'Gallery', accent: 'bg-indigo-50 text-indigo-600' },
  { id: 'mojito', name: 'Mojito', emoji: '🍹', cost: 220, diamondsAwarded: 110, charmValue: 90, tab: 'gift', tag: 'HOT', accent: 'bg-emerald-50 text-emerald-600' },
  { id: 'wish-jar', name: 'Star Wish Jar', emoji: '✨', cost: 700, diamondsAwarded: 350, charmValue: 260, tab: 'gift', tag: 'Gallery', accent: 'bg-violet-50 text-violet-600' },
  { id: 'roses', name: 'Roses', emoji: '🌹', cost: 5, diamondsAwarded: 3, charmValue: 5, tab: 'gift', accent: 'bg-rose-50 text-rose-600' },
  { id: 'pills', name: 'Pills', emoji: '💊', cost: 10, diamondsAwarded: 5, charmValue: 10, tab: 'gift', accent: 'bg-pink-50 text-pink-600' },
  { id: 'poop', name: 'Poop', emoji: '💩', cost: 10, diamondsAwarded: 5, charmValue: 10, tab: 'gift', accent: 'bg-amber-50 text-amber-700' },
  { id: 'love-u', name: 'Love U', emoji: '💌', cost: 30, diamondsAwarded: 15, charmValue: 20, tab: 'gift', accent: 'bg-rose-50 text-rose-500' },
  { id: 'ice-cream', name: 'Ice Cream', emoji: '🍦', cost: 50, diamondsAwarded: 25, charmValue: 30, tab: 'gift', accent: 'bg-sky-50 text-sky-600' },

  // Special Tab
  { id: 'eagle', name: 'Golden Eagle', emoji: '🦅', cost: 999, diamondsAwarded: 500, charmValue: 400, tab: 'special', tag: 'Lottery', accent: 'bg-amber-50 text-amber-600' },
  { id: 'heartbeat-lp', name: 'Heartbeat LP', emoji: '💿', cost: 999, diamondsAwarded: 500, charmValue: 400, tab: 'special', tag: 'NEW', accent: 'bg-pink-50 text-pink-600' },
  { id: 'kiss', name: 'Kiss You', emoji: '💋', cost: 1200, diamondsAwarded: 600, charmValue: 500, tab: 'special', tag: 'HOT', accent: 'bg-fuchsia-50 text-fuchsia-600' },
  { id: 'fireworks', name: 'Fireworks', emoji: '🎆', cost: 2000, diamondsAwarded: 1000, charmValue: 850, tab: 'special', tag: 'Event', accent: 'bg-violet-50 text-violet-600' },
  { id: 'grand-galaxy', name: 'Grand Galaxy', emoji: '🌌', cost: 5000, diamondsAwarded: 2500, charmValue: 2200, tab: 'special', tag: 'Endorse', accent: 'bg-indigo-50 text-indigo-600' },
  { id: 'balloons', name: 'Balloons', emoji: '🎈', cost: 5200, diamondsAwarded: 2600, charmValue: 2200, tab: 'special', tag: 'Gallery', accent: 'bg-rose-50 text-rose-500' },

  // Member Tab
  { id: 'crown', name: 'Party Crown', emoji: '👑', cost: 500, diamondsAwarded: 260, charmValue: 200, tab: 'member', tag: 'Family', accent: 'bg-yellow-50 text-amber-600' },
  { id: 'emerald-throne', name: 'Emerald Throne', emoji: '🛡️', cost: 5000, diamondsAwarded: 2500, charmValue: 2200, tab: 'member', tag: 'Family', accent: 'bg-emerald-50 text-emerald-600' },
  { id: 'sports-car', name: 'Sports Car', emoji: '🏎️', cost: 9999, diamondsAwarded: 5000, charmValue: 4500, tab: 'member', tag: 'HOT', accent: 'bg-orange-50 text-orange-600' },
  { id: 'rainbow-ferrari', name: 'Rainbow Ferrari', emoji: '🚗', cost: 9999, diamondsAwarded: 5000, charmValue: 4500, tab: 'member', tag: 'Endorse', accent: 'bg-amber-50 text-amber-600' },
  { id: 'kiss-dreams', name: 'Kiss of Dreams', emoji: '💞', cost: 9999, diamondsAwarded: 5000, charmValue: 4500, tab: 'member', tag: 'Gallery', accent: 'bg-fuchsia-50 text-fuchsia-600' },

  // VIP Tab
  { id: 'rocket', name: 'Sky Rocket', emoji: '🚀', cost: 600, diamondsAwarded: 320, charmValue: 240, tab: 'vip', tag: 'All', accent: 'bg-cyan-50 text-cyan-600' },
  { id: 'golden-jet', name: 'Golden Jet', emoji: '✈️', cost: 5000, diamondsAwarded: 2500, charmValue: 2200, tab: 'vip', tag: 'HOT', accent: 'bg-amber-50 text-amber-600' },
  { id: 'lion-soul', name: 'Lion Soul Surge', emoji: '🐯', cost: 18888, diamondsAwarded: 9500, charmValue: 8800, tab: 'vip', tag: 'Event', accent: 'bg-blue-50 text-blue-600' },
  { id: 'sakura-kiss', name: 'Sakura Kiss', emoji: '🌸', cost: 19999, diamondsAwarded: 10000, charmValue: 9200, tab: 'vip', tag: 'Gallery', accent: 'bg-pink-50 text-pink-600' },
  { id: 'champagne', name: 'Champagne', emoji: '🍾', cost: 29999, diamondsAwarded: 15000, charmValue: 14000, tab: 'vip', tag: 'Endorse', accent: 'bg-amber-50 text-amber-600' },
  { id: 'private-plane', name: 'Private Plane', emoji: '🛩️', cost: 52013, diamondsAwarded: 26000, charmValue: 25000, tab: 'vip', tag: 'HOT', accent: 'bg-indigo-50 text-indigo-600' },
];

export interface CharmTier {
  level: number;
  minPoints: number;
  threshold: string;
  icon: string;
  label: string;
  color: string;
  badgeKind: 'new' | 'star' | 'diamond' | 'crown';
  pillClass: string;
}

export const CHARM_LEVEL_TIERS: CharmTier[] = [
  { level: 1, minPoints: 1_000, threshold: '1,000', icon: '⭐', label: '1 Star', color: 'text-amber-500', badgeKind: 'star', pillClass: 'from-amber-300 to-amber-500 text-slate-900' },
  { level: 2, minPoints: 4_000, threshold: '4,000', icon: '⭐', label: '2 Stars', color: 'text-amber-500', badgeKind: 'star', pillClass: 'from-amber-300 to-orange-400 text-slate-900' },
  { level: 3, minPoints: 12_000, threshold: '12,000', icon: '⭐', label: '3 Stars', color: 'text-yellow-500', badgeKind: 'star', pillClass: 'from-yellow-300 to-amber-500 text-slate-900' },
  { level: 4, minPoints: 30_000, threshold: '30,000', icon: '💎', label: '1 Diamond', color: 'text-cyan-500', badgeKind: 'diamond', pillClass: 'from-cyan-400 to-sky-500 text-white' },
  { level: 5, minPoints: 70_000, threshold: '70,000', icon: '💎', label: '2 Diamonds', color: 'text-sky-500', badgeKind: 'diamond', pillClass: 'from-sky-400 to-indigo-500 text-white' },
  { level: 6, minPoints: 160_000, threshold: '160k', icon: '💎', label: '3 Diamonds', color: 'text-indigo-500', badgeKind: 'diamond', pillClass: 'from-indigo-400 to-purple-500 text-white' },
  { level: 7, minPoints: 300_000, threshold: '300k', icon: '👑', label: 'Crown 7', color: 'text-amber-500', badgeKind: 'crown', pillClass: 'from-amber-400 to-rose-500 text-white' },
  { level: 8, minPoints: 500_000, threshold: '500k', icon: '👑', label: 'Crown 8', color: 'text-amber-500', badgeKind: 'crown', pillClass: 'from-amber-400 to-orange-500 text-white' },
  { level: 9, minPoints: 1_000_000, threshold: '1m', icon: '👑', label: 'Crown 9', color: 'text-orange-500', badgeKind: 'crown', pillClass: 'from-orange-400 to-rose-500 text-white' },
  { level: 10, minPoints: 2_000_000, threshold: '2m', icon: '👑', label: 'Crown 10', color: 'text-rose-500', badgeKind: 'crown', pillClass: 'from-rose-400 to-fuchsia-600 text-white' },
  { level: 11, minPoints: 3_500_000, threshold: '3.5m', icon: '👑', label: 'Crown 11', color: 'text-rose-500', badgeKind: 'crown', pillClass: 'from-rose-500 to-purple-600 text-white' },
  { level: 12, minPoints: 6_000_000, threshold: '6m', icon: '👑', label: 'Crown 12', color: 'text-fuchsia-500', badgeKind: 'crown', pillClass: 'from-fuchsia-500 to-purple-600 text-white' },
  { level: 13, minPoints: 8_500_000, threshold: '8.5m', icon: '👑', label: 'Crown 13', color: 'text-purple-500', badgeKind: 'crown', pillClass: 'from-purple-500 to-indigo-600 text-white' },
  { level: 15, minPoints: 16_000_000, threshold: '16m', icon: '👑', label: 'Crown 15', color: 'text-indigo-500', badgeKind: 'crown', pillClass: 'from-indigo-500 to-sky-600 text-white' },
  { level: 18, minPoints: 86_000_000, threshold: '86m', icon: '🌟', label: 'Legend 18', color: 'text-amber-500', badgeKind: 'crown', pillClass: 'from-amber-400 via-rose-500 to-indigo-600 text-white' },
  { level: 21, minPoints: 360_000_000, threshold: '360m', icon: '🌟', label: 'Mythic 21', color: 'text-rose-500', badgeKind: 'crown', pillClass: 'from-rose-400 via-amber-400 to-purple-600 text-white' },
];

export function getCharmBadge(charmPoints: number) {
  const current = Math.max(0, Math.floor(charmPoints || 0));
  let matched: CharmTier | null = null;
  let nextTier: CharmTier | null = null;

  for (let i = 0; i < CHARM_LEVEL_TIERS.length; i++) {
    if (current >= CHARM_LEVEL_TIERS[i].minPoints) {
      matched = CHARM_LEVEL_TIERS[i];
      nextTier = CHARM_LEVEL_TIERS[i + 1] ?? null;
    } else if (!nextTier) {
      nextTier = CHARM_LEVEL_TIERS[i];
      break;
    }
  }

  if (!matched) {
    const nextThreshold = nextTier ? nextTier.minPoints : 1_000;
    return {
      level: 0,
      icon: '⭐',
      label: 'Newcomer',
      shortCount: 0,
      current,
      nextThreshold,
      pct: Math.min(100, Math.round((current / nextThreshold) * 100)),
      badgeKind: 'new' as const,
      pillClass: 'from-amber-100 to-yellow-200 text-amber-800',
      color: 'text-amber-500',
    };
  }

  const prevMin = matched.minPoints;
  const nextThreshold = nextTier ? nextTier.minPoints : prevMin;
  const span = Math.max(1, nextThreshold - prevMin);
  const pct = nextTier ? Math.min(100, Math.round(((current - prevMin) / span) * 100)) : 100;
  const shortCount =
    matched.badgeKind === 'star'
      ? matched.level
      : matched.badgeKind === 'diamond'
        ? matched.level - 3
        : matched.level;

  return {
    level: matched.level,
    icon: matched.icon,
    label: matched.label,
    shortCount,
    current,
    nextThreshold,
    pct,
    badgeKind: matched.badgeKind,
    pillClass: matched.pillClass,
    color: matched.color,
  };
}

export function calcGiftReturns(giftCost: number) {
  const safeCost = Math.max(0, Math.floor(giftCost || 0));
  const eligibleForGold = safeCost > 99;
  let luckyOptions: number[] = [];
  let jackpotGold = 0;

  if (eligibleForGold) {
    if (safeCost < 300) {
      luckyOptions = [5, 9, 10, 30];
      jackpotGold = 100;
    } else if (safeCost < 1000) {
      luckyOptions = [15, 30, 50, 90];
      jackpotGold = 250;
    } else if (safeCost < 3000) {
      luckyOptions = [50, 100, 180, 300];
      jackpotGold = 600;
    } else if (safeCost < 8000) {
      luckyOptions = [150, 300, 500, 850];
      jackpotGold = 1800;
    } else {
      luckyOptions = [
        Math.round((safeCost * 0.05) / 10) * 10,
        Math.round((safeCost * 0.08) / 10) * 10,
        Math.round((safeCost * 0.12) / 10) * 10,
        Math.round((safeCost * 0.18) / 10) * 10,
      ];
      jackpotGold = Math.round((safeCost * 0.35) / 10) * 10;
    }
  }

  return {
    eligibleForGold,
    returnGold: luckyOptions[0] || 0,
    luckyMinGold: luckyOptions[0] || 0,
    luckyMaxGold: luckyOptions[luckyOptions.length - 1] || 0,
    luckyOptions,
    jackpotGold,
    returnCharm: Math.max(1, Math.round(safeCost * 0.2)),
  };
}

export function rollLuckyGiftGold(giftCost: number): {
  gold: number;
  isJackpot: boolean;
  label: string;
} {
  const safeCost = Math.max(0, Math.floor(giftCost || 0));
  // Gifts <= 99 Gold award Charm only (no Gold return).
  if (safeCost <= 99) {
    return { gold: 0, isJackpot: false, label: 'Charm only' };
  }
  const { luckyOptions, jackpotGold } = calcGiftReturns(safeCost);
  const jackpotChance = safeCost >= 8000 ? 0.04 : safeCost >= 1000 ? 0.03 : safeCost >= 300 ? 0.02 : 0.01;
  const r = Math.random();
  if (r < jackpotChance) {
    return {
      gold: jackpotGold,
      isJackpot: true,
      label: `JACKPOT +${jackpotGold.toLocaleString()} Gold return!`,
    };
  }
  // Weighted across the tier's 4 scaled options so pricier gifts consistently return more Gold.
  if (r < jackpotChance + 0.34) {
    const val = luckyOptions[0];
    return { gold: val, isJackpot: false, label: `+${val.toLocaleString()} Gold return!` };
  }
  if (r < jackpotChance + 0.62) {
    const val = luckyOptions[1];
    return { gold: val, isJackpot: false, label: `+${val.toLocaleString()} Gold return!` };
  }
  if (r < jackpotChance + 0.87) {
    const val = luckyOptions[2];
    return { gold: val, isJackpot: false, label: `+${val.toLocaleString()} Gold return!` };
  }
  const val = luckyOptions[3];
  return { gold: val, isJackpot: false, label: `+${val.toLocaleString()} Gold return!` };
}

export const ROOM_STICKER_PACK = [
  { id: 'thanks', emoji: '🙏', label: 'Thanks' },
  { id: 'joy', emoji: '😂', label: 'Tears of Joy' },
  { id: 'cheer', emoji: '🎉', label: 'Cheer Up' },
  { id: 'kiss', emoji: '😘', label: 'Kiss' },
  { id: 'love', emoji: '🫶', label: 'My Love' },
  { id: 'dj', emoji: '🎧', label: 'DJ' },
  { id: 'cool', emoji: '😎', label: 'Cool' },
  { id: 'wow', emoji: '😮', label: 'Wow' },
  { id: 'clap', emoji: '👏', label: 'Applause' },
  { id: 'fire', emoji: '🔥', label: 'On Fire' },
  { id: 'shy', emoji: '🥰', label: 'Warm' },
  { id: 'party', emoji: '🥳', label: 'Party' },
];

export const QUICK_EMOJIS = ['😂', '🔥', '👏', '🎉', '❤️', '😮', '🥳', '😎', '🫶', '✨', '🙌', '💯'];

export const AVATAR_COLORS = [
  '#0ea5e9',
  '#ff5c77',
  '#10b981',
  '#f59e0b',
  '#6366f1',
  '#ec4899',
  '#14b8a6',
  '#3b82f6',
];

export const AVATAR_EMOJIS = ['🦊', '🐼', '🐯', '🐰', '🦉', '🐻', '🐸', '🦁', '🐧', '🐱', '🦄', '🐨'];

export const AVATAR_FRAMES: { id: AvatarFrame; label: string; cost: number; ringClass: string }[] = [
  { id: 'none', label: 'Classic', cost: 0, ringClass: 'ring-2 ring-slate-200' },
  { id: 'sky', label: 'Sky Halo', cost: 200, ringClass: 'ring-[3px] ring-sky-400 shadow-sm shadow-sky-200' },
  { id: 'coral', label: 'Coral Glow', cost: 350, ringClass: 'ring-[3px] ring-rose-400 shadow-sm shadow-rose-200' },
  { id: 'gold', label: 'Golden Crest', cost: 600, ringClass: 'ring-[3px] ring-amber-400 shadow-sm shadow-amber-200' },
  { id: 'royal', label: 'Royal Prism', cost: 1000, ringClass: 'ring-[3px] ring-indigo-500 shadow-sm shadow-indigo-200' },
];

export const GUARD_SHIFT_COST = 3000;
export const GUARD_DURATION_DAYS = 30;

export const CP_RATE_PLANS: {
  id: 'classic' | 'royal' | 'eternal';
  title: string;
  costGold: number;
  durationDays: number;
  badge: string;
  perks: string[];
  accent: string;
}[] = [
  {
    id: 'classic',
    title: 'Classic CP',
    costGold: 5000,
    durationDays: 30,
    badge: 'Soulmate',
    perks: ['5,000 Gold CP Bond', 'Heart Ring on profile', '30 Days active bond'],
    accent: 'from-rose-400 to-pink-500',
  },
  {
    id: 'royal',
    title: 'Royal CP',
    costGold: 10000,
    durationDays: 30,
    badge: 'Royal Pair',
    perks: ['10,000 Gold Royal CP', 'Royal Entry Banner', '30 Days priority showcase'],
    accent: 'from-fuchsia-500 to-purple-600',
  },
  {
    id: 'eternal',
    title: 'Eternal CP',
    costGold: 20000,
    durationDays: 60,
    badge: 'Eternal Bond',
    perks: ['20,000 Gold Eternal CP', 'Golden Halo & Spotlight', '60 Days VIP CP protection'],
    accent: 'from-amber-500 via-rose-500 to-indigo-600',
  },
];

export const VIP_PLANS: {
  tier: Exclude<VipTier, 'none'>;
  title: string;
  shortTag: string;
  priceInr: number;
  durationDays: number;
  dailyGoldClaim: number;
  monthlyGoldTotal: number;
  frame: AvatarFrame;
  perks: string[];
  accent: string;
}[] = [
  {
    tier: 'silver',
    title: 'VIP 1',
    shortTag: 'V1',
    priceInr: 100,
    durationDays: 30,
    dailyGoldClaim: 100,
    monthlyGoldTotal: 3000,
    frame: 'sky',
    perks: [
      '₹100 / 1 Month (30 Days timing)',
      '100 Gold/day claim = 3,000 Gold/month',
      'Sky Halo frame & V1 shield badge',
      'Priority voice room seat request',
    ],
    accent: 'from-sky-500 to-cyan-400',
  },
  {
    tier: 'gold',
    title: 'VIP 2',
    shortTag: 'V2',
    priceInr: 300,
    durationDays: 30,
    dailyGoldClaim: 200,
    monthlyGoldTotal: 6000,
    frame: 'gold',
    perks: [
      '₹300 / 1 Month (30 Days timing)',
      '200 Gold/day claim = 6,000 Gold/month',
      'Golden Crest frame & V2 shield badge',
      '2× party game XP multiplier',
    ],
    accent: 'from-amber-500 to-orange-400',
  },
  {
    tier: 'diamond',
    title: 'VIP 3',
    shortTag: 'V3',
    priceInr: 1000,
    durationDays: 30,
    dailyGoldClaim: 500,
    monthlyGoldTotal: 15000,
    frame: 'royal',
    perks: [
      '₹1,000 / 1 Month (30 Days timing)',
      '500 Gold/day claim = 15,000 Gold/month',
      'Royal Prism frame & V3 shield badge',
      'Custom room theme & top spotlight',
    ],
    accent: 'from-indigo-600 to-purple-500',
  },
];

// Daily Login rewards give Free Gifts + XP only (no free Gold outside the 100/day task cap).
export const DAILY_REWARDS_SCHEDULE = [0, 0, 0, 0, 0, 0, 0];

export const COIN_PACKS: {
  id: string;
  coins: number;
  bonusDiamonds: number;
  label: string;
  priceInr: number;
  badge?: string;
}[] = [
  { id: 'gold-700', coins: 700, bonusDiamonds: 0, label: 'Starter Gold Pack', priceInr: 99 },
  { id: 'gold-2000', coins: 2000, bonusDiamonds: 50, label: 'Popular Gold Pack', priceInr: 299, badge: 'Popular' },
  { id: 'gold-3600', coins: 3600, bonusDiamonds: 120, label: 'Party Crate', priceInr: 499 },
  { id: 'gold-7500', coins: 7500, bonusDiamonds: 300, label: 'Royal Chest', priceInr: 999, badge: 'Best Value' },
  { id: 'gold-16000', coins: 16000, bonusDiamonds: 750, label: 'Grand Vault', priceInr: 1999 },
  { id: 'gold-42000', coins: 42000, bonusDiamonds: 2500, label: 'Hokage Treasury', priceInr: 4999, badge: 'Mega' },
];

export const TENTH_MONTHLY_OFFER = {
  id: 'monthly-10th-700',
  title: '10th Monthly Special Top-Up',
  dayOfMonth: 10,
  priceInr: 700,
  coins: 6000,
  bonusDiamonds: 500,
  note: 'Unlocks automatically on the 10th of every month (once per month).',
};

export function getTenthOfferStatus(now = new Date()) {
  const day = now.getDate();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const isAvailableToday = day === TENTH_MONTHLY_OFFER.dayOfMonth;
  let nextDate = new Date(now.getFullYear(), now.getMonth(), TENTH_MONTHLY_OFFER.dayOfMonth, 0, 0, 0, 0);
  if (day > TENTH_MONTHLY_OFFER.dayOfMonth) {
    nextDate = new Date(now.getFullYear(), now.getMonth() + 1, TENTH_MONTHLY_OFFER.dayOfMonth, 0, 0, 0, 0);
  }
  const msLeft = Math.max(0, nextDate.getTime() - now.getTime());
  const daysLeft = isAvailableToday ? 0 : Math.max(1, Math.ceil(msLeft / (1000 * 60 * 60 * 24)));
  return {
    isAvailableToday,
    monthKey,
    daysLeft,
    nextLabel: nextDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
  };
}

export interface ReportCategoryOption {
  id: string;
  label: string;
  reason: string;
  description: string;
  severity: 'critical' | 'high' | 'normal';
}

export const REPORT_CATEGORIES: ReportCategoryOption[] = [
  {
    id: 'under_13',
    label: 'Under 13 / Child Safety',
    reason: 'Under 13 / Child Safety',
    description: 'Immediate review & auto-suspension protection for minors',
    severity: 'critical',
  },
  {
    id: 'abuse',
    label: 'Abusive Language / Gali',
    reason: 'Abusive Language / Harassment (Gali)',
    description: 'Voice room or chat abuse, slurs, harassment, or bullying',
    severity: 'high',
  },
  {
    id: 'cheating',
    label: 'Cheating / Hacking / Mod APK',
    reason: 'Cheating / Hacking / Mod APK',
    description: 'Attempting exploits, spam scripts, or unauthorized hacks',
    severity: 'high',
  },
  {
    id: 'personal_data',
    label: 'Personal data (Avatar, Nickname, Signature)',
    reason: 'Personal data (Avatar, Nickname, Signature)',
    description: 'Inappropriate profile photo, display name, or bio',
    severity: 'normal',
  },
  {
    id: 'dm',
    label: 'DM',
    reason: 'DM Abuse or Scam',
    description: 'Unwanted messages, scam links, or harassment in private chat',
    severity: 'normal',
  },
  {
    id: 'moments',
    label: 'Moments',
    reason: 'Moments Violation',
    description: 'Inappropriate posts, comments, or media',
    severity: 'normal',
  },
];

export const REPORT_REASONS = REPORT_CATEGORIES.map((c) => c.reason);

export function getTodayKey(): string {
  const now = new Date();
  return now.toISOString().slice(0, 10);
}

export function getFrameClass(frame?: AvatarFrame): string {
  const match = AVATAR_FRAMES.find((f) => f.id === frame);
  return match ? match.ringClass : 'ring-2 ring-slate-200';
}

export function computeLevelFromXp(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(xp / 100)) + 1);
}

export function getXpProgress(xp: number): { level: number; current: number; needed: number; pct: number } {
  const level = computeLevelFromXp(xp);
  const floor = Math.pow(level - 1, 2) * 100;
  const ceil = Math.pow(level, 2) * 100;
  const current = Math.max(0, xp - floor);
  const needed = Math.max(100, ceil - floor);
  return { level, current, needed, pct: Math.min(100, Math.round((current / needed) * 100)) };
}
