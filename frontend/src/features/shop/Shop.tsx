import React, { useEffect, useState } from 'react';
import { apiService } from '../../shared/api/apiService';
import type { ShopItem, InventoryItem } from '../../shared/api/apiService';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { invalidateInventory } from '../inventory/inventorySlice';
import { updateUserProgress } from '../auth/authSlice';
import { ItemIcon } from '../../shared/components/ItemIcon';

const Shop: React.FC = () => {
  const dispatch = useAppDispatch();
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');

  const loadData = async () => {
    const [items, inv] = await Promise.all([
      apiService.getShopItems(),
      apiService.getInventory(),
    ]);
    setShopItems(items);
    setInventory(inv);
  };

  useEffect(() => { loadData(); }, []);

  const { user } = useAppSelector((state) => state.auth);
  const goldQty = user?.goldBalance ?? 0;

  const showMsg = (msg: string, type: 'success' | 'error') => {
    setMessage(msg);
    setMessageType(type);
    setTimeout(() => setMessage(''), 3000);
  };

  const handleBuy = async (item: ShopItem) => {
    try {
      const res = await apiService.buyItem(item.itemId, 1);
      dispatch(updateUserProgress({
        totalXP: user?.totalXP,
        currentLevel: user?.currentLevel,
        goldBalance: res.newGoldBalance
      }));
      showMsg(`✅ Bought 1x ${item.name} for ${item.buyPrice}G`, 'success');
      dispatch(invalidateInventory());
      await loadData();
    } catch (e: any) {
      showMsg(`❌ ${e.message}`, 'error');
    }
  };

  const handleSell = async (item: ShopItem) => {
    try {
      const res = await apiService.sellItem(item.itemId, 1);
      dispatch(updateUserProgress({
        totalXP: user?.totalXP,
        currentLevel: user?.currentLevel,
        goldBalance: res.newGoldBalance
      }));
      showMsg(`✅ Sold 1x ${item.name} for ${item.sellPrice}G`, 'success');
      dispatch(invalidateInventory());
      await loadData();
    } catch (e: any) {
      showMsg(`❌ ${e.message}`, 'error');
    }
  };

  const getMaterialTier = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('wood') || n.includes('wooden')) return 1;
    if (n.includes('leather')) return 2;
    if (n.includes('stone')) return 3;
    if (n.includes('iron')) return 4;
    if (n.includes('gold') || n.includes('golden')) return 5;
    if (n.includes('diamond')) return 6;
    if (n.includes('obsidian')) return 7;
    return 99; // Default for items without a specific material tier
  };

  const sortItems = (items: ShopItem[], isSell: boolean = false) => {
    return [...items].sort((a, b) => {
      // 1. Group by Material Set (bộ)
      const tierA = getMaterialTier(a.name);
      const tierB = getMaterialTier(b.name);
      if (tierA !== tierB) {
        return tierA - tierB;
      }
      
      // 2. Sort by Price (Giá trị thấp lên đầu)
      const priceA = isSell ? (a.sellPrice ?? 0) : (a.buyPrice ?? 0);
      const priceB = isSell ? (b.sellPrice ?? 0) : (b.buyPrice ?? 0);
      return priceA - priceB;
    });
  };

  const buyableItems = sortItems(shopItems.filter(i => i.buyPrice != null), false);
  const sellableItems = sortItems(shopItems.filter(i => i.sellPrice != null), true);

  return (
    <div className="flex-col gap-4">
      {/* Gold counter */}
      <div className="panel-dark animate-in" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>🏪 Shop</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {message && (
            <div className={`shop-message ${messageType}`} style={{ padding: '6px 12px', fontSize: '16px', margin: 0, minWidth: '200px' }}>
              {message}
            </div>
          )}
          <div className="shop-gold-display">
            <span style={{ fontSize: '28px' }}>🥇</span>
            <span style={{ fontSize: '32px', color: '#ffd700', fontWeight: 'bold', textShadow: '2px 2px 0 #000' }}>{goldQty}</span>
            <span style={{ fontSize: '18px', color: '#aaa' }}>Gold</span>
          </div>
        </div>
      </div>

      {/* Tab switcher */}
      <div className="shop-tabs animate-in" style={{ animationDelay: '0.05s' }}>
        <button
          className={`shop-tab ${tab === 'buy' ? 'active' : ''}`}
          onClick={() => setTab('buy')}
        >
          🛒 Buy Items
        </button>
        <button
          className={`shop-tab ${tab === 'sell' ? 'active' : ''}`}
          onClick={() => setTab('sell')}
        >
          💰 Sell Items
        </button>
      </div>

      {/* Item Grid */}
      <div className="panel-dark animate-in" style={{ animationDelay: '0.1s' }}>
        <div className="shop-grid">
          {tab === 'buy' ? (
            buyableItems.length > 0 ? buyableItems.map(item => {
              const canAfford = goldQty >= (item.buyPrice ?? 0);
              const owned = inventory.find(i => i.itemId === item.itemId)?.quantity ?? 0;
              return (
                <div key={item.itemId} className={`shop-item-card rarity-border-${item.rarity.toLowerCase()} ${!canAfford ? 'disabled' : ''}`}>
                  <div className="shop-item-icon"><ItemIcon itemId={item.itemId} size={48} /></div>
                  <div className="shop-item-name">{item.name}</div>
                  <div className="shop-item-desc">{item.description}</div>
                  <div className={`shop-item-rarity ${item.rarity.toLowerCase()}`}>{item.rarity}</div>
                  {owned > 0 && <div className="shop-item-owned">Owned: {owned}</div>}
                  <div className="shop-item-price">
                    <span>🥇</span> <span>{item.buyPrice}</span>
                  </div>
                  <button
                    className="btn-pixel primary"
                    disabled={!canAfford}
                    onClick={() => handleBuy(item)}
                    style={{ width: '100%', fontSize: '16px', padding: '6px 8px', marginTop: '8px' }}
                  >
                    {canAfford ? 'BUY' : 'NOT ENOUGH'}
                  </button>
                </div>
              );
            }) : <p style={{ color: '#888', gridColumn: '1 / -1' }}>No items available to buy.</p>
          ) : (
            sellableItems.length > 0 ? sellableItems.map(item => {
              const owned = inventory.find(i => i.itemId === item.itemId)?.quantity ?? 0;
              const canSell = owned > 0;

              return (
                <div key={item.itemId} className={`shop-item-card rarity-border-${item.rarity.toLowerCase()} ${!canSell ? 'disabled' : ''}`}>
                  <div className="shop-item-icon"><ItemIcon itemId={item.itemId} size={48} /></div>
                  <div className="shop-item-name">{item.name}</div>
                  <div className="shop-item-desc">{item.description}</div>
                  <div className={`shop-item-rarity ${item.rarity.toLowerCase()}`}>{item.rarity}</div>
                  <div className="shop-item-owned">{canSell ? `You have: ${owned}` : 'None owned'}</div>
                  <div className="shop-item-price sell">
                    <span>🥇</span> <span>+{item.sellPrice}</span>
                  </div>
                  <button
                    className="btn-pixel danger"
                    disabled={!canSell}
                    onClick={() => handleSell(item)}
                    style={{ width: '100%', fontSize: '16px', padding: '6px 8px', marginTop: '8px' }}
                  >
                    {canSell ? 'SELL 1' : 'NONE'}
                  </button>
                </div>
              );
            }) : <p style={{ color: '#888', gridColumn: '1 / -1' }}>No items available to sell.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Shop;
