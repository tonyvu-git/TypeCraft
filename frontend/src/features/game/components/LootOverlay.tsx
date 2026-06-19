import React from 'react';
import type { User } from '../../../shared/api/apiService';

interface LootOverlayProps {
  score: number;
  xpGained: number;
  loot: Record<string, number>;
  targetLoot: Record<string, number>;
  user?: User | null;
}

const LootOverlay: React.FC<LootOverlayProps> = ({ score, xpGained, loot, targetLoot, user }) => {
  return (
    <div className="loot-overlay" style={{
      position: 'absolute', top: '75%', left: '25%', transform: 'translate(-50%, -50%)',
      background: 'rgba(0,0,0,0.85)', padding: '20px 40px', borderRadius: '8px',
      border: '2px solid #ffd700', textAlign: 'center', zIndex: 100,
      minWidth: '350px',
      fontFamily: '"VT323", monospace'
    }}>
      <h2 style={{ color: '#ffd700', marginBottom: '20px', fontSize: '20px' }}>🎉 LEVEL COMPLETE!</h2>
      
      <div style={{ marginBottom: '20px', fontSize: '18px' }}>
        <span style={{ color: '#aaa' }}>Score: </span>
        <span style={{ color: score > 0 ? '#fff' : '#ffd700' }}>{score}</span>
      </div>

      <div style={{ marginBottom: '20px', fontSize: '16px', color: '#4ade80' }}>
        ✨ +{xpGained} XP
        {user?.xpBoostEndTime && new Date(user.xpBoostEndTime) > new Date() && user?.activeXpBoostMultiplier && user.activeXpBoostMultiplier > 0 ? (
          <div style={{ fontSize: '12px', color: '#ffd700', marginTop: '4px' }}>
            (Bao gồm +{Math.round(user.activeXpBoostMultiplier * 100)}% Boost!)
          </div>
        ) : null}
      </div>

      <p style={{ marginBottom: '15px', color: '#aaa', fontSize: '14px' }}>Loot Drops:</p>
      <div style={{ display: 'flex', gap: '15px', justifyContent: 'center' }}>
        {Object.entries(loot).map(([item, qty]) => (
          <div key={item} style={{ background: '#333', padding: '10px', borderRadius: '4px', opacity: qty > 0 ? 1 : 0.3 }}>
            <div style={{ fontSize: '24px' }}>
              {item.includes('WOOD') ? '🪵' : item.includes('STONE') ? '🪨' : item.includes('IRON') ? '⛓️' : item.includes('GOLD') ? '🥇' : item.includes('DIAMOND') ? '💎' : '📦'}
            </div>
            <div style={{ fontSize: '14px', marginTop: '5px' }}>x{qty}</div>
          </div>
        ))}
      </div>
      {Object.keys(targetLoot).length === 0 && <p>No loot this time...</p>}
      <p style={{ marginTop: '20px', fontSize: '12px', color: '#666' }}>(Saved to Inventory)</p>
      <p style={{ color: '#888', fontSize: '14px', marginTop: '20px' }}>[ Nhấn SPACE để chơi lại ]</p>
    </div>
  );
};

export default LootOverlay;
