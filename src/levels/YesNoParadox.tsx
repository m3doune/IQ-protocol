import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LevelProps } from '../types/LevelInterface';

interface Question {
  text: string;
  yesWins: boolean;
}

interface State {
  phase: 'intro' | 'playing' | 'result';
  currentQuestion: number;
  score: number;
  questionsAnswered: number;
}

const QUESTIONS: Question[] = [
  { text: 'Is 2 + 2 = 4?', yesWins: true },
  { text: 'Should you click YES?', yesWins: false },
  { text: 'Is the sky usually blue?', yesWins: true },
  { text: 'Is the answer to this question NO?', yesWins: true },
  { text: 'Should you ever click NO?', yesWins: false },
  { text: 'Are you currently clicking?', yesWins: false },
  { text: 'Is yes always correct?', yesWins: false },
  { text: 'The next answer should be YES', yesWins: false },
];

export const YesNoParadoxLevel: React.FC<LevelProps> = ({
  difficulty,
  onSuccess,
  onFailure,
  isMultiplayer,
  opponentState,
}) => {
  const [state, setState] = useState<State>({
    phase: 'intro',
    currentQuestion: 0,
    score: 0,
    questionsAnswered: 0,
  });

  const winScore = 5;

  useEffect(() => {
    const timer = setTimeout(() => {
      setState(prev => ({ ...prev, phase: 'playing' }));
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const handleAnswer = useCallback((answer: 'yes' | 'no') => {
    const question = QUESTIONS[state.currentQuestion];
    const isCorrect = (answer === 'yes') === question.yesWins;
    
    setState(prev => {
      const newScore = isCorrect ? prev.score + 1 : prev.score;
      const nextQ = prev.currentQuestion + 1;
      
      if (newScore >= winScore) {
        setTimeout(() => {
          onSuccess({
            time: Date.now(),
            moves: prev.questionsAnswered + 1,
            metadata: {
              finalScore: newScore,
              questionsAttempted: prev.questionsAnswered + 1,
              paradoxMastery: 100,
            },
          });
        }, 500);
        return { ...prev, score: newScore, questionsAnswered: prev.questionsAnswered + 1, phase: 'result' };
      }
      
      if (nextQ >= QUESTIONS.length) {
        setTimeout(() => {
          onFailure({
            time: Date.now(),
            moves: prev.questionsAnswered + 1,
            metadata: {
              finalScore: prev.score,
              questionsAttempted: QUESTIONS.length,
              paradoxMastery: (prev.score / winScore) * 100,
            },
          });
        }, 500);
        return { ...prev, questionsAnswered: prev.questionsAnswered + 1, phase: 'result' };
      }
      
      return { ...prev, score: newScore, currentQuestion: nextQ, questionsAnswered: prev.questionsAnswered + 1 };
    });
  }, [state.currentQuestion, state.questionsAnswered, onSuccess, onFailure]);

  const progress = (state.score / winScore) * 100;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-8">
      <div className="w-full max-w-2xl flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-light tracking-wider mb-1">THE YES/NO PARADOX</h2>
          <p className="clinical-text text-sm font-mono">PROTOCOL 01 // COGNITIVE FLEXIBILITY</p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-mono">{state.score}/{winScore}</div>
          <div className="text-xs clinical-text">CORRECT</div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {state.phase === 'intro' && (
          <motion.div key="intro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center">
            <p className="text-xl clinical-text mb-8">Answer the questions. Logic may betray you.</p>
            <div className="w-32 h-1 bg-clinical-800 rounded-full mx-auto overflow-hidden">
              <motion.div className="h-full bg-clinical-400" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 1 }} />
            </div>
          </motion.div>
        )}

        {state.phase === 'playing' && (
          <motion.div key="playing" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full max-w-xl text-center">
            <div className="clinical-panel p-8 mb-8">
              <p className="text-xl mb-8">{QUESTIONS[state.currentQuestion].text}</p>
              <div className="flex gap-4 justify-center">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => handleAnswer('yes')} className="px-12 py-4 bg-green-500/20 border-2 border-green-500 rounded text-green-400 hover:bg-green-500/30 transition-colors text-xl">YES</motion.button>
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => handleAnswer('no')} className="px-12 py-4 bg-red-500/20 border-2 border-red-500 rounded text-red-400 hover:bg-red-500/30 transition-colors text-xl">NO</motion.button>
              </div>
            </div>
            <div className="w-full h-2 bg-clinical-800 rounded-full overflow-hidden">
              <motion.div className="h-full bg-clinical-100" animate={{ width: `${progress}%` }} transition={{ duration: 0.3 }} />
            </div>
            <p className="text-xs clinical-text mt-4">Question {state.currentQuestion + 1} of {QUESTIONS.length}</p>
          </motion.div>
        )}

        {state.phase === 'result' && (
          <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
            <h3 className={`text-4xl font-light mb-4 ${state.score >= winScore ? 'text-green-400' : 'text-red-400'}`}>{state.score >= winScore ? 'PARADOX MASTERED' : 'LOGIC FAILED'}</h3>
            <p className="clinical-text mb-4">{state.score >= winScore ? 'You saw through the deception.' : 'The paradox defeated you.'}</p>
            <p className="clinical-text text-sm">Score: {state.score}/{winScore}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute bottom-8 clinical-panel px-4 py-2">
        <span className="text-xs clinical-text font-mono">DIFFICULTY: {difficulty}/10</span>
      </div>

      {isMultiplayer && opponentState && (
        <div className="absolute bottom-8 right-8 clinical-panel px-4 py-2">
          <span className="text-xs clinical-text font-mono">OPPONENT: {opponentState.progress}%</span>
        </div>
      )}
    </div>
  );
};