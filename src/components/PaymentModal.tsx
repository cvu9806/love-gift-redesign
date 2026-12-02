import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, CreditCard, Download, ExternalLink, Loader2, QrCode, Share2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AddonId, Currency, GiftRecord, PlanTierId } from '../types/gift';
import { ADDONS, PLANS, SELF_SERVE_PLANS, calculateCheckoutTotal, formatMoney } from '../config/plans';
import { useI18n } from '../i18n/I18nContext';
import { giftRepository } from '../services/giftRepository';
import { isLiveMode } from '../services/cloud/client';
import {
  CheckoutSession,
  PaymentError,
  clearPendingOrder,
  createLiveCheckout,
  fetchUnlockedGift,
  qrToDataUrl,
  rememberPendingOrder,
  waitForPayment,
} from '../services/payments';
import { buildShareUrl } from '../lib/publicUrl';
import { track } from '../lib/analytics';

interface PaymentModalProps {
  gift: GiftRecord;
  isExtension?: boolean;
  onClose: () => void;
  onSuccess: (updatedGift: GiftRecord) => void;
  /** Có thì hiện lối "gửi thử miễn phí" ở cuối bảng. */
  onFreeShare?: () => Promise<void> | void;
}

type Phase = 'choose' | 'paying' | 'success';

const COPY = {
  vi: {
    title: (name: string) => `Gửi cho ${name}`,
    extendTitle: 'Gia hạn món quà',
    lead: 'Bạn đã xem trọn vẹn món quà. Trả một lần để gửi đi, không đăng ký, không thuê bao.',
    extendLead: 'Gia hạn để link quà tiếp tục mở được.',
    plans: 'Chọn thời gian lưu giữ',
    addons: 'Thêm cho trọn vẹn',
    included: 'Đã gồm',
    method: 'Cách thanh toán',
    vnMethod: 'Chuyển khoản VietQR',
    vnHint: 'Mọi app ngân hàng Việt Nam',
    intlMethod: 'Thẻ quốc tế',
    intlHint: 'Visa, Mastercard, Apple Pay',
    total: 'Tổng cộng',
    pay: (amount: string) => `Thanh toán ${amount}`,
    paySandbox: 'Thử thanh toán (không thu tiền)',
    sandboxNote: 'Chế độ thử: không thu tiền thật. Link chỉ mở được trên máy này.',
    freeShare: 'Hoặc gửi thử miễn phí 3 ngày',
    freeShareNote: 'Có giới hạn 5 ảnh và 1 video; link tự hết hạn sau 3 ngày.',
    processing: 'Đang xử lý…',
    waiting: 'Đang chờ tiền về…',
    waitingHint: 'Giữ nguyên cửa sổ này. Mở khóa tự động trong vài giây sau khi chuyển khoản.',
    scan: 'Quét mã bằng app ngân hàng',
    scanHint: 'Số tiền và nội dung đã điền sẵn, bạn chỉ cần xác nhận.',
    openBank: 'Mở trang thanh toán',
    openBankHint: 'Dùng cách này nếu đang xem trên điện thoại.',
    back: 'Quay lại chọn gói',
    redirecting: 'Đang chuyển tới cổng thanh toán…',
    successTitle: 'Món quà đã sẵn sàng để gửi',
    successTitleFree: 'Link gửi thử đã sẵn sàng',
    copyLink: 'Sao chép link',
    copied: 'Đã chép',
    share: 'Gửi qua…',
    downloadQr: 'Tải mã QR',
    openGift: 'Mở món quà',
    vanity: 'Tên riêng cho link',
    errors: {
      SLUG_TAKEN: 'Tên link này đã có người dùng. Hãy chọn tên khác.',
      INVALID_SLUG: 'Tên link chỉ gồm chữ thường, số và dấu gạch ngang (3–40 ký tự).',
      PROVIDER_FAILED: 'Cổng thanh toán đang bận. Bạn thử lại sau ít phút nhé.',
      NETWORK: 'Không kết nối được. Kiểm tra mạng rồi thử lại.',
      UNKNOWN: 'Chưa tạo được phiên thanh toán. Bạn thử lại nhé.',
      UNAUTHENTICATED: 'Phiên đã hết hạn. Tải lại trang rồi thử lại.',
      NOT_OWNER: 'Chỉ người tạo món quà mới thanh toán được.',
      NOT_EXTENDABLE: 'Món quà này không cần gia hạn.',
      expired: 'Phiên thanh toán đã hết hạn. Hãy tạo lại.',
      timeout: 'Chưa thấy tiền về. Nếu bạn đã chuyển khoản, quà sẽ tự mở khóa ngay khi ngân hàng báo về.',
    },
  },
  en: {
    title: (name: string) => `Send to ${name}`,
    extendTitle: 'Extend your gift',
    lead: 'You have seen the full gift. Pay once to send it. No account, no subscription.',
    extendLead: 'Extend so the gift link keeps opening.',
    plans: 'How long to keep it',
    addons: 'Make it complete',
    included: 'Included',
    method: 'Payment method',
    vnMethod: 'VietQR bank transfer',
    vnHint: 'Any Vietnamese banking app',
    intlMethod: 'International card',
    intlHint: 'Visa, Mastercard, Apple Pay',
    total: 'Total',
    pay: (amount: string) => `Pay ${amount}`,
    paySandbox: 'Try checkout (no charge)',
    sandboxNote: 'Demo mode: no real charge. The link only opens on this device.',
    freeShare: 'Or share a free 3-day preview',
    freeShareNote: 'Limited to 5 photos and 1 video; the link expires after 3 days.',
    processing: 'Processing…',
    waiting: 'Waiting for your payment…',
    waitingHint: 'Keep this window open. It unlocks automatically within seconds of the transfer.',
    scan: 'Scan with your banking app',
    scanHint: 'Amount and reference are pre-filled; just confirm.',
    openBank: 'Open payment page',
    openBankHint: 'Use this if you are on your phone.',
    back: 'Back to plans',
    redirecting: 'Redirecting to the payment page…',
    successTitle: 'Your gift is ready to send',
    successTitleFree: 'Your preview link is ready',
    copyLink: 'Copy link',
    copied: 'Copied',
    share: 'Share…',
    downloadQr: 'Download QR',
    openGift: 'Open the gift',
    vanity: 'Custom link name',
    errors: {
      SLUG_TAKEN: 'That link name is taken. Please pick another.',
      INVALID_SLUG: 'Use lowercase letters, numbers and hyphens (3–40 characters).',
      PROVIDER_FAILED: 'The payment provider is busy. Please try again in a few minutes.',
      NETWORK: 'Could not connect. Check your network and try again.',
      UNKNOWN: 'We could not start the payment. Please try again.',
      UNAUTHENTICATED: 'Your session expired. Reload the page and try again.',
      NOT_OWNER: 'Only the gift creator can pay for it.',
      NOT_EXTENDABLE: 'This gift does not need an extension.',
      expired: 'The payment session expired. Please start again.',
      timeout: 'No payment seen yet. If you already paid, the gift unlocks as soon as your bank confirms.',
    },
  },
} as const;

export const PaymentModal: React.FC<PaymentModalProps> = ({
  gift,
  isExtension = false,
  onClose,
  onSuccess,
  onFreeShare,
}) => {
  const { locale, currency: globalCurrency } = useI18n();
  const c = COPY[locale];
  const live = isLiveMode();

  const [phase, setPhase] = useState<Phase>('choose');
  const [selectedPlan, setSelectedPlan] = useState<PlanTierId>(
    isExtension ? (gift.planTier === 'free_draft' ? 'memory_1y' : gift.planTier) : 'memory_1y'
  );
  const [selectedAddons, setSelectedAddons] = useState<AddonId[]>(gift.addons);
  const [customSlug, setCustomSlug] = useState(gift.slug);
  const [payCurrency, setPayCurrency] = useState<Currency>(globalCurrency);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [session, setSession] = useState<CheckoutSession | null>(null);
  const [vietQr, setVietQr] = useState('');
  const [doneGift, setDoneGift] = useState<GiftRecord | null>(null);
  const [wasFree, setWasFree] = useState(false);
  const [shareQr, setShareQr] = useState('');
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const plan = PLANS[selectedPlan];
  const total = calculateCheckoutTotal(selectedPlan, selectedAddons, payCurrency, isExtension);
  const hasVanity = selectedAddons.includes('vanity_url') || plan.includesAddons.includes('vanity_url');
  const plansToShow = isExtension ? SELF_SERVE_PLANS.filter((p) => p.id === selectedPlan) : SELF_SERVE_PLANS;
  const nameForTitle = gift.recipientName && gift.recipientName !== 'You' ? gift.recipientName : '…';

  useEffect(() => {
    track('checkout_open', { slug: gift.slug, props: { extension: isExtension } });
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Khóa cuộn nền khi bảng đang mở (trên điện thoại hay bị cuộn lọt xuống trang sau).
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    if (!doneGift) return;
    QRCode.toDataURL(buildShareUrl(`/g/${doneGift.slug}`), {
      width: 320,
      margin: 2,
      color: { dark: '#140d08', light: '#fffbf4' },
    })
      .then(setShareQr)
      .catch(() => setShareQr(''));
  }, [doneGift]);

  const toggleAddon = (id: AddonId) => {
    if (plan.includesAddons.includes(id)) return;
    setSelectedAddons((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const finish = (updated: GiftRecord, free: boolean) => {
    setWasFree(free);
    setDoneGift(updated);
    setPhase('success');
    onSuccess(updated);
  };

  const handlePay = async () => {
    setError('');
    setBusy(true);
    track('payment_started', {
      slug: gift.slug,
      props: { plan: selectedPlan, currency: payCurrency, amount: total },
    });
    try {
      if (!live) {
        // Chế độ thử: mở khóa ngay, không thu tiền.
        const { gift: updated } = await giftRepository.unlockOrExtendGift({
          giftId: gift.id,
          planTier: selectedPlan,
          addons: selectedAddons,
          currency: payCurrency,
          provider: 'sandbox',
          customSlug: hasVanity ? customSlug : undefined,
          isExtension,
        });
        track('payment_paid', { slug: updated.slug, props: { plan: selectedPlan, sandbox: true } });
        finish({ ...updated, isOwner: true }, false);
        return;
      }

      const created = await createLiveCheckout({
        gift,
        planTier: selectedPlan,
        addons: selectedAddons,
        currency: payCurrency,
        isExtension,
        customSlug: hasVanity ? customSlug.trim().toLowerCase() : undefined,
      });
      setSession(created);
      rememberPendingOrder(created.orderCode, gift.id);

      if (created.provider === 'lemonsqueezy' && created.checkoutUrl) {
        setPhase('paying');
        window.location.assign(created.checkoutUrl);
        return;
      }

      if (created.qrCode) setVietQr(await qrToDataUrl(created.qrCode, 360));
      setPhase('paying');

      abortRef.current = new AbortController();
      const outcome = await waitForPayment(created.orderCode, { signal: abortRef.current.signal });
      if (outcome === 'paid') {
        const unlocked = await fetchUnlockedGift(gift.id);
        clearPendingOrder();
        track('payment_paid', { slug: unlocked?.slug ?? gift.slug, props: { plan: selectedPlan } });
        if (unlocked) finish(unlocked, false);
      } else if (outcome === 'failed' || outcome === 'expired') {
        clearPendingOrder();
        setError(c.errors.expired);
        setPhase('choose');
      } else if (outcome === 'timeout') {
        setError(c.errors.timeout);
      }
    } catch (e) {
      const code = e instanceof PaymentError ? e.code : 'UNKNOWN';
      setError(c.errors[code as keyof typeof c.errors] ?? c.errors.UNKNOWN);
      setPhase('choose');
    } finally {
      setBusy(false);
    }
  };

  const handleFree = async () => {
    if (!onFreeShare) return;
    setError('');
    setBusy(true);
    try {
      await onFreeShare();
      // Trang cha cập nhật gift; đóng bảng để người dùng thấy link gửi thử.
      onClose();
    } catch {
      setError(locale === 'vi' ? 'Chưa gửi thử được: món quà vượt giới hạn bản miễn phí (5 ảnh, 1 video ≤ 15MB).' : 'Could not share: the gift exceeds the free limits (5 photos, 1 video ≤ 15MB).');
    } finally {
      setBusy(false);
    }
  };

  const shareUrl = useMemo(
    () => (doneGift ? buildShareUrl(`/g/${doneGift.slug}`) : ''),
    [doneGift]
  );

  const handleCopy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard?.writeText(shareUrl);
    track('share_copy', { slug: doneGift?.slug });
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    if (!shareUrl || !navigator.share) return;
    try {
      await navigator.share({ title: doneGift?.title, url: shareUrl });
      track('share_copy', { slug: doneGift?.slug, props: { native: true } });
    } catch {
      /* người dùng huỷ */
    }
  };

  const cancelWaiting = () => {
    abortRef.current?.abort();
    clearPendingOrder();
    setSession(null);
    setVietQr('');
    setPhase('choose');
  };

  const close = () => {
    abortRef.current?.abort();
    onClose();
  };

  return (
    <div
      className="layer-modal fixed inset-0 flex items-end justify-center bg-black/75 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isExtension ? c.extendTitle : c.title(nameForTitle)}
    >
      <div className="relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-line-strong bg-surface text-ink shadow-2xl sm:max-w-xl sm:rounded-3xl">
        <button
          type="button"
          onClick={close}
          className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface-raised text-ink-muted hover:text-ink"
          aria-label={locale === 'vi' ? 'Đóng' : 'Close'}
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="overflow-y-auto overscroll-contain px-5 pb-6 pt-6 sm:px-7">
          {/* ---------------- CHỌN GÓI ---------------- */}
          {phase === 'choose' && (
            <div className="space-y-6">
              <div className="pr-10">
                <h2 className="type-section font-display text-ink">
                  {isExtension ? c.extendTitle : c.title(nameForTitle)}
                </h2>
                <p className="mt-2 text-sm text-ink-muted">{isExtension ? c.extendLead : c.lead}</p>
              </div>

              <fieldset>
                <legend className="mb-3 text-sm font-semibold text-ink">{c.plans}</legend>
                <div className="grid gap-3" role="radiogroup" aria-label={c.plans}>
                  {plansToShow.map((p) => {
                    const active = selectedPlan === p.id;
                    const price = isExtension
                      ? payCurrency === 'VND' ? p.renewPriceVnd : p.renewPriceUsd
                      : payCurrency === 'VND' ? p.priceVnd : p.priceUsd;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          setSelectedPlan(p.id);
                          track('checkout_plan_select', { slug: gift.slug, props: { plan: p.id } });
                        }}
                        className={`flex min-h-[4.5rem] w-full items-center gap-4 rounded-2xl border-2 p-4 text-left transition ${
                          active
                            ? 'border-gold bg-gold/12'
                            : 'border-line bg-surface-raised hover:border-line-strong'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                            active ? 'border-gold bg-gold text-ink-inverse' : 'border-line-strong'
                          }`}
                          aria-hidden="true"
                        >
                          {active && <Check className="h-4 w-4" strokeWidth={3} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-lg font-semibold text-ink">{p.name[locale]}</span>
                            {p.badge && (
                              <span className="rounded-full bg-seal px-2.5 py-0.5 text-xs font-semibold text-seal-ink">
                                {p.badge[locale]}
                              </span>
                            )}
                          </span>
                          <span className="mt-0.5 block text-sm text-ink-muted">
                            {p.durationLabel[locale]} · {p.features[locale][1] ?? p.tagline[locale]}
                          </span>
                        </span>
                        <span className="shrink-0 text-right text-lg font-bold text-gold">
                          {formatMoney(price, payCurrency)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {!isExtension && (
                <fieldset>
                  <legend className="mb-3 text-sm font-semibold text-ink">{c.addons}</legend>
                  <div className="grid gap-2.5">
                    {ADDONS.map((addon) => {
                      const included = plan.includesAddons.includes(addon.id);
                      const checked = included || selectedAddons.includes(addon.id);
                      return (
                        <label
                          key={addon.id}
                          className={`flex min-h-[3.5rem] cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                            checked ? 'border-gold bg-gold/10' : 'border-line bg-surface-raised'
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={included}
                              onChange={() => toggleAddon(addon.id)}
                              className="h-5 w-5 accent-[var(--lg-gold)]"
                            />
                            <span>
                              <span className="block text-sm font-medium text-ink">{addon.name[locale]}</span>
                              <span className="block text-xs text-ink-muted">{addon.description[locale]}</span>
                            </span>
                          </span>
                          <span className="shrink-0 text-sm font-semibold text-gold">
                            {included
                              ? c.included
                              : `+${formatMoney(payCurrency === 'VND' ? addon.priceVnd : addon.priceUsd, payCurrency)}`}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  {hasVanity && (
                    <label className="mt-3 flex items-center gap-2 rounded-xl border border-line-strong bg-canvas px-3.5 py-3 text-sm">
                      <span className="sr-only">{c.vanity}</span>
                      <span className="shrink-0 text-ink-subtle">/g/</span>
                      <input
                        value={customSlug}
                        onChange={(e) => setCustomSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                        className="min-w-0 flex-1 bg-transparent text-ink outline-none"
                        placeholder="minh-va-lan"
                        inputMode="url"
                        autoCapitalize="none"
                        autoCorrect="off"
                      />
                    </label>
                  )}
                </fieldset>
              )}

              <fieldset>
                <legend className="mb-3 text-sm font-semibold text-ink">{c.method}</legend>
                <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={c.method}>
                  {(
                    [
                      { cur: 'VND' as const, icon: QrCode, name: c.vnMethod, hint: c.vnHint },
                      { cur: 'USD' as const, icon: CreditCard, name: c.intlMethod, hint: c.intlHint },
                    ]
                  ).map(({ cur, icon: Icon, name, hint }) => {
                    const active = payCurrency === cur;
                    return (
                      <button
                        key={cur}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setPayCurrency(cur)}
                        className={`flex min-h-[3.75rem] items-center gap-3 rounded-xl border-2 p-3.5 text-left transition ${
                          active ? 'border-gold bg-gold/12' : 'border-line bg-surface-raised hover:border-line-strong'
                        }`}
                      >
                        <Icon className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
                        <span>
                          <span className="block text-sm font-semibold text-ink">{name}</span>
                          <span className="block text-xs text-ink-muted">{hint}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {error && (
                <p role="alert" className="rounded-xl border border-seal bg-seal/10 px-4 py-3 text-sm text-ink">
                  {error}
                </p>
              )}
            </div>
          )}

          {/* ---------------- ĐANG TRẢ TIỀN ---------------- */}
          {phase === 'paying' && (
            <div className="space-y-5 pr-0 text-center">
              <h2 className="type-section font-display text-ink">
                {session?.provider === 'lemonsqueezy' ? c.redirecting : c.scan}
              </h2>

              {session?.provider !== 'lemonsqueezy' && (
                <>
                  <p className="text-sm text-ink-muted">{c.scanHint}</p>
                  {vietQr ? (
                    <div className="mx-auto inline-block rounded-2xl bg-white p-3 shadow-xl">
                      <img src={vietQr} alt="VietQR" className="h-64 w-64 sm:h-72 sm:w-72" />
                    </div>
                  ) : (
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-gold" aria-hidden="true" />
                  )}
                  <p className="font-display text-3xl font-bold text-gold">
                    {formatMoney(session?.amountMinor ?? total, 'VND')}
                  </p>
                  {session?.checkoutUrl && (
                    <div>
                      <a
                        href={session.checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-gold w-full sm:w-auto"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        {c.openBank}
                      </a>
                      <p className="mt-2 text-xs text-ink-subtle">{c.openBankHint}</p>
                    </div>
                  )}
                  <div className="flex items-center justify-center gap-2 text-sm text-ink-muted" role="status">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>{c.waiting}</span>
                  </div>
                  <p className="text-xs text-ink-subtle">{c.waitingHint}</p>
                  {error && (
                    <p role="alert" className="rounded-xl border border-line-strong bg-surface-raised px-4 py-3 text-sm text-ink">
                      {error}
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          {/* ---------------- XONG ---------------- */}
          {phase === 'success' && doneGift && (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-gold bg-gold/15 text-gold">
                <Check className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="type-section font-display text-ink">{wasFree ? c.successTitleFree : c.successTitle}</h2>

              {shareQr && (
                <div className="mx-auto inline-block rounded-2xl bg-[#fffbf4] p-3 shadow-xl">
                  <img src={shareQr} alt="QR" className="h-44 w-44" />
                </div>
              )}

              <div className="mx-auto flex max-w-md items-center gap-2 rounded-full border border-line-strong bg-canvas py-1.5 pl-4 pr-1.5 text-sm">
                <span className="min-w-0 flex-1 truncate text-left text-ink">{shareUrl}</span>
                <button type="button" onClick={handleCopy} className="btn-gold !min-h-10 !px-4 !py-2 !text-sm">
                  {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                  {copied ? c.copied : c.copyLink}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {typeof navigator !== 'undefined' && 'share' in navigator && (
                  <button type="button" onClick={handleNativeShare} className="btn-seal">
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    {c.share}
                  </button>
                )}
                {shareQr && (
                  <a href={shareQr} download={`lovegift-qr-${doneGift.slug}.png`} className="btn-quiet">
                    <Download className="h-4 w-4" aria-hidden="true" />
                    {c.downloadQr}
                  </a>
                )}
                <Link to={`/g/${doneGift.slug}`} onClick={onClose} className="btn-quiet">
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  {c.openGift}
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* ---------------- Chân bảng: nút chính luôn nằm trong tầm ngón cái ---------------- */}
        {phase === 'choose' && (
          <div className="border-t border-line bg-surface px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-7">
            <div className="mb-3 flex items-baseline justify-between">
              <span className="text-sm text-ink-muted">{c.total}</span>
              <span className="font-display text-2xl font-bold text-gold">{formatMoney(total, payCurrency)}</span>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handlePay}
              className="btn-seal w-full !min-h-[3.25rem] !text-base disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : null}
              {busy ? c.processing : live ? c.pay(formatMoney(total, payCurrency)) : c.paySandbox}
            </button>
            {!live && <p className="mt-2 text-center text-xs text-ink-subtle">{c.sandboxNote}</p>}
            {onFreeShare && !isExtension && (
              <div className="mt-3 text-center">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleFree}
                  className="min-h-11 px-3 text-sm font-medium text-ink-muted underline underline-offset-4 hover:text-ink"
                >
                  {c.freeShare}
                </button>
                <p className="text-xs text-ink-subtle">{c.freeShareNote}</p>
              </div>
            )}
          </div>
        )}
        {phase === 'paying' && session?.provider !== 'lemonsqueezy' && (
          <div className="border-t border-line px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-7">
            <button type="button" onClick={cancelWaiting} className="btn-quiet w-full">
              {c.back}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
