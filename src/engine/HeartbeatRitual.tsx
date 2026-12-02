import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { Locale } from '../types/gift';
import { audioManager } from '../lib/audioManager';

interface HeartbeatRitualProps {
  locale: Locale;
  accentHex: string;
  onChargeChange?: (progress: number) => void;
  onComplete: () => void;
}

const SYNC_DURATION_MS = 1800;

/**
 * Hold-to-Sync Heartbeat Sensory Ritual
 * Pulses with an ECG heartbeat wave + haptic vibration (on supported mobile devices)
 * until 3 heartbeats synchronize and bloom into the 3D memory world.
 */
export const HeartbeatRitual: React.FC<HeartbeatRitualProps> = ({
  locale,
  accentHex,
  onChargeChange,
  onComplete,
}) => {
  const [progress, setProgress] = useState(0);
  const [beats, setBeats] = useState(0);
  const [done, setDone] = useState(false);
  const holdingRef = useRef(false);
  const startRef = useRef(0);
  const rafRef = useRef(0);
  const lastBeatRef = useRef(0);

  const triggerHapticBeat = () => {
    try {
      navigator.vibrate?.([70, 90, 110]);
    } catch {
      // ignore unsupported browsers
    }
  };

  const finishSync = () => {
    if (done) return;
    setDone(true);
    setProgress(1);
    setBeats(3);
    onChargeChange?.(1);
    triggerHapticBeat();
    audioManager.playBloomChime();
    onComplete();
  };

  const startLoop = (autoFast = false) => {
    const duration = autoFast ? 900 : SYNC_DURATION_MS;
    const step = () => {
      if (done) return;
      if (!autoFast && !holdingRef.current) {
        setProgress((prev) => {
          const next = Math.max(0, prev - 0.045);
          onChargeChange?.(next);
          if (next > 0) rafRef.current = window.requestAnimationFrame(step);
          else setBeats(0);
          return next;
        });
        return;
      }

      const elapsed = performance.now() - startRef.current;
      const pct = Math.min(1, elapsed / duration);
      setProgress(pct);
      onChargeChange?.(pct);

      const currentBeat = Math.min(3, Math.floor(pct * 3) + 1);
      if (currentBeat > lastBeatRef.current) {
        lastBeatRef.current = currentBeat;
        setBeats(currentBeat);
        triggerHapticBeat();
      }

      if (pct >= 1) {
        finishSync();
      } else {
        rafRef.current = window.requestAnimationFrame(step);
      }
    };
    window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(step);
  };

  const handleDown = () => {
    if (done) return;
    holdingRef.current = true;
    lastBeatRef.current = 0;
    startRef.current = performance.now() - progress * SYNC_DURATION_MS;
    startLoop(false);
  };

  const handleUp = () => {
    if (done) return;
    const held = performance.now() - startRef.current;
    holdingRef.current = false;
    if (held < 300) {
      startRef.current = performance.now();
      startLoop(true);
    }
  };

  useEffect(() => {
    return () => {
      window.cancelAnimationFrame(rafRef.current);
      onChargeChange?.(0);
    };
  }, [onChargeChange]);

  const circumference = 2 * Math.PI * 56;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="relative flex h-36 w-36 items-center justify-center">
        {/* Expanding Heartbeat Ripple Rings */}
        <motion.span
          animate={{ scale: [1, 1.38, 1], opacity: [0.45, 0, 0.45] }}
          transition={{ duration: 1.15, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute inset-2 rounded-full border-2"
          style={{ borderColor: accentHex }}
        />

        <svg className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 128 128">
          <circle cx="64" cy="64" r="56" fill="none" stroke="rgba(244,114,182,0.22)" strokeWidth="3" />
          <circle
            cx="64"
            cy="64"
            r="56"
            fill="none"
            stroke={accentHex}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>

        <motion.button
          type="button"
          onPointerDown={handleDown}
          onPointerUp={handleUp}
          onPointerLeave={() => {
            holdingRef.current = false;
          }}
          animate={{ scale: progress > 0 ? [1, 1.16, 1.04] : [1, 1.06, 1] }}
          transition={{ duration: 0.72, repeat: Infinity }}
          className="relative flex h-24 w-24 items-center justify-center rounded-full shadow-[0_0_50px_rgba(244,114,182,0.55)] cursor-pointer select-none touch-none"
          style={{
            background: `radial-gradient(circle at 30% 30%, ${accentHex}, #881337 85%)`,
            border: '2px solid rgba(255,235,215,0.6)',
          }}
          aria-label="Sync Heartbeat"
        >
          <Heart className="h-10 w-10 text-rose-50 fill-rose-100 drop-shadow" />
        </motion.button>
      </div>

      {/* Beat indicators */}
      <div className="flex items-center gap-2">
        {[1, 2, 3].map((b) => (
          <span
            key={b}
            className={`h-2 w-6 rounded-full transition-all duration-300 ${
              beats >= b ? 'bg-rose-400 shadow-[0_0_12px_rgba(244,114,182,0.9)]' : 'bg-white/20'
            }`}
          />
        ))}
      </div>

      <span className="text-xs uppercase tracking-[0.2em] text-amber-100/85">
        {progress > 0.05
          ? locale === 'vi'
            ? `Đang đồng bộ nhịp tim (${beats}/3)...`
            : `Syncing heartbeat (${beats}/3)...`
          : locale === 'vi'
            ? 'Đặt ngón tay giữ để đồng bộ nhịp tim'
            : 'Hold gently to sync your heartbeat'}
      </span>
    </div>
  );
};
