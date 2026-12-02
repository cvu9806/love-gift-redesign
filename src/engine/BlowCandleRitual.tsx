import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, Wind } from 'lucide-react';
import { Locale } from '../types/gift';
import { audioManager } from '../lib/audioManager';

interface BlowCandleRitualProps {
  locale: Locale;
  onChargeChange?: (progress: number) => void;
  onComplete: () => void;
}

/**
 * Blow-to-Wish Candle Ritual
 * Uses real microphone wind detection (Web Audio AnalyserNode) so the recipient
 * can physically blow out the candle to send their wish into the 3D stars.
 * Includes a seamless touch/click fallback when microphone is unavailable.
 */
export const BlowCandleRitual: React.FC<BlowCandleRitualProps> = ({
  locale,
  onChargeChange,
  onComplete,
}) => {
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState(false);
  const [windStrength, setWindStrength] = useState(0); // 0..1
  const [extinguished, setExtinguished] = useState(false);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef(0);
  const blowAccumRef = useRef(0);

  const cleanupMic = () => {
    window.cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  useEffect(() => cleanupMic, []);

  const extinguishCandle = () => {
    if (extinguished) return;
    setExtinguished(true);
    setWindStrength(1);
    onChargeChange?.(1);
    cleanupMic();
    audioManager.playBloomChime();
    window.setTimeout(onComplete, 750);
  };

  const enableMicBlow = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        setMicError(true);
        return;
      }
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      setMicActive(true);
      setMicError(false);

      const monitor = () => {
        rafRef.current = window.requestAnimationFrame(monitor);
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;

        const normalized = Math.min(1, Math.max(0, (avg - 24) / 52));
        setWindStrength(normalized);

        if (avg > 44) {
          blowAccumRef.current = Math.min(1, blowAccumRef.current + 0.045);
        } else {
          blowAccumRef.current = Math.max(0, blowAccumRef.current - 0.015);
        }
        onChargeChange?.(blowAccumRef.current);

        if (blowAccumRef.current >= 1) {
          extinguishCandle();
        }
      };
      monitor();
    } catch {
      setMicError(true);
    }
  };

  return (
    <div className="flex flex-col items-center space-y-5">
      {/* Animated Wax Candle with Reactive Flame & Wish Smoke */}
      <div className="relative flex h-40 w-32 flex-col items-center justify-end">
        {!extinguished ? (
          <motion.div
            animate={{
              scaleY: [1, 1.12 - windStrength * 0.4, 0.96],
              scaleX: [1, 0.92 + windStrength * 0.2, 1.04],
              rotate: windStrength * 32,
              opacity: Math.max(0.25, 1 - windStrength * 0.6),
            }}
            transition={{ duration: 0.22, repeat: Infinity }}
            className="mb-1 flex flex-col items-center"
          >
            <div className="h-12 w-7 rounded-full bg-gradient-to-t from-amber-500 via-yellow-300 to-white shadow-[0_0_45px_rgba(251,191,36,0.9)]" />
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0.9, y: 0, scale: 0.7 }}
            animate={{ opacity: 0, y: -64, scale: 2.1 }}
            transition={{ duration: 0.9 }}
            className="mb-2 text-2xl"
          >
            ✨💨✨
          </motion.div>
        )}

        {/* Wick */}
        <div className="h-3 w-0.5 bg-stone-400" />
        {/* Candle Body */}
        <div className="h-20 w-12 rounded-t-lg rounded-b-xl bg-gradient-to-b from-amber-50 via-rose-100 to-amber-200 border border-amber-300/60 shadow-xl" />
      </div>

      {extinguished ? (
        <p className="text-xs uppercase tracking-[0.2em] text-amber-200 font-semibold">
          {locale === 'vi'
            ? 'Điều ước của bạn đang bay lên bầu trời sao...'
            : 'Your wish is rising into the starlight...'}
        </p>
      ) : (
        <div className="flex flex-col items-center gap-2.5">
          {!micActive ? (
            <button
              type="button"
              onClick={() => void enableMicBlow()}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-5 py-2.5 text-xs font-semibold text-stone-950 shadow-lg hover:brightness-105 cursor-pointer"
            >
              <Mic className="h-4 w-4" />
              <span>
                {locale === 'vi'
                  ? 'Bật Micro & Thổi Tắt Nến Ước Nguyện'
                  : 'Enable Mic & Blow Out the Candle'}
              </span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/50 bg-amber-200/15 px-4 py-2 text-xs text-amber-100 animate-pulse">
              <Wind className="h-4 w-4" />
              <span>
                {locale === 'vi'
                  ? 'Hãy thổi nhẹ vào điện thoại / micro nhé!'
                  : 'Blow gently into your microphone now!'}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={extinguishCandle}
            className="text-xs underline text-stone-400 hover:text-amber-200 cursor-pointer"
          >
            {micError
              ? locale === 'vi'
                ? 'Không bật được Micro — Bấm vào đây để thổi nến'
                : 'Mic unavailable — Tap here to blow out candle'
              : locale === 'vi'
                ? 'Hoặc bấm chạm vào đây để thổi nến'
                : 'Or tap here to make your wish'}
          </button>
        </div>
      )}
    </div>
  );
};
