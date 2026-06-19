import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiService, type User } from '../../shared/api/apiService';

interface AuthState {
  user: User | null;
  token: string | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: null,
  status: 'idle',
  error: null,
};

export const loginAsync = createAsyncThunk(
  'auth/login',
  async ({ username, password }: { username: string; password: string }) => {
    const response = await apiService.login(username, password);
    return response;
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.status = 'idle';
      apiService.setToken(null);
    },
    updateUserSkin: (state, action) => {
      if (state.user) {
        state.user.activeSkinId = action.payload;
      }
    },
    updateUserTool: (state, action) => {
      if (state.user) {
        state.user.activePickaxeId = action.payload.activePickaxeId;
        state.user.activeSwordId = action.payload.activeSwordId;
      }
    },
    updateUserProgress: (state, action) => {
      if (state.user) {
        state.user.totalXP = action.payload.totalXP;
        state.user.currentLevel = action.payload.currentLevel;
        if (action.payload.goldBalance !== undefined) {
          state.user.goldBalance = action.payload.goldBalance;
        }
      }
    },
    updateUserBoost: (state, action) => {
      if (state.user) {
        state.user.activeXpBoostMultiplier = action.payload.activeXpBoostMultiplier;
        state.user.xpBoostEndTime = action.payload.xpBoostEndTime;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginAsync.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loginAsync.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(loginAsync.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message || 'Login failed';
      });
  },
});

export const { logout, updateUserSkin, updateUserTool, updateUserProgress, updateUserBoost } = authSlice.actions;
export default authSlice.reducer;
