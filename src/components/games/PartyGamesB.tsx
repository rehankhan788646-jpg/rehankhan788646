import { useEffect, useState } from 'react';
import { Send, RotateCw } from 'lucide-react';
import { GameResultPayload } from '../../types';
import { sound } from '../../lib/sound';

interface FinishProps {
  onFinish: (result: GameResultPayload) => void;
}

/* 5. HIDE AND SEEK */
const ROOM_SPOTS = [
  { id: 0, name: 'Velvet Sofa', emoji: '🛋️' },
  { id: 1, name: 'Oak Wardrobe', emoji: '🚪' },
  { id: 2, name: 'Window Curtain', emoji: '🪟' },
  { id: 3, name: 'Toy Chest', emoji: '🧰' },
  { id: 4, name: 'Bookshelf', emoji: '📚' },
  { id: 5, name: 'Kitchen Pantry', emoji: '🍳' },
  { id: 6, name: 'Plant Corner', emoji: '🪴' },
  { id: 7, name: 'Attic Trunk', emoji: '🧳' },
  { id: 8, name: 'Balcony Bench', emoji: '🪑' },
];

export function HideAndSeekGame({ onFinish }: FinishProps) {
  const [targets] = useState<number[]>(() => {
    const picks = new Set<number>();
    while (picks.size < 2) picks.add(Math.floor(Math.random() * ROOM_SPOTS.length));
    return Array.from(picks);
  });
  const [checked, setChecked] = useState<number[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const [triesLeft, setTriesLeft] = useState(5);
  const [hint, setHint] = useState('Find 2 hidden players in 5 checks.');

  const inspectSpot = (id: number) => {
    if (checked.includes(id) || triesLeft <= 0) return;
    const nextChecked = [...checked, id];
    const nextTries = triesLeft - 1;
    setChecked(nextChecked);
    setTriesLeft(nextTries);

    let nextFound = found;
    if (targets.includes(id)) {
      sound.success();
      nextFound = [...found, id];
      setFound(nextFound);
      setHint(`Found one behind the ${ROOM_SPOTS[id].name}!`);
    } else {
      sound.tap();
      const row = Math.floor(id / 3);
      const col = id % 3;
      const minDist = Math.min(
        ...targets
          .filter((t) => !nextFound.includes(t))
          .map((t) => Math.abs(Math.floor(t / 3) - row) + Math.abs((t % 3) - col))
      );
      setHint(minDist === 1 ? 'Warm! Someone is right next to this spot.' : 'Cold — try a different area.');
    }

    if (nextFound.length === targets.length || nextTries === 0) {
      const won = nextFound.length === targets.length;
      const score = nextFound.length * 140 + nextTries * 30;
      window.setTimeout(() => {
        onFinish({
          gameType: 'hide-and-seek',
          score,
          won,
          coinsEarned: won ? 190 : 70,
          xpEarned: won ? 100 : 40,
          summary: `Found ${nextFound.length} of ${targets.length} hidden players.`,
        });
      }, 650);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-4">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Found {found.length} / {targets.length}</span>
        <span className="font-semibold text-teal-600 tabular-nums">Checks left: {triesLeft}</span>
      </div>

      <p className="text-sm font-semibold text-slate-800 text-center bg-teal-50 border border-teal-100 rounded-xl py-2.5 px-3">
        {hint}
      </p>

      <div className="grid grid-cols-3 gap-2.5">
        {ROOM_SPOTS.map((spot) => {
          const isChecked = checked.includes(spot.id);
          const isFound = found.includes(spot.id);
          return (
            <button
              key={spot.id}
              type="button"
              disabled={isChecked}
              onClick={() => inspectSpot(spot.id)}
              className={`aspect-square rounded-2xl border p-2 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                isFound
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                  : isChecked
                  ? 'border-slate-100 bg-slate-100 text-slate-400'
                  : 'border-slate-200 bg-white hover:border-teal-300 hover:bg-teal-50/40 text-slate-800'
              }`}
            >
              <span className="text-3xl leading-none">{isFound ? '🎉' : isChecked ? '∅' : spot.emoji}</span>
              <span className="text-[11px] font-semibold text-center leading-tight">{spot.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* 6. TRUTH OR DARE */
const TOD_PROMPTS = [
  { kind: 'TRUTH', text: 'What is the funniest nickname your friends ever gave you?' },
  { kind: 'DARE', text: 'Send your favorite emoji combo to the room chat!' },
  { kind: 'TRUTH', text: 'Which party game here do you win most often?' },
  { kind: 'DARE', text: 'Compliment the last player who joined the lobby.' },
  { kind: 'TRUTH', text: 'What song is currently stuck in your head?' },
  { kind: 'DARE', text: 'Speak using only three words for your next chat message.' },
];

export function TruthOrDareGame({ onFinish }: FinishProps) {
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [prompt, setPrompt] = useState<{ kind: string; text: string } | null>(null);
  const [completed, setCompleted] = useState(0);

  const spinWheel = () => {
    if (spinning) return;
    setSpinning(true);
    sound.spin();
    const extra = 720 + Math.floor(Math.random() * 360);
    const nextAngle = angle + extra;
    setAngle(nextAngle);
    window.setTimeout(() => {
      setSpinning(false);
      const idx = Math.floor(Math.random() * TOD_PROMPTS.length);
      setPrompt(TOD_PROMPTS[idx]);
      sound.coin();
    }, 900);
  };

  const completePrompt = () => {
    const nextCount = completed + 1;
    setCompleted(nextCount);
    setPrompt(null);
    sound.success();
    if (nextCount >= 2) {
      onFinish({
        gameType: 'truth-or-dare',
        score: nextCount * 120,
        won: true,
        coinsEarned: 140,
        xpEarned: 80,
        summary: `Completed ${nextCount} Truth or Dare spins!`,
      });
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-5 text-center">
      <p className="text-xs text-slate-500">Completed {completed} / 2 spins to earn your bonus</p>

      <div className="relative w-52 h-52 mx-auto">
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-slate-900" />
        <div
          className="w-full h-full rounded-full shadow-md border-4 border-white transition-transform duration-[900ms] ease-out overflow-hidden"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <path d="M50 50 L50 0 A50 50 0 0 1 100 50 Z" fill="#ec4899" />
            <path d="M50 50 L100 50 A50 50 0 0 1 50 100 Z" fill="#38bdf8" />
            <path d="M50 50 L50 100 A50 50 0 0 1 0 50 Z" fill="#f59e0b" />
            <path d="M50 50 L0 50 A50 50 0 0 1 50 0 Z" fill="#8b5cf6" />
            <circle cx="50" cy="50" r="16" fill="#fff" />
          </svg>
        </div>
      </div>

      {prompt ? (
        <div className="rounded-2xl bg-fuchsia-50 border border-fuchsia-100 p-4 space-y-3">
          <p className="text-xs font-bold text-fuchsia-600">{prompt.kind}</p>
          <p className="font-display font-bold text-lg text-slate-900">{prompt.text}</p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPrompt(null)}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-600 cursor-pointer"
            >
              Skip
            </button>
            <button
              type="button"
              onClick={completePrompt}
              className="flex-1 py-2.5 rounded-xl bg-fuchsia-600 text-white text-sm font-semibold hover:bg-fuchsia-700 cursor-pointer"
            >
              Done!
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={spinWheel}
          disabled={spinning}
          className="px-6 py-3 rounded-xl bg-fuchsia-600 text-white font-semibold text-sm hover:bg-fuchsia-700 cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
        >
          <RotateCw className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
          {spinning ? 'Spinning...' : 'Spin the wheel'}
        </button>
      )}
    </div>
  );
}

/* 7. QUIZ GAME */
const QUIZ_QUESTIONS = [
  { q: 'Which planet is known as the Red Planet?', options: ['Venus', 'Mars', 'Jupiter', 'Saturn'], answer: 1 },
  { q: 'What is the capital city of Japan?', options: ['Kyoto', 'Osaka', 'Tokyo', 'Seoul'], answer: 2 },
  { q: 'How many strings does a standard guitar have?', options: ['4', '5', '6', '8'], answer: 2 },
  { q: 'Which ocean is the largest on Earth?', options: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], answer: 3 },
  { q: 'What color do you get by mixing blue and yellow?', options: ['Green', 'Purple', 'Orange', 'Brown'], answer: 0 },
];

export function QuizGame({ onFinish }: FinishProps) {
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(15);

  const cur = QUIZ_QUESTIONS[idx];

  useEffect(() => {
    if (selected !== null) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleAnswer(-1);
          return 15;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, selected]);

  const handleAnswer = (optIdx: number) => {
    if (selected !== null) return;
    setSelected(optIdx);
    const correct = optIdx === cur.answer;
    const nextStreak = correct ? streak + 1 : 0;
    const gain = correct ? 100 + nextStreak * 20 : 0;
    const nextScore = score + gain;
    setStreak(nextStreak);
    setScore(nextScore);
    if (correct) sound.success();
    else sound.error();

    window.setTimeout(() => {
      setSelected(null);
      setTimeLeft(15);
      if (idx + 1 >= QUIZ_QUESTIONS.length) {
        onFinish({
          gameType: 'quiz-game',
          score: nextScore,
          won: nextScore >= 300,
          coinsEarned: Math.min(240, 60 + Math.round(nextScore * 0.32)),
          xpEarned: Math.round(nextScore * 0.25),
          summary: `Answered ${QUIZ_QUESTIONS.length} trivia questions.`,
        });
      } else {
        setIdx((i) => i + 1);
      }
    }, 700);
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Question {idx + 1} / {QUIZ_QUESTIONS.length} · Streak {streak}</span>
        <span className="font-semibold text-blue-600 tabular-nums">{timeLeft}s · {score} pts</span>
      </div>

      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
        <div
          className="h-full bg-blue-500 transition-[width] duration-300"
          style={{ width: `${(timeLeft / 15) * 100}%` }}
        />
      </div>

      <h3 className="font-display font-bold text-xl text-slate-900">{cur.q}</h3>

      <div className="grid grid-cols-1 gap-2.5">
        {cur.options.map((opt, i) => {
          let cls = 'border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-blue-50 hover:border-blue-300';
          if (selected !== null) {
            if (i === cur.answer) cls = 'border-emerald-400 bg-emerald-50 text-emerald-800';
            else if (i === selected) cls = 'border-rose-400 bg-rose-50 text-rose-700';
            else cls = 'border-slate-100 bg-slate-50 text-slate-400';
          }
          return (
            <button
              key={opt}
              type="button"
              onClick={() => handleAnswer(i)}
              className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${cls}`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* 8. WORD BATTLE */
const WORD_POOL = [
  'APPLE', 'BREAD', 'CLOUD', 'DANCE', 'EAGLE', 'FLAME', 'GAMES', 'HEART', 'MUSIC',
  'OCEAN', 'PARTY', 'QUIET', 'RIVER', 'SMILE', 'STAR', 'TIGER', 'VOICE', 'WORLD',
  'FRIEND', 'SILVER', 'GOLDEN', 'PLANET', 'ROCKET', 'SUNSET', 'WINNER', 'SPARK',
  'STREAM', 'MELODY', 'BRIGHT', 'CASTLE', 'DREAM', 'FLOWER', 'HAPPY', 'LIGHT',
];

export function WordBattleGame({ onFinish }: FinishProps) {
  const [letter, setLetter] = useState('S');
  const [input, setInput] = useState('');
  const [used, setUsed] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(35);
  const [msg, setMsg] = useState('Enter any English word starting with the letter shown.');

  useEffect(() => {
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          onFinish({
            gameType: 'word-battle',
            score,
            won: score >= 180,
            coinsEarned: Math.min(260, Math.max(50, Math.round(score * 0.7))),
            xpEarned: Math.max(40, Math.round(score * 0.45)),
            summary: `Chained ${used.length} words in the blitz!`,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score, used.length]);

  const submitWord = (e: React.FormEvent) => {
    e.preventDefault();
    const w = input.trim().toUpperCase().replace(/[^A-Z]/g, '');
    if (w.length < 3) {
      sound.error();
      setMsg('Use at least 3 letters.');
      return;
    }
    if (!w.startsWith(letter)) {
      sound.error();
      setMsg(`Word must start with "${letter}".`);
      return;
    }
    if (used.includes(w)) {
      sound.error();
      setMsg('You already used that word.');
      return;
    }
    sound.success();
    const pts = w.length * 15;
    setScore((s) => s + pts);
    setUsed((u) => [w, ...u]);
    setLetter(w[w.length - 1]);
    setInput('');
    setMsg(`Nice! +${pts} pts · Next starts with "${w[w.length - 1]}"`);
  };

  const suggestion = WORD_POOL.find((w) => w.startsWith(letter) && !used.includes(w));

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span className="tabular-nums">Time left: <strong className="text-amber-600">{timeLeft}s</strong></span>
        <span className="font-semibold text-slate-900 tabular-nums">Score {score}</span>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-400 p-6 text-white text-center space-y-1">
        <p className="text-xs font-medium text-white/90">Start your next word with</p>
        <p className="font-display font-extrabold text-5xl">{letter}</p>
      </div>

      <form onSubmit={submitWord} className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Type a word starting with ${letter}...`}
          autoFocus
          className="flex-1 h-12 px-4 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
        <button
          type="submit"
          className="h-12 px-4 rounded-xl bg-amber-500 text-white font-semibold text-sm hover:bg-amber-600 cursor-pointer inline-flex items-center gap-1.5"
        >
          <Send className="w-4 h-4" />
          Go
        </button>
      </form>

      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-500">{msg}</span>
        {suggestion && (
          <button
            type="button"
            onClick={() => setInput(suggestion)}
            className="text-amber-600 font-semibold hover:underline cursor-pointer whitespace-nowrap ml-2"
          >
            Hint
          </button>
        )}
      </div>

      {used.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
          {used.map((w) => (
            <span key={w} className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 text-xs font-semibold">
              {w}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
