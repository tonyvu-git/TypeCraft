import React, { useState } from 'react';
import { createPortal } from 'react-dom';

interface ItemTooltipProps {
  children: React.ReactNode;
  name?: string;
  rarity?: string;
  type?: string;
  description?: string;
  durability?: number;
  maxDurability?: number;
  actionHint?: string;
}

export const ItemTooltip: React.FC<ItemTooltipProps> = ({
  children,
  name,
  rarity = 'common',
  type,
  description,
  durability,
  maxDurability,
  actionHint
}) => {
  const [visible, setVisible] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });

  if (!name) return <>{children}</>;

  const handleMouseEnter = (e: React.MouseEvent) => {
    setVisible(true);
    setPos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    setPos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseLeave = () => {
    setVisible(false);
  };

  const getRarityColor = (r: string) => {
    switch(r.toLowerCase()) {
      case 'rare': return '#5555ff'; // Blue
      case 'epic': return '#aa00ff'; // Purple
      case 'legendary': return '#ffaa00'; // Gold
      default: return '#aaaaaa'; // Common/Gray
    }
  };

  return (
    <>
      <div 
        onMouseEnter={handleMouseEnter} 
        onMouseMove={handleMouseMove} 
        onMouseLeave={handleMouseLeave}
        style={{ display: 'inline-flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}
      >
        {children}
      </div>
      {visible && createPortal(
        <div style={{
          position: 'fixed',
          top: pos.y + 16,
          left: pos.x + 16,
          backgroundColor: 'rgba(16, 0, 16, 0.95)',
          border: '3px solid #3c148c', // Deep purple border like Minecraft enchanted items
          borderRadius: '2px',
          padding: '10px',
          zIndex: 10000,
          pointerEvents: 'none', // Critical so it doesn't steal hover events
          minWidth: '220px',
          maxWidth: '300px',
          fontFamily: '"VT323", monospace',
          color: '#aaaaaa',
          boxShadow: '4px 4px 0px rgba(0,0,0,0.6), inset 2px 2px 0px rgba(255,255,255,0.1)',
          animation: 'fadeIn 0.15s ease-out'
        }}>
          <div style={{ 
            color: getRarityColor(rarity), 
            fontSize: '22px', 
            fontWeight: 'bold', 
            textShadow: '2px 2px 0px #000' 
          }}>
            {name}
          </div>
          
          {type && (
            <div style={{ color: '#666', fontSize: '18px', marginBottom: '8px', textTransform: 'capitalize' }}>
              {type}
            </div>
          )}
          
          {description && (
            <div style={{ fontSize: '18px', color: '#888', marginTop: '4px' }}>
              <i style={{ color: '#5555ff' }}>"{description}"</i>
            </div>
          )}

          {durability !== undefined && maxDurability !== undefined && (
            <div style={{ marginTop: '12px', fontSize: '18px', color: durability < maxDurability * 0.2 ? '#ff5555' : '#55ff55' }}>
              Durability: {durability} / {maxDurability}
            </div>
          )}

          {actionHint && (
            <div style={{ marginTop: '12px', fontSize: '18px', color: '#ffd700', fontWeight: 'bold' }}>
              {actionHint}
            </div>
          )}
        </div>,
        document.body
      )}
    </>
  );
};
