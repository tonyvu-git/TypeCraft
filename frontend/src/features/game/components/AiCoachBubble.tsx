import React, { useState, useEffect } from 'react';

const TypewriterText: React.FC<{ text: string }> = ({ text }) => {
  const [displayed, setDisplayed] = useState('');
  
  useEffect(() => {
    setDisplayed('');
    let i = 0;
    const interval = setInterval(() => {
      setDisplayed(text.slice(0, i + 1));
      i++;
      if (i >= text.length) clearInterval(interval);
    }, 30);
    return () => clearInterval(interval);
  }, [text]);

  return <>{displayed}</>;
};

interface AiCoachBubbleProps {
  message: string;
}

const AiCoachBubble: React.FC<AiCoachBubbleProps> = ({ message }) => {
  return (
    <div style={{
      position: 'absolute', bottom: '30px', right: '40px',
      display: 'flex', gap: '16px', alignItems: 'flex-end',
      zIndex: 101, animation: 'slideUp 0.5s ease-out',
      maxWidth: '500px'
    }}>
      <div style={{
        background: 'rgba(0, 0, 0, 0.9)', border: '3px solid #50c878',
        padding: '16px 20px', borderRadius: '16px 16px 0 16px',
        fontFamily: '"VT323", monospace', fontSize: '24px', color: '#fff',
        boxShadow: '0 8px 24px rgba(0,0,0,0.8)',
        position: 'relative', marginBottom: '20px'
      }}>
        <div style={{
          position: 'absolute', bottom: '-3px', right: '-12px',
          width: '0', height: '0', borderTop: '16px solid transparent',
          borderBottom: '0px solid transparent', borderLeft: '14px solid #50c878'
        }}></div>
        <div style={{
          position: 'absolute', bottom: '0px', right: '-8px',
          width: '0', height: '0', borderTop: '12px solid transparent',
          borderBottom: '0px solid transparent', borderLeft: '10px solid #000'
        }}></div>
        <TypewriterText text={message} />
      </div>
      <div style={{ textAlign: 'center' }}>
        <img src="/steve.png" alt="Steve" style={{
          width: '80px', height: '80px', imageRendering: 'pixelated',
          border: '3px solid #444', borderRadius: '8px', background: '#222',
          boxShadow: '0 8px 16px rgba(0,0,0,0.6)'
        }} />
        <div style={{ fontFamily: '"Press Start 2P", monospace', fontSize: '10px', color: '#50c878', marginTop: '8px', textShadow: '1px 1px 0 #000' }}>STEVE</div>
      </div>
    </div>
  );
};

export default AiCoachBubble;
