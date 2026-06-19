import React, { useEffect, useRef, useCallback } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

export const spawnParticles = (x: number, y: number, color: string = '#ffd700', count: number = 10) => {
  const event = new CustomEvent('spawn-particles', {
    detail: { x, y, color, count }
  });
  window.dispatchEvent(event);
};

const ParticleSystem: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animationRef = useRef<number | null>(null);

  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
  }, []);

  useEffect(() => {
    initCanvas();
    window.addEventListener('resize', initCanvas);
    return () => window.removeEventListener('resize', initCanvas);
  }, [initCanvas]);

  useEffect(() => {
    const handleSpawn = (e: Event) => {
      const customEvent = e as CustomEvent;
      const { x, y, color, count } = customEvent.detail;
      
      const newParticles: Particle[] = Array.from({ length: count }).map(() => ({
        x,
        y,
        vx: (Math.random() - 0.5) * 15,
        vy: (Math.random() - 0.5) * 15 - 5, // upward bias
        color,
        life: 1,
        maxLife: Math.random() * 0.5 + 0.5,
        size: Math.random() * 6 + 6, // 6-12px size for blocky pixel look
      }));

      particlesRef.current.push(...newParticles);
    };

    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const btn = target.closest('.btn-pixel');
      if (btn) {
        // const rect = btn.getBoundingClientRect();
        // Spawn particles from center of button
        // const x = rect.left + rect.width / 2;
        // const y = rect.top + rect.height / 2;
        
        let color = '#a0a0a0'; // default stone
        if (btn.classList.contains('primary')) color = '#7bc143'; // grass
        else if (btn.classList.contains('danger')) color = '#ff4444'; // redstone
        else if (btn.classList.contains('sidebar-play-btn')) color = '#5B8731'; // specific for play button
        
        spawnParticles(e.clientX, e.clientY, color, 12); // Spawn near mouse cursor for better feel
      }
    };

    window.addEventListener('spawn-particles', handleSpawn);
    window.addEventListener('click', handleGlobalClick);
    
    return () => {
      window.removeEventListener('spawn-particles', handleSpawn);
      window.removeEventListener('click', handleGlobalClick);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastTime = performance.now();

    const update = (time: number) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const activeParticles = [];

      for (let i = 0; i < particlesRef.current.length; i++) {
        const p = particlesRef.current[i];
        
        p.vy += 35 * dt; // gravity
        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;
        p.life -= dt;

        if (p.life > 0) {
          const alpha = Math.max(0, p.life / p.maxLife);
          ctx.globalAlpha = alpha;
          
          // Draw main pixel block
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.size), Math.round(p.size));
          
          // Draw pixel inner shadow (top/left) for 3D effect
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.size), 2);
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, Math.round(p.size));
          
          // Draw pixel outer shadow (bottom/right)
          ctx.fillStyle = 'rgba(0,0,0,0.4)';
          ctx.fillRect(Math.round(p.x), Math.round(p.y + p.size - 2), Math.round(p.size), 2);
          ctx.fillRect(Math.round(p.x + p.size - 2), Math.round(p.y), 2, Math.round(p.size));
          
          // Draw black border around particle
          ctx.strokeStyle = 'rgba(0,0,0,0.8)';
          ctx.lineWidth = 1;
          ctx.strokeRect(Math.round(p.x), Math.round(p.y), Math.round(p.size), Math.round(p.size));

          activeParticles.push(p);
        }
      }

      particlesRef.current = activeParticles;
      animationRef.current = requestAnimationFrame(update);
    };

    animationRef.current = requestAnimationFrame(update);
    
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none', // Allow clicks to pass through
        zIndex: 9999, // On top of everything
        imageRendering: 'pixelated'
      }}
    />
  );
};

export default ParticleSystem;
