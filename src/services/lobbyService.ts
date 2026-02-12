import { supabase } from '../lib/supabase';

export interface Lobby {
  id: string;
  created_at: string;
  host_id: string;
  host_name: string;
  guest_id: string | null;
  guest_name: string | null;
  selected_level_id: string;
  difficulty: number;
  status: 'waiting' | 'playing' | 'completed';
  game_state: {
    currentLevelId: string;
    puzzleData: unknown;
    players: Record<string, {
      id: string;
      score: number;
      ready: boolean;
      performance: unknown;
      state: unknown;
    }>;
    phase: 'waiting' | 'playing' | 'completed';
    startTime: number | null;
    endTime: number | null;
  };
}

export const lobbyService = {
  async getActiveLobbies(): Promise<Lobby[]> {
    const { data, error } = await supabase
      .from('lobbies')
      .select('*')
      .eq('status', 'waiting')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching lobbies:', error);
      return [];
    }

    return data || [];
  },

  async createLobby(hostId: string, hostName: string, levelId: string = 'rule-shifter'): Promise<Lobby | null> {
    const { data, error } = await supabase
      .from('lobbies')
      .insert({
        host_id: hostId,
        host_name: hostName || 'Anonymous',
        selected_level_id: levelId,
        difficulty: 5,
        status: 'waiting',
        game_state: {
          currentLevelId: '',
          puzzleData: null,
          players: {},
          phase: 'waiting',
          startTime: null,
          endTime: null,
        },
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating lobby:', error);
      return null;
    }

    return data;
  },

  async joinLobby(lobbyId: string, guestId: string, guestName: string): Promise<Lobby | null> {
    const { data, error } = await supabase
      .from('lobbies')
      .update({
        guest_id: guestId,
        guest_name: guestName || 'Anonymous',
      })
      .eq('id', lobbyId)
      .eq('status', 'waiting')
      .is('guest_id', null)
      .select()
      .single();

    if (error) {
      console.error('Error joining lobby:', error);
      return null;
    }

    return data;
  },

  async getLobby(lobbyId: string): Promise<Lobby | null> {
    const { data, error } = await supabase
      .from('lobbies')
      .select('*')
      .eq('id', lobbyId)
      .single();

    if (error) {
      console.error('Error fetching lobby:', error);
      return null;
    }

    return data;
  },

  async updateLobbyStatus(lobbyId: string, status: Lobby['status']): Promise<void> {
    const { error } = await supabase
      .from('lobbies')
      .update({ status })
      .eq('id', lobbyId);

    if (error) {
      console.error('Error updating lobby status:', error);
    }
  },

  async deleteLobby(lobbyId: string): Promise<void> {
    const { error } = await supabase
      .from('lobbies')
      .delete()
      .eq('id', lobbyId);

    if (error) {
      console.error('Error deleting lobby:', error);
    }
  },

  subscribeToLobby(lobbyId: string, callback: (lobby: Lobby) => void) {
    return supabase
      .channel(`lobby:${lobbyId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'lobbies',
          filter: `id=eq.${lobbyId}`,
        },
        (payload) => {
          callback(payload.new as Lobby);
        }
      )
      .subscribe();
  },

  subscribeToLobbies(callback: (lobbies: Lobby[]) => void) {
    return supabase
      .channel('lobbies')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'lobbies',
        },
        async () => {
          const lobbies = await this.getActiveLobbies();
          callback(lobbies);
        }
      )
      .subscribe();
  },
};