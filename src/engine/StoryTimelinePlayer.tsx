import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Compass, Pause, Play, Sparkles, Video } from 'lucide-react';
import { GiftRecord, StoryScene } from '../types/gift';
import { audioManager } from '../lib/audioManager';
import { SpatialStory3D } from './SpatialStory3D';
import { ScratchRevealOverlay } from './ScratchRevealOverlay';

interface StoryTimelinePlayerProps {
  gift: GiftRecord;
  onReachFinale: () => void;
}

const AUTO_FLIGHT_MS = 7500;

export const StoryTimelinePlayer: React.FC<StoryTimelinePlayerProps> = ({
  gift,
  onReachFinale,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [progress, setProgress] = useState(0);
  const [videoOverlayOpen, setVideoOverlayOpen] = useState(false);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const hudRef = useRef<HTMLDivElement | null>(null);

  const scenes = gift.scenes;
  const current: StoryScene | undefined = scenes[activeIndex];
  const isLast = activeIndex === scenes.length - 1;
  const showScratchOverlay = Boolean(
    current && current.isSecretScratch && current.mediaType === 'image' && !revealedSecrets[current.id]
  );

  // GSAP staggered subtitle reveal when camera arrives at a 3D memory monolith
  useEffect(() => {
    setProgress(0);
    setVideoOverlayOpen(false);
    if (!hudRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hud-reveal',
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.75, stagger: 0.08, ease: 'power3.out', delay: 0.35 }
      );
    }, hudRef);
    return () => {
      ctx.revert();
      audioManager.setDucked(false);
    };
  }, [activeIndex]);

  // Auto-flight along the 3D spatial timeline (pauses on video or secret scratch-off)
  useEffect(() => {
    if (!autoPlay || videoOverlayOpen || showScratchOverlay || !current) return;
    const startedAt = performance.now();
    const tick = window.setInterval(() => {
      if (document.hidden) return;
      const elapsed = performance.now() - startedAt;
      setProgress(Math.min(100, (elapsed / AUTO_FLIGHT_MS) * 100));
      if (elapsed >= AUTO_FLIGHT_MS) {
        window.clearInterval(tick);
        if (activeIndex < scenes.length - 1) {
          setActiveIndex((prev) => prev + 1);
        } else {
          onReachFinale();
        }
      }
    }, 50);
    return () => window.clearInterval(tick);
  }, [activeIndex, autoPlay, videoOverlayOpen, showScratchOverlay, current, scenes.length, onReachFinale]);

  const handleNext = useCallback(() => {
    audioManager.setDucked(false);
    if (activeIndex >= scenes.length - 1) {
      onReachFinale();
    } else {
      setActiveIndex((prev) => prev + 1);
    }
  }, [activeIndex, scenes.length, onReachFinale]);

  const handlePrev = useCallback(() => {
    audioManager.setDucked(false);
    setActiveIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleWheelNavigate = useCallback(
    (dir: 1 | -1) => {
      if (dir > 0) handleNext();
      else handlePrev();
    },
    [handleNext, handlePrev]
  );

  if (!current) {
    return (
      <div className="py-20 text-center">
        <button
          onClick={onReachFinale}
          className="rounded-full bg-amber-200 px-6 py-3 text-sm font-semibold text-stone-950 cursor-pointer"
        >
          {gift.locale === 'vi' ? 'Mở Thư Dấu Sáp →' : 'Open Wax-Seal Letter →'}
        </button>
      </div>
    );
  }

  const railFill =
    scenes.length <= 1 ? progress : ((activeIndex + progress / 100) / scenes.length) * 100;

  return (
    <div className="relative h-[calc(100dvh-4rem)] w-full overflow-hidden">
      {/* FULL-SCREEN 3D SPATIAL CORRIDOR */}
      <div className="absolute inset-0">
        <SpatialStory3D
          gift={gift}
          activeIndex={activeIndex}
          onSelectIndex={(idx) => setActiveIndex(idx)}
          onWheelNavigate={handleWheelNavigate}
        />
      </div>

      {/* Gửi thử miễn phí: một dấu nhỏ ở góc, không phủ lên ảnh. Chủ quà không thấy. */}
      {!gift.isPaid && !gift.isOwner && (
        <div className="pointer-events-none layer-ui absolute bottom-3 left-3 rounded-full bg-black/45 px-3 py-1 text-xs text-white/85">
          {gift.locale === 'vi' ? 'Làm bằng Love Gift' : 'Made with Love Gift'}
        </div>
      )}

      {/* TOP FLOATING TIMELINE HUD */}
      <div className="pointer-events-none layer-ui absolute inset-x-0 top-4 mx-auto max-w-5xl px-4">
        <div className="pointer-events-auto glass-luxury rounded-2xl px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
            <span className="inline-flex items-center gap-2 font-medium tracking-[0.18em] uppercase text-amber-200">
              <Compass className="h-3.5 w-3.5" />
              <span>
                {gift.locale === 'vi'
                  ? 'Không gian 3D • Di chuột để nhìn quanh • Cuộn để bay'
                  : '3D Space • Move mouse to look around • Scroll to fly'}
              </span>
            </span>

            <button
              type="button"
              onClick={() => setAutoPlay((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-amber-100 hover:bg-white/20 transition cursor-pointer"
            >
              {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>
                {autoPlay
                  ? gift.locale === 'vi'
                    ? 'Đang tự bay'
                    : 'Auto-Flight'
                  : gift.locale === 'vi'
                    ? 'Tạm dừng'
                    : 'Paused'}
              </span>
            </button>
          </div>

          {/* Continuous glowing progress rail */}
          <div className="h-1 w-full rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-400 via-amber-200 to-rose-300 transition-all duration-100"
              style={{ width: `${Math.min(100, railFill)}%` }}
            />
          </div>

          <div className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-0.5">
            {scenes.map((sc, idx) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] transition cursor-pointer ${
                  idx === activeIndex
                    ? 'bg-gradient-to-r from-rose-400 to-amber-300 text-stone-950 font-semibold shadow'
                    : 'bg-white/10 text-stone-300 hover:bg-white/20'
                }`}
              >
                0{idx + 1} · {sc.dateLabel || sc.chapterTitle.slice(0, 14)}
              </button>
            ))}
            <button
              type="button"
              onClick={onReachFinale}
              className="shrink-0 rounded-full border border-rose-300/40 bg-rose-400/15 px-3 py-1 text-[11px] font-medium text-rose-200 hover:bg-rose-400/25 cursor-pointer"
            >
              💌 {gift.locale === 'vi' ? 'Thư dấu sáp' : 'Wax Letter'}
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM FLOATING CINEMATIC CAPTION & CONTROLS HUD */}
      <div
        ref={hudRef}
        className="pointer-events-none layer-ui absolute inset-x-0 bottom-5 mx-auto max-w-3xl px-4"
      >
        <div
          key={current.id}
          className="pointer-events-auto glass-luxury rounded-[26px] px-5 py-4 sm:px-7 sm:py-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <div className="hud-reveal inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-amber-200">
                <Sparkles className="h-3 w-3" />
                <span>
                  {current.dateLabel || `0${activeIndex + 1} / 0${scenes.length}`}
                </span>
              </div>
              <h2 className="hud-reveal font-display text-2xl sm:text-3xl font-semibold text-amber-50 leading-tight">
                {current.chapterTitle}
              </h2>
              <p className="hud-reveal text-xs sm:text-sm text-stone-300 leading-relaxed">
                {current.caption}
              </p>
            </div>

            <div className="hud-reveal flex items-center gap-2 shrink-0">
              {current.mediaType === 'video' && (
                <button
                  type="button"
                  onClick={() => setVideoOverlayOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-amber-200/20 px-3.5 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-200/30 cursor-pointer"
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>{gift.locale === 'vi' ? 'Xem Video có tiếng' : 'Watch with Sound'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handlePrev}
                disabled={activeIndex === 0}
                className="rounded-full border border-white/20 p-2.5 text-stone-200 disabled:opacity-30 hover:bg-white/15 cursor-pointer disabled:cursor-not-allowed"
                aria-label="Previous memory"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-4 py-2.5 text-xs font-semibold text-stone-950 shadow-md hover:brightness-105 cursor-pointer"
              >
                <span>
                  {isLast
                    ? gift.locale === 'vi'
                      ? 'Mở Thư Dấu Sáp'
                      : 'Open Letter'
                    : gift.locale === 'vi'
                      ? 'Bay tiếp'
                      : 'Fly Next'}
                </span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tactile Gold-Foil Scratch-Off Reveal for Secret Memory Chapters */}
      <AnimatePresence>
        {showScratchOverlay && current && (
          <ScratchRevealOverlay
            scene={current}
            locale={gift.locale}
            onRevealed={() =>
              setRevealedSecrets((prev) => ({ ...prev, [current.id]: true }))
            }
          />
        )}
      </AnimatePresence>

      {/* Sound-Enabled Video Modal when user clicks "Watch with Sound" on a 3D video monolith */}
      {videoOverlayOpen && current.mediaType === 'video' && (
        <div
          className="layer-modal fixed inset-0 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          onClick={() => {
            setVideoOverlayOpen(false);
            audioManager.setDucked(false);
          }}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-3xl border border-amber-200/30 bg-black shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <video
              src={current.mediaUrl}
              controls
              autoPlay
              playsInline
              onPlay={() => audioManager.setDucked(true)}
              onPause={() => audioManager.setDucked(false)}
              onEnded={() => audioManager.setDucked(false)}
              className="max-h-[75vh] w-full object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};
