import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LevelProps } from '../types/LevelInterface';

interface ReactionState {
  phase: 'waiting' | 'ready' | 'react' | 'tooEarly' | 'result';
  startTime: number;
  reactionTime: number;
  round: number;
  scores: number[];
}

export const ReactionProtocolLevel: React.FC<LevelProps> = ({
  difficulty,
  onSuccess,
  onFailure,
  isMultiplayer,
  opponentState,
}) => {
  const [state, setState] = useState<ReactionState>({
    phase: 'waiting',
    startTime: 0,
    reactionTime: 0,
    round: 1,
    scores: [],
  });

  const [gameTime, setGameTime] = useState(0);
  const [totalClicks, setTotalClicks] = useState(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const gameStartRef = useRef(Date.now());

  // Game configuration based on difficulty (1-10)
  const config = {
    totalRounds: 5,
    minDelay: Math.max(1000, 3000 - difficulty * 200),
    maxDelay: Math.max(2000, 5000 - difficulty * 300),
    targetTime: Math.max(200, 600 - difficulty * 30), // Target reaction time in ms
    gameDuration: 60000,
  };

  // Game timer
  useEffect(() => {
    const timer = setInterval(() => {
      setGameTime(Date.now() - gameStartRef.current);
    }, 100);

    return () => clearInterval(timer);
  }, []);

  // Check timeout
  useEffect(() => {
    if (gameTime >= config.gameDuration && state.scores.length < config.totalRounds) {
      const avgReaction = state.scores.length > 0
        ? state.scores.reduce((a, b) => a + b, 0) / state.scores.length
        : 0;
      const fastest = state.scores.length > 0 ? Math.min(...state.scores) : 0;

      onFailure({
        time: gameTime,
        moves: totalClicks,
        metadata: {
          averageReactionTime: avgReaction,
          fastestReaction: fastest,
          roundsCompleted: state.scores.length,
          accuracy: state.scores.length > 0
            ? (state.scores.filter(s => s <= config.targetTime).length / state.scores.length) * 100
            : 0,
          targetTime: config.targetTime,
        },
      });
    }
  }, [gameTime, state.scores.length, totalClicks, config.targetTime, onFailure]);

  const startRound = useCallback(() => {
    setState(prev => ({ ...prev, phase: 'ready' }));

    const delay = Math.random() * (config.maxDelay - config.minDelay) + config.minDelay;

    timeoutRef.current = setTimeout(() => {
      setState(prev => ({
        ...prev,
        phase: 'react',
        startTime: Date.now(),
      }));
    }, delay);
  }, [config.minDelay, config.maxDelay]);

  const handleClick = useCallback(() => {
    setTotalClicks(prev => prev + 1);

    if (state.phase === 'ready') {
      // Clicked too early
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      setState(prev => ({ ...prev, phase: 'tooEarly' }));
      setTimeout(() => {
        startRound();
      }, 1000);
    } else if (state.phase === 'react') {
      // Valid reaction
      const reactionTime = Date.now() - state.startTime;
      const newScores = [...state.scores, reactionTime];

      setState(prev => ({
        ...prev,
        phase: 'result',
        reactionTime,
        scores: newScores,
      }));

      // Check if game complete
      if (newScores.length >= config.totalRounds) {
        const avgReaction = newScores.reduce((a, b) => a + b, 0) / newScores.length;
        const fastest = Math.min(...newScores);

        // Success if average is under target time
        const performanceData = {
          time: gameTime,
          moves: totalClicks + 1,
          metadata: {
            averageReactionTime: avgReaction,
            fastestReaction: fastest,
            roundsCompleted: newScores.length,
            accuracy: (newScores.filter(s => s <= config.targetTime).length / newScores.length) * 100,
            targetTime: config.targetTime,
          },
        };

        if (avgReaction <= config.targetTime * 1.5) {
          onSuccess(performanceData);
        } else {
          onFailure(performanceData);
        }
      } else {
        // Next round
        setTimeout(() => {
          setState(prev => ({ ...prev, round: prev.round + 1 }));
          startRound();
        }, 1500);
      }
    }
  }, [state.phase, state.startTime, state.scores, config.totalRounds, config.targetTime, gameTime, totalClicks, onSuccess, onFailure, startRound]);

  // Start first round
  useEffect(() => {
    const timer = setTimeout(() => {
      startRound();
    }, 1500);
    return () => clearTimeout(timer);
  }, [startRound]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const avgScore = state.scores.length > 0
    ? Math.round(state.scores.reduce((a, b) => a + b, 0) / state.scores.length)
    : 0;

  const bestScore = state.scores.length > 0
    ? Math.min(...state.scores)
    : 0;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-8">
      {/* Header */}
      <div className="w-full max-w-4xl flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-light tracking-wider mb-1">REACTION PROTOCOL</h2>
          <p className="clinical-text text-sm font-mono">PROTOCOL 02 // REFLEX TEST</p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-mono">{state.round}/{config.totalRounds}</div>
          <div className="text-xs clinical-text">ROUNDS</div>
        </div>
      </div>

      {/* Stats */}
      <div className="w-full max-w-4xl grid grid-cols-3 gap-4 mb-8">
        <div className="clinical-panel p-4 text-center">
          <div className="text-2xl font-mono">{avgScore}</div>
          <div className="text-xs clinical-text">AVG MS</div>
        </div>
        <div className="clinical-panel p-4 text-center">
          <div className="text-2xl font-mono text-green-400">{bestScore}</div>
          <div className="text-xs clinical-text">BEST MS</div>
        </div>
        <div className="clinical-panel p-4 text-center">
          <div className="text-2xl font-mono">{Math.max(0, Math.ceil((config.gameDuration - gameTime) / 1000))}</div>
          <div className="text-xs clinical-text">TIME LEFT</div>
        </div>
      </div>

      {/* Score History */}
      {state.scores.length > 0 && (
        <div className="flex gap-2 mb-8">
          {state.scores.map((score, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`w-12 h-12 rounded flex items-center justify-center text-sm font-mono
                ${score <= config.targetTime ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}
              `}
            >
              {score}
            </motion.div>
          ))}
        </div>
      )}

      {/* Main Action Area */}
      <div className="mb-8">
        <AnimatePresence mode="wait">
          {state.phase === 'waiting' && (
            <motion.div
              key="waiting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="clinical-panel p-12 text-center"
            >
              <p className="text-xl clinical-text">Get ready...</p>
            </motion.div>
          )}

          {state.phase === 'ready' && (
            <motion.button
              key="ready"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              onClick={handleClick}
              className="w-64 h-64 rounded-full bg-clinical-800 border-4 border-clinical-600
                flex items-center justify-center cursor-pointer hover:border-clinical-500
                transition-all active:scale-95"
            >
              <span className="text-2xl clinical-text">WAIT...</span>
            </motion.button>
          )}

          {state.phase === 'react' && (
            <motion.button
              key="react"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleClick}
              className="w-64 h-64 rounded-full bg-green-500 border-4 border-green-400
                flex items-center justify-center cursor-pointer shadow-[0_0_60px_rgba(34,197,94,0.5)]
                transition-all active:scale-95 animate-pulse"
            >
              <span className="text-2xl font-bold text-clinical-950">CLICK!</span>
            </motion.button>
          )}

          {state.phase === 'tooEarly' && (
            <motion.div
              key="tooEarly"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-64 h-64 rounded-full bg-red-500/20 border-4 border-red-500
                flex items-center justify-center"
            >
              <span className="text-xl text-red-400">TOO EARLY!</span>
            </motion.div>
          )}

          {state.phase === 'result' && (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className={`w-64 h-64 rounded-full border-4 flex flex-col items-center justify-center
                ${state.reactionTime <= config.targetTime
                  ? 'bg-green-500/20 border-green-500'
                  : 'bg-yellow-500/20 border-yellow-500'}
              `}
            >
              <span className="text-4xl font-mono mb-2">{state.reactionTime}ms</span>
              <span className={`text-sm ${state.reactionTime <= config.targetTime ? 'text-green-400' : 'text-yellow-400'}`}>
                {state.reactionTime <= config.targetTime ? 'EXCELLENT' : 'GOOD'}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Instructions */}
      <div className="mt-8 text-center max-w-md">
        <p className="clinical-text text-sm">
          Click when the circle turns <span className="text-green-400">GREEN</span>.
          Don't click too early! Complete {config.totalRounds} rounds with an average under {Math.round(config.targetTime * 1.5)}ms.
        </p>
      </div>

      {/* Difficulty Indicator */}
      <div className="absolute bottom-8 right-8 clinical-panel px-4 py-2">
        <span className="text-xs clinical-text font-mono">
          DIFFICULTY: {difficulty}/10
        </span>
      </div>

      {/* Opponent Indicator */}
      {isMultiplayer && opponentState && (
        <div className="absolute bottom-8 left-8 clinical-panel px-4 py-2">
          <span className="text-xs clinical-text font-mono">
            OPPONENT PROGRESS: {opponentState.progress.toFixed(0)}%
          </span>
        </div>
      )}
    </div>
  );
};