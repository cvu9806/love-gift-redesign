import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Sparkles } from 'lucide-react';
import { GiftRecord } from '../types/gift';
import { giftRepository } from '../services/giftRepository';
import { audioManager } from '../lib/audioManager';

interface MemorialCandleWallProps {
  gift: GiftRecord;
  onGiftUpdated: (updated: GiftRecord) => void;
}

/**
 * Interactive Eternal Candle Wall for the `memorial` Sanctuary Theme
 * Allows visiting family & friends to light a glowing virtual candle with a remembrance note.
 */
export const MemorialCandleWall: React.FC<MemorialCandleWallProps> = ({ gift, onGiftUpdated }) => {
  const [lighterName, setLighterName] = useState('');
  const [note, setNote] = useState('');
  const [justLit, setJustLit] = useState(false);
  const candles = gift.memorialCandles ?? [];

  const handleLightCandle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lighterName.trim() && !note.trim()) return;
    audioManager.playBloomChime();
    const updated = await giftRepository.lightMemorialCandle(gift.id, {
      lighterName: lighterName.trim() || (gift.locale === 'vi' ? 'Người thân' : 'A Loving Soul'),
      note:
        note.trim() ||
        (gift.locale === 'vi' ? 'Cầu mong sự bình yên vĩnh hằng.' : 'Forever in our hearts.'),
    });
    if (updated) onGiftUpdated(updated);
    setLighterName('');
    setNote('');
    setJustLit(true);
    window.setTimeout(() => setJustLit(false), 3000);
  };

  return (
    <div className="glass-luxury rounded-[28px] p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl sm:text-3xl text-foil flex items-center gap-2">
            <Flame className="h-5 w-5 text-amber-300" />
            <span>
              {gift.locale === 'vi' ? 'Thắp Nến Tưởng Nhớ' : 'Light a Memorial Candle'}
            </span>
          </h3>
          <p className="mt-1 text-xs text-stone-300">
            {gift.locale === 'vi'
              ? `${candles.length} ngọn nến ấm áp đang được thắp sáng cho ${gift.recipientName}`
              : `${candles.length} warm candles are currently glowing for ${gift.recipientName}`}
          </p>
        </div>
      </div>

      {/* Light a new candle form */}
      <form onSubmit={handleLightCandle} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <input
          value={lighterName}
          onChange={(e) => setLighterName(e.target.value)}
          placeholder={gift.locale === 'vi' ? 'Tên của bạn...' : 'Your name...'}
          className="sm:col-span-4 rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-xs text-stone-100 outline-none focus:border-amber-300"
        />
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={
            gift.locale === 'vi' ? 'Gửi một lời tưởng nhớ bình yên...' : 'Leave a peaceful tribute...'
          }
          className="sm:col-span-5 rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-xs text-stone-100 outline-none focus:border-amber-300"
        />
        <button
          type="submit"
          className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-amber-200 to-yellow-100 px-4 py-2.5 text-xs font-semibold text-stone-950 hover:brightness-105 cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{gift.locale === 'vi' ? '🕯️ Thắp nến' : '🕯️ Light Candle'}</span>
        </button>
      </form>

      {justLit && (
        <p className="text-xs text-amber-200">
          {gift.locale === 'vi'
            ? '✦ Ngọn nến tưởng nhớ của bạn đã được thắp sáng.'
            : '✦ Your memorial candle is now glowing warmly.'}
        </p>
      )}

      {/* Glowing Candles Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-2">
        {candles.map((c) => (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-amber-200/20 bg-black/25 p-4 flex items-start gap-3"
          >
            <motion.span
              animate={{ scale: [1, 1.15, 0.96, 1], opacity: [0.85, 1, 0.8, 0.85] }}
              transition={{ duration: 2.2, repeat: Infinity }}
              className="text-2xl drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]"
            >
              🕯️
            </motion.span>
            <div className="text-xs space-y-1">
              <div className="font-semibold text-amber-100">{c.lighterName}</div>
              <p className="text-stone-300 leading-relaxed">{c.note}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
