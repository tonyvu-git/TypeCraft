import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import gameReducer from '../features/game/gameSlice';
import inventoryReducer from '../features/inventory/inventorySlice';
import gameDataReducer from '../features/game/gameDataSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    game: gameReducer,
    inventory: inventoryReducer,
    gameData: gameDataReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
