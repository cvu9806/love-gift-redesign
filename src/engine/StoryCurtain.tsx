import { giftNeedsPasscode, verifyPasscode } from '../lib/passcode';
import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Lock, Sparkles } from 'lucide-react';
import { GiftRecord } from '../types/gift';
import { THEMES } from '../themes/themeRegistry';
import { TRANSLATIONS } from '../i18n/translations';
import { audioManager } from '../lib/audioManager';
import { HeartbeatRitual } from './HeartbeatRitual';
import { BlowCandleRitual } from './BlowCandleRitual';

interface StoryCurtainProps {
  gift: GiftRecord;
  onChargeChange?: (progress: number) => void;
  onBurstStart?: () => void;
  onOpen: () => void;
}

const HOLD_DURATION_MS = 1050;

export const StoryCurtain: React.FC<StoryCurtainProps> = ({
  gift,
  onChargeChange,
  onBurstStart,
  onOpen,
}) => {
  const theme = THEMES[gift.themeId];
  const dict = TRANSLATIONS[gift.locale] ?? TRANSLATIONS.vi;
  const [passcodeInput, setPasscodeInput] = useState('');
  const [error, setError] = useState(false);
  const [charge, setCharge] = useState(0);
  const [bursting, setBursting] = useState(false);
  const [bypassCapsule, setBypassCapsule] = useState(false);
  const [nowTs, setNowTs] = useState(() => Date.now());

  const rafRef = useRef<number>(0);
  const holdingRef = useRef(false);
  const startTimeRef = useRef(0);
  const openedRef = useRef(false);

  const needsPasscode = giftNeedsPasscode(gift);
  // Băm là bất đồng bộ nhưng các trình xử lý bấm/giữ lại cần câu trả lời ngay,
  // nên tính trước mỗi khi người dùng gõ và đọc kết quả từ ref.
  const passOkRef = useRef(!needsPasscode);
  useEffect(() => {
    let alive = true;
    if (!needsPasscode) {
      passOkRef.current = true;
      return;
    }
    passOkRef.current = false;
    void verifyPasscode(gift, passcodeInput).then((ok) => {
      if (alive) passOkRef.current = ok;
    });
    return () => {
      alive = false;
    };
  }, [gift, needsPasscode, passcodeInput]);
  const unlockTs = gift.unlockAt ? new Date(gift.unlockAt).getTime() : 0;
  const remainingMs = Math.max(0, unlockTs - nowTs);
  const isTimeLocked = Boolean(unlockTs > nowTs && !bypassCapsule);

  useEffect(() => {
    if (!isTimeLocked) return;
    const id = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isTimeLocked]);

  const validatePasscode = (): boolean => {
    if (!needsPasscode) return true;
    if (!passOkRef.current) {
      setError(true);
      return false;
    }
    setError(false);
    return true;
  };

  const completeBloom = () => {
    if (openedRef.current) return;
    openedRef.current = true;
    holdingRef.current = false;
    setCharge(1);
    onChargeChange?.(1);
    setBursting(true);
    audioManager.playBloomChime();
    onBurstStart?.();
    window.setTimeout(() => {
      onOpen();
    }, 620);
  };

  const runChargeLoop = (fastAuto = false) => {
    const duration = fastAuto ? 520 : HOLD_DURATION_MS;
    const step = () => {
      if (openedRef.current) return;
      if (!fastAuto && !holdingRef.current) {
        setCharge((prev) => {
          const next = Math.max(0, prev - 0.06);
          onChargeChange?.(next);
          if (next > 0) rafRef.current = window.requestAnimationFrame(step);
          return next;
        });
        return;
      }
      const elapsed = performance.now() - startTimeRef.current;
      const pct = Math.min(1, elapsed / duration);
      setCharge(pct);
      onChargeChange?.(pct);
      if (pct >= 1) {
        completeBloom();
      } else {
        rafRef.current = window.requestAnimationFrame(step);
      }
    };
    window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(step);
  };

  const handlePointerDown = () => {
    if (openedRef.current || !validatePasscode()) return;
    holdingRef.current = true;
    startTimeRef.current = performance.now() - charge * HOLD_DURATION_MS;
    runChargeLoop(false);
  };

  const handlePointerUp = () => {
    if (openedRef.current) return;
    const heldMs = performance.now() - startTimeRef.current;
    holdingRef.current = false;
    // Friendly UX: a quick tap triggers an automatic smooth 520ms charge-and-bloom choreography
    if (heldMs < 320 && validatePasscode()) {
      startTimeRef.current = performance.now();
      runChargeLoop(true);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (openedRef.current || !validatePasscode()) return;
    startTimeRef.current = performance.now();
    runChargeLoop(true);
  };

  useEffect(() => {
    return () => {
      window.cancelAnimationFrame(rafRef.current);
      onChargeChange?.(0);
    };
  }, [onChargeChange]);

  const circumference = 2 * Math.PI * 54;
  const strokeOffset = circumference * (1 - charge);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, scale: bursting ? 1.08 : 1 }}
      transition={{ duration: 0.6 }}
      className="relative flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-center px-6 py-12 text-center"
    >
      <motion.div
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: bursting ? 0 : 1, scale: bursting ? 1.06 : 1 }}
        transition={{ duration: 0.65 }}
        className="glass-luxury relative max-w-xl w-full rounded-[32px] p-8 sm:p-12"
      >
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-200/25 bg-amber-200/10 px-4 py-1.5 text-xs tracking-[0.2em] uppercase text-amber-200">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{theme.name[gift.locale]}</span>
        </div>

        <p className="font-script text-2xl sm:text-3xl text-amber-200/90 mb-2">
          {gift.locale === 'vi' ? `Gửi ${gift.recipientName}` : `For ${gift.recipientName}`}
        </p>

        <h1 className="font-display text-foil text-4xl sm:text-5xl font-semibold leading-tight mb-4">
          {gift.title}
        </h1>

        {gift.openingQuote && (
          <p className="text-sm sm:text-base text-stone-300/90 italic max-w-md mx-auto mb-8 leading-relaxed">
            “{gift.openingQuote}”
          </p>
        )}

        {isTimeLocked ? (
          <div className="space-y-5 py-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-200/15 px-4 py-1.5 text-xs font-medium text-amber-200">
              <Clock className="h-3.5 w-3.5" />
              <span>
                {gift.locale === 'vi'
                  ? 'Viên Nang Thời Gian đang niêm phong tới giờ G'
                  : 'Time Capsule Sealed Until Special Moment'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 max-w-sm mx-auto">
              {[
                { val: Math.floor(remainingMs / 86400_000), lbl: gift.locale === 'vi' ? 'Ngày' : 'Days' },
                { val: Math.floor((remainingMs % 86400_000) / 3600_000), lbl: gift.locale === 'vi' ? 'Giờ' : 'Hrs' },
                { val: Math.floor((remainingMs % 3600_000) / 60_000), lbl: gift.locale === 'vi' ? 'Phút' : 'Min' },
                { val: Math.floor((remainingMs % 60_000) / 1000), lbl: gift.locale === 'vi' ? 'Giây' : 'Sec' },
              ].map((unit, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-amber-200/25 bg-black/30 px-2 py-3 text-center"
                >
                  <div className="font-display text-2xl sm:text-3xl font-bold text-foil">
                    {String(unit.val).padStart(2, '0')}
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-stone-400">
                    {unit.lbl}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setBypassCapsule(true)}
              className="text-[11px] underline text-stone-400 hover:text-amber-200 cursor-pointer"
            >
              {gift.locale === 'vi'
                ? 'Mở xem trước sớm (Chế độ Chủ quà / Demo)'
                : 'Preview early (Creator / Demo Mode)'}
            </button>
          </div>
        ) : (
        <form onSubmit={handleFormSubmit} className="space-y-5">
          {needsPasscode && (
            <div className="max-w-xs mx-auto">
              <label className="mb-2 flex items-center justify-center gap-1.5 text-xs text-amber-200/80">
                <Lock className="h-3.5 w-3.5" />
                <span>{dict.viewerEnterPasscode}</span>
              </label>
              <input
                type="password"
                value={passcodeInput}
                onChange={(e) => {
                  setPasscodeInput(e.target.value);
                  setError(false);
                }}
                placeholder="••••••"
                className="w-full rounded-full border border-amber-200/30 bg-black/40 px-5 py-3 text-center text-sm tracking-[0.25em] text-amber-50 outline-none focus:border-amber-300"
              />
              {error && <p className="mt-2 text-xs text-rose-400">{dict.viewerPasscodeWrong}</p>}
            </div>
          )}

          {/* Opening Sensory Ritual: Heartbeat Sync | Blow Candle | Wax Seal Bloom */}
          <div className="pt-2 flex flex-col items-center">
            {gift.openingRitual === 'heartbeat_sync' ? (
              <HeartbeatRitual
                locale={gift.locale}
                accentHex={theme.primaryHex}
                onChargeChange={onChargeChange}
                onComplete={() => {
                  if (!validatePasscode()) return;
                  completeBloom();
                }}
              />
            ) : gift.openingRitual === 'blow_candle' ? (
              <BlowCandleRitual
                locale={gift.locale}
                onChargeChange={onChargeChange}
                onComplete={() => {
                  if (!validatePasscode()) return;
                  completeBloom();
                }}
              />
            ) : (
              <>
                <div className="relative flex h-32 w-32 items-center justify-center">
                  <svg className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 120 120">
                    <circle
                      cx="60"
                      cy="60"
                      r="54"
                      fill="none"
                      stroke="rgba(244, 114, 182, 0.22)"
                      strokeWidth="3"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="54"
                      fill="none"
                      stroke={theme.primaryHex}
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeOffset}
                    />
                  </svg>

                  <motion.button
                    type="button"
                    onPointerDown={handlePointerDown}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={() => {
                      holdingRef.current = false;
                    }}
                    animate={{ scale: 1 + charge * 0.16 }}
                    whileHover={{ scale: 1.06 }}
                    className="group relative flex h-24 w-24 items-center justify-center rounded-full shadow-[0_0_55px_rgba(244,114,182,0.5)] cursor-pointer select-none touch-none"
                    style={{
                      background: `radial-gradient(circle at 32% 32%, ${theme.primaryHex}, #7f1d1d 85%)`,
                      border: '2px solid rgba(255, 232, 198, 0.55)',
                    }}
                    aria-label={dict.viewerTapToOpen}
                  >
                    <span className="text-3xl drop-shadow">{theme.emoji}</span>
                  </motion.button>
                </div>

                <span className="mt-3 text-xs uppercase tracking-[0.22em] text-amber-100/85">
                  {charge > 0.05
                    ? gift.locale === 'vi'
                      ? 'Đang hội tụ ký ức...'
                      : 'Gathering starlight...'
                    : gift.locale === 'vi'
                      ? 'Nhấn giữ hoặc chạm dấu sáp để mở quà'
                      : 'Hold or tap the wax seal to bloom'}
                </span>
              </>
            )}
          </div>
        </form>
        )}

        <p className="mt-8 text-xs text-stone-400">
          {gift.locale === 'vi' ? `Từ ${gift.senderName}` : `With love, ${gift.senderName}`}
        </p>
      </motion.div>
    </motion.div>
  );
};
