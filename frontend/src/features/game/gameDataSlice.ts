import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

export interface ItemManifest {
  itemId: string;
  spriteCol: number;
  spriteRow: number;
}

interface GameDataState {
  itemManifest: Record<string, { col: number; row: number }>;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: GameDataState = {
  itemManifest: {},
  status: 'idle',
  error: null,
};

const API_BASE = ((import.meta.env.VITE_API_URL as string) || '/api').replace(/\/$/, '');

export const fetchItemManifest = createAsyncThunk('gameData/fetchItemManifest', async () => {
  const token = localStorage.getItem('token');
  const res = await fetch(`${API_BASE}/gamedata/items`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Failed to fetch item manifest');
  return (await res.json()) as ItemManifest[];
});

const gameDataSlice = createSlice({
  name: 'gameData',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchItemManifest.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchItemManifest.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const manifestMap: Record<string, { col: number; row: number }> = {};
        action.payload.forEach((item) => {
          manifestMap[item.itemId] = { col: item.spriteCol, row: item.spriteRow };
        });
        state.itemManifest = manifestMap;
      })
      .addCase(fetchItemManifest.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message || 'Failed to fetch item manifest';
      });
  },
});

export default gameDataSlice.reducer;
