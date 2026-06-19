import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiService } from '../../shared/api/apiService';
import type { InventoryItem } from '../../shared/api/apiService';

interface InventoryState {
  items: InventoryItem[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
}

const initialState: InventoryState = {
  items: [],
  status: 'idle',
};

export const fetchInventoryAsync = createAsyncThunk(
  'inventory/fetchInventory',
  async () => {
    return await apiService.getInventory();
  }
);

const inventorySlice = createSlice({
  name: 'inventory',
  initialState,
  reducers: {
    invalidateInventory: (state) => {
      state.status = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInventoryAsync.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchInventoryAsync.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      });
  },
});

export const { invalidateInventory } = inventorySlice.actions;

export default inventorySlice.reducer;
