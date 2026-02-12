import { supabase } from '../lib/supabase';
import { LevelPerformanceData } from '../types/LevelInterface';

export interface PlayerStats {
  id: string;
  player_id: string;
  total_games: number;
  wins: number;
  avg_adaptability_score: number;
  created_at: string;
  updated_at: string;
}

export interface GameResult {
  level_id: string;
  difficulty: number;
  success: boolean;
  time: number;
  moves: number;
  adaptability_score?: number;
  timestamp: string;
}

export const statsService = {
  async getPlayerStats(playerId: string): Promise<PlayerStats | null> {
    const { data, error } = await supabase
      .from('player_stats')
      .select('*')
      .eq('player_id', playerId)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching player stats:', error);
      return null;
    }

    if (!data) {
      return this.createPlayerStats(playerId);
    }

    return data;
  },

  async createPlayerStats(playerId: string): Promise<PlayerStats | null> {
    const { data, error } = await supabase
      .from('player_stats')
      .insert({
        player_id: playerId,
        total_games: 0,
        wins: 0,
        avg_adaptability_score: 0,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating player stats:', error);
      return null;
    }

    return data;
  },

  async recordGameResult(
    playerId: string,
    result: GameResult,
    performance: LevelPerformanceData
  ): Promise<void> {
    const stats = await this.getPlayerStats(playerId);
    
    if (!stats) return;

    const newTotalGames = stats.total_games + 1;
    const newWins = stats.wins + (result.success ? 1 : 0);
    
    // Calculate new average adaptability score
    const adaptabilityScore = performance.metadata?.adaptabilityScore || 0;
    const newAvgAdaptability = stats.total_games === 0
      ? adaptabilityScore
      : (stats.avg_adaptability_score * stats.total_games + adaptabilityScore) / newTotalGames;

    const { error } = await supabase
      .from('player_stats')
      .update({
        total_games: newTotalGames,
        wins: newWins,
        avg_adaptability_score: newAvgAdaptability,
        updated_at: new Date().toISOString(),
      })
      .eq('player_id', playerId);

    if (error) {
      console.error('Error updating player stats:', error);
    }

    // Store the detailed result in localStorage for now (could be moved to a separate table)
    const gameHistory = this.getGameHistory(playerId);
    gameHistory.push(result);
    localStorage.setItem(`game_history_${playerId}`, JSON.stringify(gameHistory.slice(-50))); // Keep last 50 games
  },

  getGameHistory(playerId: string): GameResult[] {
    try {
      const stored = localStorage.getItem(`game_history_${playerId}`);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  calculateWinRate(stats: PlayerStats): number {
    if (stats.total_games === 0) return 0;
    return Math.round((stats.wins / stats.total_games) * 100);
  },

  getRecentPerformance(playerId: string): {
    last10Games: number;
    averageTime: number;
    bestAdaptability: number;
  } {
    const history = this.getGameHistory(playerId);
    const recent = history.slice(-10);
    
    if (recent.length === 0) {
      return { last10Games: 0, averageTime: 0, bestAdaptability: 0 };
    }

    const wins = recent.filter(g => g.success).length;
    const avgTime = recent.reduce((sum, g) => sum + g.time, 0) / recent.length;
    const bestAdaptability = Math.max(...recent.map(g => g.adaptability_score || 0), 0);

    return {
      last10Games: Math.round((wins / recent.length) * 100),
      averageTime: Math.round(avgTime / 1000), // Convert to seconds
      bestAdaptability: Math.round(bestAdaptability * 10) / 10,
    };
  },
};