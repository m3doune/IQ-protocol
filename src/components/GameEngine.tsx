import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LevelPerformanceData } from '../types/LevelInterface';
import { getLevel } from '../types/LevelRegistry';
import { useMultiplayerGame } from '../hooks/useMultiplayerGame';

interface GameEngineProps {
  lobbyId: string | null;
  levelId: string;
  difficulty?: number;
  onGameComplete?: (result: { success: boolean; performance?: LevelPerformanceData }) => void;
}

export const GameEngine: React.FC<GameEngineProps> = ({
  lobbyId,
  levelId,
  difficulty = 5,
  onGameComplete,
}) => {
  const [gameResult, setGameResult] = useState<'playing' | 'success' | 'failure'>('playing');
  const [performanceData, setPerformanceData] = useState<LevelPerformanceData | null>(null);
  
  const { 
    gameState, 
    isConnected, 
    myPlayerId, 
    completeLevel,
  } = useMultiplayerGame(lobbyId);

  const levelDef = getLevel(levelId);

  const handleSuccess = useCallback((performance: LevelPerformanceData) => {
    setPerformanceData(performance);
    setGameResult('success');
    
    if (lobbyId) {
      completeLevel(performance);
    }
    
    onGameComplete?.({ success: true, performance });
  }, [lobbyId, completeLevel, onGameComplete]);

  const handleFailure = useCallback((performance?: LevelPerformanceData) => {
    setPerformanceData(performance || null);
    setGameResult('failure');
    onGameComplete?.({ success: false, performance });
  }, [onGameComplete]);

  // Get opponent state for multiplayer
  const opponentState = React.useMemo(() => {
    if (!gameState || !lobbyId) return null;
    
    const opponentId = Object.keys(gameState.players).find(
      id => id !== myPlayerId
    );
    
    if (!opponentId) return null;
    
    const opponent = gameState.players[opponentId];
    const opponentStateData = opponent?.state as { progress?: number } | undefined;
    return {
      progress: opponentStateData?.progress || 0,
      lastActivity: Date.now(),
      state: opponent?.state,
    };
  }, [gameState, myPlayerId, lobbyId]);

  if (!levelDef) {
    return (
      <div className="clinical-panel p-8 text-center">
        <h2 className="text-xl text-red-400 mb-2">Level Not Found</h2>
        <p className="clinical-text">ID: {levelId}</p>
      </div>
    );
  }

  const LevelComponent = levelDef.component;

  // Helper to format time
  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const remainingMs = ms % 1000;
    return `${seconds}.${remainingMs.toString().padStart(3, '0')}s`;
  };

  return (
    <div className="relative w-full h-full min-h-[600px]">
      {/* Connection Status */}
      {lobbyId && (
        <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
          <span className="text-xs clinical-text font-mono">
            {isConnected ? 'CONNECTED' : 'CONNECTING...'}
          </span>
        </div>
      )}

      {/* Multiplayer: Opponent Progress */}
      {lobbyId && opponentState && (
        <motion.div 
          className="absolute top-4 left-4 clinical-panel px-4 py-2 z-10"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <span className="text-xs clinical-text font-mono">SUBJECT B</span>
          <div className="w-32 h-1 bg-clinical-800 rounded-full mt-1 overflow-hidden">
            <motion.div 
              className="h-full bg-clinical-400"
              animate={{ width: `${opponentState.progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </motion.div>
      )}

      {/* Level Container */}
      <AnimatePresence mode="wait">
        {gameResult === 'playing' ? (
          <motion.div
            key="level"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full h-full"
          >
            <LevelComponent
              difficulty={difficulty}
              onSuccess={handleSuccess}
              onFailure={handleFailure}
              isMultiplayer={!!lobbyId}
              opponentState={opponentState}
            />
          </motion.div>
        ) : (
          <motion.div
            key="result"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center h-full clinical-panel p-12"
          >
            <h2 className={`text-4xl font-light mb-4 ${
              gameResult === 'success' ? 'text-green-400' : 'text-red-400'
            }`}>
              {gameResult === 'success' ? 'PROTOCOL COMPLETE' : 'PROTOCOL FAILED'}
            </h2>
            
            {/* Performance Score Display */}
            {performanceData && (
              <div className="w-full max-w-md mt-6 mb-8">
                <div className="clinical-panel p-6 bg-clinical-900/50">
                  <h3 className="text-lg font-medium mb-4 text-center">Performance Metrics</h3>
                  
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="text-center">
                      <div className="text-3xl font-mono text-clinical-100">
                        {formatTime(performanceData.time)}
                      </div>
                      <div className="text-xs clinical-text uppercase mt-1">Time</div>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-mono text-clinical-100">
                        {performanceData.moves}
                      </div>
                      <div className="text-xs clinical-text uppercase mt-1">Moves</div>
                    </div>
                  </div>
                  
                  {/* Additional Metadata */}
                  {performanceData.metadata && Object.keys(performanceData.metadata).length > 0 && (
                    <div className="border-t border-clinical-700 pt-4 mt-4">
                      <div className="grid grid-cols-2 gap-3">
                        {Object.entries(performanceData.metadata).map(([key, value]) => (
                          <div key={key} className="text-center">
                            <div className="text-xl font-mono text-clinical-100">
                              {typeof value === 'number' && value > 1000 
                                ? `${Math.round(value / 1000)}s`
                                : typeof value === 'number' 
                                  ? value.toFixed(1)
                                  : value
                              }
                            </div>
                            <div className="text-xs clinical-text uppercase mt-1">
                              {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            <p className="clinical-text text-center">
              {gameResult === 'success' 
                ? 'Subject demonstrated adequate adaptability.' 
                : 'Subject failed to meet baseline criteria.'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};