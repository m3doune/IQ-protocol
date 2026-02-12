import { useState, useEffect } from 'react';

const PLAYER_ID_KEY = 'protocol_player_id';
const PLAYER_NAME_KEY = 'protocol_player_name';

export const usePlayer = () => {
  const [playerId, setPlayerId] = useState<string>('');
  const [playerName, setPlayerName] = useState<string>('');

  useEffect(() => {
    // Get or create player ID
    let id = localStorage.getItem(PLAYER_ID_KEY);
    if (!id) {
      id = `player_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem(PLAYER_ID_KEY, id);
    }
    setPlayerId(id);

    // Get or set player name
    let name = localStorage.getItem(PLAYER_NAME_KEY);
    if (!name) {
      name = `Subject ${Math.floor(Math.random() * 9999).toString().padStart(4, '0')}`;
      localStorage.setItem(PLAYER_NAME_KEY, name);
    }
    setPlayerName(name);
  }, []);

  const updatePlayerName = (newName: string) => {
    localStorage.setItem(PLAYER_NAME_KEY, newName);
    setPlayerName(newName);
  };

  return {
    playerId,
    playerName,
    updatePlayerName,
  };
};