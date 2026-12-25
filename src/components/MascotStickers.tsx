import { useState } from 'react';
import { Dices, Hand, Coins, Waves, Zap, X } from 'lucide-react';
import { sound } from '../lib/sound';
import { QUICK_EMOJIS } from '../lib/catalog';

export interface MascotStickerDef {
  id: string;
  label: string;
  tag: string;
  emoji: string;
  category: 'wave' | 'love' | 'mood';
  anim?: 'wave' | 'bounce' | 'pulse' | 'wiggle' | 'shake' | 'float';
}

export const MASCOT_STICKERS: MascotStickerDef[] = [
  { id: 'wave', label: 'Wave', tag: '[W:Wave]', emoji: '👋', category: 'wave', anim: 'wave' },
  { id: 'love', label: 'Love', tag: '[W:Love]', emoji: '😍', category: 'love', anim: 'pulse' },
  { id: 'facepalm', label: 'Facepalm', tag: '[W:Facepalm]', emoji: '🤦', category: 'mood', anim: 'shake' },
  { id: 'sob', label: 'Sob', tag: '[W:Sob]', emoji: '😭', category: 'mood', anim: 'shake' },
  { id: 'panic', label: 'Panic', tag: '[W:Panic]', emoji: '😱', category: 'mood', anim: 'shake' },
  { id: 'grin', label: 'Grin', tag: '[W:Grin]', emoji: '😁', category: 'wave', anim: 'bounce' },
  { id: 'chuckle', label: 'Chuckle', tag: '[W:Chuckle]', emoji: '🤭', category: 'wave', anim: 'wiggle' },
  { id: 'awesome', label: 'Awesome', tag: '[W:Awesome]', emoji: '🤩', category: 'wave', anim: 'bounce' },
  { id: 'cry', label: 'Cry', tag: '[W:Cry]', emoji: '😢', category: 'mood', anim: 'float' },
  { id: 'angry', label: 'Angry', tag: '[W:Angry]', emoji: '😡', category: 'mood', anim: 'shake' },
  { id: 'silly', label: 'SillyFace', tag: '[W:SillyFace]', emoji: '😜', category: 'wave', anim: 'wiggle' },
  { id: 'wow', label: 'Wow', tag: '[W:Wow]', emoji: '😲', category: 'mood', anim: 'pulse' },
  { id: 'funny', label: 'Funny', tag: '[W:Funny]', emoji: '🤣', category: 'wave', anim: 'bounce' },
  { id: 'kiss', label: 'Kiss', tag: '[W:Kiss]', emoji: '😘', category: 'love', anim: 'pulse' },
  { id: 'tearing_up', label: 'TearingUP', tag: '[W:TearingUP]', emoji: '🥹', category: 'love', anim: 'float' },
  { id: 'trick', label: 'Trick', tag: '[W:Trick]', emoji: '😏', category: 'mood', anim: 'wiggle' },
  { id: 'lol', label: 'Lol', tag: '[W:Lol]', emoji: '😂', category: 'wave', anim: 'bounce' },
  { id: 'please', label: 'Please', tag: '[W:Please]', emoji: '🥺', category: 'love', anim: 'pulse' },
  { id: 'yay', label: 'Yay', tag: '[W:Yay]', emoji: '🙌', category: 'wave', anim: 'bounce' },
  { id: 'yeah', label: 'Yeah', tag: '[W:Yeah]', emoji: '✌️', category: 'wave', anim: 'wave' },
  { id: 'sweats', label: 'Sweats', tag: '[W:Sweats]', emoji: '😅', category: 'mood', anim: 'wiggle' },
  { id: 'dazed', label: 'Dazed', tag: '[W:Dazed]', emoji: '😵', category: 'mood', anim: 'shake' },
  { id: 'omg', label: 'OMG', tag: '[W:OMG]', emoji: '🤯', category: 'mood', anim: 'pulse' },
  { id: 'drool', label: 'Drool', tag: '[W:Drool]', emoji: '🤤', category: 'mood', anim: 'float' },
  { id: 'saucy', label: 'Saucy', tag: '[W:Saucy]', emoji: '😉', category: 'love', anim: 'wiggle' },
  { id: 'blush', label: 'Blush', tag: '[W:Blush]', emoji: '😊', category: 'love', anim: 'pulse' },
  { id: 'daydream', label: 'DayDream', tag: '[W:DayDream]', emoji: '😌', category: 'love', anim: 'float' },
  { id: 'yummy', label: 'Yummy', tag: '[W:Yummy]', emoji: '😋', category: 'wave', anim: 'bounce' },
  { id: 'sleep', label: 'Sleep', tag: '[W:Sleep]', emoji: '😴', category: 'mood', anim: 'float' },
  { id: 'pass_away', label: 'PassAway', tag: '[W:PassAway]', emoji: '😵‍💫', category: 'mood', anim: 'float' },
  { id: 'what', label: 'What', tag: '[W:What]', emoji: '🤔', category: 'mood', anim: 'wiggle' },
  { id: 'cheers', label: 'Cheers', tag: '[W:Cheers]', emoji: '🥳', category: 'wave', anim: 'bounce' },
  { id: 'cool', label: 'Cool', tag: '[W:Cool]', emoji: '😎', category: 'wave', anim: 'pulse' },
  { id: 'pooh', label: 'Pooh-pooh', tag: '[W:Pooh-pooh]', emoji: '🙄', category: 'mood', anim: 'wiggle' },
  { id: 'dizzy', label: 'Dizzy', tag: '[W:Dizzy]', emoji: '🌀', category: 'mood', anim: 'shake' },
  { id: 'thanks', label: 'Thanks', tag: '[W:Thanks]', emoji: '🙏', category: 'love', anim: 'pulse' },
  { id: 'tears_joy', label: 'Tears Joy', tag: '[W:TearsOfJoy]', emoji: '😹', category: 'wave', anim: 'bounce' },
  { id: 'cheer_up', label: 'Cheer Up', tag: '[W:CheerUp]', emoji: '💪', category: 'wave', anim: 'bounce' },
  { id: 'heart_bow', label: 'Give Heart', tag: '[W:GiveHeart]', emoji: '💝', category: 'love', anim: 'pulse' },
  { id: 'dj', label: 'DJ', tag: '[W:DJ]', emoji: '🎧', category: 'wave', anim: 'bounce' },
  { id: 'bow', label: 'Bow', tag: '[W:Bow]', emoji: '🙇', category: 'love', anim: 'wiggle' },
  { id: 'confused', label: 'Confused', tag: '[W:Confused]', emoji: '😕', category: 'mood', anim: 'wiggle' },
  { id: 'tongue', label: 'Tongue', tag: '[W:Tongue]', emoji: '😛', category: 'wave', anim: 'wiggle' },
  { id: 'shocked', label: 'Shocked', tag: '[W:Shocked]', emoji: '😮', category: 'mood', anim: 'pulse' },
];

export function getMascotSticker(id?: string | null): MascotStickerDef | undefined {
  if (!id) return undefined;
  return MASCOT_STICKERS.find((s) => s.id === id);
}

/**
 * Original cute cyan ITACHI buddy mascot SVG sticker.
 * Renders cleanly both inside the sticker drawer and animated directly over seat DPs.
 */
export function MascotStickerSvg({
  id,
  className = 'w-12 h-12',
}: {
  id: string;
  className?: string;
}) {
  const renderEyes = () => {
    switch (id) {
      case 'love':
        return (
          <>
            <path d="M21 29c0-2.6 3.5-3.4 4.6-.7 1.1-2.7 4.6-1.9 4.6.7 0 2.7-4.6 5.2-4.6 5.2S21 31.7 21 29Z" fill="#ff3b7f" />
            <path d="M35 29c0-2.6 3.5-3.4 4.6-.7 1.1-2.7 4.6-1.9 4.6.7 0 2.7-4.6 5.2-4.6 5.2S35 31.7 35 29Z" fill="#ff3b7f" />
          </>
        );
      case 'wave':
      case 'saucy':
        return (
          <>
            <circle cx="25" cy="30" r="3.4" fill="#0f172a" />
            <circle cx="24" cy="28.8" r="1.2" fill="#fff" />
            <path d="M35.5 30.2c1.4-2.8 4.8-2.8 6.2 0" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          </>
        );
      case 'grin':
      case 'chuckle':
      case 'lol':
      case 'funny':
      case 'yay':
      case 'cheers':
      case 'tears_joy':
        return (
          <>
            <path d="M21.5 30.5c1.5-3 4.8-3 6.3 0" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            <path d="M35.2 30.5c1.5-3 4.8-3 6.3 0" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          </>
        );
      case 'angry':
        return (
          <>
            <path d="M21 26.5l6.5 3" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M43 26.5l-6.5 3" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="25.2" cy="31.5" r="2.6" fill="#0f172a" />
            <circle cx="38.8" cy="31.5" r="2.6" fill="#0f172a" />
          </>
        );
      case 'sob':
      case 'cry':
      case 'tearing_up':
        return (
          <>
            <path d="M22 29h6" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M36 29h6" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
            <rect x="23" y="31" width="4" height="11" rx="2" fill="#38bdf8" />
            <rect x="37" y="31" width="4" height="11" rx="2" fill="#38bdf8" />
          </>
        );
      case 'cool':
        return (
          <>
            <rect x="18" y="26" width="12.5" height="8" rx="3" fill="#0f172a" />
            <rect x="33.5" y="26" width="12.5" height="8" rx="3" fill="#0f172a" />
            <path d="M30.5 29h3" stroke="#0f172a" strokeWidth="2.4" />
            <path d="M21 28.5h4" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M36.5 28.5h4" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
          </>
        );
      case 'dazed':
      case 'dizzy':
      case 'pass_away':
        return (
          <>
            <path d="M22 27l6 6m0-6l-6 6" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M36 27l6 6m0-6l-6 6" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
          </>
        );
      case 'sleep':
        return (
          <>
            <path d="M22 30.5c1.5 2 4.5 2 6 0" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <path d="M36 30.5c1.5 2 4.5 2 6 0" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </>
        );
      case 'awesome':
      case 'star':
        return (
          <>
            <text x="20" y="34" fontSize="10" fill="#facc15">★</text>
            <text x="34" y="34" fontSize="10" fill="#facc15">★</text>
          </>
        );
      case 'panic':
      case 'omg':
      case 'shocked':
      case 'wow':
        return (
          <>
            <circle cx="25" cy="29.5" r="4.3" fill="#fff" stroke="#0f172a" strokeWidth="2" />
            <circle cx="25" cy="29.5" r="1.7" fill="#0f172a" />
            <circle cx="39" cy="29.5" r="4.3" fill="#fff" stroke="#0f172a" strokeWidth="2" />
            <circle cx="39" cy="29.5" r="1.7" fill="#0f172a" />
          </>
        );
      case 'pooh':
      case 'confused':
      case 'what':
      case 'trick':
        return (
          <>
            <circle cx="25" cy="29" r="3.1" fill="#0f172a" />
            <circle cx="24" cy="28" r="1" fill="#fff" />
            <path d="M35.5 27.5l6.5 1.5" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="39" cy="31.5" r="2.6" fill="#0f172a" />
          </>
        );
      default:
        return (
          <>
            <circle cx="25" cy="30" r="3.3" fill="#0f172a" />
            <circle cx="24" cy="28.8" r="1.15" fill="#fff" />
            <circle cx="39" cy="30" r="3.3" fill="#0f172a" />
            <circle cx="38" cy="28.8" r="1.15" fill="#fff" />
          </>
        );
    }
  };

  const renderMouth = () => {
    switch (id) {
      case 'wave':
      case 'grin':
      case 'lol':
      case 'funny':
      case 'yay':
      case 'cheers':
        return (
          <path
            d="M27.5 35.5h9c-.2 4-2.2 6-4.5 6s-4.3-2-4.5-6Z"
            fill="#fb7185"
            stroke="#0f172a"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        );
      case 'silly':
      case 'tongue':
      case 'yummy':
        return (
          <>
            <path d="M27 35.5h10" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M29.5 36v3.2a2.5 2.5 0 0 0 5 0V36Z" fill="#fb7185" stroke="#0f172a" strokeWidth="1.6" />
          </>
        );
      case 'kiss':
        return (
          <>
            <path d="M29 36c1.5-1.2 3-1.2 3.5 0 .5 1.2-1 2.2-2.5 1.8" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path d="M46 25c0-1.6 2-2.1 2.7-.5.7-1.6 2.7-1.1 2.7.5 0 1.6-2.7 3.2-2.7 3.2S46 26.6 46 25Z" fill="#f43f5e" />
          </>
        );
      case 'sob':
      case 'cry':
      case 'angry':
      case 'panic':
      case 'omg':
        return <ellipse cx="32" cy="38.2" rx="4.2" ry="3.2" fill="#0f172a" />;
      case 'wow':
      case 'shocked':
      case 'sleep':
        return <circle cx="32" cy="38" r="2.8" fill="#0f172a" />;
      case 'drool':
        return (
          <>
            <ellipse cx="32" cy="37.2" rx="4" ry="2.6" fill="#0f172a" />
            <path d="M34 39.2v4.6a1.4 1.4 0 0 1-2.8 0v-4.6" fill="#38bdf8" />
          </>
        );
      case 'blush':
      case 'love':
      case 'please':
      case 'thanks':
      case 'heart_bow':
        return <path d="M28.5 36.2c1.8 2.2 5.2 2.2 7 0" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" fill="none" />;
      default:
        return <path d="M28 36.2c2 1.8 6 1.8 8 0" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" fill="none" />;
    }
  };

  const renderAccessory = () => {
    if (id === 'wave' || id === 'yeah' || id === 'cheer_up') {
      return (
        <g className="origin-[12px_38px] animate-bounce">
          <ellipse
            cx="10"
            cy="33"
            rx="5.5"
            ry="7.5"
            transform="rotate(-24 10 33)"
            fill="#e0f9ff"
            stroke="#06b6d4"
            strokeWidth="2.6"
          />
          <circle cx="8" cy="28" r="2" fill="#fff" />
        </g>
      );
    }
    if (id === 'facepalm') {
      return (
        <ellipse
          cx="26"
          cy="29"
          rx="7"
          ry="5.5"
          transform="rotate(-12 26 29)"
          fill="#e0f9ff"
          stroke="#06b6d4"
          strokeWidth="2.4"
        />
      );
    }
    if (id === 'dj') {
      return (
        <g>
          <path d="M12 26a20 20 0 0 1 40 0" stroke="#0f172a" strokeWidth="4.2" fill="none" />
          <rect x="8" y="23" width="6.5" height="13" rx="3" fill="#f43f5e" stroke="#0f172a" strokeWidth="1.6" />
          <rect x="49.5" y="23" width="6.5" height="13" rx="3" fill="#f43f5e" stroke="#0f172a" strokeWidth="1.6" />
        </g>
      );
    }
    if (id === 'angry') {
      return (
        <path
          d="M46 13l2 4 4-1m-3 3l2 4"
          stroke="#ef4444"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      );
    }
    if (id === 'sweats') {
      return <path d="M49 18c2.2 3.2 3.2 5.2 3.2 6.8a3.2 3.2 0 1 1-6.4 0c0-1.6 1-3.6 3.2-6.8Z" fill="#38bdf8" stroke="#0284c7" strokeWidth="1.4" />;
    }
    if (id === 'sleep') {
      return (
        <text x="45" y="16" fontSize="11" fontWeight="900" fill="#fde047">
          Z
        </text>
      );
    }
    if (id === 'heart_bow' || id === 'love' || id === 'thanks') {
      return (
        <path
          d="M46 15c0-2.1 2.7-2.8 3.6-.6.9-2.2 3.6-1.5 3.6.6 0 2.2-3.6 4.4-3.6 4.4S46 17.2 46 15Z"
          fill="#ff3b7f"
        />
      );
    }
    if (id === 'what' || id === 'confused') {
      return (
        <text x="47" y="17" fontSize="14" fontWeight="900" fill="#facc15">
          ?
        </text>
      );
    }
    if (id === 'yay' || id === 'cheers' || id === 'awesome') {
      return (
        <g>
          <circle cx="10" cy="14" r="2.2" fill="#facc15" />
          <circle cx="53" cy="15" r="2.2" fill="#f472b6" />
          <circle cx="50" cy="9" r="1.5" fill="#34d399" />
        </g>
      );
    }
    return null;
  };

  return (
    <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
      {/* Top tuft */}
      <path d="M27 12c1-5 7-7 10-3 2 2 1 5-1 6" fill="#22d3ee" stroke="#0891b2" strokeWidth="1.6" />
      {/* Rounded buddy body */}
      <rect
        x="12"
        y="12"
        width="40"
        height="36"
        rx="16"
        fill="#22d3ee"
        stroke="#0891b2"
        strokeWidth="2.4"
      />
      {/* Crisp white face mask */}
      <rect x="17.5" y="19.5" width="29" height="23" rx="11.5" fill="#ffffff" />
      {/* Rosy cheeks */}
      <ellipse cx="21" cy="34.5" rx="3.2" ry="1.8" fill="#fda4af" opacity="0.85" />
      <ellipse cx="43" cy="34.5" rx="3.2" ry="1.8" fill="#fda4af" opacity="0.85" />
      {renderEyes()}
      {renderMouth()}
      {renderAccessory()}
    </svg>
  );
}

/**
 * Dark tabbed Emoticon & Waving DP Sticker Drawer (matches screenshot 15:29:28).
 */
export function EmoticonStickerDrawer({
  onClose,
  onSelectSticker,
  onSelectEmoji,
  onAction,
  showQuickGames = true,
}: {
  onClose: () => void;
  onSelectSticker: (sticker: MascotStickerDef) => void;
  onSelectEmoji: (emoji: string) => void;
  onAction?: (action: 'dice' | 'rps' | 'coin' | 'wave' | 'burst') => void;
  showQuickGames?: boolean;
}) {
  const [tab, setTab] = useState<'buddy' | 'wave' | 'love' | 'emoji'>('buddy');

  const visibleStickers =
    tab === 'buddy'
      ? MASCOT_STICKERS
      : MASCOT_STICKERS.filter((s) => s.category === tab);

  return (
    <div className="rounded-3xl bg-[#20232b]/95 border border-white/10 backdrop-blur-md p-3.5 space-y-3 shadow-2xl animate-soft-pop text-white">
      {showQuickGames && onAction && (
        <div className="grid grid-cols-5 gap-2 pb-2.5 border-b border-white/10">
          {[
            { id: 'dice' as const, label: 'Dice', icon: Dices, tint: 'text-amber-300 bg-amber-400/15' },
            { id: 'rps' as const, label: 'RPS', icon: Hand, tint: 'text-sky-300 bg-sky-400/15' },
            { id: 'coin' as const, label: 'Coin', icon: Coins, tint: 'text-yellow-300 bg-yellow-400/15' },
            { id: 'wave' as const, label: 'Wave DP', icon: Waves, tint: 'text-cyan-300 bg-cyan-400/15' },
            { id: 'burst' as const, label: 'Burst', icon: Zap, tint: 'text-pink-300 bg-pink-400/15' },
          ].map(({ id, label, icon: Icon, tint }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                sound.tap();
                onAction(id);
                onClose();
              }}
              className="flex flex-col items-center gap-1 cursor-pointer"
            >
              <span className={`w-10 h-10 rounded-2xl ${tint} flex items-center justify-center`}>
                <Icon className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-medium text-slate-300 whitespace-nowrap">{label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Content Grid */}
      {tab === 'emoji' ? (
        <div className="grid grid-cols-6 gap-2 max-h-48 overflow-y-auto pr-1">
          {QUICK_EMOJIS.concat(['❤️', '🔥', '🥰', '😂', '😭', '😍', '🙏', '💯', '👑', '🎉', '✨', '🌹']).map((em, i) => (
            <button
              key={`${em}-${i}`}
              type="button"
              onClick={() => {
                sound.tap();
                onSelectEmoji(em);
                onClose();
              }}
              className="h-11 rounded-2xl bg-white/5 hover:bg-white/15 text-2xl flex items-center justify-center cursor-pointer"
            >
              {em}
            </button>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-48 overflow-y-auto pr-1">
          {visibleStickers.map((stk) => (
            <button
              key={stk.id}
              type="button"
              onClick={() => {
                sound.tap();
                onSelectSticker(stk);
                onClose();
              }}
              className="rounded-2xl bg-white/6 hover:bg-cyan-400/15 border border-transparent hover:border-cyan-300/35 py-2 px-1 flex flex-col items-center gap-1 cursor-pointer transition-colors"
            >
              <MascotStickerSvg id={stk.id} className="w-11 h-10 drop-shadow" />
              <span className="text-[10px] text-slate-200 truncate max-w-full font-medium">
                {stk.label}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Bottom Tab Strip */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'buddy', label: 'All Buddy' },
              { id: 'wave', label: 'Wave' },
              { id: 'love', label: 'Hearts' },
              { id: 'emoji', label: 'Emoji' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                sound.tap();
                setTab(t.id);
              }}
              className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                tab === t.id
                  ? 'bg-cyan-500 text-white'
                  : 'bg-white/8 text-slate-300 hover:bg-white/15'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close stickers"
          className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
