import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GameEngine } from './components/GameEngine';
import { usePlayer } from './hooks/usePlayer';
import { lobbyService, Lobby } from './services/lobbyService';
import { statsService, PlayerStats } from './services/statsService';
import { LevelPerformanceData } from './types/LevelInterface';
import { LEVEL_REGISTRY } from './types/LevelRegistry';

type View = 'home' | 'game' | 'lobbies' | 'stats' | 'about' | 'level-select';

function App() {
  const { playerId, playerName, updatePlayerName } = usePlayer();
  const [lobbyId, setLobbyId] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<View>('home');
  const [activeLobby, setActiveLobby] = useState<Lobby | null>(null);
  const [lobbies, setLobbies] = useState<Lobby[]>([]);
  const [playerStats, setPlayerStats] = useState<PlayerStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<string>('yes-no-paradox');

  // Load lobbies when viewing lobbies page
  useEffect(() => {
    if (currentView === 'lobbies' && playerId) {
      loadLobbies();
      const subscription = lobbyService.subscribeToLobbies((updatedLobbies) => {
        setLobbies(updatedLobbies);
      });
      return () => {
        subscription.unsubscribe();
      };
    }
  }, [currentView, playerId]);

  // Load player stats when viewing stats page
  useEffect(() => {
    if (currentView === 'stats' && playerId) {
      loadPlayerStats();
    }
  }, [currentView, playerId]);

  // Subscribe to lobby updates when in an active lobby
  useEffect(() => {
    if (activeLobby && currentView === 'lobbies') {
      const subscription = lobbyService.subscribeToLobby(activeLobby.id, (updatedLobby) => {
        setActiveLobby(updatedLobby);
      });
      return () => {
        subscription.unsubscribe();
      };
    }
  }, [activeLobby?.id, currentView]);

  const loadLobbies = async () => {
    setIsLoading(true);
    const data = await lobbyService.getActiveLobbies();
    setLobbies(data);
    setIsLoading(false);
  };

  const loadPlayerStats = async () => {
    if (!playerId) return;
    const stats = await statsService.getPlayerStats(playerId);
    setPlayerStats(stats);
  };

  const createLobby = async (levelId?: string) => {
    if (!playerId) return;
    setIsLoading(true);
    setError(null);
    
    const lobby = await lobbyService.createLobby(playerId, playerName, levelId || selectedLevel);
    if (lobby) {
      setActiveLobby(lobby);
      setLobbyId(lobby.id);
      setSelectedLevel(levelId || selectedLevel);
    } else {
      setError('Failed to create lobby');
    }
    setIsLoading(false);
  };

  const joinLobby = async (id: string) => {
    if (!playerId) return;
    setIsLoading(true);
    setError(null);

    const lobby = await lobbyService.joinLobby(id, playerId, playerName);
    if (lobby) {
      setActiveLobby(lobby);
      setLobbyId(lobby.id);
    } else {
      setError('Failed to join lobby. It may be full or no longer available.');
    }
    setIsLoading(false);
  };

  const leaveLobby = async () => {
    if (activeLobby) {
      // If host, delete the lobby; if guest, just leave
      if (activeLobby.host_id === playerId) {
        await lobbyService.deleteLobby(activeLobby.id);
      }
      setActiveLobby(null);
      setLobbyId(null);
      loadLobbies();
    }
  };

  const startGameFromLobby = async () => {
    if (activeLobby) {
      await lobbyService.updateLobbyStatus(activeLobby.id, 'playing');
      setCurrentView('game');
    }
  };

  const handleGameComplete = useCallback(async (result: { success: boolean; performance?: LevelPerformanceData }) => {
    // Record stats if we have performance data
    if (result.performance && playerId) {
      await statsService.recordGameResult(playerId, {
        level_id: 'rule-shifter',
        difficulty: 5,
        success: result.success,
        time: result.performance.time,
        moves: result.performance.moves,
        adaptability_score: result.performance.metadata?.adaptabilityScore,
        timestamp: new Date().toISOString(),
      }, result.performance);
    }

    // Update lobby status if multiplayer
    if (lobbyId && activeLobby) {
      await lobbyService.updateLobbyStatus(lobbyId, 'completed');
    }

    // Return to home after a delay
    setTimeout(() => {
      setCurrentView('home');
      setLobbyId(null);
      setActiveLobby(null);
    }, 2000);
  }, [playerId, lobbyId, activeLobby]);

  const renderContent = () => {
    switch (currentView) {
      case 'game':
        // Use lobby's selected level if in multiplayer, otherwise use selectedLevel
        const levelId = activeLobby?.selected_level_id || selectedLevel;
        return (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full max-w-6xl h-[700px]"
          >
            <GameEngine
              lobbyId={lobbyId}
              levelId={levelId}
              difficulty={5}
              onGameComplete={handleGameComplete}
            />
          </motion.div>
        );

      case 'lobbies':
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="text-center max-w-4xl w-full"
          >
            <h2 className="text-4xl font-light mb-8">Active Lobbies</h2>
            
            {error && (
              <div className="clinical-panel p-4 mb-6 border-red-500/50">
                <p className="text-red-400">{error}</p>
              </div>
            )}
            
            {activeLobby ? (
              <div className="clinical-panel p-6 mb-6 text-left">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl mb-2">Lobby: {activeLobby.id.slice(0, 8)}</h3>
                    <p className="clinical-text text-sm">Level: {LEVEL_REGISTRY[activeLobby.selected_level_id]?.name || activeLobby.selected_level_id}</p>
                    <p className="clinical-text text-sm">Difficulty: {activeLobby.difficulty}</p>
                  </div>
                  <span className={`px-3 py-1 rounded text-xs ${
                    activeLobby.status === 'waiting' ? 'bg-yellow-500/20 text-yellow-400' :
                    activeLobby.status === 'playing' ? 'bg-green-500/20 text-green-400' :
                    'bg-gray-500/20 text-gray-400'
                  }`}>
                    {activeLobby.status.toUpperCase()}
                  </span>
                </div>

                <div className="space-y-2 mb-6">
                  <div className="flex justify-between">
                    <span className="clinical-text">Host:</span>
                    <span>{activeLobby.host_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="clinical-text">Guest:</span>
                    <span>{activeLobby.guest_name || 'Waiting...'}</span>
                  </div>
                </div>

                <div className="flex gap-4">
                  {activeLobby.host_id === playerId && activeLobby.guest_id && (
                    <button
                      onClick={startGameFromLobby}
                      className="flex-1 px-6 py-3 bg-clinical-100 text-clinical-950 rounded hover:bg-white transition-colors"
                    >
                      START GAME
                    </button>
                  )}
                  {activeLobby.host_id !== playerId && activeLobby.guest_id === playerId && (
                    <div className="flex-1 clinical-panel p-3 text-center">
                      <span className="clinical-text">Waiting for host to start...</span>
                    </div>
                  )}
                  <button
                    onClick={leaveLobby}
                    className="px-6 py-3 border border-red-600 text-red-400 rounded hover:bg-red-600/20 transition-colors"
                  >
                    LEAVE
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="clinical-panel p-6 mb-6 text-left w-full max-w-2xl">
                  <h3 className="text-lg mb-4">Select Protocol for Lobby</h3>
                  <div className="grid grid-cols-1 gap-3">
                    {Object.values(LEVEL_REGISTRY).map((level) => (
                      <div
                        key={level.id}
                        className={`p-3 rounded cursor-pointer transition-all ${
                          selectedLevel === level.id
                            ? 'bg-clinical-700 border border-clinical-500'
                            : 'bg-clinical-900/50 hover:bg-clinical-800/50'
                        }`}
                        onClick={() => setSelectedLevel(level.id)}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${
                            selectedLevel === level.id
                              ? 'bg-green-400 border-green-400'
                              : 'border-clinical-600'
                          }`}>
                            {selectedLevel === level.id && (
                              <div className="w-full h-full flex items-center justify-center">
                                <div className="w-2 h-2 bg-clinical-950 rounded-full" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1">
                            <p className="font-medium">{level.name}</p>
                            <p className="clinical-text text-xs">{level.description}</p>
                          </div>
                          <span className="text-xs clinical-text uppercase px-2 py-1 bg-clinical-800 rounded">
                            {level.category}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => createLobby(selectedLevel)}
                  disabled={isLoading}
                  className="px-8 py-4 bg-clinical-100 text-clinical-950 font-medium rounded hover:bg-white transition-colors mb-8 disabled:opacity-50"
                >
                  {isLoading ? 'CREATING...' : `CREATE ${LEVEL_REGISTRY[selectedLevel]?.name.toUpperCase()} LOBBY`}
                </button>

                <div className="clinical-panel p-6 mb-8 w-full max-w-2xl">
                  <h3 className="text-lg mb-4 text-left">Available Lobbies</h3>
                  {isLoading ? (
                    <p className="clinical-text">Loading...</p>
                  ) : lobbies.length === 0 ? (
                    <p className="clinical-text">No active lobbies. Create one to start playing!</p>
                  ) : (
                    <div className="space-y-2">
                      {lobbies.map((lobby) => (
                        <div
                          key={lobby.id}
                          className="flex justify-between items-center p-3 bg-clinical-900/50 rounded hover:bg-clinical-800/50 transition-colors"
                        >
                          <div className="text-left">
                            <p className="font-medium">{lobby.host_name}'s Lobby</p>
                            <p className="clinical-text text-xs">
                              {LEVEL_REGISTRY[lobby.selected_level_id]?.name || lobby.selected_level_id} • Difficulty {lobby.difficulty}
                            </p>
                          </div>
                          <button
                            onClick={() => joinLobby(lobby.id)}
                            disabled={isLoading}
                            className="px-4 py-2 bg-clinical-700 rounded hover:bg-clinical-600 transition-colors text-sm"
                          >
                            JOIN
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="clinical-panel p-6 text-left">
                  <h3 className="text-lg mb-4">Join by ID</h3>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter lobby ID"
                      className="flex-1 px-4 py-2 bg-clinical-900 border border-clinical-700 rounded text-clinical-100 placeholder-clinical-600"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          joinLobby((e.target as HTMLInputElement).value);
                        }
                      }}
                    />
                    <button
                      onClick={() => {
                        const input = document.querySelector('input') as HTMLInputElement;
                        if (input?.value) joinLobby(input.value);
                      }}
                      disabled={isLoading}
                      className="px-6 py-2 border border-clinical-600 rounded hover:border-clinical-400 transition-colors"
                    >
                      Join
                    </button>
                  </div>
                </div>
              </>
            )}

            <button
              onClick={() => setCurrentView('home')}
              className="mt-8 text-clinical-400 hover:text-clinical-100 transition-colors"
            >
              ← Back to Home
            </button>
          </motion.div>
        );

      case 'stats':
        const recentPerformance = playerId ? statsService.getRecentPerformance(playerId) : null;
        const winRate = playerStats ? statsService.calculateWinRate(playerStats) : 0;
        
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="text-center max-w-2xl w-full"
          >
            <h2 className="text-4xl font-light mb-8">Subject Statistics</h2>
            
            {playerStats ? (
              <div className="space-y-6">
                <div className="clinical-panel p-6">
                  <h3 className="text-xl mb-4">Overall Performance</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <div className="text-3xl font-mono">{playerStats.total_games}</div>
                      <div className="clinical-text text-sm">Total Games</div>
                    </div>
                    <div>
                      <div className="text-3xl font-mono text-green-400">{winRate}%</div>
                      <div className="clinical-text text-sm">Win Rate</div>
                    </div>
                    <div>
                      <div className="text-3xl font-mono">{playerStats.avg_adaptability_score.toFixed(1)}</div>
                      <div className="clinical-text text-sm">Avg Adaptability</div>
                    </div>
                  </div>
                </div>

                {recentPerformance && recentPerformance.last10Games > 0 && (
                  <div className="clinical-panel p-6">
                    <h3 className="text-xl mb-4">Recent Performance (Last 10)</h3>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <div className="text-3xl font-mono">{recentPerformance.last10Games}%</div>
                        <div className="clinical-text text-sm">Win Rate</div>
                      </div>
                      <div>
                        <div className="text-3xl font-mono">{recentPerformance.averageTime}s</div>
                        <div className="clinical-text text-sm">Avg Time</div>
                      </div>
                      <div>
                        <div className="text-3xl font-mono">{recentPerformance.bestAdaptability}</div>
                        <div className="clinical-text text-sm">Best Adaptability</div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="clinical-panel p-6 text-left">
                  <h3 className="text-xl mb-4">Subject Profile</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="clinical-text">ID:</span>
                      <span className="font-mono text-sm">{playerId?.slice(0, 16)}...</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="clinical-text">Name:</span>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={playerName}
                          onChange={(e) => updatePlayerName(e.target.value)}
                          className="px-2 py-1 bg-clinical-900 border border-clinical-700 rounded text-right text-sm"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="clinical-panel p-8">
                <p className="clinical-text mb-4">No statistics available yet.</p>
                <p className="clinical-text text-sm">Play your first game to see your performance metrics.</p>
                <button
                  onClick={() => setCurrentView('game')}
                  className="mt-6 px-6 py-3 bg-clinical-100 text-clinical-950 rounded hover:bg-white transition-colors"
                >
                  PLAY NOW
                </button>
              </div>
            )}
            
            <button
              onClick={() => setCurrentView('home')}
              className="mt-8 text-clinical-400 hover:text-clinical-100 transition-colors"
            >
              ← Back to Home
            </button>
          </motion.div>
        );

      case 'about':
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="text-center max-w-2xl"
          >
            <h2 className="text-4xl font-light mb-8">About The Protocol</h2>
            <div className="clinical-panel p-8 text-left space-y-4">
              <p className="clinical-text">
                The Protocol is a synchronous multiplayer IQ game designed to test cognitive adaptability,
                pattern recognition, and out-of-the-box thinking.
              </p>
              <p className="clinical-text">
                Each puzzle is designed with hidden mechanics that shift based on player behavior,
                requiring constant adaptation and strategic thinking.
              </p>
              <p className="clinical-text">
                Built with React, TypeScript, Supabase, and Framer Motion.
              </p>
            </div>
            <button
              onClick={() => setCurrentView('home')}
              className="mt-8 text-clinical-400 hover:text-clinical-100 transition-colors"
            >
              ← Back to Home
            </button>
          </motion.div>
        );

      case 'level-select':
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="text-center max-w-3xl"
          >
            <h2 className="text-4xl font-light mb-8">Select Protocol</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {Object.values(LEVEL_REGISTRY).map((level) => (
                <motion.div
                  key={level.id}
                  whileHover={{ scale: 1.02 }}
                  className={`clinical-panel p-6 text-left cursor-pointer transition-all ${
                    selectedLevel === level.id 
                      ? 'border-clinical-400 bg-clinical-800/50' 
                      : 'hover:border-clinical-600'
                  }`}
                  onClick={() => setSelectedLevel(level.id)}
                >
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-xl font-medium">{level.name}</h3>
                    <span className="text-xs clinical-text uppercase px-2 py-1 bg-clinical-800 rounded">
                      {level.category}
                    </span>
                  </div>
                  <p className="clinical-text text-sm mb-4">{level.description}</p>
                  <div className="flex items-center gap-2">
                    <div className={`w-4 h-4 rounded-full border-2 ${
                      selectedLevel === level.id 
                        ? 'bg-green-400 border-green-400' 
                        : 'border-clinical-600'
                    }`}>
                      {selectedLevel === level.id && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="w-full h-full flex items-center justify-center"
                        >
                          <div className="w-2 h-2 bg-clinical-950 rounded-full" />
                        </motion.div>
                      )}
                    </div>
                    <span className="text-sm">
                      {selectedLevel === level.id ? 'SELECTED' : 'CLICK TO SELECT'}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="flex gap-4 justify-center">
              <button
                onClick={() => setCurrentView('home')}
                className="px-6 py-3 border border-clinical-600 text-clinical-300 rounded hover:border-clinical-400 transition-colors"
              >
                BACK
              </button>
              <button
                onClick={() => {
                  setLobbyId(null);
                  setActiveLobby(null);
                  setCurrentView('game');
                }}
                className="px-8 py-3 bg-clinical-100 text-clinical-950 font-medium rounded hover:bg-white transition-colors"
              >
                START {LEVEL_REGISTRY[selectedLevel]?.name.toUpperCase()}
              </button>
            </div>
          </motion.div>
        );

      default: // home
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="text-center max-w-2xl"
          >
            <h2 className="text-5xl font-light mb-4 tracking-tight">
              IQ Research Platform
            </h2>
            <p className="clinical-text text-lg mb-8">
              Synchronous multiplayer cognitive testing through adaptive puzzle protocols.
            </p>

            {playerId && (
              <p className="clinical-text text-sm mb-6 font-mono">
                Welcome, {playerName}
              </p>
            )}

            <div className="flex gap-4 justify-center mb-6">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setLobbyId(null);
                  setActiveLobby(null);
                  setCurrentView('level-select');
                }}
                className="px-8 py-4 bg-clinical-100 text-clinical-950 font-medium rounded
                  hover:bg-white transition-colors"
              >
                SINGLE PLAYER
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setCurrentView('lobbies')}
                className="px-8 py-4 border border-clinical-600 text-clinical-300 font-medium rounded
                  hover:border-clinical-400 hover:text-clinical-100 transition-colors"
              >
                MULTIPLAYER
              </motion.button>
            </div>

            <div className="clinical-panel p-4 mb-8">
              <p className="clinical-text text-sm">
                Selected: <span className="text-clinical-100 font-medium">{LEVEL_REGISTRY[selectedLevel]?.name}</span>
              </p>
            </div>

            <div className="mt-12 grid grid-cols-3 gap-6 text-left">
              <div className="clinical-panel p-4">
                <div className="text-2xl mb-2">01</div>
                <h3 className="font-medium mb-1">Adaptive Rules</h3>
                <p className="clinical-text text-sm">Puzzles that evolve based on your behavior.</p>
              </div>
              <div className="clinical-panel p-4">
                <div className="text-2xl mb-2">02</div>
                <h3 className="font-medium mb-1">Real-time Sync</h3>
                <p className="clinical-text text-sm">Compete with others in synchronized sessions.</p>
              </div>
              <div className="clinical-panel p-4">
                <div className="text-2xl mb-2">03</div>
                <h3 className="font-medium mb-1">Track Progress</h3>
                <p className="clinical-text text-sm">Monitor your adaptability and improvement.</p>
              </div>
            </div>
          </motion.div>
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-clinical-800/50 px-8 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div 
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => setCurrentView('home')}
          >
            <div className="w-8 h-8 border border-clinical-400 rounded flex items-center justify-center">
              <span className="text-clinical-400 font-mono text-sm">P</span>
            </div>
            <h1 className="text-xl font-light tracking-widest">THE PROTOCOL</h1>
          </div>
          <nav className="flex gap-6 text-sm clinical-text">
            <span 
              className="hover:text-clinical-100 cursor-pointer transition-colors"
              onClick={() => setCurrentView('lobbies')}
            >
              LOBBIES
            </span>
            <span 
              className="hover:text-clinical-100 cursor-pointer transition-colors"
              onClick={() => setCurrentView('stats')}
            >
              STATS
            </span>
            <span 
              className="hover:text-clinical-100 cursor-pointer transition-colors"
              onClick={() => setCurrentView('about')}
            >
              ABOUT
            </span>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-8">
        <AnimatePresence mode="wait">
          {renderContent()}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t border-clinical-800/50 px-8 py-4 text-center">
        <p className="clinical-text text-xs">
          The Protocol v1.0 • Built with React, Supabase & Framer Motion
        </p>
      </footer>
    </div>
  );
}

export default App;