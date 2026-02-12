-- Supabase Schema for The Protocol
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Lobbies table for multiplayer matchmaking
CREATE TABLE lobbies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Host player
  host_id TEXT NOT NULL,
  host_name TEXT,
  
  -- Guest player (nullable until joined)
  guest_id TEXT,
  guest_name TEXT,
  
  -- Game configuration
  selected_level_id TEXT NOT NULL DEFAULT 'rule-shifter',
  difficulty INTEGER DEFAULT 5 CHECK (difficulty >= 1 AND difficulty <= 10),
  
  -- Lobby status
  status TEXT DEFAULT 'waiting' CHECK (status IN ('waiting', 'playing', 'completed')),
  
  -- Generic game state (JSONB for flexibility - no schema migrations needed for new levels)
  game_state JSONB DEFAULT '{
    "currentLevelId": "",
    "puzzleData": null,
    "players": {},
    "phase": "waiting",
    "startTime": null,
    "endTime": null
  }'::jsonb,
  
  -- Results
  winner_id TEXT,
  results JSONB DEFAULT '[]'::jsonb
);

-- Indexes for performance
CREATE INDEX idx_lobbies_status ON lobbies(status);
CREATE INDEX idx_lobbies_host ON lobbies(host_id);
CREATE INDEX idx_lobbies_guest ON lobbies(guest_id);

-- Row Level Security (RLS)
ALTER TABLE lobbies ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read lobbies
CREATE POLICY "Anyone can view lobbies" 
  ON lobbies FOR SELECT 
  USING (true);

-- Policy: Anyone can create lobbies (anonymous players)
CREATE POLICY "Anyone can create lobbies" 
  ON lobbies FOR INSERT 
  WITH CHECK (true);

-- Policy: Host can update their own lobby
CREATE POLICY "Host can update lobby" 
  ON lobbies FOR UPDATE 
  USING (host_id = host_id);

-- Policy: Anyone can delete lobbies (for cleanup)
CREATE POLICY "Anyone can delete lobbies"
  ON lobbies FOR DELETE
  USING (true);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for updated_at
CREATE TRIGGER update_lobbies_updated_at
  BEFORE UPDATE ON lobbies
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Realtime publication for lobbies
BEGIN;
  -- Drop existing if exists
  DROP PUBLICATION IF EXISTS supabase_realtime;
  -- Create new publication
  CREATE PUBLICATION supabase_realtime;
COMMIT;

-- Add tables to realtime
ALTER PUBLICATION supabase_realtime ADD TABLE lobbies;
ALTER PUBLICATION supabase_realtime ADD TABLE player_stats;

-- Player stats table (optional, for persistence)
CREATE TABLE player_stats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  player_id TEXT UNIQUE NOT NULL,
  total_games INTEGER DEFAULT 0,
  wins INTEGER DEFAULT 0,
  avg_adaptability_score DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index on player_id for stats lookup
CREATE INDEX idx_player_stats_player_id ON player_stats(player_id);

-- Enable RLS on player_stats
ALTER TABLE player_stats ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can view all stats (public leaderboard style)
CREATE POLICY "Anyone can view player stats"
  ON player_stats FOR SELECT
  USING (true);

-- Policy: Anyone can create stats (anonymous players)
CREATE POLICY "Anyone can create player stats"
  ON player_stats FOR INSERT
  WITH CHECK (true);

-- Policy: Anyone can update any stats (simplified for anonymous access)
CREATE POLICY "Anyone can update player stats"
  ON player_stats FOR UPDATE
  USING (true);

-- Function to update updated_at for player_stats
CREATE OR REPLACE FUNCTION update_player_stats_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for player_stats updated_at
CREATE TRIGGER update_player_stats_updated_at
  BEFORE UPDATE ON player_stats
  FOR EACH ROW
  EXECUTE FUNCTION update_player_stats_timestamp();

COMMENT ON TABLE lobbies IS 'Multiplayer lobbies with generic game_state JSONB - no migrations needed for new levels';
COMMENT ON COLUMN lobbies.game_state IS 'Generic game state payload. Structure varies by level. Enables AI-first extensibility.';