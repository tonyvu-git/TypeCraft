import React, { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { fetchInventoryAsync, invalidateInventory } from './inventorySlice';
import { updateUserSkin, updateUserTool, updateUserBoost } from '../auth/authSlice';
import { apiService } from '../../shared/api/apiService';
import { ItemIcon } from '../../shared/components/ItemIcon';
import { ItemTooltip } from '../../shared/components/ItemTooltip';
import { MinecraftCharacter3D } from './MinecraftCharacter3D';

const ITEM_RARITY: Record<string, string> = {
  'I_WOOD': 'common', 'I_STONE': 'common', 'I_IRON': 'rare', 'I_GOLD': 'epic', 'I_DIAMOND': 'legendary',
  'I_WOODEN_PICKAXE': 'common', 'I_STONE_PICKAXE': 'rare', 'I_IRON_PICKAXE': 'rare',
  'I_WOODEN_SWORD': 'common', 'I_STONE_SWORD': 'rare',
  'I_SKIN_LAVA': 'epic', 'I_SKIN_ICE': 'rare', 'I_SKIN_GOLD': 'legendary',
  'I_SKIN_STEVE': 'common', 'I_SKIN_ALEX': 'common', 'I_SKIN_IRONMAN': 'epic', 'I_SKIN_CREEPER': 'rare', 'I_SKIN_BUILDER': 'rare', 'I_SKIN_CHICKEN': 'legendary',
  'I_POTION_XP_30': 'common', 'I_POTION_XP_50': 'rare', 'I_POTION_XP_80': 'epic',
};

const ITEM_TYPES: Record<string, string> = {
  'I_WOOD': 'resource', 'I_STONE': 'resource', 'I_IRON': 'resource', 'I_GOLD': 'resource', 'I_DIAMOND': 'resource',
  'I_WOODEN_PICKAXE': 'tool', 'I_STONE_PICKAXE': 'tool', 'I_IRON_PICKAXE': 'tool', 'I_DIAMOND_PICKAXE': 'tool',
  'I_WOODEN_SWORD': 'weapon', 'I_STONE_SWORD': 'weapon', 'I_IRON_SWORD': 'weapon', 'I_DIAMOND_SWORD': 'weapon',
  'I_IRON_HELMET': 'armor', 'I_IRON_CHESTPLATE': 'armor', 'I_IRON_LEGGINGS': 'armor', 'I_IRON_BOOTS': 'armor',
  'I_GOLD_HELMET': 'armor', 'I_GOLD_CHESTPLATE': 'armor', 'I_GOLD_LEGGINGS': 'armor', 'I_GOLD_BOOTS': 'armor',
  'I_DIAMOND_HELMET': 'armor', 'I_DIAMOND_CHESTPLATE': 'armor', 'I_DIAMOND_LEGGINGS': 'armor', 'I_DIAMOND_BOOTS': 'armor',
  'I_SKIN_LAVA': 'skin', 'I_SKIN_ICE': 'skin', 'I_SKIN_GOLD': 'skin',
  'I_SKIN_STEVE': 'skin', 'I_SKIN_ALEX': 'skin', 'I_SKIN_IRONMAN': 'skin', 'I_SKIN_CREEPER': 'skin', 'I_SKIN_BUILDER': 'skin', 'I_SKIN_CHICKEN': 'skin',
  'I_POTION_XP_30': 'consumable', 'I_POTION_XP_50': 'consumable', 'I_POTION_XP_80': 'consumable',
};

const ITEM_DESC: Record<string, string> = {
  'I_WOOD': 'Basic building material.', 'I_STONE': 'Sturdy rock for construction.', 'I_IRON': 'Strong metal for tools.', 'I_GOLD': 'Precious currency metal.', 'I_DIAMOND': 'The rarest gem in the world.',
  'I_WOODEN_PICKAXE': 'A basic pickaxe.', 'I_STONE_PICKAXE': 'Sturdier than wood.', 'I_IRON_PICKAXE': 'Professional mining tool.',
  'I_WOODEN_SWORD': 'Better than bare fists.', 'I_STONE_SWORD': 'A warrior\'s basic weapon.',
  'I_SKIN_LAVA': 'Fiery red-orange keys with ember glow.', 'I_SKIN_ICE': 'Frozen blue-cyan keys with frost effect.', 'I_SKIN_GOLD': 'Luxurious golden keys with shimmer.',
  'I_SKIN_STEVE': 'Steve character skin.', 'I_SKIN_ALEX': 'Alex character skin.', 'I_SKIN_IRONMAN': 'Red-gold high tech armored character skin.', 'I_SKIN_CREEPER': 'Stealthy green hoodie character skin.', 'I_SKIN_BUILDER': 'Flannel shirt and yellow helmet character skin.', 'I_SKIN_CHICKEN': 'Humorous white feather suit character skin.',
  'I_POTION_XP_30': '+30% XP for 10 minutes.', 'I_POTION_XP_50': '+50% XP for 10 minutes.', 'I_POTION_XP_80': '+80% XP for 10 minutes.',
};

const CHARACTER_ITEM_IDS: Record<string, string> = {
  steve: 'I_SKIN_STEVE',
  alex: 'I_SKIN_ALEX',
  ironman: 'I_SKIN_IRONMAN',
  creeper: 'I_SKIN_CREEPER',
  builder: 'I_SKIN_BUILDER',
  chicken: 'I_SKIN_CHICKEN',
};

const CHARACTER_TEMPLATES = [
  { id: 'steve', name: 'Steve', icon: '🧑‍🌾' },
  { id: 'alex', name: 'Alex', icon: '👩‍🦰' },
  { id: 'ironman', name: 'Hero Armor', icon: '🤖' },
  { id: 'creeper', name: 'Creeper Boy', icon: '🟩' },
  { id: 'builder', name: 'Builder', icon: '👷' },
  { id: 'chicken', name: 'Chicken Suit', icon: '🐔' },
];

const Inventory: React.FC = () => {
  const dispatch = useAppDispatch();
  const { items, status } = useAppSelector((state) => state.inventory);
  const { user } = useAppSelector((state) => state.auth);
  
  const [selectedInventoryId, setSelectedInventoryId] = useState<string | null>(null);
  const [heldInventoryId, setHeldInventoryId] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<'all' | 'resource' | 'tool' | 'weapon' | 'armor' | 'skin' | 'consumable'>('all');
  const [_equipLoading, setEquipLoading] = useState(false);
  const [isSorted, setIsSorted] = useState(false);
  const [activeCharacterId, setActiveCharacterId] = useState<string>(() => localStorage.getItem('typecraft_active_character') || 'steve');

  const handleSelectCharacter = (charId: string) => {
    const itemKey = CHARACTER_ITEM_IDS[charId];
    const isUnlocked = items.some(i => i.itemId === itemKey);
    if (!isUnlocked) {
      alert(`🔒 Mẫu nhân vật này đang khóa! Hãy vào Cửa hàng (Shop) để sở hữu với giá 500 gold.`);
      return;
    }
    setActiveCharacterId(charId);
    localStorage.setItem('typecraft_active_character', charId);
  };

  // Drag and drop state
  const [draggedItem, setDraggedItem] = useState<{ item: any, source: 'backpack' | 'equip' } | null>(null);
  const [dragTargetId, setDragTargetId] = useState<string | null>(null);

  useEffect(() => {
    dispatch(invalidateInventory());
    dispatch(fetchInventoryAsync());
  }, [dispatch]);

  // Fallback to Steve if selected character is locked
  useEffect(() => {
    const itemKey = CHARACTER_ITEM_IDS[activeCharacterId];
    const isUnlocked = items.some(i => i.itemId === itemKey);
    if (items.length > 0 && !isUnlocked && activeCharacterId !== 'steve') {
      setActiveCharacterId('steve');
      localStorage.setItem('typecraft_active_character', 'steve');
    }
  }, [items, activeCharacterId]);

  const handleEquipSkin = async (skinId: string | null) => {
    setEquipLoading(true);
    try {
      await apiService.equipSkin(skinId);
      dispatch(updateUserSkin(skinId));
    } catch (e) {
      console.error('Failed to equip skin:', e);
    } finally {
      setEquipLoading(false);
    }
  };

  const handleEquipTool = async (inventoryId: string) => {
    setEquipLoading(true);
    try {
      const updatedUser = await apiService.equipTool(inventoryId);
      dispatch(updateUserTool({ 
        activePickaxeId: updatedUser.activePickaxeId, 
        activeSwordId: updatedUser.activeSwordId 
      }));
    } catch (e) {
      console.error('Failed to equip tool:', e);
    } finally {
      setEquipLoading(false);
    }
  };

  const [potionMessage, setPotionMessage] = useState('');

  const handleUseItem = async (itemId: string) => {
    try {
      const updatedUser = await apiService.useItem(itemId);
      dispatch(updateUserBoost({ 
        activeXpBoostMultiplier: updatedUser.activeXpBoostMultiplier, 
        xpBoostEndTime: updatedUser.xpBoostEndTime 
      }));
      dispatch(fetchInventoryAsync());
      const pct = Math.round(updatedUser.activeXpBoostMultiplier * 100);
      setPotionMessage(`⚡ +${pct}% XP Boost đã kích hoạt! (10 phút)`);
      setTimeout(() => setPotionMessage(''), 5000);
    } catch (e) {
      console.error('Failed to use item:', e);
      alert('Failed to use item: ' + (e as Error).message);
    }
  };

  const stackedItems: any[] = [];
  items.forEach(item => {
    if (filterTab !== 'all' && ITEM_TYPES[item.itemId] !== filterTab) return;

    if (ITEM_TYPES[item.itemId] === 'resource' && item.quantity > 64) {
      let remaining = item.quantity;
      let slotIndex = 0;
      while (remaining > 0) {
        const stackQty = Math.min(64, remaining);
        stackedItems.push({
          ...item,
          quantity: stackQty,
          inventoryId: `${item.inventoryId}-stack-${slotIndex}`
        });
        remaining -= stackQty;
        slotIndex++;
      }
    } else {
      stackedItems.push(item);
    }
  });

  // const selectedItem = stackedItems.find(i => i.inventoryId === selectedInventoryId);
  // const selectedRarity = selectedItem ? (ITEM_RARITY[selectedItem.itemId] || 'common') : '';
  // const selectedDesc = selectedItem ? (ITEM_DESC[selectedItem.itemId] || 'A mysterious item.') : '';
  // const isSkin = selectedItem && ITEM_TYPES[selectedItem.itemId] === 'skin';
  // const isEquippedSkin = isSkin && user?.activeSkinId === selectedItem.itemId;
  // const isTool = selectedItem && (ITEM_TYPES[selectedItem.itemId] === 'tool' || ITEM_TYPES[selectedItem.itemId] === 'weapon');
  // const isEquippedTool = isTool && (user?.activePickaxeId === selectedItem?.inventoryId || user?.activeSwordId === selectedItem?.inventoryId);

  const handleSlotClick = async (item: any) => {
    if (!item) return;

    if (heldInventoryId === null) {
      setHeldInventoryId(item.inventoryId);
      setSelectedInventoryId(item.inventoryId);
    } else {
      if (heldInventoryId === item.inventoryId) {
        setHeldInventoryId(null);
      } else {
        const sourceItem = stackedItems.find(i => i.inventoryId === heldInventoryId);
        if (sourceItem && sourceItem.itemId === item.itemId) {
          const sourceDbId = heldInventoryId.split('-stack-')[0];
          const targetDbId = item.inventoryId.split('-stack-')[0];
          
          if (sourceDbId !== targetDbId) {
            try {
              await apiService.mergeInventory(sourceDbId, targetDbId);
              dispatch(fetchInventoryAsync());
            } catch (e) {
              console.error(e);
            }
          }
        }
        setHeldInventoryId(null);
        setSelectedInventoryId(item.inventoryId);
      }
    }
  };

  const handleDoubleClick = (item: any) => {
    if (!item) return;
    const type = ITEM_TYPES[item.itemId];
    if (type === 'skin') {
      const isEq = user?.activeSkinId === item.itemId;
      handleEquipSkin(isEq ? null : item.itemId);
    } else if (type === 'tool' || type === 'weapon') {
      handleEquipTool(item.inventoryId);
    } else if (type === 'consumable') {
      handleUseItem(item.itemId);
    }
  };

  const handleDragStart = (e: React.DragEvent, item: any, source: 'backpack' | 'equip') => {
    setDraggedItem({ item, source });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = async (e: React.DragEvent, targetId: string, targetType: 'backpack' | 'equipSkin' | 'equipTool') => {
    e.preventDefault();
    setDragTargetId(null);
    if (!draggedItem) return;
    
    const { item, source } = draggedItem;
    
    if (source === 'backpack' && targetType === 'equipSkin' && ITEM_TYPES[item.itemId] === 'skin') {
      handleEquipSkin(item.itemId);
    } else if (source === 'backpack' && targetType === 'equipTool' && (ITEM_TYPES[item.itemId] === 'tool' || ITEM_TYPES[item.itemId] === 'weapon')) {
      handleEquipTool(item.inventoryId);
    } else if (source === 'equip' && targetType === 'backpack') {
      if (ITEM_TYPES[item.itemId] === 'skin') handleEquipSkin(null);
      else if (ITEM_TYPES[item.itemId] === 'tool' || ITEM_TYPES[item.itemId] === 'weapon') handleEquipTool(item.inventoryId);
    } else if (source === 'backpack' && targetType === 'backpack' && targetId !== item.inventoryId) {
      const sourceDbId = item.inventoryId.split('-stack-')[0];
      const targetDbId = targetId.split('-stack-')[0];
      const targetItem = stackedItems.find(i => i.inventoryId === targetId);
      
      if (targetItem && sourceDbId !== targetDbId && item.itemId === targetItem.itemId) {
        try {
          await apiService.mergeInventory(sourceDbId, targetDbId);
          dispatch(fetchInventoryAsync());
        } catch (e) { console.error(e); }
      }
    }
    setDraggedItem(null);
  };

  // Sort logic
  const getSortWeight = (item: any) => {
    const type = ITEM_TYPES[item.itemId] || 'other';
    const typeWeight = { 'weapon': 1, 'tool': 2, 'armor': 3, 'skin': 4, 'consumable': 5, 'resource': 6 }[type] || 99;
    const rarity = ITEM_RARITY[item.itemId] || 'common';
    const rarityWeight = { 'legendary': 1, 'epic': 2, 'rare': 3, 'common': 4 }[rarity] || 99;
    return typeWeight * 100 + rarityWeight;
  };

  if (isSorted) {
    stackedItems.sort((a, b) => getSortWeight(a) - getSortWeight(b));
  }

  // Tính toán số lượng ô túi đồ: 36 ô mặc định + 9 ô mỗi 5 level
  const baseSlots = 36;
  const extraRows = Math.floor((user?.currentLevel || 1) / 5);
  const totalSlots = baseSlots + extraRows * 9;

  const equippedPickaxe = items.find(i => i.inventoryId === user?.activePickaxeId);
  const equippedSword = items.find(i => i.inventoryId === user?.activeSwordId);
  const equippedSkin = items.find(i => i.itemId === user?.activeSkinId);

  return (
    <div className="flex-col gap-4" style={{ height: '100%', overflow: 'hidden' }}>
      {/* Filters */}
      <div className="shop-tabs animate-in" style={{ animationDelay: '0.05s', display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex' }}>
          <button className={`shop-tab ${filterTab === 'all' ? 'active' : ''}`} onClick={() => setFilterTab('all')}>All</button>
          <button className={`shop-tab ${filterTab === 'resource' ? 'active' : ''}`} onClick={() => setFilterTab('resource')}>Resources</button>
          <button className={`shop-tab ${filterTab === 'tool' ? 'active' : ''}`} onClick={() => setFilterTab('tool')}>Tools</button>
          <button className={`shop-tab ${filterTab === 'weapon' ? 'active' : ''}`} onClick={() => setFilterTab('weapon')}>Weapons</button>
          <button className={`shop-tab ${filterTab === 'armor' ? 'active' : ''}`} onClick={() => setFilterTab('armor')}>Armors</button>
          <button className={`shop-tab ${filterTab === 'skin' ? 'active' : ''}`} onClick={() => setFilterTab('skin')}>Skins</button>
          <button className={`shop-tab ${filterTab === 'consumable' ? 'active' : ''}`} onClick={() => setFilterTab('consumable')}>Potions</button>
        </div>
        <button 
          className="btn-pixel primary" 
          style={{ margin: '4px 8px', fontSize: '18px', padding: '0 16px' }}
          onClick={() => setIsSorted(!isSorted)}
          title="Auto-Sort Inventory"
        >
          {isSorted ? '🧹 Unsort' : '✨ Auto-Sort'}
        </button>
      </div>

      <div className="inventory-container animate-in">
        {/* Top Section */}
        <div className="inventory-top-section">
          {/* Equipment Display */}
          <div className="inventory-equipment">
            <div className="equipment-doll">
              {/* Left Slots */}
              <div className="equipment-column">
                <div 
                  className={`equip-slot ${equippedPickaxe ? 'has-item' : ''} ${dragTargetId === 'equipTool1' ? 'selected' : ''}`}
                  onDoubleClick={() => equippedPickaxe && handleEquipTool(equippedPickaxe.inventoryId)}
                  onDragOver={(e) => { e.preventDefault(); setDragTargetId('equipTool1'); }}
                  onDragLeave={() => setDragTargetId(null)}
                  onDrop={(e) => handleDrop(e, 'equipTool1', 'equipTool')}
                  draggable={!!equippedPickaxe}
                  onDragStart={(e) => equippedPickaxe && handleDragStart(e, equippedPickaxe, 'equip')}
                >
                  {equippedPickaxe ? (
                    <ItemTooltip 
                      name={equippedPickaxe.itemName} 
                      rarity={ITEM_RARITY[equippedPickaxe.itemId]} 
                      type={ITEM_TYPES[equippedPickaxe.itemId]} 
                      description={ITEM_DESC[equippedPickaxe.itemId]}
                      durability={equippedPickaxe.durability ?? undefined}
                      maxDurability={equippedPickaxe.maxDurability ?? undefined}
                      actionHint="Double-click to Unequip"
                    >
                      <ItemIcon itemId={equippedPickaxe.itemId} size={36} />
                    </ItemTooltip>
                  ) : (
                    <span className="equip-placeholder">⛏️</span>
                  )}
                </div>
                <div 
                  className={`equip-slot ${equippedSkin ? 'has-item' : ''} ${dragTargetId === 'equipSkin' ? 'selected' : ''}`}
                  onDoubleClick={() => equippedSkin && handleEquipSkin(null)}
                  onDragOver={(e) => { e.preventDefault(); setDragTargetId('equipSkin'); }}
                  onDragLeave={() => setDragTargetId(null)}
                  onDrop={(e) => handleDrop(e, 'equipSkin', 'equipSkin')}
                  draggable={!!equippedSkin}
                  onDragStart={(e) => equippedSkin && handleDragStart(e, equippedSkin, 'equip')}
                >
                  {equippedSkin ? (
                    <ItemTooltip 
                      name={equippedSkin.itemName} 
                      rarity={ITEM_RARITY[equippedSkin.itemId]} 
                      type={ITEM_TYPES[equippedSkin.itemId]} 
                      description={ITEM_DESC[equippedSkin.itemId]}
                      actionHint="Double-click to Unequip"
                    >
                      <ItemIcon itemId={equippedSkin.itemId} size={36} />
                    </ItemTooltip>
                  ) : (
                    <span className="equip-placeholder">⌨️</span>
                  )}
                </div>
              </div>

              {/* Center Character */}
              <div className="equipment-center">
                <MinecraftCharacter3D 
                  skinId={user?.activeSkinId || null}
                  characterId={activeCharacterId}
                  equippedPickaxeId={equippedPickaxe?.itemId || null}
                  equippedSwordId={equippedSword?.itemId || null}
                />
              </div>

              {/* Right Slots */}
              <div className="equipment-column">
                <div 
                  className={`equip-slot ${equippedSword ? 'has-item' : ''} ${dragTargetId === 'equipTool2' ? 'selected' : ''}`}
                  onDoubleClick={() => equippedSword && handleEquipTool(equippedSword.inventoryId)}
                  onDragOver={(e) => { e.preventDefault(); setDragTargetId('equipTool2'); }}
                  onDragLeave={() => setDragTargetId(null)}
                  onDrop={(e) => handleDrop(e, 'equipTool2', 'equipTool')}
                  draggable={!!equippedSword}
                  onDragStart={(e) => equippedSword && handleDragStart(e, equippedSword, 'equip')}
                >
                  {equippedSword ? (
                    <ItemTooltip 
                      name={equippedSword.itemName} 
                      rarity={ITEM_RARITY[equippedSword.itemId]} 
                      type={ITEM_TYPES[equippedSword.itemId]} 
                      description={ITEM_DESC[equippedSword.itemId]}
                      durability={equippedSword.durability ?? undefined}
                      maxDurability={equippedSword.maxDurability ?? undefined}
                      actionHint="Double-click to Unequip"
                    >
                      <ItemIcon itemId={equippedSword.itemId} size={36} />
                    </ItemTooltip>
                  ) : (
                    <span className="equip-placeholder">⚔️</span>
                  )}
                </div>
                <div 
                  className={`equip-slot`}
                  title="Armor"
                >
                  <span className="equip-placeholder">🛡️</span>
                </div>
              </div>
            </div>

            {/* Character Selector */}
            <div className="character-selector-row animate-in" style={{ animationDelay: '0.15s' }}>
              <div className="character-selector-title">Select Character Template:</div>
              <div className="character-selector-list">
                {CHARACTER_TEMPLATES.map((char) => {
                  const isUnlocked = items.some(i => i.itemId === CHARACTER_ITEM_IDS[char.id]);
                  return (
                    <button
                      key={char.id}
                      className={`character-select-btn ${activeCharacterId === char.id ? 'active' : ''} ${!isUnlocked ? 'locked' : ''}`}
                      onClick={() => handleSelectCharacter(char.id)}
                      title={isUnlocked ? `Chơi dạng ${char.name}` : `${char.name} (Chưa sở hữu - 500 gold trong Shop)`}
                    >
                      <span className="character-select-icon">{isUnlocked ? char.icon : '🔒'}</span>
                      <span className="character-select-name">{char.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

          </div>
        </div>

        {/* Bottom Section: Grid */}
        <div className="inventory-backpack-section">
          {potionMessage && (
            <div style={{ 
              marginBottom: '12px', padding: '12px',
              background: 'rgba(80, 200, 120, 0.2)', border: '2px solid #228b22',
              textAlign: 'center', color: '#228b22', fontSize: '18px', fontWeight: 'bold',
              animation: 'slideUp 0.3s ease-out'
            }}>
              {potionMessage}
            </div>
          )}
          {status === 'loading' ? (
            <p style={{ color: '#555', textAlign: 'center', fontSize: '20px', fontFamily: '"VT323", monospace' }}>Loading backpack...</p>
          ) : (
            <div className="inventory-grid">
              {Array.from({ length: totalSlots }).map((_, index) => {
                const item = stackedItems[index];
                const rarity = item ? (ITEM_RARITY[item.itemId] || 'common') : '';
                const isSelected = item && item.inventoryId === selectedInventoryId;
                const isHeld = item && item.inventoryId === heldInventoryId;

                const tType = item ? ITEM_TYPES[item.itemId] : '';
                const aHint = tType === 'consumable' ? 'Double-click to Use' : (tType === 'skin' || tType === 'tool' || tType === 'weapon' ? 'Double-click to Equip/Unequip' : undefined);

                return (
                  <div
                    key={index}
                    onClick={() => handleSlotClick(item)}
                    onDoubleClick={() => handleDoubleClick(item)}
                    draggable={!!item}
                    onDragStart={(e) => item && handleDragStart(e, item, 'backpack')}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (item) setDragTargetId(item.inventoryId);
                      else setDragTargetId(`empty-${index}`);
                    }}
                    onDragLeave={() => setDragTargetId(null)}
                    onDrop={(e) => handleDrop(e, item ? item.inventoryId : `empty-${index}`, 'backpack')}
                    className={`inv-slot ${item ? 'has-item' : ''} ${rarity ? `rarity-${rarity}` : ''} ${isSelected || dragTargetId === (item ? item.inventoryId : `empty-${index}`) ? 'selected' : ''}`}
                    style={isHeld ? { border: '3px solid #fff', boxShadow: '0 0 15px #fff', transform: 'translateY(-2px)' } : {}}
                  >
                    {item && (
                      <ItemTooltip 
                        name={item.itemName} 
                        rarity={rarity} 
                        type={tType} 
                        description={ITEM_DESC[item.itemId]}
                        durability={item.durability}
                        maxDurability={item.maxDurability}
                        actionHint={aHint}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', position: 'relative' }}>
                          <span className="item-icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ItemIcon itemId={item.itemId} size={32} /></span>
                          {item.quantity > 1 && <span className="item-qty">{item.quantity}</span>}
                          {item.durability !== undefined && item.durability !== null && (
                            <div className="mc-durability-bar-bg">
                              <div className="mc-durability-bar-fg" style={{ width: `${Math.max(0, (item.durability / (item.maxDurability || 100)) * 100)}%`, background: item.durability < (item.maxDurability || 100) * 0.2 ? '#ff5555' : '#55ff55' }} />
                            </div>
                          )}
                          {(user?.activePickaxeId === item.inventoryId || user?.activeSwordId === item.inventoryId || user?.activeSkinId === item.itemId) && (
                            <div style={{ position: 'absolute', top: '2px', left: '2px', color: '#fff', fontSize: '14px', fontWeight: 'bold', textShadow: '1px 1px 0 #000' }}>E</div>
                          )}
                        </div>
                      </ItemTooltip>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Inventory;
