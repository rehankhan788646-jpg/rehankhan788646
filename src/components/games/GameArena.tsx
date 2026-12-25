import { useState } from 'react';
import { ArrowLeft, Trophy, Coins, RotateCcw } from 'lucide-react';
import { GameId, GameResultPayload } from '../../types';
import { GAMES_CATALOG } from '../../lib/catalog';
import { sound } from '../../lib/sound';
import { GameIcon } from '../GameIcon';
import { MimicPartyGame, WhosTheSpyGame, BingoGame, PaintToHideGame } from './PartyGamesA';
import { HideAndSeekGame, TruthOrDareGame, QuizGame, WordBattleGame } from './PartyGamesB';

interface GameArenaProps {
  gameId: GameId;
  onClose: () => void;
  onComplete: (result: GameResultPayload) => void;
}

export function GameArena({ gameId, onClose, onComplete }: GameArenaProps) {
  const game = GAMES_CATALOG.find((g) => g.id === gameId)!;
  const [result, setResult] = useState<GameResultPayload | null>(null);
  const [roundKey, setRoundKey] = useState(0);

  const handleFinish = (res: GameResultPayload) => {
    setResult(res);
    if (res.won) sound.success();
    else sound.coin();
    onComplete(res);
  };

  const handleReplay = () => {
    sound.tap();
    setResult(null);
    setRoundKey((k) => k + 1);
  };

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden">
      <header className="h-14 px-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
        <button
          type="button"
          onClick={() => {
            sound.tap();
            onClose();
          }}
          className="h-10 px-2.5 -ml-2 rounded-xl hover:bg-slate-100 text-slate-700 inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <GameIcon game={game} size="sm" />
          <div className="min-w-0">
            <h2 className="font-display font-bold text-sm text-slate-900 truncate">
              {game.title}
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              {game.players} · XP &amp; Daily Task
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReplay}
          aria-label="Restart round"
          className="w-10 h-10 rounded-xl hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto bg-slate-50/70">
        <div className="max-w-2xl mx-auto p-4 sm:p-6">
          {result ? (
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 sm:p-8 text-center space-y-5 animate-soft-pop">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center">
                <Trophy className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display font-extrabold text-2xl text-slate-900">
                  {result.won ? 'Round victory' : 'Round complete'}
                </h3>
                <p className="text-sm text-slate-500">{result.summary}</p>
              </div>
              <div className="grid grid-cols-3 gap-3 py-4 border-y border-slate-100">
                <div>
                  <p className="font-display font-bold text-xl text-slate-900 tabular-nums">
                    {result.score}
                  </p>
                  <p className="text-xs text-slate-500">Score</p>
                </div>
                <div>
                  <p className="font-display font-bold text-xl text-emerald-600 tabular-nums inline-flex items-center gap-1 justify-center">
                    <Coins className="w-4 h-4" />Task
                  </p>
                  <p className="text-xs text-slate-500">Max 100/d</p>
                </div>
                <div>
                  <p className="font-display font-bold text-xl text-sky-600 tabular-nums">
                    +{result.xpEarned}
                  </p>
                  <p className="text-xs text-slate-500">XP</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50 cursor-pointer"
                >
                  Back to lobby
                </button>
                <button
                  type="button"
                  onClick={handleReplay}
                  className="flex-1 py-3 rounded-xl bg-sky-500 text-white font-semibold text-sm hover:bg-sky-600 cursor-pointer"
                >
                  Play again
                </button>
              </div>
            </div>
          ) : (
            <div key={roundKey} className="animate-soft-pop">
              {gameId === 'mimic-party' && <MimicPartyGame onFinish={handleFinish} />}
              {gameId === 'whos-the-spy' && <WhosTheSpyGame onFinish={handleFinish} />}
              {gameId === 'bingo' && <BingoGame onFinish={handleFinish} />}
              {gameId === 'paint-to-hide' && <PaintToHideGame onFinish={handleFinish} />}
              {gameId === 'hide-and-seek' && <HideAndSeekGame onFinish={handleFinish} />}
              {gameId === 'truth-or-dare' && <TruthOrDareGame onFinish={handleFinish} />}
              {gameId === 'quiz-game' && <QuizGame onFinish={handleFinish} />}
              {gameId === 'word-battle' && <WordBattleGame onFinish={handleFinish} />}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
