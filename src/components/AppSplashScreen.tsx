import { useEffect, useState } from 'react';

interface AppSplashScreenProps {
  ready: boolean;
}

export function AppSplashScreen({ ready }: AppSplashScreenProps) {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'gone'>('visible');

  useEffect(() => {
    if (!ready) return;
    const fadeTimer = window.setTimeout(() => setPhase('fading'), 950);
    const doneTimer = window.setTimeout(() => setPhase('gone'), 1350);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [ready]);

  if (phase === 'gone') return null;

  return (
    <div
      className={`fixed inset-0 z-[120] bg-gradient-to-br from-[#071525] via-[#0c2d48] to-[#0f172a] flex flex-col items-center justify-center px-6 transition-opacity duration-300 ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative flex flex-col items-center gap-5">
        {/* Glowing Logo Ring */}
        <div className="relative">
          <div className="absolute -inset-4 rounded-[36px] bg-gradient-to-tr from-cyan-400/40 via-sky-500/30 to-amber-400/35 blur-2xl animate-pulse" />
          <div className="relative w-24 h-24 rounded-[28px] bg-white/10 ring-2 ring-cyan-300/60 backdrop-blur-md shadow-2xl flex items-center justify-center overflow-hidden">
            <img
              src="/icon.svg"
              alt="ITACHI WORLD"
              className="w-16 h-16 object-contain drop-shadow-md"
            />
          </div>
        </div>

        {/* Brand Wordmark */}
        <div className="text-center space-y-1.5">
          <h1 className="font-display font-extrabold text-3xl tracking-tight text-white">
            ITACHI <span className="text-cyan-400">WORLD</span>
          </h1>
          <p className="text-xs font-medium text-cyan-100/80 tracking-wide">
            Party Games · Live Voice Rooms · Safety Shield
          </p>
        </div>

        {/* Sleek Launch Bar */}
        <div className="w-44 h-1.5 rounded-full bg-white/15 overflow-hidden mt-2">
          <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
