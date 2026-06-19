import React, { useEffect, useState, useCallback } from 'react';
import { useAppSelector } from '../../app/hooks';
import { apiService } from '../../shared/api/apiService';
import type { CraftingRecipe, InventoryItem } from '../../shared/api/apiService';

import { ItemIcon } from '../../shared/components/ItemIcon';

const ITEM_NAMES: Record<string, string> = {
  'I_WOOD': 'Wood', 'I_STONE': 'Stone', 'I_IRON': 'Iron', 'I_GOLD': 'Gold', 'I_DIAMOND': 'Diamond',
  'I_POTION_XP_30': 'Minor XP Potion', 'I_POTION_XP_50': 'Major XP Potion', 'I_POTION_XP_80': 'Grand XP Potion',
};

interface TypingChallengeState {
  words: string[];
  currentWordIndex: number;
  currentInput: string;
  completed: boolean;
  recipeId: string;
  craftToken: string; // Anti-cheat token from backend
  startTime: number;  // For WPM calculation
  correctChars: number;
  totalChars: number;
}

const CraftingTable: React.FC = () => {
  const { user } = useAppSelector((state) => state.auth);
  const [recipes, setRecipes] = useState<CraftingRecipe[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [challenge, setChallenge] = useState<TypingChallengeState | null>(null);
  const [craftResult, setCraftResult] = useState<string | null>(null);
  const [craftError, setCraftError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [r, inv] = await Promise.all([apiService.getRecipes(), apiService.getInventory()]);
      setRecipes(r);
      setInventory(inv);
    } catch {
      // silently fail
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const getOwned = (itemId: string): number => {
    return inventory.find(i => i.itemId === itemId)?.quantity ?? 0;
  };

  const canAfford = (recipe: CraftingRecipe): boolean => {
    const reqs: Record<string, number> = JSON.parse(recipe.requirements);
    return Object.entries(reqs).every(([itemId, qty]) => getOwned(itemId) >= qty);
  };

  const startChallenge = async (recipe: CraftingRecipe) => {
    if (!canAfford(recipe)) return;
    setCraftResult(null);
    setCraftError(null);
    try {
      // Step 1: Call backend to validate resources and get token
      const response = await apiService.startCraft(recipe.recipeId);
      setChallenge({
        words: response.typingChallenge,
        currentWordIndex: 0,
        currentInput: '',
        completed: false,
        recipeId: recipe.recipeId,
        craftToken: response.token,
        startTime: performance.now(),
        correctChars: 0,
        totalChars: 0,
      });
    } catch (err: unknown) {
      setCraftError((err as Error).message);
    }
  };

  const handleChallengeInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!challenge || challenge.completed) return;
    const val = e.target.value;
    const targetWord = challenge.words[challenge.currentWordIndex];

    if (val === targetWord) {
      const newCorrect = (challenge.correctChars || 0) + targetWord.length;
      const newTotal = (challenge.totalChars || 0) + targetWord.length;
      const nextIndex = challenge.currentWordIndex + 1;
      if (nextIndex >= challenge.words.length) {
        // Challenge complete! Craft the item
        const elapsed = (performance.now() - challenge.startTime) / 1000 / 60; // minutes
        const wpm = Math.round((newCorrect / 5) / Math.max(elapsed, 0.01));
        const accuracy = Math.round((newCorrect / Math.max(newTotal, 1)) * 100);
        setChallenge({ ...challenge, currentInput: '', completed: true, correctChars: newCorrect, totalChars: newTotal });
        doCraft(challenge.craftToken, wpm, accuracy);
      } else {
        setChallenge({ ...challenge, currentWordIndex: nextIndex, currentInput: '', correctChars: newCorrect, totalChars: newTotal });
      }
    } else {
      // Track total chars typed (including mistakes)
      setChallenge({ ...challenge, currentInput: val, totalChars: (challenge.totalChars || 0) + 1 });
    }
  };

  const doCraft = async (token: string, wpm: number, accuracy: number) => {
    try {
      // Step 2: Send token + typing metrics to backend
      const result = await apiService.completeCraft(token, wpm, accuracy);
      setCraftResult(`✅ Crafted ${result.itemName}! (x${result.quantity})`);
      setCraftError(null);
      await loadData(); // Refresh inventory
    } catch (err: unknown) {
      setCraftError((err as Error).message);
      setCraftResult(null);
    }
    setTimeout(() => setChallenge(null), 2000);
  };

  const cancelChallenge = () => {
    setChallenge(null);
    setCraftResult(null);
    setCraftError(null);
  };

  if (loading) return <div className="panel-dark animate-in"><p style={{ color: '#888' }}>Loading recipes...</p></div>;

  const getMaterialTier = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('wood') || n.includes('wooden')) return 1;
    if (n.includes('leather')) return 2;
    if (n.includes('stone')) return 3;
    if (n.includes('iron')) return 4;
    if (n.includes('gold') || n.includes('golden')) return 5;
    if (n.includes('diamond')) return 6;
    if (n.includes('obsidian')) return 7;
    return 99; // Default
  };

  const sortedRecipes = [...recipes].sort((a, b) => {
    const tierA = getMaterialTier(a.resultItemName);
    const tierB = getMaterialTier(b.resultItemName);
    if (tierA !== tierB) {
      return tierA - tierB;
    }
    return a.resultItemName.localeCompare(b.resultItemName);
  });

  return (
    <div className="flex-col gap-4">
      {/* Header */}
      <div className="panel-dark animate-in">
        <h2>🔨 Crafting Table</h2>
        <p style={{ color: '#aaa', fontSize: '20px' }}>Combine resources and complete typing challenges to craft items!</p>
      </div>

      {/* Typing Challenge Modal */}
      {challenge && !challenge.completed && (
        <div className="crafting-challenge-overlay">
          <div className="crafting-challenge-modal panel-dark">
            <h3 style={{ color: '#ffd700', marginBottom: '16px', fontSize: '24px' }}>⌨️ Typing Challenge!</h3>
            <p style={{ color: '#aaa', marginBottom: '12px' }}>Type each word to craft the item:</p>
            <div className="challenge-words">
              {challenge.words.map((word, i) => (
                <span
                  key={i}
                  className={`challenge-word ${i < challenge.currentWordIndex ? 'done' : ''} ${i === challenge.currentWordIndex ? 'active' : ''}`}
                >
                  {i < challenge.currentWordIndex ? '✅ ' : ''}{word}
                </span>
              ))}
            </div>
            <div style={{ marginTop: '20px', position: 'relative' }}>
              <input
                type="text"
                autoFocus
                value={challenge.currentInput}
                onChange={handleChallengeInput}
                placeholder={`Type: ${challenge.words[challenge.currentWordIndex]}`}
                className="challenge-input"
              />
            </div>
            <div style={{ marginTop: '12px', fontSize: '16px', color: '#888' }}>
              {challenge.currentWordIndex + 1} / {challenge.words.length}
            </div>
            <button className="btn-pixel danger" onClick={cancelChallenge} style={{ marginTop: '16px', fontSize: '16px', padding: '6px 16px' }}>Cancel</button>
          </div>
        </div>
      )}

      {/* Craft Result */}
      {craftResult && (
        <div className="panel-dark animate-in" style={{ borderColor: '#4CAF50', textAlign: 'center' }}>
          <span style={{ fontSize: '28px', color: '#4CAF50' }}>{craftResult}</span>
        </div>
      )}
      {craftError && (
        <div className="panel-dark animate-in" style={{ borderColor: '#ff4444', textAlign: 'center' }}>
          <span style={{ fontSize: '24px', color: '#ff4444' }}>❌ {craftError}</span>
        </div>
      )}

      {/* Current Resources */}
      <div className="panel-dark animate-in" style={{ animationDelay: '0.05s' }}>
        <h3 style={{ color: '#aaa', marginBottom: '12px' }}>📦 Your Resources</h3>
        <div className="crafting-resources">
          {inventory.filter(i => ['I_WOOD', 'I_STONE', 'I_IRON', 'I_DIAMOND'].includes(i.itemId)).map(item => (
            <div key={item.itemId} className="resource-badge">
              <span className="resource-icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ItemIcon itemId={item.itemId} size={24} /></span>
              <span className="resource-name">{item.itemName}</span>
              <span className="resource-qty">x{item.quantity}</span>
            </div>
          ))}
          {inventory.filter(i => ['I_WOOD', 'I_STONE', 'I_IRON', 'I_DIAMOND'].includes(i.itemId)).length === 0 && (
            <p style={{ color: '#666' }}>No resources yet. Play a game to earn some!</p>
          )}
        </div>
      </div>

      {/* Recipe List */}
      <div className="panel-dark animate-in" style={{ animationDelay: '0.1s' }}>
        <h3 style={{ color: '#aaa', marginBottom: '16px' }}>📜 Recipes</h3>
        <div className="crafting-recipe-list">
          {sortedRecipes.map(recipe => {
            const reqs: Record<string, number> = JSON.parse(recipe.requirements);
            const words: string[] = JSON.parse(recipe.typingChallenge);
            const affordable = canAfford(recipe);
            const isLevelLocked = user ? user.currentLevel < 10 : false;
            const canCraft = affordable && !isLevelLocked;

            return (
              <div key={recipe.recipeId} className={`crafting-recipe-card ${canCraft ? '' : 'disabled'}`}>
                {/* Result */}
                <div className="recipe-result">
                  <span className="recipe-result-icon"><ItemIcon itemId={recipe.resultItemId} size={32} /></span>
                  <span className="recipe-result-name">{recipe.resultItemName}</span>
                </div>

                {/* Requirements */}
                <div className="recipe-requirements">
                  {Object.entries(reqs).map(([itemId, qty]) => {
                    const owned = getOwned(itemId);
                    const enough = owned >= qty;
                    return (
                      <div key={itemId} className={`recipe-req ${enough ? 'has-enough' : 'not-enough'}`}>
                        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ItemIcon itemId={itemId} size={16} /></span>
                        <span>{ITEM_NAMES[itemId] || itemId}</span>
                        <span className="req-qty">{owned}/{qty}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Typing Challenge Preview */}
                <div className="recipe-challenge-preview">
                  <span style={{ color: '#888', fontSize: '14px' }}>⌨️ Words:</span>
                  <span className="challenge-preview-words">{words.join(' → ')}</span>
                </div>

                {/* Craft Button */}
                <button
                  className={`btn-pixel ${canCraft ? 'primary' : ''}`}
                  disabled={!canCraft}
                  onClick={() => startChallenge(recipe)}
                  style={{ fontSize: '18px', padding: '8px 20px', width: '100%', marginTop: '8px', opacity: isLevelLocked ? 0.6 : 1 }}
                >
                  {isLevelLocked ? '🔒 Unlocks at Lv.10' : (affordable ? '⛏️ CRAFT' : '🔒 Need Resources')}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CraftingTable;
