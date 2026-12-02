import React, { useEffect, useRef } from 'react';
import { ThemeId } from '../types/gift';
import { THEMES } from '../themes/themeRegistry';
import { useAppearance } from '../context/AppearanceContext';

interface CelebrationCanvasProps {
  themeId: ThemeId;
  active: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
}

/**
 * Cinematic HTML5 Canvas 2D Motion-Trail Fireworks & Floating Petals
 * Launches gentle golden/rose bursts when entering the Wax-Seal Finale.
 */
export const CelebrationCanvas: React.FC<CelebrationCanvasProps> = ({ themeId, active }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { mode } = useAppearance();
  const isLight = mode === 'light';
  const theme = THEMES[themeId] ?? THEMES.love;

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let width = (canvas.width = window.innerWidth || 1024);
    let height = (canvas.height = window.innerHeight || 768);
    const sparks: Spark[] = [];
    const palette = isLight
      ? ['#e11d74', '#f472b6', '#d97706', '#fb7185']
      : [theme.primaryHex, theme.secondaryHex, '#fff3d6', theme.accentHex];

    const spawnBurst = (cx: number, cy: number) => {
      const count = width < 768 ? 28 : 46;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 1.6 + Math.random() * 3.8;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.012,
          size: 1.8 + Math.random() * 2.4,
          color: palette[i % palette.length],
        });
      }
    };

    // Initial celebratory choreography bursts
    spawnBurst(width * 0.28, height * 0.32);
    const t1 = window.setTimeout(() => spawnBurst(width * 0.72, height * 0.28), 550);
    const t2 = window.setTimeout(() => spawnBurst(width * 0.5, height * 0.24), 1150);

    const interval = window.setInterval(() => {
      if (document.hidden) return;
      spawnBurst(width * (0.2 + Math.random() * 0.6), height * (0.18 + Math.random() * 0.32));
    }, 3400);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const tick = () => {
      rafId = window.requestAnimationFrame(tick);
      if (document.hidden || !ctx) return;

      // Motion-trail fade
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.fillRect(0, 0, width, height);

      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.042; // gentle gravity
        s.vx *= 0.985;
        s.alpha -= s.decay;

        if (s.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.fillStyle = s.color;
        ctx.shadowBlur = isLight ? 6 : 14;
        ctx.shadowColor = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    tick();

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearInterval(interval);
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [active, isLight, theme.primaryHex, theme.secondaryHex, theme.accentHex]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none layer-effect fixed inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
};
