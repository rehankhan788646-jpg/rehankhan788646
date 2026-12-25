import { useState } from 'react';
import { Crown } from 'lucide-react';
import { AvatarFrame, VipTier } from '../types';
import { getFrameClass } from '../lib/catalog';

interface AvatarProps {
  name: string;
  emoji?: string;
  color?: string;
  photoUrl?: string;
  frame?: AvatarFrame;
  vipTier?: VipTier;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  online?: boolean;
}

const SIZE_MAP = {
  xs: { box: 'w-8 h-8 text-base', dot: 'w-2.5 h-2.5 right-0 bottom-0', crown: 'w-3 h-3 -top-1 -right-1' },
  sm: { box: 'w-10 h-10 text-lg', dot: 'w-2.5 h-2.5 right-0 bottom-0', crown: 'w-3.5 h-3.5 -top-1 -right-1' },
  md: { box: 'w-12 h-12 text-xl', dot: 'w-3 h-3 right-0 bottom-0', crown: 'w-4 h-4 -top-1.5 -right-1' },
  lg: { box: 'w-16 h-16 text-3xl', dot: 'w-3.5 h-3.5 right-0.5 bottom-0.5', crown: 'w-5 h-5 -top-1.5 -right-1' },
  xl: { box: 'w-22 h-22 text-4xl', dot: 'w-4 h-4 right-1 bottom-1', crown: 'w-6 h-6 -top-2 -right-1' },
};

export function Avatar({
  name,
  emoji = '🦊',
  color = '#0ea5e9',
  photoUrl,
  frame = 'none',
  vipTier = 'none',
  size = 'md',
  online,
}: AvatarProps) {
  const [imgError, setImgError] = useState(false);
  const s = SIZE_MAP[size];
  const frameClass = getFrameClass(frame);

  return (
    <div className="relative inline-flex shrink-0 select-none">
      <div
        className={`${s.box} ${frameClass} rounded-full overflow-hidden flex items-center justify-center font-semibold text-white bg-slate-100`}
        style={{ backgroundColor: photoUrl && !imgError ? '#f1f5f9' : color }}
      >
        {photoUrl && !imgError ? (
          <img
            src={photoUrl}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span aria-hidden="true" className="leading-none">
            {emoji || name.slice(0, 1).toUpperCase()}
          </span>
        )}
      </div>

      {vipTier && vipTier !== 'none' && (
        <span
          title={`${vipTier} VIP`}
          className={`absolute ${s.crown} rounded-full flex items-center justify-center bg-amber-400 text-white shadow-sm ring-2 ring-white`}
        >
          <Crown className="w-2.5 h-2.5 fill-current" />
        </span>
      )}

      {online && (
        <span
          aria-label="Online"
          className={`absolute ${s.dot} rounded-full bg-emerald-500 ring-2 ring-white`}
        />
      )}
    </div>
  );
}
