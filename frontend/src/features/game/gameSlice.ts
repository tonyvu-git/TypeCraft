import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

interface GameState {
  currentMode: 'menu' | 'DarkCave' | 'Mining' | 'Survival' | 'Builder' | 'EnchantingTable';
  sessionActive: boolean;
  wpm: number;
  accuracy: number;
  peckingWarnings: number;
  aiCoachMessage: string | null;
  isMuted: boolean;
}

const initialState: GameState = {
  currentMode: 'menu',
  sessionActive: false,
  wpm: 0,
  accuracy: 100,
  peckingWarnings: 0,
  aiCoachMessage: null,
  isMuted: false,
};

const gameSlice = createSlice({
  name: 'game',
  initialState,
  reducers: {
    setGameMode: (state, action: PayloadAction<GameState['currentMode']>) => {
      state.currentMode = action.payload;
    },
    startSession: (state) => {
      state.sessionActive = true;
      state.wpm = 0;
      state.accuracy = 100;
      state.peckingWarnings = 0;
      state.aiCoachMessage = null;
    },
    endSession: (state, action: PayloadAction<{ xpGained: number; aiCoachMessage: string }>) => {
      state.sessionActive = false;
      state.aiCoachMessage = action.payload.aiCoachMessage;
    },
    updateStats: (state, action: PayloadAction<{ wpm: number; accuracy: number; peckingWarnings?: number }>) => {
      state.wpm = action.payload.wpm;
      state.accuracy = action.payload.accuracy;
      if (action.payload.peckingWarnings !== undefined) {
        state.peckingWarnings = action.payload.peckingWarnings;
      }
    },
    toggleMute: (state) => {
      state.isMuted = !state.isMuted;
    },
  },
});

export const { setGameMode, startSession, endSession, updateStats, toggleMute } = gameSlice.actions;
export default gameSlice.reducer;
