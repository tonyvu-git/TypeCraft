const API_BASE = ((import.meta.env.VITE_API_URL as string) || '/api').replace(/\/$/, '');

// --- Types (matching backend DTOs) ---

export interface User {
  userId: string;
  username: string;
  displayName: string;
  role: string;
  totalXP: number;
  currentLevel: number;
  streakDays: number;
  goldBalance: number;
  activeSkinId?: string | null;
  activePickaxeId?: string | null;
  activeSwordId?: string | null;
  activeXpBoostMultiplier: number;
  xpBoostEndTime?: string | null;
}

export interface InventoryItem {
  inventoryId: string;
  itemId: string;
  itemName: string;
  quantity: number;
  maxStackSize: number;
  durability?: number | null;
  maxDurability?: number | null;
}

export interface CraftStartResponse {
  token: string;
  typingChallenge: string[];
  recipeName: string;
}

export interface Lesson {
  lessonId: string;
  title: string;
  gameMode: number;
  requiredLevel: number;
  targetBPM: number;
  contentData?: string;
}

export interface SessionResult {
  sessionId: string;
  lessonId: string;
  startTime: string;
  endTime: string | null;
  averageBPM: number;
  accuracy: number;
  peckingWarnings: number;
  aiCoachMessage: string | null;
  loot?: Record<string, number>;
  xpGained: number;
  newTotalXP: number;
  newLevel: number;
  newGoldBalance: number;
}

export interface ShopTransactionResult {
  item: InventoryItem;
  newGoldBalance: number;
}

export interface CraftingRecipe {
  recipeId: string;
  resultItemId: string;
  resultItemName: string;
  requirements: string; // JSON string: {"I_WOOD": 3, "I_STONE": 2}
  typingChallenge: string; // JSON string: ["wood", "stone", "craft"]
}

export interface ShopItem {
  itemId: string;
  name: string;
  description: string;
  buyPrice: number | null;
  sellPrice: number | null;
  itemType: string;
  rarity: string;
}

export interface SessionHistory {
  startTime: string;
  averageBPM: number;
  accuracy: number;
  score: number;
}

export interface Analytics {
  totalSessions: number;
  averageWPM: number;
  averageAccuracy: number;
  recentSessions: SessionHistory[];
  keyboardHeatmap?: Record<string, number>;
}

// --- AI Edge Service Types ---

const AI_EDGE_BASE = ((import.meta.env.VITE_AI_EDGE_URL as string) || '').replace(/\/$/, '');

export interface KeystrokeEvent {
  key: string;
  keydown_ts: number;
  keyup_ts: number;
}

export interface EdgeAnalysisResult {
  is_pecking: boolean;
  confidence: number;
  warning_message: string | null;
  vectors_analyzed: number;
}

// --- Helper ---

let _token: string | null = null;

function setToken(token: string | null) {
  _token = token;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  if (_token) {
    headers['Authorization'] = `Bearer ${_token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    
    if (res.status === 402 && body.error === 'API_EXPIRED') {
      window.dispatchEvent(new Event('api_expired'));
      throw new Error('API_EXPIRED');
    }
    
    throw new Error(body.error || `API Error: ${res.status}`);
  }

  return res.json();
}

// --- API Service ---

export const apiService = {
  async login(username: string, password: string): Promise<{ token: string; user: User }> {
    const result = await request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    setToken(result.token);
    return result;
  },

  async register(username: string, password: string, displayName: string): Promise<{ token: string; user: User }> {
    const result = await request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password, displayName }),
    });
    setToken(result.token);
    return result;
  },

  async getLessons(): Promise<Lesson[]> {
    return request<Lesson[]>('/lessons');
  },

  async getInventory(): Promise<InventoryItem[]> {
    return request<InventoryItem[]>('/inventory');
  },

  async mergeInventory(sourceId: string, targetId: string): Promise<void> {
    return request<void>('/inventory/merge', {
      method: 'POST',
      body: JSON.stringify({ sourceId, targetId }),
    });
  },

  async useItem(itemId: string): Promise<User> {
    return request<User>('/inventory/use', {
      method: 'POST',
      body: JSON.stringify({ itemId }),
    });
  },

  async getRecipes(): Promise<CraftingRecipe[]> {
    return request<CraftingRecipe[]>('/crafting/recipes');
  },

  async startCraft(recipeId: string): Promise<CraftStartResponse> {
    return request<CraftStartResponse>('/crafting/start', {
      method: 'POST',
      body: JSON.stringify({ recipeId }),
    });
  },

  async completeCraft(token: string, wpm: number, accuracy: number): Promise<InventoryItem> {
    return request<InventoryItem>('/crafting/complete', {
      method: 'POST',
      body: JSON.stringify({ token, wpm, accuracy }),
    });
  },

  async startSession(lessonId: string): Promise<SessionResult> {
    return request<SessionResult>('/game/sessions', {
      method: 'POST',
      body: JSON.stringify({ lessonId }),
    });
  },

  async endSession(sessionId: string, averageBPM: number, accuracy: number, peckingWarnings: number, score: number, keyFrequencies?: Record<string, number>, rhythmScore?: number, telexAnalytics?: Record<string, any>): Promise<SessionResult> {
    return request<SessionResult>(`/game/sessions/${sessionId}`, {
      method: 'PUT',
      body: JSON.stringify({ averageBPM, accuracy, peckingWarnings, score, keyFrequencies, rhythmScore, telexAnalytics }),
    });
  },

  async cancelSession(sessionId: string): Promise<void> {
    return request<void>(`/game/sessions/${sessionId}`, {
      method: 'DELETE',
    });
  },

  // --- Shop APIs ---



  async getShopItems(): Promise<ShopItem[]> {
    return request<ShopItem[]>('/shop/items');
  },

  async buyItem(itemId: string, quantity: number): Promise<ShopTransactionResult> {
    return request<ShopTransactionResult>('/shop/buy', {
      method: 'POST',
      body: JSON.stringify({ itemId, quantity }),
    });
  },

  async sellItem(itemId: string, quantity: number): Promise<ShopTransactionResult> {
    return request<ShopTransactionResult>('/shop/sell', {
      method: 'POST',
      body: JSON.stringify({ itemId, quantity }),
    });
  },

  // --- Skin API ---

  async equipSkin(skinId: string | null): Promise<User> {
    return request<User>('/shop/equip-skin', {
      method: 'POST',
      body: JSON.stringify({ skinId }),
    });
  },

  async equipTool(inventoryId: string): Promise<User> {
    return request<User>('/inventory/equip-tool', {
      method: 'POST',
      body: JSON.stringify({ inventoryId }),
    });
  },

  // --- Analytics API ---

  async getAnalytics(): Promise<Analytics> {
    return request<Analytics>('/shop/analytics');
  },

  // --- Admin API ---
  async getAdminUsers(): Promise<any[]> {
    return request<any[]>('/admin/users');
  },

  async createAdminUser(data: any): Promise<any> {
    return request<any>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getAdminTenants(): Promise<any[]> {
    return request<any[]>('/admin/tenants');
  },

  // --- AI Edge Service ---

  async analyzeKeystrokes(sessionId: string, userId: string, events: KeystrokeEvent[]): Promise<EdgeAnalysisResult | null> {
    if (!AI_EDGE_BASE) return null;
    try {
      const res = await fetch(`${AI_EDGE_BASE}/ai/analyze-keystrokes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sessionId,
          user_id: userId,
          events,
        }),
      });
      if (!res.ok) return null;
      return res.json();
    } catch {
      // AI Edge service may not be running — fail silently
      return null;
    }
  },

  setToken,
};
