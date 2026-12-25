import shinobiSparkImg from '../assets/images/shinobi_spark_char_1797851600265.jpg';
import shadowRivalImg from '../assets/images/shadow_rival_char_1797851599914.jpg';
import silverPrinceImg from '../assets/images/silver_prince_char_1797851600780.jpg';
import orangeTwintailImg from '../assets/images/orange_twintail_char_1797851601339.jpg';

export interface ShowcaseCharacter {
  id: 'shinobi_spark' | 'shadow_rival' | 'silver_prince' | 'orange_twintail';
  name: string;
  subtitle: string;
  imageUrl: string;
  backdropClass: string;
}

export const SHOWCASE_CHARACTERS: ShowcaseCharacter[] = [
  {
    id: 'silver_prince',
    name: 'Silver Prince',
    subtitle: 'Twilight Cloak',
    imageUrl: silverPrinceImg,
    backdropClass: 'from-[#281f4d] via-[#4c3a85] to-white',
  },
  {
    id: 'shinobi_spark',
    name: 'Leaf Hero',
    subtitle: 'Ramen Spirit',
    imageUrl: shinobiSparkImg,
    backdropClass: 'from-[#cdeeff] via-[#e7f6ff] to-white',
  },
  {
    id: 'shadow_rival',
    name: 'Shadow Blade',
    subtitle: 'Moonlight Clan',
    imageUrl: shadowRivalImg,
    backdropClass: 'from-[#f4e8d8] via-[#ebe5f5] to-white',
  },
  {
    id: 'orange_twintail',
    name: 'Sakura Star',
    subtitle: 'Academy Idol',
    imageUrl: orangeTwintailImg,
    backdropClass: 'from-[#ffd8ec] via-[#ffeaf5] to-white',
  },
];

const STORAGE_KEY = 'itachi_showcase_character_id';

export function getSavedShowcaseCharacterId(): ShowcaseCharacter['id'] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (SHOWCASE_CHARACTERS.some((c) => c.id === raw)) {
      return raw as ShowcaseCharacter['id'];
    }
  } catch {
    // ignore storage access issues
  }
  return 'silver_prince';
}

export function saveShowcaseCharacterId(id: ShowcaseCharacter['id']): void {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // ignore storage access issues
  }
}

export function getShowcaseCharacterForUser(uid: string, isSelf: boolean): ShowcaseCharacter {
  if (isSelf) {
    const savedId = getSavedShowcaseCharacterId();
    return SHOWCASE_CHARACTERS.find((c) => c.id === savedId) ?? SHOWCASE_CHARACTERS[0];
  }
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  return SHOWCASE_CHARACTERS[hash % SHOWCASE_CHARACTERS.length];
}
