import React from 'react';
import './MinecraftCharacter3D.css';
import { ItemIcon } from '../../shared/components/ItemIcon';

interface CuboidProps {
  className: string;
  w: string;
  h: string;
  d: string;
  frontFaceContent?: React.ReactNode;
  children?: React.ReactNode;
}

const Cuboid: React.FC<CuboidProps> = ({ className, w, h, d, frontFaceContent, children }) => {
  const style = {
    '--w': w,
    '--h': h,
    '--d': d,
  } as React.CSSProperties;

  return (
    <div className={`mc-cuboid ${className}`} style={style}>
      <div className="mc-face mc-face-front">
        {frontFaceContent}
      </div>
      <div className="mc-face mc-face-back" />
      <div className="mc-face mc-face-left" />
      <div className="mc-face mc-face-right" />
      <div className="mc-face mc-face-top" />
      <div className="mc-face mc-face-bottom" />
      {children}
    </div>
  );
};

// Custom SVG pixel graphics for character heads and torsos (8x8 and 8x12 grids)
const CHARACTER_DESIGNS: Record<string, {
  headFront: React.ReactNode;
  torsoFront: React.ReactNode;
  skinClass: string;
}> = {
  steve: {
    skinClass: 'skin-steve',
    headFront: (
      <svg viewBox="0 0 8 8" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="2" fill="#2c1b18" />
        <rect x="0" y="2" width="1" height="1" fill="#2c1b18" />
        <rect x="7" y="2" width="1" height="1" fill="#2c1b18" />
        <rect x="1" y="2" width="6" height="6" fill="#e2b48a" />
        <rect x="0" y="3" width="1" height="5" fill="#e2b48a" />
        <rect x="7" y="3" width="1" height="5" fill="#e2b48a" />
        <rect x="1" y="4" width="1" height="1" fill="#fff" />
        <rect x="2" y="4" width="1" height="1" fill="#4a5fcf" />
        <rect x="5" y="4" width="1" height="1" fill="#4a5fcf" />
        <rect x="6" y="4" width="1" height="1" fill="#fff" />
        <rect x="3" y="5" width="2" height="1" fill="#be7b5c" />
        <rect x="2" y="6" width="4" height="1" fill="#5c3626" />
        <rect x="3" y="6" width="2" height="1" fill="#c68a5c" />
      </svg>
    ),
    torsoFront: (
      <svg viewBox="0 0 8 12" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="10" fill="#00b8a9" />
        <rect x="3" y="0" width="2" height="2" fill="#e2b48a" />
        <rect x="0" y="10" width="8" height="2" fill="#303f9f" />
      </svg>
    ),
  },
  alex: {
    skinClass: 'skin-alex',
    headFront: (
      <svg viewBox="0 0 8 8" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="3" fill="#d85e27" />
        <rect x="0" y="3" width="1" height="2" fill="#d85e27" />
        <rect x="7" y="3" width="1" height="2" fill="#d85e27" />
        <rect x="1" y="3" width="6" height="5" fill="#ebd3bc" />
        <rect x="0" y="5" width="1" height="3" fill="#ebd3bc" />
        <rect x="7" y="5" width="1" height="3" fill="#ebd3bc" />
        <rect x="1" y="4" width="1" height="1" fill="#fff" />
        <rect x="2" y="4" width="1" height="1" fill="#4f9a37" />
        <rect x="5" y="4" width="1" height="1" fill="#4f9a37" />
        <rect x="6" y="4" width="1" height="1" fill="#fff" />
        <rect x="3" y="6" width="2" height="1" fill="#e5937f" />
      </svg>
    ),
    torsoFront: (
      <svg viewBox="0 0 8 12" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="9" fill="#5c8e32" />
        <rect x="3" y="0" width="2" height="1" fill="#ebd3bc" />
        <rect x="0" y="9" width="8" height="1" fill="#3c2c1e" />
        <rect x="3" y="9" width="2" height="1" fill="#ffd700" />
        <rect x="0" y="10" width="8" height="2" fill="#5c4033" />
      </svg>
    ),
  },
  ironman: {
    skinClass: 'skin-ironman',
    headFront: (
      <svg viewBox="0 0 8 8" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="8" fill="#a81818" />
        <rect x="1" y="2" width="6" height="5" fill="#e5c120" />
        <rect x="2" y="1" width="4" height="1" fill="#e5c120" />
        <rect x="1" y="3" width="2" height="1" fill="#50e4ff" />
        <rect x="5" y="3" width="2" height="1" fill="#50e4ff" />
        <rect x="2" y="6" width="4" height="1" fill="#501010" />
      </svg>
    ),
    torsoFront: (
      <svg viewBox="0 0 8 12" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="12" fill="#a81818" />
        <rect x="3" y="3" width="2" height="2" fill="#fff" />
        <rect x="2" y="4" width="4" height="1" fill="#50e4ff" />
        <rect x="3" y="3" width="2" height="3" fill="#50e4ff" opacity="0.5" />
        <rect x="0" y="0" width="1" height="3" fill="#e5c120" />
        <rect x="7" y="0" width="1" height="3" fill="#e5c120" />
      </svg>
    ),
  },
  creeper: {
    skinClass: 'skin-creeper',
    headFront: (
      <svg viewBox="0 0 8 8" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="8" fill="#2d802d" />
        <rect x="2" y="2" width="4" height="4" fill="#151515" />
        <rect x="2" y="3" width="1" height="1" fill="#55ff55" />
        <rect x="5" y="3" width="1" height="1" fill="#55ff55" />
        <rect x="3" y="4" width="2" height="2" fill="#2d802d" />
        <rect x="2" y="5" width="4" height="1" fill="#2d802d" />
      </svg>
    ),
    torsoFront: (
      <svg viewBox="0 0 8 12" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="12" fill="#2d802d" />
        <rect x="3" y="0" width="2" height="12" fill="#151515" />
        <rect x="1" y="8" width="6" height="3" fill="#1d591d" />
        <rect x="3" y="8" width="2" height="3" fill="#151515" />
      </svg>
    ),
  },
  builder: {
    skinClass: 'skin-builder',
    headFront: (
      <svg viewBox="0 0 8 8" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="3" fill="#ffd700" />
        <rect x="0" y="2" width="8" height="1" fill="#cca300" />
        <rect x="0" y="3" width="8" height="5" fill="#e2b48a" />
        <rect x="1" y="4" width="1" height="1" fill="#fff" />
        <rect x="2" y="4" width="1" height="1" fill="#5c3626" />
        <rect x="5" y="4" width="1" height="1" fill="#5c3626" />
        <rect x="6" y="4" width="1" height="1" fill="#fff" />
        <rect x="2" y="6" width="4" height="1" fill="#5c3626" />
      </svg>
    ),
    torsoFront: (
      <svg viewBox="0 0 8 12" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="12" fill="#d32f2f" />
        <rect x="1" y="0" width="1" height="12" fill="#fbc02d" />
        <rect x="3" y="0" width="1" height="12" fill="#fbc02d" />
        <rect x="5" y="0" width="1" height="12" fill="#fbc02d" />
        <rect x="7" y="0" width="1" height="12" fill="#fbc02d" />
        <rect x="1" y="2" width="1" height="10" fill="#1976d2" />
        <rect x="6" y="2" width="1" height="10" fill="#1976d2" />
        <rect x="2" y="5" width="4" height="7" fill="#1976d2" />
        <rect x="1" y="4" width="1" height="1" fill="#cfd8dc" />
        <rect x="6" y="4" width="1" height="1" fill="#cfd8dc" />
      </svg>
    ),
  },
  chicken: {
    skinClass: 'skin-chicken',
    headFront: (
      <svg viewBox="0 0 8 8" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="8" fill="#eeeeee" />
        <rect x="1" y="3" width="1" height="2" fill="#111" />
        <rect x="6" y="3" width="1" height="2" fill="#111" />
        <rect x="3" y="5" width="2" height="2" fill="#ffaa00" />
        <rect x="2" y="6" width="4" height="1" fill="#ffaa00" />
        <rect x="3" y="7" width="2" height="1" fill="#d50000" />
      </svg>
    ),
    torsoFront: (
      <svg viewBox="0 0 8 12" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="12" fill="#eeeeee" />
        <rect x="2" y="2" width="4" height="2" fill="#d50000" />
        <rect x="3" y="3" width="2" height="1" fill="#eeeeee" />
        <rect x="3" y="2" width="2" height="1" fill="#990000" />
      </svg>
    ),
  },
};

// Elemental Skins (Overrides standard character features if equipped)
const ELEMENTAL_DESIGNS: Record<string, {
  headFront: React.ReactNode;
  torsoFront: React.ReactNode;
  skinClass: string;
}> = {
  I_SKIN_LAVA: {
    skinClass: 'skin-lava',
    headFront: (
      <svg viewBox="0 0 8 8" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="8" fill="#151518" />
        <rect x="1" y="1" width="2" height="1" fill="#ff4500" />
        <rect x="5" y="2" width="2" height="1" fill="#ff7f00" />
        <rect x="3" y="6" width="3" height="1" fill="#ff4500" />
        <rect x="1" y="4" width="2" height="1" fill="#ffea00" />
        <rect x="5" y="4" width="2" height="1" fill="#ffea00" />
      </svg>
    ),
    torsoFront: (
      <svg viewBox="0 0 8 12" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="12" fill="#151518" />
        <rect x="3" y="2" width="2" height="8" fill="#ff4500" />
        <rect x="2" y="5" width="4" height="2" fill="#ffea00" />
      </svg>
    ),
  },
  I_SKIN_ICE: {
    skinClass: 'skin-ice',
    headFront: (
      <svg viewBox="0 0 8 8" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="8" fill="#a5f2ff" opacity="0.8" />
        <rect x="2" y="1" width="3" height="1" fill="#ffffff" opacity="0.9" />
        <rect x="1" y="5" width="2" height="1" fill="#ffffff" opacity="0.9" />
        <rect x="1" y="4" width="2" height="1" fill="#ffffff" />
        <rect x="5" y="4" width="2" height="1" fill="#ffffff" />
        <rect x="2" y="4" width="1" height="1" fill="#00e5ff" />
        <rect x="5" y="4" width="1" height="1" fill="#00e5ff" />
      </svg>
    ),
    torsoFront: (
      <svg viewBox="0 0 8 12" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="12" fill="#7ab9eb" opacity="0.8" />
        <rect x="2" y="2" width="4" height="8" fill="#a5f2ff" opacity="0.6" />
      </svg>
    ),
  },
  I_SKIN_GOLD: {
    skinClass: 'skin-gold',
    headFront: (
      <svg viewBox="0 0 8 8" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="8" fill="#ffd700" />
        <rect x="1" y="0" width="1" height="1" fill="#ff3d00" />
        <rect x="3" y="0" width="2" height="1" fill="#3f51b5" />
        <rect x="6" y="0" width="1" height="1" fill="#ff3d00" />
        <rect x="1" y="3" width="6" height="3" fill="#b8860b" />
        <rect x="2" y="4" width="1" height="1" fill="#fff" />
        <rect x="3" y="4" width="1" height="1" fill="#e040fb" />
        <rect x="5" y="4" width="1" height="1" fill="#e040fb" />
        <rect x="6" y="4" width="1" height="1" fill="#fff" />
      </svg>
    ),
    torsoFront: (
      <svg viewBox="0 0 8 12" width="100%" height="100%" shapeRendering="crispEdges">
        <rect x="0" y="0" width="8" height="12" fill="#ffd700" />
        <rect x="1" y="0" width="6" height="3" fill="#3f51b5" />
        <rect x="3" y="5" width="2" height="2" fill="#d50000" />
      </svg>
    ),
  },
};

interface MinecraftCharacter3DProps {
  skinId: string | null;
  characterId?: string; // 'steve' | 'alex' | 'ironman' | 'creeper' | 'builder' | 'chicken'
  equippedPickaxeId?: string | null;
  equippedSwordId?: string | null;
}

export const MinecraftCharacter3D: React.FC<MinecraftCharacter3DProps> = ({
  skinId,
  characterId = 'steve',
  equippedPickaxeId,
  equippedSwordId,
}) => {
  const heldItemId = equippedSwordId || equippedPickaxeId || null;

  // Determine current active design (Lava, Ice, Gold take priority; fallback to selected character design)
  const getActiveDesign = () => {
    if (skinId && ELEMENTAL_DESIGNS[skinId]) {
      return ELEMENTAL_DESIGNS[skinId];
    }
    return CHARACTER_DESIGNS[characterId] || CHARACTER_DESIGNS.steve;
  };

  const design = getActiveDesign();
  const skinClass = design.skinClass;

  return (
    <div className="mc-scene" title="Interactive 3D Preview (Hover to pause & tilt)">
      <div className={`mc-character ${skinClass}`}>
        {/* Torso */}
        <Cuboid 
          className="mc-torso" 
          w="40px" 
          h="60px" 
          d="20px"
          frontFaceContent={design.torsoFront}
        >
          {/* Head */}
          <Cuboid 
            className="mc-head" 
            w="40px" 
            h="40px" 
            d="40px"
            frontFaceContent={design.headFront}
          />

          {/* Left Arm */}
          <Cuboid className="mc-arm-left" w="20px" h="60px" d="20px" />

          {/* Right Arm holds active weapon */}
          <Cuboid className="mc-arm-right" w="20px" h="60px" d="20px">
            {heldItemId && (
              <div className="mc-held-item">
                <ItemIcon itemId={heldItemId} size={32} />
              </div>
            )}
          </Cuboid>

          {/* Left Leg */}
          <Cuboid className="mc-leg-left" w="20px" h="60px" d="20px" />

          {/* Right Leg */}
          <Cuboid className="mc-leg-right" w="20px" h="60px" d="20px" />
        </Cuboid>
      </div>
    </div>
  );
};
