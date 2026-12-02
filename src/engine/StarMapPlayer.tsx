import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Compass, Download, Sparkles } from 'lucide-react';
import { GiftRecord, StarMapConfig } from '../types/gift';
import { computeStarMap, downloadStarMapPosterPng } from '../lib/astronomy';

interface StarMapPlayerProps {
  gift: GiftRecord;
  onReachFinale: () => void;
}

export const StarMapPlayer: React.FC<StarMapPlayerProps> = ({ gift, onReachFinale }) => {
  const [showLines, setShowLines] = useState(true);
  const [showLabels, setShowLabels] = useState(true);

  const config: StarMapConfig = gift.starMapConfig ?? {
    dateIso: gift.createdAt,
    locationName: 'Hà Nội, VN',
    lat: 21.0285,
    lng: 105.8542,
  };

  const { stars, constellations } = useMemo(() => computeStarMap(config), [config]);
  const firstScene = gift.scenes[0];

  const dateDisplay = new Date(config.dateIso).toLocaleString(
    gift.locale === 'vi' ? 'vi-VN' : 'en-US',
    { dateStyle: 'long', timeStyle: 'short' }
  );

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Interactive Celestial Dome */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="relative aspect-square w-full max-w-[540px] rounded-full border-2 border-amber-200/45 bg-gradient-to-b from-[#0b1233] via-[#080d24] to-[#050712] p-3 shadow-[0_0_80px_rgba(129,140,248,0.3)]">
            <svg viewBox="-1.05 -1.05 2.1 2.1" className="h-full w-full">
              {/* Celestial Grid Rings */}
              <circle cx="0" cy="0" r="0.98" fill="none" stroke="rgba(246,211,160,0.3)" strokeWidth="0.006" />
              <circle cx="0" cy="0" r="0.66" fill="none" stroke="rgba(246,211,160,0.14)" strokeWidth="0.004" />
              <circle cx="0" cy="0" r="0.33" fill="none" stroke="rgba(246,211,160,0.14)" strokeWidth="0.004" />
              <line x1="-0.98" y1="0" x2="0.98" y2="0" stroke="rgba(246,211,160,0.12)" strokeWidth="0.003" />
              <line x1="0" y1="-0.98" x2="0" y2="0.98" stroke="rgba(246,211,160,0.12)" strokeWidth="0.003" />

              {/* Constellation Lines */}
              {showLines &&
                constellations.map((con) => (
                  <g key={con.name}>
                    {con.segments.map((s, idx) => (
                      <motion.line
                        key={idx}
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 0.65 }}
                        transition={{ duration: 1.4, delay: idx * 0.08 }}
                        x1={s.x1}
                        y1={s.y1}
                        x2={s.x2}
                        y2={s.y2}
                        stroke="#f6d3a0"
                        strokeWidth="0.007"
                      />
                    ))}
                    {showLabels && con.labelPos && (
                      <text
                        x={con.labelPos.x}
                        y={con.labelPos.y}
                        textAnchor="middle"
                        fill="#fde68a"
                        fontSize="0.048"
                        letterSpacing="0.01"
                        opacity="0.82"
                      >
                        {con.name}
                      </text>
                    )}
                  </g>
                ))}

              {/* Stars */}
              {stars.map((st, idx) => {
                const r = Math.max(0.004, (4.8 - st.mag) * 0.0052);
                return (
                  <circle
                    key={idx}
                    cx={st.x}
                    cy={st.y}
                    r={r}
                    fill={st.mag < 1.8 ? '#fff3c4' : '#ffffff'}
                    opacity={Math.min(1, 0.45 + (5 - st.mag) * 0.14)}
                  />
                );
              })}

              {/* Cardinal Directions */}
              <text x="0" y="-0.99" textAnchor="middle" fill="#f6d3a0" fontSize="0.055">N</text>
              <text x="0" y="1.035" textAnchor="middle" fill="#f6d3a0" fontSize="0.055">S</text>
              <text x="1.01" y="0.02" textAnchor="middle" fill="#f6d3a0" fontSize="0.055">E</text>
              <text x="-1.01" y="0.02" textAnchor="middle" fill="#f6d3a0" fontSize="0.055">W</text>
            </svg>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setShowLines((p) => !p)}
              className="rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-amber-100 hover:bg-white/15 cursor-pointer"
            >
              {showLines
                ? gift.locale === 'vi'
                  ? '✦ Đang hiện đường chòm sao'
                  : '✦ Constellations ON'
                : gift.locale === 'vi'
                  ? 'Ẩn đường chòm sao'
                  : 'Constellations OFF'}
            </button>
            <button
              type="button"
              onClick={() => setShowLabels((p) => !p)}
              className="rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-amber-100 hover:bg-white/15 cursor-pointer"
            >
              {showLabels
                ? gift.locale === 'vi'
                  ? 'Tên chòm sao: Bật'
                  : 'Labels: ON'
                : gift.locale === 'vi'
                  ? 'Tên chòm sao: Tắt'
                  : 'Labels: OFF'}
            </button>
          </div>
        </div>

        {/* Astronomical Details & HD Poster Export */}
        <div className="lg:col-span-5 space-y-5">
          <div className="glass-luxury rounded-[28px] p-6 sm:p-7 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-300/35 bg-indigo-400/15 px-3.5 py-1 text-[11px] uppercase tracking-[0.2em] text-amber-200">
              <Compass className="h-3.5 w-3.5" />
              <span>{config.locationName}</span>
            </div>

            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-foil">
              {gift.title}
            </h2>

            <p className="font-mono text-xs text-amber-200/90">
              {dateDisplay} · {config.lat.toFixed(2)}°N, {config.lng.toFixed(2)}°E
            </p>

            {firstScene && (
              <div className="overflow-hidden rounded-2xl hairline-gold aspect-[16/10] bg-black/40">
                <img
                  src={firstScene.mediaUrl}
                  alt={firstScene.chapterTitle}
                  className="h-full w-full object-cover animate-ken-burns"
                />
              </div>
            )}

            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              {firstScene?.caption || gift.openingQuote}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => downloadStarMapPosterPng(gift, config)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full border border-amber-200/40 bg-amber-200/15 px-4 py-2.5 text-xs font-semibold text-amber-100 hover:bg-amber-200/25 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>
                  {gift.locale === 'vi'
                    ? 'Tải Tranh Bầu Trời Sao HD'
                    : 'Download HD Star Map Poster'}
                </span>
              </button>

              <button
                type="button"
                onClick={onReachFinale}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-5 py-2.5 text-xs font-semibold text-stone-950 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>{gift.locale === 'vi' ? 'Mở Thư Dấu Sáp' : 'Open Letter'}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
