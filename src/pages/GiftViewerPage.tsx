import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Loader2, Lock, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { GiftRecord } from '../types/gift';
import { giftRepository, isGiftExpired } from '../services/giftRepository';
import { TRANSLATIONS } from '../i18n/translations';
import { useI18n } from '../i18n/I18nContext';
import { StoryCurtain } from '../engine/StoryCurtain';
import { ShakeBloomCanvas } from '../engine/ShakeBloomCanvas';
import { LiveCoPresenceOverlay } from '../engine/LiveCoPresenceOverlay';
import { PaymentModal } from '../components/PaymentModal';
import { audioManager } from '../lib/audioManager';
import { track } from '../lib/analytics';
import { buildShareUrl } from '../lib/publicUrl';
import { isLiveMode } from '../services/cloud/client';
import {
  clearPendingOrder,
  fetchUnlockedGift,
  readPendingOrder,
  waitForPayment,
} from '../services/payments';
import { PLANS, formatMoney } from '../config/plans';

/*
 * Trang này là trang quan trọng nhất của sản phẩm: nó được mở trên điện
 * thoại, trong trình duyệt của Zalo, thường bằng mạng di động. Trước đây nó
 * import tĩnh 11 component engine — kể cả bốn component kéo theo three.js —
 * trong khi một món quà chỉ dùng đúng một trình phát.
 *
 * Giữ nạp ngay: StoryCurtain (màn hình đầu tiên, không được chậm).
 * Nạp theo nhu cầu: mọi thứ còn lại. three.js tải trong lúc người nhận
 * đang bấm giữ dấu sáp, nên không ai phải chờ.
 */
const WebGLBackdrop = lazy(() =>
  import('../engine/WebGLBackdrop').then((m) => ({ default: m.WebGLBackdrop }))
);
const CelebrationCanvas = lazy(() =>
  import('../engine/CelebrationCanvas').then((m) => ({ default: m.CelebrationCanvas }))
);
const StoryTimelinePlayer = lazy(() =>
  import('../engine/StoryTimelinePlayer').then((m) => ({ default: m.StoryTimelinePlayer }))
);
const MemoryTreePlayer = lazy(() =>
  import('../engine/MemoryTreePlayer').then((m) => ({ default: m.MemoryTreePlayer }))
);
const GlobeStoryPlayer = lazy(() =>
  import('../engine/GlobeStoryPlayer').then((m) => ({ default: m.GlobeStoryPlayer }))
);
const StarMapPlayer = lazy(() =>
  import('../engine/StarMapPlayer').then((m) => ({ default: m.StarMapPlayer }))
);
const CinemaWhisperOverlay = lazy(() =>
  import('../engine/CinemaWhisperOverlay').then((m) => ({ default: m.CinemaWhisperOverlay }))
);
const WaxSealLetter = lazy(() =>
  import('../engine/WaxSealLetter').then((m) => ({ default: m.WaxSealLetter }))
);

type ViewerStage = 'curtain' | 'story' | 'whisper' | 'finale';

export const GiftViewerPage: React.FC = () => {
  const { slug = 'demo-love' } = useParams();
  const { locale } = useI18n();
  const [gift, setGift] = useState<GiftRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState<ViewerStage>('curtain');
  const [muted, setMuted] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [chargeProgress, setChargeProgress] = useState(0);
  const [bursting, setBursting] = useState(false);
  const [petalBurstNonce, setPetalBurstNonce] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();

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

  // Vừa quay về từ cổng thanh toán (hoặc đã đóng tab giữa chừng): nếu có đơn đang
  // chờ của món quà này thì hỏi lại đến khi tiền về, rồi mở khóa ngay.
  useEffect(() => {
    if (!gift || !gift.isOwner || gift.isPaid || !isLiveMode()) return;
    const pending = readPendingOrder();
    if (!pending || pending.giftId !== gift.id) return;
    const ctrl = new AbortController();
    setConfirming(true);
    void waitForPayment(pending.orderCode, { signal: ctrl.signal, timeoutMs: 5 * 60_000 }).then(
      async (outcome) => {
        if (ctrl.signal.aborted) return;
        if (outcome === 'paid') {
          const unlocked = await fetchUnlockedGift(gift.id);
          clearPendingOrder();
          if (unlocked) {
            track('payment_paid', { slug: unlocked.slug, props: { via: 'return' } });
            setGift(unlocked);
            if (unlocked.slug !== slug) navigate(`/g/${unlocked.slug}`, { replace: true });
          }
        } else if (outcome !== 'timeout') {
          clearPendingOrder();
        }
        setConfirming(false);
      }
    );
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gift?.id, gift?.isPaid, gift?.isOwner]);

  // Chưa biết locale của món quà, nên dùng ngôn ngữ giao diện của người xem.
  const shellDict = TRANSLATIONS[locale] ?? TRANSLATIONS.vi;

  if (loading) {
    return (
      <div
        className="flex min-h-[70dvh] items-center justify-center text-sm text-ink-muted"
        role="status"
        aria-live="polite"
      >
        {shellDict.viewerLoading}
      </div>
    );
  }

  if (!gift) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24">
        <h1 className="type-section font-display text-ink">{shellDict.viewerNotFoundTitle}</h1>
        <p className="mt-4 text-base text-ink-muted">{shellDict.viewerNotFoundBody}</p>
        <Link to="/" className="btn-quiet mt-8">
          {shellDict.viewerNotFoundCta}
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
    if (!gift.isOwner) track('recipient_open', { slug: gift.slug });
    setStage('story');
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    audioManager.setMuted(next);
  };

  return (
    <Suspense fallback={null}>
    <div className={`relative min-h-[calc(100dvh-4rem)] ${stage === 'story' ? '' : 'pb-16'}`}>
      {stage !== 'story' && (
        <WebGLBackdrop
          themeId={gift.themeId}
          intensity={stage === 'finale' ? 'climax' : 'calm'}
          chargeProgress={stage === 'curtain' ? chargeProgress : 0}
          bursting={stage === 'curtain' ? bursting : false}
        />
      )}
      <CelebrationCanvas themeId={gift.themeId} active={stage === 'finale' && !expired} />
      {!expired && <LiveCoPresenceOverlay slug={gift.slug} locale={gift.locale} />}

      {/* Thanh dành RIÊNG cho chủ quà. Người nhận không bao giờ thấy lời mời trả tiền. */}
      {gift.isOwner && !gift.isDemo && (
        <div className="layer-chrome sticky top-16 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur-md">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center text-sm text-ink-muted">
            {confirming ? (
              <span className="inline-flex items-center gap-2 text-ink" role="status">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                {gift.locale === 'vi' ? 'Đang xác nhận thanh toán…' : 'Confirming your payment…'}
              </span>
            ) : gift.isPaid ? (
              <>
                <span className="inline-flex items-center gap-2 text-ink">
                  <Check className="h-4 w-4 text-gold" aria-hidden="true" />
                  {gift.locale === 'vi' ? 'Món quà đã sẵn sàng để gửi' : 'Your gift is ready to send'}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard?.writeText(buildShareUrl(`/g/${gift.slug}`));
                    track('share_copy', { slug: gift.slug });
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="btn-gold !min-h-10 !px-4 !py-2 !text-sm"
                >
                  {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                  {copied ? (gift.locale === 'vi' ? 'Đã chép' : 'Copied') : gift.locale === 'vi' ? 'Sao chép link gửi' : 'Copy share link'}
                </button>
              </>
            ) : gift.status === 'published' ? (
              <>
                <span>
                  {gift.locale === 'vi'
                    ? 'Link gửi thử đang mở. Giữ lâu hơn và bỏ dòng thương hiệu:'
                    : 'Your preview link is live. Keep it longer and drop the branding:'}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard?.writeText(buildShareUrl(`/g/${gift.slug}`));
                    track('share_copy', { slug: gift.slug });
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="btn-quiet !min-h-10 !px-4 !py-2 !text-sm"
                >
                  {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                  {gift.locale === 'vi' ? 'Chép link' : 'Copy link'}
                </button>
                <button type="button" onClick={() => setShowCheckout(true)} className="btn-seal !min-h-10 !px-4 !py-2 !text-sm">
                  {gift.locale === 'vi' ? 'Giữ lâu hơn' : 'Keep it longer'}
                </button>
              </>
            ) : (
              <>
                <span>
                  {gift.locale === 'vi'
                    ? 'Đây là bản xem trước trọn vẹn của riêng bạn. Người nhận chưa thấy gì.'
                    : 'This is your own full preview. The recipient has not seen anything yet.'}
                </span>
                <button type="button" onClick={() => setShowCheckout(true)} className="btn-seal !min-h-10 !px-4 !py-2 !text-sm">
                  {gift.locale === 'vi'
                    ? `Gửi cho ${gift.recipientName} · từ ${formatMoney(PLANS.moment_30d.priceVnd, 'VND')}`
                    : `Send to ${gift.recipientName} · from ${formatMoney(PLANS.moment_30d.priceUsd, 'USD')}`}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Floating Audio, Petal Shower & Replay Controls */}
      {stage !== 'curtain' && !expired && (
        <div className="layer-float fixed right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex items-center gap-2">
          {stage === 'story' && (
            <button
              type="button"
              onClick={() => setPetalBurstNonce((n) => n + 1)}
              className="rounded-full border border-line-strong bg-surface/90 px-3 py-2.5 text-xs backdrop-blur-md cursor-pointer"
              title={gift.locale === 'vi' ? 'Rắc mưa cánh hoa / tuyết 3D' : 'Trigger petal/snow shower'}
            >
              🌸
            </button>
          )}
          <button
            type="button"
            onClick={() => setStage('curtain')}
            className="rounded-full border border-line-strong bg-surface/90 p-3 text-ink-muted backdrop-blur-md hover:text-ink cursor-pointer"
            aria-label={gift.locale === 'vi' ? 'Xem lại từ đầu' : 'Replay from the start'}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleMute}
            className="rounded-full border border-line-strong bg-surface/90 p-3 text-gold backdrop-blur-md cursor-pointer"
            aria-label={
              gift.locale === 'vi'
                ? muted
                  ? 'Bật nhạc'
                  : 'Tắt nhạc'
                : muted
                  ? 'Turn music on'
                  : 'Turn music off'
            }
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      )}

      {/* Expired / Hibernating Grace Period Screen */}
      {expired ? (
        <div className="mx-auto max-w-xl px-6 py-24">
          <div className="panel p-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-line-strong text-gold">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="type-section mt-6 font-display text-ink">{dict.viewerExpiredTitle}</h1>
            {gift.isOwner ? (
              <>
                <p className="mt-4 text-base text-ink-muted">{dict.viewerExpiredDesc}</p>
                <button type="button" onClick={() => setShowCheckout(true)} className="btn-seal mt-8">
                  {dict.viewerWakeUpBtn}
                </button>
              </>
            ) : (
              <>
                <p className="mt-4 text-base text-ink-muted">
                  {gift.locale === 'vi'
                    ? `Link này đã hết hạn. Hãy nhắn ${gift.senderName} để họ gia hạn và gửi lại cho bạn.`
                    : `This link has expired. Ask ${gift.senderName} to renew it and send it again.`}
                </p>
                <Link
                  to={`/studio?theme=${gift.themeId}&ref=${encodeURIComponent(gift.slug)}`}
                  onClick={() => track('recipient_cta_click', { slug: gift.slug, props: { from: 'expired' } })}
                  className="btn-quiet mt-8"
                >
                  {gift.locale === 'vi' ? 'Tạo một món quà của riêng bạn' : 'Make a gift of your own'}
                </Link>
              </>
            )}
          </div>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {stage === 'curtain' && (
            <motion.div
              key="curtain"
              className="relative layer-content"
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
              className="relative layer-content"
              initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -24, filter: 'blur(10px)' }}
              transition={{ duration: 0.65 }}
            >
              {/* Mưa cánh hoa nằm TRONG màn kể chuyện: trên ảnh, dưới chữ
                  và dưới cụm điều khiển. Trước đây nó là canvas fixed phủ
                  toàn trang nên che cả nội dung. */}
              {!expired && (
                <ShakeBloomCanvas
                  effect={gift.ambientEffect ?? 'petals'}
                  burstNonce={petalBurstNonce}
                />
              )}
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
              className="relative layer-content"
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
              className="relative layer-content"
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
          isExtension={gift.isPaid && expired}
          onClose={() => setShowCheckout(false)}
          onSuccess={(updated) => setGift(updated)}
          onFreeShare={
            gift.isPaid || gift.status === 'published' || expired
              ? undefined
              : async () => {
                  const shared = await giftRepository.publishFreeShare(gift);
                  track('free_share', { slug: shared.slug });
                  setGift(shared);
                }
          }
        />
      )}
    </div>
    </Suspense>
  );
};
