import React from 'react';
import { useAppSelector } from '../../app/hooks';

const SPRITE_URL = '/items1.webp';
const COLUMNS = 27;

const EMOJI_MAP: Record<string, string> = {
  'I_SKIN_LAVA': '🔥',
  'I_SKIN_ICE': '❄️',
  'I_SKIN_GOLD': '👑',
  'I_SKIN_STEVE': '🧑‍🌾',
  'I_SKIN_ALEX': '👩‍🦰',
  'I_SKIN_IRONMAN': '🤖',
  'I_SKIN_CREEPER': '🟩',
  'I_SKIN_BUILDER': '👷',
  'I_SKIN_CHICKEN': '🐔',
};

interface ItemIconProps {
  itemId: string;
  size?: number;
}

export const ItemIcon: React.FC<ItemIconProps> = ({ itemId, size = 32 }) => {
  const { itemManifest } = useAppSelector((state) => state.gameData);

  if (EMOJI_MAP[itemId]) {
    return (
      <span style={{
        fontSize: `${size * 0.8}px`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        lineHeight: 1
      }}>
        {EMOJI_MAP[itemId]}
      </span>
    );
  }

  const sprite = itemManifest[itemId];
  if (!sprite) {
    return (
      <span style={{
        fontSize: `${size * 0.8}px`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        lineHeight: 1
      }}>
        📦
      </span>
    );
  }

  return (
    <div
      className="item-icon-sprite"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: `url(${SPRITE_URL})`,
        backgroundSize: `${COLUMNS * size}px auto`,
        backgroundPosition: `-${sprite.col * size}px -${sprite.row * size}px`,
        imageRendering: 'pixelated',
        display: 'inline-block',
        borderRadius: '4px' // Smooth out the baked-in background corners if any
      }}
    />
  );
};
