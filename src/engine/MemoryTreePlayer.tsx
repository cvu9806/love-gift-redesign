import React, { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, Mail, Pause, Play, Video } from 'lucide-react';
import { GiftRecord } from '../types/gift';
import { SpatialMemoryTree3D } from './SpatialMemoryTree3D';
import { audioManager } from '../lib/audioManager';

interface MemoryTreePlayerProps {
  gift: GiftRecord;
  onReachFinale: () => void;
}

/**
 * Minimalist Active Theory–style HUD for the dedicated `timeline` theme.
 * Displays an unobtrusive Past -> Present chronological rail, giant faded year watermark,
 * optional caption subtitle (hidden automatically when a memory has no note), and auto-drift toggle.
 */
export const MemoryTreePlayer: React.FC<MemoryTreePlayerProps> = ({ gift, onReachFinale }) => {
  const [autoDrift, setAutoDrift] = useState(true);
  const [progress, setProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [jumpTargetIndex, setJumpTargetIndex] = useState<number | null>(null);
  const [reachedPresent, setReachedPresent] = useState(false);
  const [videoOverlayIdx, setVideoOverlayIdx] = useState<number | null>(null);

  const scenes = gift.scenes;
  const current = scenes[activeIndex];
  const hasNote = Boolean(current?.caption && current.caption.trim().length > 0);
  const activeVideoScene = videoOverlayIdx !== null ? scenes[videoOverlayIdx] : null;

  const handleProgressChange = useCallback((p: number, idx: number) => {
    setProgress(p);
    setActiveIndex(idx);
  }, []);

  const handleReachEnd = useCallback(() => {
    setReachedPresent(true);
  }, []);

  return (
    <div className="relative h-[calc(100dvh-4rem)] w-full overflow-hidden">
      {/* FULL-SCREEN ACTIVE THEORY 3D MEMORY TREE */}
      <div className="absolute inset-0">
        <SpatialMemoryTree3D
          gift={gift}
          autoDrift={autoDrift && videoOverlayIdx === null}
          jumpTargetIndex={jumpTargetIndex}
          onJumpConsumed={() => setJumpTargetIndex(null)}
          onProgressChange={handleProgressChange}
          onReachEnd={handleReachEnd}
          onSelectVideo={(idx) => setVideoOverlayIdx(idx)}
        />
      </div>

      {/* GIANT EDITORIAL DATE WATERMARK (behind HUD, pure Active Theory atmosphere) */}
      {current?.dateLabel && (
        <div className="pointer-events-none layer-ui fixed inset-x-0 top-24 flex justify-center">
          <AnimatePresence mode="wait">
            <motion.span
              key={current.dateLabel}
              initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
              animate={{ opacity: 0.16, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
              transition={{ duration: 0.55 }}
              className="font-display text-6xl sm:text-8xl font-bold tracking-[0.18em] text-amber-200 select-none"
            >
              {current.dateLabel}
            </motion.span>
          </AnimatePresence>
        </div>
      )}

      {/* TOP MINIMAL PAST -> PRESENT BAR */}
      <div className="pointer-events-none layer-ui absolute inset-x-0 top-4 mx-auto max-w-4xl px-4">
        <div className="pointer-events-auto glass-luxury flex flex-wrap items-center justify-between gap-3 rounded-full px-5 py-2.5 text-xs">
          <span className="inline-flex items-center gap-2 font-medium tracking-[0.16em] uppercase text-amber-200">
            <Clock className="h-3.5 w-3.5" />
            <span>{gift.locale === 'vi' ? 'Quá khứ' : 'Past'}</span>
          </span>

          {/* Continuous Past -> Present Scrubber Dots */}
          <div className="flex flex-1 items-center gap-2 max-w-md">
            <div className="relative h-1 flex-1 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-300 via-rose-300 to-amber-200 transition-all duration-100"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <div className="hidden sm:flex items-center gap-1.5">
              {scenes.map((sc, idx) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setJumpTargetIndex(idx)}
                  className={`rounded-full px-2 py-0.5 text-[10px] transition cursor-pointer ${
                    idx === activeIndex
                      ? 'bg-amber-200 text-stone-950 font-semibold'
                      : 'bg-white/10 text-stone-300 hover:bg-white/20'
                  }`}
                >
                  {sc.dateLabel || `#${idx + 1}`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden md:inline text-[11px] uppercase tracking-[0.16em] text-rose-200">
              {gift.locale === 'vi' ? 'Hiện tại' : 'Present'}
            </span>
            <button
              type="button"
              onClick={() => setAutoDrift((p) => !p)}
              className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-amber-100 hover:bg-white/20 cursor-pointer"
            >
              {autoDrift ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>
                {autoDrift
                  ? gift.locale === 'vi'
                    ? 'Đang trôi'
                    : 'Drifting'
                  : gift.locale === 'vi'
                    ? 'Tạm dừng'
                    : 'Paused'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM FLOATING SUBTITLE (Only shows note when present — clean & zero clutter!) */}
      <div className="pointer-events-none layer-ui absolute inset-x-0 bottom-6 mx-auto max-w-2xl px-4 text-center">
        <AnimatePresence mode="wait">
          {current && (
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45 }}
              className="pointer-events-auto inline-flex flex-col items-center gap-2 rounded-3xl glass-luxury px-6 py-4"
            >
              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] uppercase tracking-[0.2em] text-amber-200">
                <span>{current.dateLabel || `0${activeIndex + 1}`}</span>
                <span>•</span>
                <span className="font-semibold text-amber-50">{current.chapterTitle}</span>
                {current.contributorName && (
                  <span className="rounded-full bg-rose-400/20 px-2.5 py-0.5 text-[10px] normal-case tracking-normal text-rose-200">
                    {gift.locale === 'vi' ? `Góp bởi ${current.contributorName}` : `By ${current.contributorName}`}
                  </span>
                )}
              </div>

              {hasNote && (
                <p className="max-w-lg text-xs sm:text-sm text-stone-200 leading-relaxed">
                  {current.caption}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {current.mediaType === 'video' && (
                  <button
                    type="button"
                    onClick={() => setVideoOverlayIdx(activeIndex)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/40 bg-amber-200/15 px-3.5 py-1.5 text-[11px] font-semibold text-amber-100 cursor-pointer"
                  >
                    <Video className="h-3.5 w-3.5" />
                    <span>{gift.locale === 'vi' ? 'Xem Video có tiếng' : 'Watch with Sound'}</span>
                  </button>
                )}

                {(reachedPresent || progress > 0.85 || activeIndex === scenes.length - 1) && (
                  <button
                    type="button"
                    onClick={onReachFinale}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-5 py-2 text-xs font-semibold text-stone-950 shadow-lg hover:brightness-105 cursor-pointer"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>
                      {gift.locale === 'vi'
                        ? 'Đã tới Hiện tại — Mở Thư Dấu Sáp'
                        : 'Arrived at Present — Open Wax Letter'}
                    </span>
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="mt-2.5 text-[11px] text-stone-400">
          {gift.locale === 'vi'
            ? 'Cuộn chuột hoặc vuốt để tua Quá khứ ↔ Hiện tại • Chạm ảnh để dừng ngắm'
            : 'Scroll or drag to glide Past ↔ Present • Tap any photo to focus'}
        </p>
      </div>

      {/* Sound-Enabled Video Overlay */}
      {activeVideoScene && (
        <div
          className="layer-modal fixed inset-0 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          onClick={() => {
            setVideoOverlayIdx(null);
            audioManager.setDucked(false);
          }}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-3xl border border-amber-200/30 bg-black shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <video
              src={activeVideoScene.mediaUrl}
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
