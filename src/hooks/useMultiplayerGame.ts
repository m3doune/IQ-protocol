import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { GameState, GameEvent, LevelPerformanceData } from '../types/LevelInterface';

interface UseMultiplayerGameReturn {
  gameState: GameState | null;
  isConnected: boolean;
  myPlayerId: string;
  completeLevel: (performance: LevelPerformanceData) => void;
}

export const useMultiplayerGame = (lobbyId: string | null): UseMultiplayerGameReturn => {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const myPlayerId = useRef<string>(`player_${Math.random().toString(36).substr(2, 9)}`);

  useEffect(() => {
    if (!lobbyId) return;

    const channel = supabase.channel(`lobby:${lobbyId}`, {
      config: {
        broadcast: { self: true },
      },
    });

    channelRef.current = channel;

    // Handle presence sync
    channel
      .on('presence', { event: 'sync' }, () => {
        setIsConnected(true);
      })
      .on('presence', { event: 'join' }, ({ newPresences }) => {
        console.log('Player joined:', newPresences);
      })
      .on('presence', { event: 'leave' }, ({ leftPresences }) => {
        console.log('Player left:', leftPresences);
      })
      .on('broadcast', { event: 'game_event' }, ({ payload }) => {
        const event = payload as GameEvent;
        handleGameEvent(event);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            playerId: myPlayerId.current,
            joinedAt: Date.now(),
          });
        }
      });

    return () => {
      channel.unsubscribe();
    };
  }, [lobbyId]);

  const handleGameEvent = useCallback((event: GameEvent) => {
    setGameState((prev) => {
      if (!prev) return prev;

      switch (event.type) {
        case 'LEVEL_START':
          return {
            ...prev,
            currentLevelId: event.levelId,
            phase: 'playing',
            startTime: event.timestamp,
            endTime: null,
          };

        case 'LEVEL_COMPLETE':
          return {
            ...prev,
            players: {
              ...prev.players,
              [event.playerId]: {
                ...prev.players[event.playerId],
                performance: event.performance,
              },
            },
          };

        case 'STATE_UPDATE':
          return {
            ...prev,
            players: {
              ...prev.players,
              [event.playerId]: {
                ...prev.players[event.playerId],
                state: event.state,
              },
            },
          };

        case 'GAME_END':
          return {
            ...prev,
            phase: 'completed',
            endTime: Date.now(),
          };

        default:
          return prev;
      }
    });
  }, []);

  const sendEvent = useCallback((event: GameEvent) => {
    if (!channelRef.current) return;
    
    channelRef.current.send({
      type: 'broadcast',
      event: 'game_event',
      payload: event,
    });
  }, []);

  const completeLevel = useCallback((performance: LevelPerformanceData) => {
    sendEvent({
      type: 'LEVEL_COMPLETE',
      playerId: myPlayerId.current,
      performance,
    });
  }, [sendEvent]);

  return {
    gameState,
    isConnected,
    myPlayerId: myPlayerId.current,
    completeLevel,
  };
};