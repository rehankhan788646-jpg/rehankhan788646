export type ShopCategory = 'ring' | 'token' | 'item';
export type ShopSource = 'gold' | 'activity' | 'family';

export interface ShopItemDef {
  id: string;
  name: string;
  category: ShopCategory;
  source: ShopSource;
  cost: number;
  emoji: string;
  tileBg: string;
  subtitle?: string;
  ringAccent?: string;
}

export interface OwnedInventoryEntry {
  itemId: string;
  qty: number;
  permanent: boolean;
  acquiredAt: string;
}

export const WEDDING_RINGS: ShopItemDef[] = [
  { id: 'ring-paradise-castle', name: 'Paradise Castle Ring', category: 'ring', source: 'activity', cost: 0, emoji: '🏰', tileBg: 'bg-[#7d8ff7]', ringAccent: 'text-indigo-200' },
  { id: 'ring-dream-yacht', name: 'Dream Yacht Ring', category: 'ring', source: 'activity', cost: 0, emoji: '🛥️', tileBg: 'bg-[#4f266e]', ringAccent: 'text-fuchsia-200' },
  { id: 'ring-hope-arc', name: 'Hope Arc Ring', category: 'ring', source: 'activity', cost: 0, emoji: '🕊️', tileBg: 'bg-[#c5eff7]', ringAccent: 'text-sky-600' },
  { id: 'ring-flower', name: 'Flower Ring', category: 'ring', source: 'gold', cost: 5200, emoji: '🌸', tileBg: 'bg-[#f8d7e5]', ringAccent: 'text-pink-600' },
  { id: 'ring-platinum', name: 'Platinum Ring', category: 'ring', source: 'gold', cost: 13142, emoji: '💍', tileBg: 'bg-[#cfc6ff]', ringAccent: 'text-violet-600' },
  { id: 'ring-crown', name: 'Crown Ring', category: 'ring', source: 'gold', cost: 520920, emoji: '👑', tileBg: 'bg-[#8ea8f8]', ringAccent: 'text-amber-300' },
  { id: 'ring-i-do', name: 'I Do Ring', category: 'ring', source: 'gold', cost: 334420, emoji: '💎', tileBg: 'bg-[#a594f9]', ringAccent: 'text-pink-200' },
  { id: 'ring-feathers', name: 'Feathers Ring', category: 'ring', source: 'gold', cost: 334420, emoji: '🪽', tileBg: 'bg-[#c084f5]', ringAccent: 'text-white' },
  { id: 'ring-darry', name: 'Darry Ring', category: 'ring', source: 'gold', cost: 199999, emoji: '🤍', tileBg: 'bg-[#7d97f4]', ringAccent: 'text-sky-100' },
  { id: 'ring-swan-love', name: 'Swan Love Ring', category: 'ring', source: 'gold', cost: 166666, emoji: '🦢', tileBg: 'bg-[#f7a8cf]', ringAccent: 'text-white' },
  { id: 'ring-angels-wings', name: "Angel's Wings Ring", category: 'ring', source: 'gold', cost: 131420, emoji: '💗', tileBg: 'bg-[#d0c3fb]', ringAccent: 'text-rose-500' },
  { id: 'ring-ocean', name: 'Ocean Ring', category: 'ring', source: 'gold', cost: 131420, emoji: '💙', tileBg: 'bg-[#7cc4fa]', ringAccent: 'text-blue-900' },
  { id: 'ring-diamond', name: 'Diamond Ring', category: 'ring', source: 'gold', cost: 99999, emoji: '💠', tileBg: 'bg-[#a5d8ff]', ringAccent: 'text-cyan-700' },
  { id: 'ring-summer-night', name: 'Summer Night Ring', category: 'ring', source: 'gold', cost: 99999, emoji: '🌙', tileBg: 'bg-[#94b2f8]', ringAccent: 'text-yellow-300' },
  { id: 'ring-ruby', name: 'Ruby Ring', category: 'ring', source: 'gold', cost: 99999, emoji: '❤️', tileBg: 'bg-[#fca5cc]', ringAccent: 'text-rose-700' },
  { id: 'ring-rainbow', name: 'Rainbow Ring', category: 'ring', source: 'gold', cost: 52013, emoji: '🌈', tileBg: 'bg-[#7888f8]', ringAccent: 'text-amber-200' },
  { id: 'ring-wolf-king', name: 'Wolf King Ring', category: 'ring', source: 'gold', cost: 52013, emoji: '🐺', tileBg: 'bg-[#c5befa]', ringAccent: 'text-indigo-700' },
  { id: 'ring-cherry', name: 'Cherry Ring', category: 'ring', source: 'gold', cost: 52013, emoji: '🌺', tileBg: 'bg-[#fbd3e4]', ringAccent: 'text-rose-500' },
  { id: 'ring-butterfly', name: 'Butterfly Ring', category: 'ring', source: 'gold', cost: 34520, emoji: '🦋', tileBg: 'bg-[#b3e0f7]', ringAccent: 'text-amber-500' },
  { id: 'ring-crystal', name: 'Crystal Ring', category: 'ring', source: 'gold', cost: 8888, emoji: '💍', tileBg: 'bg-[#56b4f5]', ringAccent: 'text-white' },
  { id: 'ring-eternal-devotion', name: 'Eternal Devotion Ring', category: 'ring', source: 'activity', cost: 0, emoji: '🪐', tileBg: 'bg-[#9b6ef3]', ringAccent: 'text-white' },
  { id: 'ring-cupid', name: "Cupid's Ring", category: 'ring', source: 'activity', cost: 0, emoji: '💘', tileBg: 'bg-[#e9b6f7]', ringAccent: 'text-rose-500' },
  { id: 'ring-starry-encounter', name: 'Starry Encounter', category: 'ring', source: 'activity', cost: 0, emoji: '🦪', tileBg: 'bg-[#9e74f4]', ringAccent: 'text-pink-200' },
  { id: 'ring-starry-beloved', name: 'Starry Beloved', category: 'ring', source: 'activity', cost: 0, emoji: '✨', tileBg: 'bg-[#8b5cf6]', ringAccent: 'text-cyan-200' },
  { id: 'ring-golden-hoop', name: 'Golden Hoop Ring', category: 'ring', source: 'activity', cost: 0, emoji: '💛', tileBg: 'bg-[#e9d5f7]', ringAccent: 'text-amber-500' },
  { id: 'ring-golden-lotus', name: 'Golden Lotus Ring', category: 'ring', source: 'family', cost: 0, emoji: '🪷', tileBg: 'bg-[#7d8ff7]', ringAccent: 'text-amber-300' },
  { id: 'ring-ice-fire', name: 'Ice and Fire Ring', category: 'ring', source: 'family', cost: 0, emoji: '🔥', tileBg: 'bg-[#cbe7fb]', ringAccent: 'text-orange-500' },
  { id: 'ring-shiba', name: 'Shiba Ring', category: 'ring', source: 'gold', cost: 30000, emoji: '🐕', tileBg: 'bg-[#5aa9f5]', ringAccent: 'text-amber-200' },
  { id: 'ring-half', name: 'Half Ring', category: 'ring', source: 'gold', cost: 11111, emoji: '🤍', tileBg: 'bg-[#9fb9f7]', ringAccent: 'text-white' },
];

export const RELATIONSHIP_TOKENS: ShopItemDef[] = [
  { id: 'token-paper-airplane', name: 'Paper Airplane', category: 'token', source: 'gold', cost: 1500, emoji: '✈️', tileBg: 'bg-[#cdecfb]' },
  { id: 'token-friendship-bracelet', name: 'Friendship Bracelets', category: 'token', source: 'gold', cost: 2000, emoji: '📿', tileBg: 'bg-[#d9f7e5]' },
  { id: 'token-propeller-aircraft', name: 'Propeller Aircraft', category: 'token', source: 'gold', cost: 50000, emoji: '🛩️', tileBg: 'bg-[#b3c5f8]' },
  { id: 'token-motorcycle', name: 'Motorcycle', category: 'token', source: 'gold', cost: 15000, emoji: '🏍️', tileBg: 'bg-[#cff2fd]' },
  { id: 'token-castle', name: 'Castle', category: 'token', source: 'gold', cost: 100000, emoji: '🏰', tileBg: 'bg-[#dcfce7]' },
  { id: 'token-luxury-car', name: 'Magic Luxury Car', category: 'token', source: 'gold', cost: 150000, emoji: '🏎️', tileBg: 'bg-[#d4e8fd]' },
];

export const UTILITY_ITEMS: ShopItemDef[] = [
  { id: 'item-expert-service', name: 'Expert Service', category: 'item', source: 'activity', cost: 0, emoji: '🧑‍💼', tileBg: 'bg-[#cbe8fb]', subtitle: 'Functions' },
  { id: 'item-claim-service', name: 'Claim Service', category: 'item', source: 'activity', cost: 0, emoji: '🛡️', tileBg: 'bg-[#cce8fc]', subtitle: 'Functions' },
  { id: 'item-prereg-card', name: 'Pre-registration Card', category: 'item', source: 'activity', cost: 0, emoji: '🎴', tileBg: 'bg-[#e9d5ff]', subtitle: 'Functions' },
  { id: 'item-match-ticket', name: '20-Gold Match Ticket', category: 'item', source: 'activity', cost: 0, emoji: '🎟️', tileBg: 'bg-[#cdecfb]', subtitle: 'Functions' },
];

export const ALL_SHOP_ITEMS: ShopItemDef[] = [
  ...WEDDING_RINGS,
  ...RELATIONSHIP_TOKENS,
  ...UTILITY_ITEMS,
];

export function getShopItemById(id?: string | null): ShopItemDef | undefined {
  if (!id) return undefined;
  return ALL_SHOP_ITEMS.find((it) => it.id === id);
}

const INV_KEY_PREFIX = 'itachi_inventory_v1_';
const EQUIP_RING_PREFIX = 'itachi_equipped_ring_v1_';

export function loadUserInventory(uid: string): OwnedInventoryEntry[] {
  if (!uid) return [];
  try {
    const raw = localStorage.getItem(`${INV_KEY_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUserInventory(uid: string, list: OwnedInventoryEntry[]) {
  if (!uid) return;
  try {
    localStorage.setItem(`${INV_KEY_PREFIX}${uid}`, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function loadEquippedRingId(uid: string): string {
  if (!uid) return '';
  try {
    return localStorage.getItem(`${EQUIP_RING_PREFIX}${uid}`) || '';
  } catch {
    return '';
  }
}

export function saveEquippedRingId(uid: string, ringId: string) {
  if (!uid) return;
  try {
    if (ringId) localStorage.setItem(`${EQUIP_RING_PREFIX}${uid}`, ringId);
    else localStorage.removeItem(`${EQUIP_RING_PREFIX}${uid}`);
  } catch {
    // ignore
  }
}
