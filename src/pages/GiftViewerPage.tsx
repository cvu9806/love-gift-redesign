import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { GiftRecord } from '../types/gift';
import { giftRepository, isGiftExpired } from '../services/giftRepository';
import { TRANSLATIONS } from '../i18n/translations';
import { WebGLBackdrop } from '../engine/WebGLBackdrop';
import { CelebrationCanvas } from '../engine/CelebrationCanvas';
import { ShakeBloomCanvas } from '../engine/ShakeBloomCanvas';
import { StoryCurtain } from '../engine/StoryCurtain';
import { StoryTimelinePlayer } from '../engine/StoryTimelinePlayer';
import { MemoryTreePlayer } from '../engine/MemoryTreePlayer';
import { GlobeStoryPlayer } from '../engine/GlobeStoryPlayer';
import { StarMapPlayer } from '../engine/StarMapPlayer';
import { LiveCoPresenceOverlay } from '../engine/LiveCoPresenceOverlay';
import { CinemaWhisperOverlay } from '../engine/CinemaWhisperOverlay';
import { WaxSealLetter } from '../engine/WaxSealLetter';
import { PaymentModal } from '../components/PaymentModal';
import { audioManager } from '../lib/audioManager';

type ViewerStage = 'curtain' | 'story' | 'whisper' | 'finale';

export const GiftViewerPage: React.FC = () => {
  const { slug = 'demo-love' } = useParams();
  const [gift, setGift] = useState<GiftRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState<ViewerStage>('curtain');
  const [muted, setMuted] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [chargeProgress, setChargeProgress] = useState(0);
  const [bursting, setBursting] = useState(false);
  const [petalBurstNonce, setPetalBurstNonce] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setStage('curtain');
    setChargeProgress(0);
    setBursting(false);
    giftRepository.getBySlug(slug).then((found) => {
      if (!active) return;
      setGift(found);
      setLoading(false);
    });
    return () => {
      active = false;
      audioManager.stop();
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center text-sm text-amber-200">
        Loading cinematic story...
      </div>
    );
  }

  if (!gift) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center space-y-5">
        <h1 className="font-display text-4xl text-foil">404 — Memory Not Found</h1>
        <Link
          to="/"
          className="inline-flex rounded-full bg-amber-200 px-6 py-2.5 text-xs font-semibold text-stone-950"
        >
          Back to Love Gift
        </Link>
      </div>
    );
  }

  const dict = TRANSLATIONS[gift.locale] ?? TRANSLATIONS.vi;
  const expired = isGiftExpired(gift);

  const handleOpenGift = () => {
    setBursting(false);
    setChargeProgress(0);
    audioManager.start(gift.musicTrackId);
    setStage('story');
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    audioManager.setMuted(next);
  };

  return (
    <div className={`relative min-h-[calc(100vh-4rem)] ${stage === 'story' ? '' : 'pb-16'}`}>
      {stage !== 'story' && (
        <WebGLBackdrop
          themeId={gift.themeId}
          intensity={stage === 'finale' ? 'climax' : 'calm'}
          chargeProgress={stage === 'curtain' ? chargeProgress : 0}
          bursting={stage === 'curtain' ? bursting : false}
        />
      )}
      <CelebrationCanvas themeId={gift.themeId} active={stage === 'finale' && !expired} />
      {stage === 'story' && !expired && (
        <ShakeBloomCanvas
          effect={gift.ambientEffect ?? 'petals'}
          burstNonce={petalBurstNonce}
        />
      )}
      {!expired && <LiveCoPresenceOverlay slug={gift.slug} locale={gift.locale} />}

      {/* Preview Watermark Top Bar */}
      {!gift.isPaid && (
        <div className="sticky top-16 z-30 flex flex-wrap items-center justify-center gap-3 border-b border-amber-300/30 bg-stone-950/90 px-4 py-2.5 text-center text-xs text-amber-200 backdrop-blur-md">
          <span>{dict.viewerPreviewBanner}</span>
          <button
            type="button"
            onClick={() => setShowCheckout(true)}
            className="inline-flex items-center gap-1 rounded-full bg-amber-200 px-3.5 py-1 text-[11px] font-semibold text-stone-950 hover:brightness-105 cursor-pointer"
          >
            <Sparkles className="h-3 w-3" />
            <span>{dict.viewerUnlockNow}</span>
          </button>
        </div>
      )}

      {/* Floating Audio, Petal Shower & Replay Controls */}
      {stage !== 'curtain' && !expired && (
        <div className="fixed bottom-5 right-5 z-30 flex items-center gap-2">
          {stage === 'story' && (
            <button
              type="button"
              onClick={() => setPetalBurstNonce((n) => n + 1)}
              className="rounded-full border border-rose-300/40 bg-black/60 px-3 py-2.5 text-xs text-rose-200 backdrop-blur-md hover:bg-black/80 cursor-pointer"
              title={gift.locale === 'vi' ? 'Rắc mưa cánh hoa / tuyết 3D' : 'Trigger petal/snow shower'}
            >
              🌸
            </button>
          )}
          <button
            type="button"
            onClick={() => setStage('curtain')}
            className="rounded-full border border-white/20 bg-black/60 p-3 text-stone-200 backdrop-blur-md hover:bg-black/80 cursor-pointer"
            title="Replay"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleMute}
            className="rounded-full border border-amber-200/35 bg-black/60 p-3 text-amber-200 backdrop-blur-md hover:bg-black/80 cursor-pointer"
            title="Toggle sound"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      )}

      {/* Expired / Hibernating Grace Period Screen */}
      {expired ? (
        <div className="mx-auto max-w-xl px-6 py-24 text-center">
          <div className="glass-luxury rounded-[32px] p-10 space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-200/15 text-amber-200">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="font-display text-3xl text-foil">{dict.viewerExpiredTitle}</h1>
            <p className="text-sm text-stone-300 leading-relaxed">{dict.viewerExpiredDesc}</p>
            <button
              type="button"
              onClick={() => setShowCheckout(true)}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-6 py-3 text-sm font-semibold text-stone-950 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>{dict.viewerWakeUpBtn}</span>
            </button>
          </div>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {stage === 'curtain' && (
            <motion.div
              key="curtain"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.06, filter: 'blur(12px)' }}
              transition={{ duration: 0.65 }}
            >
              <StoryCurtain
                gift={gift}
                onChargeChange={setChargeProgress}
                onBurstStart={() => setBursting(true)}
                onOpen={handleOpenGift}
              />
            </motion.div>
          )}
          {stage === 'story' && (
            <motion.div
              key="story"
              initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -24, filter: 'blur(10px)' }}
              transition={{ duration: 0.65 }}
            >
              {gift.themeId === 'timeline' ? (
                <MemoryTreePlayer
                  gift={gift}
                  onReachFinale={() =>
                    setStage(gift.whisperLines && gift.whisperLines.length > 0 ? 'whisper' : 'finale')
                  }
                />
              ) : gift.themeId === 'globe' ? (
                <GlobeStoryPlayer
                  gift={gift}
                  onReachFinale={() =>
                    setStage(gift.whisperLines && gift.whisperLines.length > 0 ? 'whisper' : 'finale')
                  }
                />
              ) : gift.themeId === 'starmap' ? (
                <StarMapPlayer
                  gift={gift}
                  onReachFinale={() =>
                    setStage(gift.whisperLines && gift.whisperLines.length > 0 ? 'whisper' : 'finale')
                  }
                />
              ) : (
                <StoryTimelinePlayer
                  gift={gift}
                  onReachFinale={() =>
                    setStage(gift.whisperLines && gift.whisperLines.length > 0 ? 'whisper' : 'finale')
                  }
                />
              )}
            </motion.div>
          )}
          {stage === 'whisper' && (
            <motion.div
              key="whisper"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7 }}
              className="relative z-20"
            >
              <CinemaWhisperOverlay
                lines={gift.whisperLines ?? []}
                locale={gift.locale}
                onComplete={() => setStage('finale')}
              />
            </motion.div>
          )}
          {stage === 'finale' && (
            <motion.div
              key="finale"
              initial={{ opacity: 0, scale: 0.96, filter: 'blur(8px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75 }}
              className="relative z-20"
            >
              <WaxSealLetter
                gift={gift}
                onRequestUnlock={() => setShowCheckout(true)}
                onGiftUpdated={setGift}
              />
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {showCheckout && (
        <PaymentModal
          gift={gift}
          isExtension={expired}
          onClose={() => setShowCheckout(false)}
          onSuccess={(updated) => setGift(updated)}
        />
      )}
    </div>
  );
};
