import React, { useRef, useEffect } from 'react';
import type { MicState } from '../../types/kiosk';

interface AIOrbCanvasProps {
  micState: MicState;
  size?: number;
}

export const AIOrbCanvas: React.FC<AIOrbCanvasProps> = ({ micState, size = 140 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let angle = 0;

    // Particle setup
    const particles: { x: number; y: number; radius: number; speed: number; angle: number; opacity: number }[] = [];
    for (let i = 0; i < 24; i++) {
      particles.push({
        x: (Math.random() - 0.5) * size,
        y: (Math.random() - 0.5) * size,
        radius: Math.random() * 2 + 1,
        speed: Math.random() * 0.02 + 0.005,
        angle: Math.random() * Math.PI * 2,
        opacity: Math.random() * 0.7 + 0.3,
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, size, size);
      const centerX = size / 2;
      const centerY = size / 2;
      const baseRadius = size * 0.36;

      angle += micState === 'listening' ? 0.06 : 0.025;

      // 1. Outer soft glowing rings
      const pulseFactor = micState === 'listening' ? Math.sin(angle * 3) * 6 + 8 : Math.sin(angle) * 3;
      
      const outerGlow = ctx.createRadialGradient(
        centerX,
        centerY,
        baseRadius * 0.8,
        centerX,
        centerY,
        baseRadius + 22 + pulseFactor
      );
      outerGlow.addColorStop(0, 'rgba(120, 189, 215, 0.45)');
      outerGlow.addColorStop(0.6, 'rgba(22, 133, 184, 0.25)');
      outerGlow.addColorStop(1, 'rgba(213, 238, 245, 0)');

      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius + 22 + pulseFactor, 0, Math.PI * 2);
      ctx.fillStyle = outerGlow;
      ctx.fill();

      // 2. Main Orb Body Gradient
      const orbGrad = ctx.createRadialGradient(
        centerX - baseRadius * 0.3,
        centerY - baseRadius * 0.3,
        baseRadius * 0.1,
        centerX,
        centerY,
        baseRadius
      );
      
      if (micState === 'listening') {
        orbGrad.addColorStop(0, '#FFFFFF');
        orbGrad.addColorStop(0.3, '#A8D9E8');
        orbGrad.addColorStop(0.75, '#1685B8');
        orbGrad.addColorStop(1, '#086A9D');
      } else if (micState === 'understanding') {
        orbGrad.addColorStop(0, '#FFFFFF');
        orbGrad.addColorStop(0.35, '#DDD6FE');
        orbGrad.addColorStop(0.7, '#8B5CF6');
        orbGrad.addColorStop(1, '#1685B8');
      } else {
        orbGrad.addColorStop(0, '#FFFFFF');
        orbGrad.addColorStop(0.4, '#D5EEF5');
        orbGrad.addColorStop(0.8, '#78BDD7');
        orbGrad.addColorStop(1, '#1685B8');
      }

      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius, 0, Math.PI * 2);
      ctx.fillStyle = orbGrad;
      ctx.shadowColor = 'rgba(22, 133, 184, 0.5)';
      ctx.shadowBlur = 20;
      ctx.fill();
      ctx.shadowBlur = 0;

      // 3. Animated Horizontal Waveform line passing through orb
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2.5;

      const waveWidth = baseRadius * 1.5;
      const startX = centerX - waveWidth / 2;
      const endX = centerX + waveWidth / 2;

      for (let x = startX; x <= endX; x += 2) {
        const normX = (x - startX) / waveWidth;
        const amplitude = micState === 'listening' ? 14 : 5;
        const freq = micState === 'listening' ? 0.08 : 0.04;
        const y = centerY + Math.sin(x * freq + angle * 4) * amplitude * Math.sin(normX * Math.PI);
        if (x === startX) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      // 4. Internal Shimmer / Highlights
      ctx.beginPath();
      ctx.ellipse(
        centerX - baseRadius * 0.25,
        centerY - baseRadius * 0.35,
        baseRadius * 0.35,
        baseRadius * 0.2,
        -Math.PI / 6,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fill();

      // 5. Floating Particles around orb
      particles.forEach((p) => {
        p.angle += p.speed;
        const px = centerX + Math.cos(p.angle) * (baseRadius + 12);
        const py = centerY + Math.sin(p.angle) * (baseRadius + 12);

        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
        ctx.fill();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [micState, size]);

  return (
    <div className="relative flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        className="drop-shadow-lg transition-transform duration-300"
      />
    </div>
  );
};
