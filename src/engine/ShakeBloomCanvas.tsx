import React, { useEffect, useRef } from 'react';
import { AmbientEffectType } from '../types/gift';
import { useAppearance } from '../context/AppearanceContext';

interface ShakeBloomCanvasProps {
  effect: AmbientEffectType;
  burstNonce: number; // Increment to trigger an instant petal/snow shower
}

interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  alpha: number;
  color: string;
}

/**
 * Interactive Shake-to-Bloom / Stir-to-Snow Canvas Overlay
 * Responds to phone shaking (DeviceMotionEvent), swift mouse stirring,
 * or manual shower triggers to drift cherry-blossom petals, luminous snow, or fireflies.
 */
export const ShakeBloomCanvas: React.FC<ShakeBloomCanvasProps> = ({ effect, burstNonce }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spawnShowerRef = useRef<((count: number) => void) | null>(null);
  const { mode } = useAppearance();
  const isLight = mode === 'light';

  useEffect(() => {
    if (burstNonce > 0) {
      spawnShowerRef.current?.(36);
    }
  }, [burstNonce]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth || 1024);
    let height = (canvas.height = window.innerHeight || 768);
    const flakes: Flake[] = [];

    const colors =
      effect === 'petals'
        ? isLight
          ? ['#f472b6', '#fb7185', '#f9a8d4', '#fda4af']
          : ['#fbcfe8', '#f472b6', '#fda4af', '#ffe4e6']
        : effect === 'snow'
          ? isLight
            ? ['#93c5fd', '#f472b6', '#ffffff']
            : ['#ffffff', '#e0f2fe', '#c7d2fe']
          : ['#fde68a', '#fbbf24', '#f472b6'];

    const spawnShower = (count: number) => {
      for (let i = 0; i < count; i++) {
        flakes.push({
          x: Math.random() * width,
          y: -20 - Math.random() * 140,
          vx: (Math.random() - 0.5) * 1.8,
          vy: effect === 'fireflies' ? 0.4 + Math.random() * 0.9 : 1.1 + Math.random() * 1.9,
          size: effect === 'petals' ? 5 + Math.random() * 6 : 2.5 + Math.random() * 3.5,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.06,
          alpha: 0.65 + Math.random() * 0.35,
          color: colors[i % colors.length],
        });
      }
      if (flakes.length > 160) {
        flakes.splice(0, flakes.length - 160);
      }
    };
    spawnShowerRef.current = spawnShower;

    // Gentle initial drift
    spawnShower(18);

    // Desktop swift mouse stir detection
    let lastX = 0;
    let lastStir = 0;
    const onPointerMove = (e: PointerEvent) => {
      const dx = Math.abs(e.clientX - lastX);
      lastX = e.clientX;
      const now = performance.now();
      if (dx > 55 && now - lastStir > 420) {
        lastStir = now;
        spawnShower(10);
      }
    };

    // Mobile shake detection
    let lastShake = 0;
    const onDeviceMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
      const now = performance.now();
      if (mag > 26 && now - lastShake > 750) {
        lastShake = now;
        spawnShower(32);
      }
    };

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('devicemotion', onDeviceMotion);
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const tick = () => {
      rafId = window.requestAnimationFrame(tick);
      if (document.hidden || !ctx) return;

      ctx.clearRect(0, 0, width, height);
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.x += f.vx + Math.sin(f.y * 0.012 + i) * 0.6;
        f.y += f.vy;
        f.rot += f.vRot;

        if (f.y > height + 30) {
          flakes.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.globalAlpha = f.alpha;
        ctx.fillStyle = f.color;

        if (effect === 'petals') {
          ctx.beginPath();
          ctx.ellipse(0, 0, f.size, f.size * 0.56, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.shadowBlur = 10;
          ctx.shadowColor = f.color;
          ctx.beginPath();
          ctx.arc(0, 0, f.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    };
    tick();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('devicemotion', onDeviceMotion);
      window.removeEventListener('resize', onResize);
    };
  }, [effect, isLight]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none layer-effect-fore absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
};
