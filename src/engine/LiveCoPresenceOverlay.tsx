import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Radio } from 'lucide-react';
import { Locale } from '../types/gift';
import { CoPresenceChannel, PeerState } from '../lib/presenceChannel';
import { audioManager } from '../lib/audioManager';

interface LiveCoPresenceOverlayProps {
  slug: string;
  locale: Locale;
}

/**
 * Live Co-Presence ("Watch Together in Sync")
 * Displays warm glowing companion orbs whenever another viewer has the same gift link open,
 * and allows sending an instant synchronized heartbeat wave across screens.
 */
export const LiveCoPresenceOverlay: React.FC<LiveCoPresenceOverlayProps> = ({ slug, locale }) => {
  const [peers, setPeers] = useState<PeerState[]>([]);
  const [pulseWave, setPulseWave] = useState(0);
  const channelRef = useRef<CoPresenceChannel | null>(null);

  useEffect(() => {
    const ch = new CoPresenceChannel(
      slug,
      (nextPeers) => setPeers(nextPeers),
      () => {
        setPulseWave((n) => n + 1);
        audioManager.playBloomChime();
      }
    );
    channelRef.current = ch;

    let lastSent = 0;
    const onMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastSent < 55) return;
      lastSent = now;
      ch.sendCursor(
        e.clientX / (window.innerWidth || 1),
        e.clientY / (window.innerHeight || 1)
      );
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onMove);
      ch.destroy();
    };
  }, [slug]);

  const handleSendPulse = () => {
    channelRef.current?.sendHeartPulse();
    setPulseWave((n) => n + 1);
    audioManager.playBloomChime();
  };

  const totalWatching = peers.length + 1;

  return (
    <>
      {/* Companion Glowing Orbs following the other viewer's touch/cursor */}
      <div className="pointer-events-none layer-effect fixed inset-0 overflow-hidden" aria-hidden="true">
        {peers.map((peer) => (
          <motion.div
            key={peer.id}
            animate={{
              left: `${peer.x * 100}%`,
              top: `${peer.y * 100}%`,
            }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5"
          >
            <span className="h-5 w-5 rounded-full bg-rose-400/80 shadow-[0_0_24px_rgba(244,114,182,0.95)] ring-4 ring-rose-300/35" />
            <span className="rounded-full bg-black/65 px-2 py-0.5 text-[10px] text-rose-100 backdrop-blur-md">
              {locale === 'vi' ? 'Đang cùng xem' : 'Here with you'}
            </span>
          </motion.div>
        ))}

        {/* Synchronized Heartbeat Light Ripple across both screens */}
        <AnimatePresence>
          {pulseWave > 0 && (
            <motion.div
              key={pulseWave}
              initial={{ opacity: 0.75, scale: 0.2 }}
              animate={{ opacity: 0, scale: 2.8 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.4, ease: 'easeOut' }}
              className="absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-rose-300 shadow-[0_0_60px_rgba(244,114,182,0.65)]"
            />
          )}
        </AnimatePresence>
      </div>

      {/* Subtle Floating Co-Presence Pill */}
      <div className="layer-float fixed left-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex items-center gap-2">
        <div className="flex items-center gap-2 rounded-full border border-white/15 bg-black/60 px-3.5 py-2 text-[11px] text-amber-100 backdrop-blur-md">
          <Radio
            className={`h-3.5 w-3.5 ${
              totalWatching > 1 ? 'text-emerald-400 animate-pulse' : 'text-stone-400'
            }`}
          />
          <span>
            {totalWatching > 1
              ? locale === 'vi'
                ? `${totalWatching} người đang cùng xem`
                : `${totalWatching} watching together`
              : locale === 'vi'
                ? 'Chế độ Xem Cùng Nhau sẵn sàng'
                : 'Watch-Together Ready'}
          </span>
        </div>

        {totalWatching > 1 && (
          <button
            type="button"
            onClick={handleSendPulse}
            className="inline-flex items-center gap-1 rounded-full bg-rose-500/85 hover:bg-rose-500 px-3 py-2 text-[11px] font-semibold text-white shadow-lg cursor-pointer"
          >
            <Heart className="h-3.5 w-3.5 fill-current" />
            <span>{locale === 'vi' ? 'Gửi nhịp tim' : 'Send Pulse'}</span>
          </button>
        )}
      </div>
    </>
  );
};
