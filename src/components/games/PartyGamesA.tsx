import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Eraser, Check, Sparkles, Eye } from 'lucide-react';
import { GameResultPayload } from '../../types';
import { sound } from '../../lib/sound';

interface FinishProps {
  onFinish: (result: GameResultPayload) => void;
}

/* 1. MIMIC PARTY */
const MIMIC_PROMPTS = [
  { label: 'Opera Singer', emoji: '🎭', clue: 'Hit a dramatic high note!', options: ['Opera Singer', 'Sleepy Cat', 'Robot Chef', 'Skateboarder'] },
  { label: 'Rocket Launch', emoji: '🚀', clue: 'Count down 3, 2, 1 and blast off!', options: ['Thunderstorm', 'Rocket Launch', 'Bubblegum Pop', 'Drum Solo'] },
  { label: 'Jungle Lion', emoji: '🦁', clue: 'Let out your fiercest roar!', options: ['Jungle Lion', 'Tiny Mouse', 'Honking Goose', 'Wind Chimes'] },
  { label: 'Pirate Captain', emoji: '🏴‍☠️', clue: 'Shout ahoy across the deck!', options: ['Astronaut', 'Surf Instructor', 'Pirate Captain', 'Librarian'] },
];

export function MimicPartyGame({ onFinish }: FinishProps) {
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [micOn, setMicOn] = useState(false);
  const [level, setLevel] = useState(0);
  const [performed, setPerformed] = useState(false);
  const [feedback, setFeedback] = useState('');
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);

  const current = MIMIC_PROMPTS[round];

  const stopMic = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    ctxRef.current?.close().catch(() => {});
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    ctxRef.current = null;
    setMicOn(false);
    setLevel(0);
  };

  useEffect(() => () => stopMic(), []);

  const toggleMic = async () => {
    if (micOn) {
      stopMic();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setMicOn(true);
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      ctxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      src.connect(analyser);
      const arr = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(arr);
        const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
        setLevel(Math.min(100, Math.round((avg / 60) * 100)));
        if (avg > 18) setPerformed(true);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setFeedback('Mic blocked — tap the Perform button instead to continue.');
    }
  };

  const pickAnswer = (opt: string) => {
    const correct = opt === current.label;
    const bonus = performed ? 40 : 15;
    const nextScore = score + (correct ? 100 + bonus : 20);
    setScore(nextScore);
    setFeedback(correct ? `Nailed it! +${100 + bonus} pts` : `Good try! It was ${current.label}.`);
    if (correct) sound.success();
    else sound.error();

    window.setTimeout(() => {
      setFeedback('');
      setPerformed(false);
      if (round + 1 >= MIMIC_PROMPTS.length) {
        stopMic();
        onFinish({
          gameType: 'mimic-party',
          score: nextScore,
          won: nextScore >= 320,
          coinsEarned: Math.min(220, Math.round(nextScore * 0.36)),
          xpEarned: Math.round(nextScore * 0.22),
          summary: `Completed ${MIMIC_PROMPTS.length} stage performances.`,
        });
      } else {
        setRound((r) => r + 1);
      }
    }, 650);
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Round {round + 1} of {MIMIC_PROMPTS.length}</span>
        <span className="font-semibold text-slate-900 tabular-nums">Score {score}</span>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-rose-500 to-orange-400 p-6 text-white text-center space-y-2">
        <div className="text-5xl">{current.emoji}</div>
        <h3 className="font-display font-bold text-2xl">Act out the clue</h3>
        <p className="text-sm text-white/90">{current.clue}</p>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-3">
        <button
          type="button"
          onClick={toggleMic}
          className={`w-full sm:flex-1 py-3 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
            micOn ? 'bg-rose-500 text-white' : 'bg-slate-900 text-white hover:bg-slate-800'
          }`}
        >
          {micOn ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          {micOn ? 'Stop mic' : 'Use live mic'}
        </button>
        <button
          type="button"
          onClick={() => {
            sound.tap();
            setPerformed(true);
            setFeedback('Great performance! Now lock your match.');
          }}
          className={`w-full sm:flex-1 py-3 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer border ${
            performed
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          {performed ? 'Performance logged' : 'Tap to perform'}
        </button>
      </div>

      {micOn && (
        <div className="space-y-1">
          <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-rose-500 transition-[width] duration-75"
              style={{ width: `${level}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 text-center">Live mic energy: {level}%</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        {current.options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => pickAnswer(opt)}
            className="py-3 px-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-sky-50 hover:border-sky-300 text-sm font-semibold text-slate-800 cursor-pointer transition-colors"
          >
            {opt}
          </button>
        ))}
      </div>

      {feedback && (
        <p className="text-center text-sm font-semibold text-sky-600">{feedback}</p>
      )}
    </div>
  );
}

/* 2. WHO'S THE SPY */
const SPY_CASES = [
  {
    citizenWord: 'Coffee',
    spyWord: 'Hot Tea',
    suspects: [
      { id: 'p1', name: 'Mina', emoji: '🐰', clue: 'Best served hot in the morning.' },
      { id: 'p2', name: 'Kai', emoji: '🦊', clue: 'I steep mine with a tiny leaf bag.', isSpy: true },
      { id: 'p3', name: 'Leo', emoji: '🐼', clue: 'Great with foam or milk on top.' },
      { id: 'p4', name: 'Sora', emoji: '🦉', clue: 'Roasted aroma wakes me right up.' },
    ],
  },
  {
    citizenWord: 'Bicycle',
    spyWord: 'Skateboard',
    suspects: [
      { id: 'p1', name: 'Nori', emoji: '🐧', clue: 'I balance on four tiny wheels.', isSpy: true },
      { id: 'p2', name: 'Hana', emoji: '🐱', clue: 'Ring the bell before crossing.' },
      { id: 'p3', name: 'Ren', emoji: '🐯', clue: 'Pedaling uphill is great cardio.' },
      { id: 'p4', name: 'Taro', emoji: '🐻', clue: 'Lock it to a rack outside school.' },
    ],
  },
  {
    citizenWord: 'Ocean',
    spyWord: 'Swimming Pool',
    suspects: [
      { id: 'p1', name: 'Yuki', emoji: '🐨', clue: 'Huge waves crash on the sand.' },
      { id: 'p2', name: 'Zane', emoji: '🦁', clue: 'Whales and dolphins swim here.' },
      { id: 'p3', name: 'Aria', emoji: '🦄', clue: 'Follow the lane ropes when racing.', isSpy: true },
      { id: 'p4', name: 'Eli', emoji: '🐸', clue: 'Salty breeze hits the shore.' },
    ],
  },
];

export function WhosTheSpyGame({ onFinish }: FinishProps) {
  const [caseIdx, setCaseIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [status, setStatus] = useState('');

  const cur = SPY_CASES[caseIdx];

  const vote = (isSpy?: boolean) => {
    const gain = isSpy ? 150 : 25;
    const nextScore = score + gain;
    setScore(nextScore);
    setRevealed(true);
    setStatus(isSpy ? 'Spy caught! +150 pts' : `Missed — they had the secret word "${cur.spyWord}".`);
    if (isSpy) sound.success();
    else sound.error();

    window.setTimeout(() => {
      setRevealed(false);
      setStatus('');
      if (caseIdx + 1 >= SPY_CASES.length) {
        onFinish({
          gameType: 'whos-the-spy',
          score: nextScore,
          won: nextScore >= 300,
          coinsEarned: Math.min(260, Math.round(nextScore * 0.5)),
          xpEarned: Math.round(nextScore * 0.25),
          summary: `Solved ${SPY_CASES.length} spy deduction rounds.`,
        });
      } else {
        setCaseIdx((i) => i + 1);
      }
    }, 950);
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Case {caseIdx + 1} of {SPY_CASES.length}</span>
        <span className="font-semibold text-slate-900 tabular-nums">Score {score}</span>
      </div>

      <div className="rounded-2xl bg-sky-50 border border-sky-100 p-4 text-center space-y-1">
        <p className="text-xs font-semibold text-sky-600">Your secret citizen word</p>
        <p className="font-display font-extrabold text-2xl text-slate-900">{cur.citizenWord}</p>
        <p className="text-xs text-slate-500">Tap the player whose clue does not match.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {cur.suspects.map((s) => (
          <button
            key={s.id}
            type="button"
            disabled={revealed}
            onClick={() => vote(s.isSpy)}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer space-y-2 ${
              revealed && s.isSpy
                ? 'border-emerald-300 bg-emerald-50'
                : 'border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/40'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-xl">
                {s.emoji}
              </span>
              <div>
                <p className="font-semibold text-sm text-slate-900">{s.name}</p>
                <p className="text-[11px] text-slate-400">
                  {revealed && s.isSpy ? `Spy (${cur.spyWord})` : 'Tap to vote'}
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-600">&ldquo;{s.clue}&rdquo;</p>
          </button>
        ))}
      </div>

      {status && <p className="text-center text-sm font-semibold text-sky-700">{status}</p>}
    </div>
  );
}

/* 3. BINGO */
function generateBingoCard(): number[] {
  const nums: number[] = [];
  const used = new Set<number>();
  while (nums.length < 25) {
    const n = 1 + Math.floor(Math.random() * 45);
    if (!used.has(n)) {
      used.add(n);
      nums.push(n);
    }
  }
  return nums;
}

function checkBingoLine(marked: boolean[]): boolean {
  for (let r = 0; r < 5; r++) {
    if ([0, 1, 2, 3, 4].every((c) => marked[r * 5 + c])) return true;
  }
  for (let c = 0; c < 5; c++) {
    if ([0, 1, 2, 3, 4].every((r) => marked[r * 5 + c])) return true;
  }
  if ([0, 6, 12, 18, 24].every((i) => marked[i])) return true;
  if ([4, 8, 12, 16, 20].every((i) => marked[i])) return true;
  return false;
}

export function BingoGame({ onFinish }: FinishProps) {
  const [card] = useState<number[]>(() => generateBingoCard());
  const [marked, setMarked] = useState<boolean[]>(() => {
    const init = Array(25).fill(false);
    init[12] = true; // Center free star
    return init;
  });
  const [drawn, setDrawn] = useState<number[]>([]);
  const [lastBall, setLastBall] = useState<number | null>(null);
  const [hint, setHint] = useState('Draw a ball, then tap matching numbers.');

  const hasBingo = checkBingoLine(marked);

  const drawBall = () => {
    const pool = [];
    for (let n = 1; n <= 45; n++) {
      if (!drawn.includes(n)) pool.push(n);
    }
    if (pool.length === 0) return;
    sound.spin();
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setLastBall(pick);
    setDrawn((prev) => [pick, ...prev]);
    const idx = card.indexOf(pick);
    setHint(idx >= 0 ? `Ball #${pick} is on your card! Tap it.` : `Ball #${pick} drawn. Roll again!`);
  };

  const toggleCell = (idx: number) => {
    if (idx === 12) return;
    const val = card[idx];
    if (!drawn.includes(val)) {
      sound.error();
      setHint(`Wait until #${val} is drawn!`);
      return;
    }
    sound.tap();
    setMarked((prev) => {
      const next = [...prev];
      next[idx] = true;
      return next;
    });
  };

  const claimBingo = () => {
    const score = Math.max(120, 420 - drawn.length * 6);
    onFinish({
      gameType: 'bingo',
      score,
      won: true,
      coinsEarned: Math.min(240, 120 + Math.round(score / 4)),
      xpEarned: 110,
      summary: `Hit Bingo in ${drawn.length} draws!`,
    });
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white font-display font-extrabold text-2xl flex items-center justify-center shadow-sm tabular-nums">
            {lastBall ?? '–'}
          </div>
          <div>
            <p className="font-semibold text-sm text-slate-900">Drawn: {drawn.length} / 45</p>
            <p className="text-xs text-slate-500">{hint}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={drawBall}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 cursor-pointer whitespace-nowrap"
        >
          Draw ball
        </button>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {['B', 'I', 'N', 'G', 'O'].map((l) => (
          <div key={l} className="text-center font-display font-bold text-indigo-600 text-sm">
            {l}
          </div>
        ))}
        {card.map((num, idx) => {
          const isFree = idx === 12;
          const isMarked = marked[idx];
          const isAvailable = drawn.includes(num);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggleCell(idx)}
              className={`aspect-square rounded-xl font-display font-bold text-base tabular-nums transition-all cursor-pointer flex items-center justify-center ${
                isMarked
                  ? 'bg-indigo-600 text-white scale-[0.97]'
                  : isAvailable
                  ? 'bg-amber-100 text-amber-900 ring-2 ring-amber-400'
                  : 'bg-slate-50 text-slate-700 border border-slate-100'
              }`}
            >
              {isFree ? '★' : num}
            </button>
          );
        })}
      </div>

      {hasBingo ? (
        <button
          type="button"
          onClick={claimBingo}
          className="w-full py-3 rounded-xl bg-emerald-500 text-white font-display font-bold text-base hover:bg-emerald-600 cursor-pointer"
        >
          Claim BINGO!
        </button>
      ) : (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-1">
          {drawn.slice(0, 12).map((b) => (
            <span
              key={b}
              className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0 tabular-nums"
            >
              {b}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* 4. PAINT TO HIDE */
const PAINT_THEMES = ['Umbrella', 'Golden Crown', 'Crescent Moon', 'Pine Tree'];
const COLORS = ['#0ea5e9', '#ff5c77', '#10b981', '#f59e0b', '#6366f1', '#1e293b'];

export function PaintToHideGame({ onFinish }: FinishProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [color, setColor] = useState(COLORS[0]);
  const [brushSize, setBrushSize] = useState(10);
  const [strokeCount, setStrokeCount] = useState(0);
  const [theme] = useState(() => PAINT_THEMES[Math.floor(Math.random() * PAINT_THEMES.length)]);
  const [guess, setGuess] = useState('');
  const [mode, setMode] = useState<'draw' | 'verify'>('draw');

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvasRef.current!.width,
      y: ((e.clientY - rect.top) / rect.height) * canvasRef.current!.height,
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.stroke();
    setStrokeCount((c) => c + 1);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const clearCanvas = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx?.clearRect(0, 0, c.width, c.height);
    setStrokeCount(0);
  };

  const submitArtwork = () => {
    if (mode === 'draw') {
      sound.tap();
      setMode('verify');
      return;
    }
    const matched = guess === theme;
    const score = matched ? 280 + Math.min(80, strokeCount * 4) : 120;
    onFinish({
      gameType: 'paint-to-hide',
      score,
      won: matched,
      coinsEarned: matched ? 220 : 80,
      xpEarned: matched ? 120 : 50,
      summary: matched ? `Your "${theme}" painting tricked the seekers!` : `Round finished — hidden theme was "${theme}".`,
    });
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs text-slate-500">Secret camouflage prompt</p>
          <p className="font-display font-bold text-lg text-slate-900">
            {mode === 'draw' ? theme : 'Lock your hidden object'}
          </p>
        </div>
        <button
          type="button"
          onClick={clearCanvas}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Eraser className="w-3.5 h-3.5" />
          Clear
        </button>
      </div>

      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white touch-none relative">
        <canvas
          ref={canvasRef}
          width={560}
          height={320}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={() => {
            drawingRef.current = false;
          }}
          onPointerLeave={() => {
            drawingRef.current = false;
          }}
          className="w-full h-auto block cursor-crosshair bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:18px_18px]"
        />
      </div>

      {mode === 'draw' ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Color ${c}`}
                onClick={() => setColor(c)}
                className={`w-8 h-8 rounded-full cursor-pointer transition-transform ${
                  color === c ? 'scale-110 ring-2 ring-offset-2 ring-slate-900' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Size</span>
            <input
              type="range"
              min={4}
              max={24}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="w-24 accent-sky-500"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {PAINT_THEMES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setGuess(t)}
              className={`py-2.5 px-3 rounded-xl text-sm font-semibold border cursor-pointer ${
                guess === t ? 'border-emerald-400 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-700'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        disabled={mode === 'draw' ? strokeCount === 0 : !guess}
        onClick={submitArtwork}
        className="w-full py-3 rounded-xl bg-emerald-500 text-white font-semibold text-sm hover:bg-emerald-600 disabled:opacity-45 cursor-pointer inline-flex items-center justify-center gap-2"
      >
        {mode === 'draw' ? <Eye className="w-4 h-4" /> : <Check className="w-4 h-4" />}
        {mode === 'draw' ? 'Hide painting & confirm' : 'Submit camouflage'}
      </button>
    </div>
  );
}
