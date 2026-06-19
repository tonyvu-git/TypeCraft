import React from 'react';

// Finger assignments for each key
// 0=pinky-L, 1=ring-L, 2=middle-L, 3=index-L, 4=index-R, 5=middle-R, 6=ring-R, 7=pinky-R, 8=thumb
const FINGER_NAMES = ['Út trái', 'Áp út trái', 'Giữa trái', 'Trỏ trái', 'Trỏ phải', 'Giữa phải', 'Áp út phải', 'Út phải', 'Ngón cái'];
const FINGER_COLORS = [
  '#e74c3c', // 0 pinky L - red
  '#e67e22', // 1 ring L - orange  
  '#2ecc71', // 2 middle L - green
  '#3498db', // 3 index L - blue
  '#9b59b6', // 4 index R - purple
  '#2ecc71', // 5 middle R - green
  '#e67e22', // 6 ring R - orange
  '#e74c3c', // 7 pinky R - red
  '#aaaaaa', // 8 thumb - grey
];

interface KeyDef {
  label: string;
  finger: number;
  width?: number;
  isHome?: boolean;
}

const KEYBOARD_ROWS: KeyDef[][] = [
  // Number row
  [
    { label: '`', finger: 0 }, { label: '1', finger: 0 }, { label: '2', finger: 1 },
    { label: '3', finger: 2 }, { label: '4', finger: 3 }, { label: '5', finger: 3 },
    { label: '6', finger: 4 }, { label: '7', finger: 4 }, { label: '8', finger: 5 },
    { label: '9', finger: 6 }, { label: '0', finger: 7 }, { label: '-', finger: 7 },
    { label: '=', finger: 7 },
  ],
  // QWERTY row
  [
    { label: 'Q', finger: 0 }, { label: 'W', finger: 1 }, { label: 'E', finger: 2 },
    { label: 'R', finger: 3 }, { label: 'T', finger: 3 }, { label: 'Y', finger: 4 },
    { label: 'U', finger: 4 }, { label: 'I', finger: 5 }, { label: 'O', finger: 6 },
    { label: 'P', finger: 7 }, { label: '[', finger: 7 }, { label: ']', finger: 7 },
  ],
  // Home row
  [
    { label: 'A', finger: 0, isHome: true }, { label: 'S', finger: 1, isHome: true },
    { label: 'D', finger: 2, isHome: true }, { label: 'F', finger: 3, isHome: true },
    { label: 'G', finger: 3 }, { label: 'H', finger: 4 },
    { label: 'J', finger: 4, isHome: true }, { label: 'K', finger: 5, isHome: true },
    { label: 'L', finger: 6, isHome: true }, { label: ';', finger: 7, isHome: true },
    { label: "'", finger: 7 },
  ],
  // Bottom row
  [
    { label: 'Z', finger: 0 }, { label: 'X', finger: 1 }, { label: 'C', finger: 2 },
    { label: 'V', finger: 3 }, { label: 'B', finger: 3 }, { label: 'N', finger: 4 },
    { label: 'M', finger: 4 }, { label: ',', finger: 5 }, { label: '.', finger: 6 },
    { label: '/', finger: 7 },
  ],
];

const HandGuide: React.FC<{ isLeft: boolean; activeFinger: number }> = ({ isLeft, activeFinger }) => {
  const skin = "#f4b485";
  const pinky = isLeft ? 0 : 7;
  const ring = isLeft ? 1 : 6;
  const middle = isLeft ? 2 : 5;
  const index = isLeft ? 3 : 4;
  const thumb = 8; 

  const getCapStyle = (fIndex: number) => {
    const isActive = activeFinger === fIndex;
    return {
      fill: FINGER_COLORS[fIndex],
      stroke: "#fff",
      strokeWidth: isActive ? 3 : 0,
      transform: isActive ? 'scale(1.2)' : 'scale(1)',
      transformOrigin: 'center',
      transition: 'all 0.15s ease',
      filter: isActive ? `drop-shadow(0 0 6px ${FINGER_COLORS[fIndex]})` : 'none',
    };
  };

  const getFingerStyle = (fIndex: number) => {
    const isActive = activeFinger === fIndex;
    return {
      fill: skin,
      transform: isActive ? 'translateY(-4px)' : 'none',
      transition: 'all 0.15s ease',
    };
  };

  return (
    <svg viewBox="0 0 120 120" width="110" height="110" style={{ filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.3))', overflow: 'visible' }}>
      {isLeft ? (
        <g>
          {/* Fingers */}
          <rect x="20" y="35" width="14" height="60" rx="7" {...getFingerStyle(pinky)} />
          <rect x="36" y="20" width="14" height="75" rx="7" {...getFingerStyle(ring)} />
          <rect x="52" y="10" width="14" height="85" rx="7" {...getFingerStyle(middle)} />
          <rect x="68" y="25" width="14" height="70" rx="7" {...getFingerStyle(index)} />
          {/* Thumb */}
          <g transform="translate(75, 75) rotate(-25)">
            <rect x="0" y="0" width="35" height="16" rx="8" {...getFingerStyle(thumb)} />
          </g>
          {/* Palm */}
          <rect x="20" y="55" width="62" height="55" rx="12" fill={skin} />
          
          {/* Colored Caps */}
          <rect x="21" y="37" width="12" height="12" rx="3" {...getCapStyle(pinky)} />
          <rect x="37" y="22" width="12" height="12" rx="3" {...getCapStyle(ring)} />
          <rect x="53" y="12" width="12" height="12" rx="3" {...getCapStyle(middle)} />
          <rect x="69" y="27" width="12" height="12" rx="3" {...getCapStyle(index)} />
          <g transform="translate(75, 75) rotate(-25)">
            <rect x="21" y="2" width="12" height="12" rx="3" {...getCapStyle(thumb)} />
          </g>
        </g>
      ) : (
        <g>
          {/* Fingers */}
          <rect x="38" y="25" width="14" height="70" rx="7" {...getFingerStyle(index)} />
          <rect x="54" y="10" width="14" height="85" rx="7" {...getFingerStyle(middle)} />
          <rect x="70" y="20" width="14" height="75" rx="7" {...getFingerStyle(ring)} />
          <rect x="86" y="35" width="14" height="60" rx="7" {...getFingerStyle(pinky)} />
          {/* Thumb */}
          <g transform="translate(45, 75) rotate(25)">
            <rect x="-35" y="0" width="35" height="16" rx="8" {...getFingerStyle(thumb)} />
          </g>
          {/* Palm */}
          <rect x="38" y="55" width="62" height="55" rx="12" fill={skin} />
          
          {/* Colored Caps */}
          <rect x="39" y="27" width="12" height="12" rx="3" {...getCapStyle(index)} />
          <rect x="55" y="12" width="12" height="12" rx="3" {...getCapStyle(middle)} />
          <rect x="71" y="22" width="12" height="12" rx="3" {...getCapStyle(ring)} />
          <rect x="87" y="37" width="12" height="12" rx="3" {...getCapStyle(pinky)} />
          <g transform="translate(45, 75) rotate(25)">
            <rect x="-33" y="2" width="12" height="12" rx="3" {...getCapStyle(thumb)} />
          </g>
        </g>
      )}
    </svg>
  );
};

interface VirtualKeyboardProps {
  activeKey?: string;
  showFingers?: boolean;
  skinId?: string | null;
}

const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({ activeKey, showFingers = true, skinId }) => {
  const activeUpper = activeKey === 'SPACE' ? ' ' : (activeKey?.toUpperCase() || '');

  // Determine skin class
  const skinClass = skinId === 'I_SKIN_LAVA' ? 'vk-skin-lava'
    : skinId === 'I_SKIN_ICE' ? 'vk-skin-ice'
    : skinId === 'I_SKIN_GOLD' ? 'vk-skin-gold'
    : '';

  // Find which finger is needed
  let activeFinger = -1;
  if (activeUpper === ' ') {
    activeFinger = 8; // Spacebar -> Thumb
  } else {
    for (const row of KEYBOARD_ROWS) {
      for (const key of row) {
        if (key.label === activeUpper) {
          activeFinger = key.finger;
          break;
        }
      }
    }
  }

  return (
    <div className="vk-wrapper" style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center', width: '100%' }}>
      
      {/* Current finger instruction */}
      {activeFinger >= 0 && (
        <div className="vk-instruction" style={{ width: '100%', maxWidth: '820px', margin: '0 auto', marginTop: 0, borderBottom: '1px solid #444', borderTop: 'none', background: 'linear-gradient(90deg, rgba(26,26,26,0) 0%, rgba(42,42,42,1) 50%, rgba(26,26,26,0) 100%)' }}>
          <span>Phím </span>
          <span className="vk-instruction-key" style={{ color: FINGER_COLORS[activeFinger] }}>
            {activeUpper === ' ' ? 'SPACE' : activeUpper}
          </span>
          <span> → Dùng ngón </span>
          <span style={{ color: FINGER_COLORS[activeFinger], fontWeight: 'bold' }}>{FINGER_NAMES[activeFinger]}</span>
          <span> {activeFinger === 8 ? '(tay nào cũng được)' : activeFinger <= 3 ? '(tay trái)' : '(tay phải)'}</span>
        </div>
      )}

      {/* Top Layout: Keyboard on Left, Hands on Right */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '24px', justifyContent: 'center', width: '100%' }}>
        
        {/* Keyboard */}
        <div className={`vk-container ${skinClass}`} style={{ margin: 0, width: 'auto' }}>
          <div className="vk-keyboard">
            {KEYBOARD_ROWS.map((row, ri) => (
              <div key={ri} className="vk-row" style={{ paddingLeft: `${ri * 16}px` }}>
                {row.map((key) => {
                  const isActive = key.label === activeUpper;
                  const isHighlighted = activeFinger >= 0 && key.finger === activeFinger;
                  const fingerColor = FINGER_COLORS[key.finger];

                  return (
                    <div
                      key={key.label}
                      className={`vk-key ${isActive ? 'vk-key-active' : ''} ${isHighlighted ? 'vk-key-highlight' : ''} ${key.isHome ? 'vk-key-home' : ''}`}
                      style={{
                        '--finger-color': fingerColor,
                        borderBottomColor: fingerColor,
                      } as React.CSSProperties}
                    >
                      <span className="vk-key-label">{key.label}</span>
                      {key.isHome && <span className="vk-key-dot">●</span>}
                    </div>
                  );
                })}
              </div>
            ))}

            {/* Spacebar */}
            <div className="vk-row" style={{ paddingLeft: '80px' }}>
              <div 
                className={`vk-key vk-spacebar ${activeUpper === ' ' ? 'vk-key-active' : ''}`} 
                style={{ 
                  borderBottomColor: '#888',
                  '--finger-color': FINGER_COLORS[8]
                } as React.CSSProperties}
              >
                <span className="vk-key-label" style={{ fontSize: '14px' }}>SPACE</span>
              </div>
            </div>
          </div>
        </div>

        {/* Hand Guides to the Right */}
        {showFingers && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', background: '#2a2a2a', padding: '16px', borderRadius: '4px', border: '3px solid #444', boxShadow: '0 4px 12px rgba(0,0,0,0.5)' }}>
            <div style={{ color: '#aaa', fontFamily: '"Press Start 2P", monospace', fontSize: '12px', marginBottom: '8px', textShadow: '1px 1px 0 #000' }}>
              HOME ROW
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <HandGuide isLeft={true} activeFinger={activeFinger} />
              <HandGuide isLeft={false} activeFinger={activeFinger} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VirtualKeyboard;
