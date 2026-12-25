let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(freq: number, duration = 0.09, type: OscillatorType = 'sine', volume = 0.08) {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Ignore audio errors on restricted browsers
  }
}

export const sound = {
  tap: () => playTone(520, 0.05, 'triangle', 0.04),
  success: () => {
    playTone(523, 0.08, 'triangle', 0.07);
    setTimeout(() => playTone(659, 0.09, 'triangle', 0.07), 70);
    setTimeout(() => playTone(784, 0.14, 'triangle', 0.07), 140);
  },
  error: () => {
    playTone(220, 0.12, 'sawtooth', 0.05);
  },
  gift: () => {
    playTone(660, 0.08, 'sine', 0.07);
    setTimeout(() => playTone(880, 0.1, 'sine', 0.07), 70);
    setTimeout(() => playTone(1174, 0.16, 'sine', 0.06), 140);
  },
  spin: () => playTone(440 + Math.random() * 240, 0.04, 'triangle', 0.04),
  coin: () => {
    playTone(987, 0.06, 'sine', 0.06);
    setTimeout(() => playTone(1318, 0.12, 'sine', 0.06), 55);
  },
};
