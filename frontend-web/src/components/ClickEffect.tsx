import React, { useEffect, useState } from 'react';
import './ClickEffect.css';

interface Particle {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
  velocityX: number;
  velocityY: number;
}

const ClickEffect: React.FC = () => {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const colors = ['#007bff', '#00d4ff', '#ff6b6b', '#ffd93d', '#6bcf7f'];
      const newParticles: Particle[] = [];

      // Create 12 particles per click
      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 * i) / 12;
        const velocity = 2 + Math.random() * 3;
        
        newParticles.push({
          id: Date.now() + i,
          x: e.clientX,
          y: e.clientY,
          color: colors[Math.floor(Math.random() * colors.length)],
          size: 4 + Math.random() * 6,
          velocityX: Math.cos(angle) * velocity,
          velocityY: Math.sin(angle) * velocity,
        });
      }

      setParticles(prev => [...prev, ...newParticles]);

      // Remove particles after animation
      setTimeout(() => {
        setParticles(prev => prev.filter(p => !newParticles.some(np => np.id === p.id)));
      }, 1000);
    };

    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  return (
    <div className="click-effect-container">
      {particles.map(particle => (
        <div
          key={particle.id}
          className="particle"
          style={{
            left: particle.x,
            top: particle.y,
            width: particle.size,
            height: particle.size,
            backgroundColor: particle.color,
            '--velocity-x': particle.velocityX,
            '--velocity-y': particle.velocityY,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
};

export default ClickEffect;
