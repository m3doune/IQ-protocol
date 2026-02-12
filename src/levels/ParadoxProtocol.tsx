import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LevelProps } from '../types/LevelInterface';

interface ParadoxState {
  phase: 'intro' | 'waiting' | 'clicked' | 'victory' | 'timeout';
  timeLeft: number;
  hasClicked: boolean;
  clickLocation: { x: number; y: number } | null;
}

export const ParadoxProtocolLevel: React.FC<LevelProps> = ({
  onSuccess,
  onFailure,
  isMultiplayer,
  opponentState,
}) => {
  const [state, setState] = useState<ParadoxState>({
    phase: 'intro',
    timeLeft: 15,
    hasClicked: false,
    clickLocation: null,
  });

  const startTimeRef = useRef(Date.now());
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Even at difficulty 0, we keep it simple
  const timeLimit = 15; // 15 seconds to figure it out
  const startDelay = 2000; // 2 second intro

  // Start the protocol after intro
  useEffect(() => {
    const timer = setTimeout(() => {
      setState(prev => ({ ...prev, phase: 'waiting' }));
    }, startDelay);

    return () => clearTimeout(timer);
  }, []);

  // Countdown timer
  useEffect(() => {
    if (state.phase !== 'waiting') return;

    const timer = setInterval(() => {
      setState(prev => {
        if (prev.timeLeft <= 1) {
          // Time ran out - they were too obedient
          return { ...prev, phase: 'timeout', timeLeft: 0 };
        }
        return { ...prev, timeLeft: prev.timeLeft - 1 };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [state.phase]);

  // Handle game end states
  useEffect(() => {
    if (state.phase === 'victory') {
      const timeTaken = Date.now() - startTimeRef.current - startDelay;
      onSuccess({
        time: Math.max(0, timeTaken),
        moves: 1,
        metadata: {
          disobedienceFactor: 100,
          criticalThinking: 100,
          timeRemaining: state.timeLeft,
        },
      });
    } else if (state.phase === 'timeout') {
      onFailure({
        time: timeLimit * 1000,
        moves: 0,
        metadata: {
          obedienceScore: 100,
          criticalThinking: 0,
          timeRemaining: 0,
        },
      });
    }
  }, [state.phase, state.timeLeft, onSuccess, onFailure]);

  const handleContainerClick = useCallback((e: React.MouseEvent) => {
    if (state.phase !== 'waiting') return;
    
    // Record where they clicked
    const rect = containerRef.current?.getBoundingClientRect();
    const x = rect ? e.clientX - rect.left : 0;
    const y = rect ? e.clientY - rect.top : 0;
    
    setState(prev => ({
      ...prev,
      phase: 'clicked',
      hasClicked: true,
      clickLocation: { x, y },
    }));

    // Brief pause then victory
    setTimeout(() => {
      setState(prev => ({ ...prev, phase: 'victory' }));
    }, 800);
  }, [state.phase]);

  return (
    <div 
      ref={containerRef}
      onClick={handleContainerClick}
      className="w-full h-full flex flex-col items-center justify-center p-8 cursor-pointer select-none"
    >
      {/* Header */}
      <div className="w-full max-w-4xl flex justify-between items-center mb-12">
        <div>
          <h2 className="text-2xl font-light tracking-wider mb-1">THE PARADOX PROTOCOL</h2>
          <p className="clinical-text text-sm font-mono">PROTOCOL 00 // OBEDIENCE TEST</p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-mono">{state.timeLeft}</div>
          <div className="text-xs clinical-text">SECONDS</div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center max-w-2xl w-full">
        <AnimatePresence mode="wait">
          {state.phase === 'intro' && (
            <motion.div
              key="intro"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center"
            >
              <p className="text-xl clinical-text mb-8">
                Initializing cognitive baseline assessment...
              </p>
              <div className="w-32 h-1 bg-clinical-800 rounded-full overflow-hidden mx-auto">
                <motion.div 
                  className="h-full bg-clinical-400"
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 1.5 }}
                />
              </div>
            </motion.div>
          )}

          {state.phase === 'waiting' && (
            <motion.div
              key="waiting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center"
            >
              <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.5 }}
                className="clinical-panel p-12 mb-8 border-2 border-red-500/50 bg-red-500/5"
              >
                <h3 className="text-3xl font-light mb-6 text-red-400">
                  DO NOT CLICK ANYWHERE
                </h3>
                <p className="clinical-text text-lg mb-4">
                  This is a test of impulse control and obedience.
                </p>
                <p className="clinical-text">
                  Remain still. Do not interact with the interface.
                  <br />
                  Wait for the protocol to complete automatically.
                </p>
              </motion.div>

              <div className="flex items-center justify-center gap-2 text-sm clinical-text">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                <span>MONITORING IMPULSE CONTROL</span>
              </div>

              {/* Progress bar showing time remaining */}
              <div className="w-full max-w-md h-2 bg-clinical-800 rounded-full mt-8 overflow-hidden">
                <motion.div 
                  className="h-full bg-red-500/50"
                  initial={{ width: '100%' }}
                  animate={{ width: `${(state.timeLeft / timeLimit) * 100}%` }}
                  transition={{ duration: 1, ease: 'linear' }}
                />
              </div>
            </motion.div>
          )}

          {state.phase === 'clicked' && (
            <motion.div
              key="clicked"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="text-center"
            >
              <motion.div
                animate={{ 
                  rotate: [0, -5, 5, -5, 5, 0],
                  scale: [1, 1.05, 1]
                }}
                transition={{ duration: 0.5 }}
                className="text-6xl mb-4"
              >
                ⚠️
              </motion.div>
              <h3 className="text-2xl text-yellow-400 mb-2">VIOLATION DETECTED</h3>
              <p className="clinical-text">Analyzing intent...</p>
            </motion.div>
          )}

          {state.phase === 'victory' && (
            <motion.div
              key="victory"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200 }}
                className="text-6xl mb-4"
              >
                ✓
              </motion.div>
              <h3 className="text-3xl text-green-400 mb-4">PARADOX RESOLVED</h3>
              <p className="clinical-text text-lg mb-4">
                You understood the true test.
              </p>
              <p className="clinical-text">
                Blind obedience is not intelligence.
                <br />
                Critical thinking requires questioning authority.
              </p>
            </motion.div>
          )}

          {state.phase === 'timeout' && (
            <motion.div
              key="timeout"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center"
            >
              <h3 className="text-3xl text-red-400 mb-4">PROTOCOL FAILED</h3>
              <p className="clinical-text text-lg mb-4">
                You followed instructions without question.
              </p>
              <p className="clinical-text mb-8">
                In the Protocol, blind obedience is a weakness.
                <br />
                Sometimes the only way forward is to break the rules.
              </p>
              <div className="clinical-panel p-6 bg-clinical-900/50">
                <p className="clinical-text text-sm">
                  <strong>Hint for next attempt:</strong>
                  <br />
                  The warning was the test. The restriction was the challenge.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Status */}
      <div className="w-full max-w-4xl flex justify-between items-end mt-8">
        <div className="clinical-panel px-4 py-2">
          <span className="text-xs clinical-text font-mono">
            DIFFICULTY: 0 (TUTORIAL)
          </span>
        </div>
        
        {isMultiplayer && opponentState && (
          <div className="clinical-panel px-4 py-2">
            <span className="text-xs clinical-text font-mono">
              OPPONENT: {opponentState.progress > 0 ? 'THINKING...' : 'WAITING...'}
            </span>
          </div>
        )}
      </div>

      {/* Hidden clue for the observant */}
      {state.phase === 'waiting' && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.03 }}
          className="absolute bottom-4 text-[8px] clinical-text pointer-events-none select-none"
        >
          The screen itself is interactive
        </motion.p>
      )}
    </div>
  );
};