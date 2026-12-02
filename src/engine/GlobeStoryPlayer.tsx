import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, MapPin, Plane } from 'lucide-react';
import { GiftRecord } from '../types/gift';
import { MemoryGlobe3D } from './MemoryGlobe3D';

interface GlobeStoryPlayerProps {
  gift: GiftRecord;
  onReachFinale: () => void;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export const GlobeStoryPlayer: React.FC<GlobeStoryPlayerProps> = ({ gift, onReachFinale }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const scenes = gift.scenes;
  const current = scenes[activeIndex];
  const prevScene = activeIndex > 0 ? scenes[activeIndex - 1] : null;
  const isLast = activeIndex === scenes.length - 1;

  const legKm =
    current && prevScene && current.lat && current.lng && prevScene.lat && prevScene.lng
      ? haversineKm(prevScene.lat, prevScene.lng, current.lat, current.lng)
      : 0;

  return (
    <div className="relative min-h-[calc(100dvh-4rem)] w-full overflow-hidden">
      <div className="mx-auto grid max-w-6xl grid-cols-1 lg:grid-cols-12 gap-6 px-4 sm:px-6 py-6 items-center">
        {/* 3D Interactive Love Globe */}
        <div className="lg:col-span-7 relative h-[52vh] sm:h-[68vh] rounded-[30px] glass-luxury overflow-hidden">
          <MemoryGlobe3D
            scenes={scenes}
            activeIndex={activeIndex}
            onSelectIndex={setActiveIndex}
          />
          <div className="pointer-events-none absolute top-4 left-4 rounded-full bg-black/50 px-3.5 py-1.5 text-[11px] text-amber-100 backdrop-blur-md">
            🌍{' '}
            {gift.locale === 'vi'
              ? 'Kéo xoay quả địa cầu 3D • Chạm chấm sáng để bay'
              : 'Drag to spin the 3D globe • Tap any glowing pin'}
          </div>
        </div>

        {/* Floating Memory Postcard for Current Pin */}
        <div className="lg:col-span-5 space-y-4">
          {/* Route Pins Pills */}
          <div className="flex flex-wrap gap-2">
            {scenes.map((sc, idx) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] transition cursor-pointer ${
                  idx === activeIndex
                    ? 'bg-gradient-to-r from-sky-300 to-rose-300 text-stone-950 font-semibold'
                    : 'border border-white/15 bg-white/5 text-stone-300 hover:bg-white/15'
                }`}
              >
                <MapPin className="h-3 w-3" />
                <span>{sc.locationName || `Pin ${idx + 1}`}</span>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {current && (
              <motion.div
                key={current.id}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.5 }}
                className="glass-luxury rounded-[28px] p-5 sm:p-6 space-y-4"
              >
                <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl hairline-gold bg-black/40">
                  {current.mediaType === 'video' ? (
                    <video src={current.mediaUrl} controls playsInline className="h-full w-full object-cover" />
                  ) : (
                    <img
                      src={current.mediaUrl}
                      alt={current.chapterTitle}
                      className="h-full w-full object-cover animate-ken-burns"
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <MapPin className="h-3.5 w-3.5" />
                      {current.locationName || 'World'} · {current.dateLabel}
                    </span>
                    {legKm > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-400/20 px-2.5 py-0.5 text-[11px] text-sky-200">
                        <Plane className="h-3 w-3" />
                        +{legKm.toLocaleString()} km
                      </span>
                    )}
                  </div>

                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-amber-50">
                    {current.chapterTitle}
                  </h2>
                  {current.caption && (
                    <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                      {current.caption}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <button
                    type="button"
                    disabled={activeIndex === 0}
                    onClick={() => setActiveIndex((p) => Math.max(0, p - 1))}
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3.5 py-2 text-xs text-stone-200 disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>{gift.locale === 'vi' ? 'Chặng trước' : 'Prev Pin'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => (isLast ? onReachFinale() : setActiveIndex((p) => p + 1))}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-5 py-2 text-xs font-semibold text-stone-950 cursor-pointer"
                  >
                    <span>
                      {isLast
                        ? gift.locale === 'vi'
                          ? 'Tới Thư Dấu Sáp'
                          : 'Continue to Letter'
                        : gift.locale === 'vi'
                          ? 'Bay chặng tiếp'
                          : 'Fly to Next Pin'}
                    </span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
