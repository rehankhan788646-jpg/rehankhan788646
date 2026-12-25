export type RelationTagId =
  | 'cp'
  | 'brother'
  | 'sister'
  | 'bro_sis'
  | 'dost'
  | 'bestie'
  | 'best_friend'
  | 'chai'
  | 'coffee';

export interface RelationTagDef {
  id: RelationTagId;
  label: string;
  hindiLabel: string;
  badge: string;
  icon: string;
  gradient: string;
  chipClass: string;
  paidCp?: boolean;
}

export const RELATION_TAGS: RelationTagDef[] = [
  {
    id: 'cp',
    label: 'CP / Love',
    hindiLabel: 'लव / सीपी',
    badge: 'Soulmate',
    icon: '💍',
    gradient: 'from-rose-500 via-pink-500 to-fuchsia-500',
    chipClass: 'bg-rose-50 text-rose-700 border-rose-200',
    paidCp: true,
  },
  {
    id: 'brother',
    label: 'Brother',
    hindiLabel: 'ब्रदर',
    badge: 'Bhai Bond',
    icon: '🤜',
    gradient: 'from-sky-500 via-blue-500 to-indigo-500',
    chipClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    id: 'sister',
    label: 'Sister',
    hindiLabel: 'सिस्टर',
    badge: 'Behen Bond',
    icon: '💖',
    gradient: 'from-pink-400 via-rose-400 to-purple-400',
    chipClass: 'bg-pink-50 text-pink-700 border-pink-200',
  },
  {
    id: 'bro_sis',
    label: 'Bro & Sis',
    hindiLabel: 'ब्रदर & सिस्टर',
    badge: 'Family Bond',
    icon: '🫶',
    gradient: 'from-violet-500 via-purple-500 to-fuchsia-500',
    chipClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  {
    id: 'dost',
    label: 'Dost',
    hindiLabel: 'दोस्त',
    badge: 'True Dost',
    icon: '😄',
    gradient: 'from-emerald-500 via-teal-500 to-cyan-500',
    chipClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    id: 'bestie',
    label: 'Bestie',
    hindiLabel: 'बेस्टी',
    badge: 'Forever Bestie',
    icon: '✨',
    gradient: 'from-cyan-500 via-sky-500 to-indigo-400',
    chipClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  {
    id: 'best_friend',
    label: 'Best Friend',
    hindiLabel: 'बेस्ट फ्रेंड',
    badge: 'Day One',
    icon: '🌟',
    gradient: 'from-amber-400 via-orange-400 to-rose-400',
    chipClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    id: 'chai',
    label: 'Chai',
    hindiLabel: 'चाय',
    badge: 'Chai Partner',
    icon: '☕',
    gradient: 'from-amber-600 via-orange-500 to-yellow-500',
    chipClass: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  {
    id: 'coffee',
    label: 'Coffee',
    hindiLabel: 'कॉफी',
    badge: 'Coffee Buddy',
    icon: '🧋',
    gradient: 'from-stone-600 via-amber-700 to-orange-600',
    chipClass: 'bg-stone-100 text-stone-800 border-stone-300',
  },
];

export interface RelationTagRecord {
  id: string;
  tagId: RelationTagId;
  fromUid: string;
  fromName: string;
  fromEmoji: string;
  fromColor: string;
  fromPhotoUrl?: string;
  toUid: string;
  toName: string;
  toEmoji: string;
  toColor: string;
  toPhotoUrl?: string;
  cpTier?: string;
  points: number;
  createdAt: string;
}

export function getRelationTagDef(id: string): RelationTagDef | undefined {
  return RELATION_TAGS.find((t) => t.id === id);
}
