import React, { useEffect, useRef, useState } from 'react';
import { useThemeCustomizer } from '../context/ThemeCustomizerContext';
import './MouseEffects.css';

type EffectType = 'none' | 'particles' | 'fireworks' | 'snow' | 'rain' | 'fire' | 'sparkles' | 'hearts' | 'bubbles' | 'leaves' | 'butterflies' | 'stars';

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
  trail?: Array<{ x: number; y: number }>;
}

const MouseEffects: React.FC = () => {
  const { colors } = useThemeCustomizer();
  const [particles, setParticles] = useState<Particle[]>([]);
  const [trails, setTrails] = useState<Array<{ x: number; y: number; id: number }>>([]);
  const particleIdRef = useRef(0);
  const trailIdRef = useRef(0);
  const mousePos = useRef({ x: 0, y: 0 });
  const lastMousePos = useRef({ x: 0, y: 0 });
  const animationFrameRef = useRef<number | undefined>(undefined);
  const isMouseDownRef = useRef(false);
  const particleIntervalRef = useRef<number | undefined>(undefined);

  const clickEffect = colors.clickEffect || 'particles';
  const trailEffect = colors.mouseTrailEffect || 'none';

  // Create particles on click
  const createClickEffect = (x: number, y: number) => {
    if (clickEffect === 'none') return;

    const newParticles: Particle[] = [];
    const particleCount = clickEffect === 'fireworks' ? 30 : clickEffect === 'fire' ? 20 : 15;

    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.PI * 2 * i) / particleCount;
      const velocity = clickEffect === 'fireworks' ? 5 + Math.random() * 3 : 
                       clickEffect === 'fire' ? 2 + Math.random() * 2 :
                       clickEffect === 'bubbles' ? 1 + Math.random() * 2 :
                       3 + Math.random() * 2;

      const particle: Particle = {
        id: particleIdRef.current++,
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: clickEffect === 'bubbles' ? -Math.abs(Math.sin(angle) * velocity) :
            clickEffect === 'fire' ? -Math.abs(Math.sin(angle) * velocity) - 2 :
            Math.sin(angle) * velocity,
        life: 1,
        maxLife: clickEffect === 'fireworks' ? 60 : clickEffect === 'fire' ? 40 : 30,
        size: clickEffect === 'fireworks' ? 4 : 
              clickEffect === 'hearts' ? 12 :
              clickEffect === 'butterflies' ? 16 :
              clickEffect === 'stars' ? 10 : 6,
        color: getParticleColor(clickEffect, i, particleCount),
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 10,
        opacity: 1,
        trail: [],
      };

      newParticles.push(particle);
    }

    setParticles((prev) => [...prev, ...newParticles]);
  };

  // Get color based on effect type
  const getParticleColor = (effect: string, index: number, total: number): string => {
    const hue = (360 * index) / total;
    
    switch (effect) {
      case 'fireworks':
        return `hsl(${hue}, 100%, 60%)`;
      case 'fire':
        return `hsl(${20 + Math.random() * 40}, 100%, ${50 + Math.random() * 20}%)`;
      case 'snow':
        return '#ffffff';
      case 'rain':
        return '#6bb6ff';
      case 'sparkles':
        return `hsl(${hue}, 80%, 70%)`;
      case 'hearts':
        return ['#ff6b9d', '#ff1744', '#f06292'][Math.floor(Math.random() * 3)];
      case 'bubbles':
        return `rgba(${100 + Math.random() * 155}, ${200 + Math.random() * 55}, 255, 0.6)`;
      case 'leaves':
        return ['#ff9800', '#ff5722', '#ffeb3b', '#8bc34a', '#4caf50'][Math.floor(Math.random() * 5)];
      case 'butterflies':
        return `hsl(${hue}, 70%, 60%)`;
      case 'stars':
        return '#ffd700';
      default:
        return colors.primary;
    }
  };

  // Create trail particles
  const createTrailParticle = (x: number, y: number) => {
    if (trailEffect === 'none') return;

    const distance = Math.hypot(x - lastMousePos.current.x, y - lastMousePos.current.y);
    if (distance < 10) return; // Don't create if mouse hasn't moved much

    lastMousePos.current = { x, y };

    const trail = {
      x,
      y,
      id: trailIdRef.current++,
    };

    setTrails((prev) => [...prev.slice(-30), trail]); // Keep last 30 trail points

    // Create particles for certain effects
    if (['sparkles', 'stars', 'fire'].includes(trailEffect) && Math.random() > 0.7) {
      const particle: Particle = {
        id: particleIdRef.current++,
        x,
        y,
        vx: (Math.random() - 0.5) * 2,
        vy: trailEffect === 'fire' ? -(Math.random() * 2 + 1) : (Math.random() - 0.5) * 2,
        life: 1,
        maxLife: 20,
        size: trailEffect === 'stars' ? 8 : 4,
        color: getParticleColor(trailEffect, 0, 1),
        opacity: 1,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 5,
        trail: [],
      };

      setParticles((prev) => [...prev, particle]);
    }
  };

  // Update particles
  useEffect(() => {
    const animate = () => {
      setParticles((prev) => {
        return prev
          .map((p) => {
            const newLife = p.life - 1 / p.maxLife;
            if (newLife <= 0) return null;

            let newVy = p.vy;
            let newVx = p.vx;

            // Apply gravity for certain effects
            if (['fireworks', 'leaves', 'rain', 'snow'].includes(clickEffect) || 
                ['rain', 'snow'].includes(trailEffect)) {
              newVy += clickEffect === 'rain' || trailEffect === 'rain' ? 0.3 : 
                       clickEffect === 'snow' || trailEffect === 'snow' ? 0.05 : 0.15;
            }

            // Apply wind for leaves and butterflies
            if (clickEffect === 'leaves' || clickEffect === 'butterflies') {
              newVx += Math.sin(Date.now() * 0.002 + p.id) * 0.1;
            }

            // Bubbles float up
            if (clickEffect === 'bubbles') {
              newVy -= 0.05;
              newVx += Math.sin(Date.now() * 0.003 + p.id) * 0.05;
            }

            return {
              ...p,
              x: p.x + newVx,
              y: p.y + newVy,
              vx: newVx * 0.98, // Air resistance
              vy: newVy,
              life: newLife,
              rotation: p.rotation + p.rotationSpeed,
              opacity: newLife,
            };
          })
          .filter((p): p is Particle => p !== null);
      });

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    if (clickEffect !== 'none' || trailEffect !== 'none') {
      animate();
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [clickEffect, trailEffect]);

  // Handle mouse events
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (!isMouseDownRef.current) {
        createClickEffect(e.clientX, e.clientY);
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      isMouseDownRef.current = true;
      createClickEffect(e.clientX, e.clientY);
      
      // Start continuous particle generation while holding
      if (clickEffect !== 'none') {
        particleIntervalRef.current = window.setInterval(() => {
          if (isMouseDownRef.current) {
            createClickEffect(mousePos.current.x, mousePos.current.y);
          }
        }, 150); // Generate particles every 150ms while holding
      }
    };

    const handleMouseUp = () => {
      isMouseDownRef.current = false;
      if (particleIntervalRef.current) {
        clearInterval(particleIntervalRef.current);
        particleIntervalRef.current = undefined;
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
      createTrailParticle(e.clientX, e.clientY);
    };

    document.addEventListener('click', handleClick);
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mouseup', handleMouseUp);
    
    if (trailEffect !== 'none') {
      document.addEventListener('mousemove', handleMouseMove);
    }

    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mousemove', handleMouseMove);
      
      if (particleIntervalRef.current) {
        clearInterval(particleIntervalRef.current);
      }
    };
  }, [clickEffect, trailEffect, colors.primary]);

  // Render particle based on effect type
  const renderParticle = (p: Particle) => {
    const style: React.CSSProperties = {
      left: p.x,
      top: p.y,
      width: p.size,
      height: p.size,
      opacity: p.opacity,
      transform: `translate(-50%, -50%) rotate(${p.rotation}deg)`,
    };

    const className = `mouse-effect-particle ${clickEffect}`;

    // Special rendering for specific effects
    if (clickEffect === 'hearts') {
      return (
        <div key={p.id} className={className} style={{ ...style, color: p.color }}>
          ❤️
        </div>
      );
    }

    if (clickEffect === 'butterflies') {
      return (
        <div key={p.id} className={className} style={{ ...style, color: p.color }}>
          🦋
        </div>
      );
    }

    if (clickEffect === 'leaves') {
      return (
        <div key={p.id} className={className} style={{ ...style, color: p.color }}>
          🍂
        </div>
      );
    }

    if (clickEffect === 'stars' || trailEffect === 'stars') {
      return (
        <div key={p.id} className={className} style={{ ...style, color: p.color }}>
          ⭐
        </div>
      );
    }

    if (clickEffect === 'sparkles' || trailEffect === 'sparkles') {
      return (
        <div key={p.id} className={className} style={{ ...style, color: p.color }}>
          ✨
        </div>
      );
    }

    // Default circle particle
    return (
      <div
        key={p.id}
        className={className}
        style={{
          ...style,
          backgroundColor: p.color,
          borderRadius: clickEffect === 'bubbles' ? '50%' : '50%',
          border: clickEffect === 'bubbles' ? '2px solid rgba(255, 255, 255, 0.5)' : 'none',
          boxShadow: clickEffect === 'fire' ? `0 0 ${p.size * 2}px ${p.color}` :
                     clickEffect === 'fireworks' ? `0 0 ${p.size}px ${p.color}` : 'none',
        }}
      />
    );
  };

  // Render trail
  const renderTrail = () => {
    if (trailEffect === 'none' || trails.length === 0) return null;

    return trails.map((trail, index) => {
      const opacity = (index + 1) / trails.length;
      const size = 8 + (index / trails.length) * 4;

      return (
        <div
          key={trail.id}
          className={`mouse-trail ${trailEffect}`}
          style={{
            left: trail.x,
            top: trail.y,
            width: size,
            height: size,
            opacity: opacity * 0.6,
            backgroundColor: trailEffect === 'fire' ? '#ff6600' :
                           trailEffect === 'rain' ? '#6bb6ff' :
                           trailEffect === 'snow' ? '#ffffff' :
                           colors.primary,
            transform: 'translate(-50%, -50%)',
          }}
        />
      );
    });
  };

  if (clickEffect === 'none' && trailEffect === 'none') return null;

  return (
    <div className="mouse-effects-container">
      {renderTrail()}
      {particles.map(renderParticle)}
    </div>
  );
};

export default MouseEffects;
