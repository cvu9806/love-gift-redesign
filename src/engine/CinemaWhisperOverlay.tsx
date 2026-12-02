import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Sparkles } from 'lucide-react';
import { Locale } from '../types/gift';

interface CinemaWhisperOverlayProps {
  lines: string[];
  locale: Locale;
  onComplete: () => void;
}

/**
 * Act 2 — Quiet "Cinema Whisper" Interlude
 * Slows the pace right before the Wax-Seal Letter so unspoken words land deeply
 * one sentence at a time, like cinema subtitles in a quiet room.
 */
export const CinemaWhisperOverlay: React.FC<CinemaWhisperOverlayProps> = ({
  lines,
  locale,
  onComplete,
}) => {
  const [idx, setIdx] = useState(0);
  const safeLines = lines.filter((l) => l.trim().length > 0);
  const isLast = idx >= safeLines.length - 1;

  useEffect(() => {
    if (safeLines.length === 0) {
      onComplete();
      return;
    }
    const timer = window.setTimeout(() => {
      if (!isLast) {
        setIdx((p) => p + 1);
      }
    }, 3900);
    return () => window.clearTimeout(timer);
  }, [idx, isLast, safeLines.length, onComplete]);

  if (safeLines.length === 0) return null;

  const handleAdvance = () => {
    if (isLast) onComplete();
    else setIdx((p) => p + 1);
  };

  return (
    <div
      onClick={handleAdvance}
      className="relative flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-center px-6 py-16 text-center cursor-pointer select-none"
    >
      <div className="max-w-2xl space-y-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-200/25 bg-amber-200/10 px-4 py-1 text-[11px] uppercase tracking-[0.25em] text-amber-200/85">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{locale === 'vi' ? 'Khoảnh khắc tĩnh lặng' : 'A Quiet Moment'}</span>
        </div>

        <div className="min-h-[150px] flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={idx}
              initial={{ opacity: 0, y: 18, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -14, filter: 'blur(8px)' }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-3xl sm:text-5xl italic leading-snug text-foil"
            >
              “{safeLines[idx]}”
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Dots */}
        <div className="flex items-center justify-center gap-2">
          {safeLines.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                i === idx ? 'w-8 bg-amber-300' : i < idx ? 'w-3 bg-rose-300/60' : 'w-2 bg-white/20'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleAdvance();
          }}
          className="inline-flex items-center gap-2 rounded-full border border-amber-200/35 bg-white/10 px-6 py-2.5 text-xs font-medium text-amber-100 hover:bg-white/20 transition cursor-pointer"
        >
          <span>
            {isLast
              ? locale === 'vi'
                ? 'Bước tới Phong Thư Dấu Sáp'
                : 'Continue to Wax-Sealed Letter'
              : locale === 'vi'
                ? 'Chạm để đọc tiếp'
                : 'Tap to continue'}
          </span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
