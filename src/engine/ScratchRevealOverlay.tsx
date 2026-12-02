import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { Locale, StoryScene } from '../types/gift';
import { audioManager } from '../lib/audioManager';

interface ScratchRevealOverlayProps {
  scene: StoryScene;
  locale: Locale;
  onRevealed: () => void;
}

/**
 * Tactile Gold-Foil Scratch-Off Reveal Card (HTML5 Canvas)
 * Lets the recipient rub away shimmering rose-gold dust to uncover a secret memory photo.
 */
export const ScratchRevealOverlay: React.FC<ScratchRevealOverlayProps> = ({
  scene,
  locale,
  onRevealed,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [percentCleared, setPercentCleared] = useState(0);
  const [completed, setCompleted] = useState(false);
  const drawingRef = useRef(false);
  const strokesRef = useRef(0);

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

    const w = (canvas.width = 640);
    const h = (canvas.height = 480);

    // Rose-gold shimmer foil coating
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#f3b7c8');
    grad.addColorStop(0.35, '#fce1b6');
    grad.addColorStop(0.7, '#e295ad');
    grad.addColorStop(1, '#f6d3a0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle sparkle speckles
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.5})`;
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center prompt embossed text
    ctx.fillStyle = 'rgba(82, 22, 47, 0.85)';
    ctx.font = '600 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      locale === 'vi' ? '✦ Khoảnh Khắc Bí Mật ✦' : '✦ Secret Memory ✦',
      w / 2,
      h / 2 - 14
    );
    ctx.font = '500 18px sans-serif';
    ctx.fillText(
      locale === 'vi'
        ? 'Chà nhẹ ngón tay hoặc chuột để lau lớp nhũ vàng'
        : 'Rub gently to unveil the hidden photo',
      w / 2,
      h / 2 + 24
    );
  }, [scene.id, locale]);

  const finishReveal = () => {
    if (completed) return;
    setCompleted(true);
    setPercentCleared(100);
    audioManager.playBloomChime();
    window.setTimeout(onRevealed, 1100);
  };

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || completed) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 42, 0, Math.PI * 2);
    ctx.fill();

    strokesRef.current += 1;
    if (strokesRef.current % 6 === 0) {
      try {
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let cleared = 0;
        const totalSamples = pixels.length / 4 / 16;
        for (let i = 3; i < pixels.length; i += 64) {
          if (pixels[i] === 0) cleared += 1;
        }
        const pct = Math.min(100, Math.round((cleared / totalSamples) * 100));
        setPercentCleared(pct);
        if (pct >= 42) {
          finishReveal();
        }
      } catch {
        // Fallback if canvas sampling blocked
        if (strokesRef.current > 36) finishReveal();
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      className="layer-modal fixed inset-0 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md"
    >
      <div className="glass-luxury relative w-full max-w-2xl rounded-[30px] p-5 sm:p-7 text-center space-y-4">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 uppercase tracking-[0.2em] text-amber-200 font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {locale === 'vi' ? 'Kỷ niệm bí mật — Lau nhũ vàng' : 'Secret Scratch-to-Reveal'}
            </span>
          </span>
          <button
            type="button"
            onClick={finishReveal}
            className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[11px] text-stone-200 hover:bg-white/20 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>{locale === 'vi' ? 'Mở nhanh' : 'Reveal All'}</span>
          </button>
        </div>

        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl hairline-gold shadow-2xl">
          <img
            src={scene.mediaUrl}
            alt={scene.chapterTitle}
            className="h-full w-full object-cover select-none"
            draggable={false}
          />
          <motion.canvas
            ref={canvasRef}
            animate={{ opacity: completed ? 0 : 1 }}
            transition={{ duration: 0.7 }}
            onPointerDown={(e) => {
              drawingRef.current = true;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!drawingRef.current) return;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              drawingRef.current = false;
            }}
            onPointerLeave={() => {
              drawingRef.current = false;
            }}
            className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
          />
        </div>

        <div className="flex items-center justify-between text-xs text-stone-300">
          <span>{scene.chapterTitle}</span>
          <span className="font-semibold text-amber-200">{percentCleared}%</span>
        </div>
      </div>
    </motion.div>
  );
};
