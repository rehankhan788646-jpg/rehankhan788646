import { useState } from 'react';
import { GameDef } from '../types';

interface GameIconProps {
  game: GameDef;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  xs: 'w-6 h-6 rounded-md',
  sm: 'w-14 h-14 rounded-2xl',
  md: 'w-18 h-18 rounded-[22px]',
  lg: 'w-full aspect-square rounded-3xl',
};

function CustomSvgIcon({ id }: { id: GameDef['id'] }) {
  if (id === 'hide-and-seek') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-teal-400 via-emerald-500 to-cyan-500 flex items-center justify-center relative overflow-hidden">
        <div className="absolute -top-4 -right-4 w-16 h-16 rounded-full bg-white/20" />
        <div className="absolute -bottom-5 -left-3 w-14 h-14 rounded-full bg-teal-900/15" />
        <svg viewBox="0 0 80 80" className="w-3/4 h-3/4 drop-shadow-md">
          <rect x="14" y="38" width="52" height="28" rx="10" fill="#fff" />
          <path d="M12 40L40 16L68 40" fill="#fef08a" stroke="#f59e0b" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx="31" cy="51" r="6" fill="#0f766e" />
          <circle cx="49" cy="51" r="6" fill="#0f766e" />
          <circle cx="33" cy="49" r="2.2" fill="#fff" />
          <circle cx="51" cy="49" r="2.2" fill="#fff" />
          <path d="M24 22L30 14M56 22L50 14" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (id === 'truth-or-dare') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-fuchsia-500 via-pink-500 to-rose-400 flex items-center justify-center relative overflow-hidden">
        <div className="absolute -top-3 -left-3 w-16 h-16 rounded-full bg-white/20" />
        <svg viewBox="0 0 80 80" className="w-3/4 h-3/4 drop-shadow-md">
          <circle cx="40" cy="40" r="28" fill="#fff" />
          <path d="M40 40 L40 14 A26 26 0 0 1 66 40 Z" fill="#fbbf24" />
          <path d="M40 40 L66 40 A26 26 0 0 1 40 66 Z" fill="#ec4899" />
          <path d="M40 40 L40 66 A26 26 0 0 1 14 40 Z" fill="#38bdf8" />
          <path d="M40 40 L14 40 A26 26 0 0 1 40 14 Z" fill="#a855f7" />
          <circle cx="40" cy="40" r="8" fill="#fff" />
          <polygon points="40,8 46,20 34,20" fill="#1e293b" />
        </svg>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-blue-600 via-indigo-500 to-sky-400 flex items-center justify-center relative overflow-hidden">
      <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-white/20" />
      <svg viewBox="0 0 80 80" className="w-3/4 h-3/4 drop-shadow-md">
        <rect x="14" y="16" width="52" height="50" rx="14" fill="#fff" />
        <circle cx="40" cy="36" r="14" fill="#fef08a" />
        <path d="M34 31C34 27.5 36.8 25 40 25C43.2 25 46 27.2 46 30.2C46 33 43.2 34.4 40 36V38.5" fill="none" stroke="#2563eb" strokeWidth="4.2" strokeLinecap="round" />
        <circle cx="40" cy="44.5" r="2.6" fill="#2563eb" />
        <rect x="26" y="54" width="28" height="5" rx="2.5" fill="#93c5fd" />
      </svg>
    </div>
  );
}

export function GameIcon({ game, size = 'md' }: GameIconProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`${SIZE_CLASSES[size]} overflow-hidden shadow-sm ring-1 ring-black/5 shrink-0 select-none transition-transform duration-200 group-hover:scale-[1.03]`}
    >
      {game.imageUrl && !failed ? (
        <img
          src={game.imageUrl}
          alt={game.title}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <CustomSvgIcon id={game.id} />
      )}
    </div>
  );
}
