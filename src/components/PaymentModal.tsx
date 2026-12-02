import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, CreditCard, Download, ExternalLink, QrCode, Sparkles, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AddonId, Currency, GiftRecord, PlanTierId } from '../types/gift';
import { ADDONS, PLANS, SELF_SERVE_PLANS, calculateCheckoutTotal, formatMoney } from '../config/plans';
import { useI18n } from '../i18n/I18nContext';
import { giftRepository } from '../services/giftRepository';
import { buildShareUrl } from '../lib/publicUrl';

interface PaymentModalProps {
  gift: GiftRecord;
  isExtension?: boolean;
  onClose: () => void;
  onSuccess: (updatedGift: GiftRecord) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  gift,
  isExtension = false,
  onClose,
  onSuccess,
}) => {
  const { locale, currency: globalCurrency, t } = useI18n();
  const [selectedPlan, setSelectedPlan] = useState<PlanTierId>(
    isExtension ? (gift.planTier === 'free_draft' ? 'memory_1y' : gift.planTier) : 'memory_1y'
  );
  const [selectedAddons, setSelectedAddons] = useState<AddonId[]>(gift.addons);
  const [customSlug, setCustomSlug] = useState(gift.slug);
  const [payCurrency, setPayCurrency] = useState<Currency>(globalCurrency);
  const [processing, setProcessing] = useState(false);
  const [completedGift, setCompletedGift] = useState<GiftRecord | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const plan = PLANS[selectedPlan];
  const total = calculateCheckoutTotal(selectedPlan, selectedAddons, payCurrency, isExtension);
  const hasVanity =
    selectedAddons.includes('vanity_url') || plan.includesAddons.includes('vanity_url');

  const toggleAddon = (id: AddonId) => {
    if (plan.includesAddons.includes(id)) return;
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  useEffect(() => {
    if (!completedGift) return;
    const shareUrl = buildShareUrl(`/g/${completedGift.slug}`);
    QRCode.toDataURL(shareUrl, {
      width: 320,
      margin: 2,
      color: { dark: '#1a0f16', light: '#fff9f0' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [completedGift]);

  const handleConfirmPayment = async () => {
    setProcessing(true);
    try {
      const { gift: updated } = await giftRepository.unlockOrExtendGift({
        giftId: gift.id,
        planTier: selectedPlan,
        addons: selectedAddons,
        currency: payCurrency,
        provider: payCurrency === 'VND' ? 'payos' : 'lemonsqueezy',
        customSlug: hasVanity ? customSlug : undefined,
        isExtension,
      });
      setCompletedGift(updated);
      onSuccess(updated);
    } finally {
      setProcessing(false);
    }
  };

  const shareUrl = completedGift ? buildShareUrl(`/g/${completedGift.slug}`) : '';

  const handleCopy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="layer-modal fixed inset-0 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md overflow-y-auto">
      <div className="glass-luxury relative my-8 w-full max-w-2xl rounded-[28px] p-6 sm:p-8 text-stone-100">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 rounded-full bg-white/10 p-2 text-stone-300 hover:bg-white/20 cursor-pointer"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        {!completedGift ? (
          <div className="space-y-6">
            <div>
              <span className="text-xs uppercase tracking-[0.2em] text-amber-200/80">
                LOVE GIFT CHECKOUT • SANDBOX
              </span>
              <h2 className="font-display text-3xl text-foil mt-1">
                {isExtension ? t('paymentExtendTitle') : t('paymentTitle')}
              </h2>
            </div>

            {/* 1. Plan selector */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-300 mb-3">
                {t('paymentSelectPlan')}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {SELF_SERVE_PLANS.map((p) => {
                  const active = selectedPlan === p.id;
                  const price = isExtension
                    ? payCurrency === 'VND'
                      ? p.renewPriceVnd
                      : p.renewPriceUsd
                    : payCurrency === 'VND'
                      ? p.priceVnd
                      : p.priceUsd;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPlan(p.id)}
                      className={`relative rounded-2xl p-4 text-left transition cursor-pointer ${
                        active
                          ? 'border-2 border-amber-300 bg-amber-200/12'
                          : 'border border-white/15 bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      {p.badge && (
                        <span className="mb-2 inline-block rounded-full bg-rose-400/20 px-2 py-0.5 text-[10px] font-semibold text-rose-200">
                          {p.badge[locale]}
                        </span>
                      )}
                      <div className="font-display text-lg font-semibold text-amber-50">
                        {p.name[locale]}
                      </div>
                      <div className="text-xs text-stone-400 mb-2">{p.durationLabel[locale]}</div>
                      <div className="text-base font-bold text-amber-200">
                        {formatMoney(price, payCurrency)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Order Bump Add-ons */}
            {!isExtension && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-300 mb-3">
                  {t('paymentAddons')}
                </p>
                <div className="space-y-2.5">
                  {ADDONS.map((addon) => {
                    const included = plan.includesAddons.includes(addon.id);
                    const checked = included || selectedAddons.includes(addon.id);
                    return (
                      <label
                        key={addon.id}
                        className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 transition cursor-pointer ${
                          checked
                            ? 'border-amber-300/50 bg-amber-200/10'
                            : 'border-white/10 bg-white/5 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={included}
                            onChange={() => toggleAddon(addon.id)}
                            className="mt-1 accent-amber-300"
                          />
                          <div>
                            <div className="text-sm font-medium text-stone-100">
                              {addon.name[locale]}
                            </div>
                            <div className="text-xs text-stone-400">{addon.description[locale]}</div>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-amber-200">
                          {included
                            ? locale === 'vi'
                              ? 'Đã gồm'
                              : 'Included'
                            : `+${formatMoney(
                                payCurrency === 'VND' ? addon.priceVnd : addon.priceUsd,
                                payCurrency
                              )}`}
                        </span>
                      </label>
                    );
                  })}
                </div>

                {hasVanity && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200/25 bg-black/35 px-3.5 py-2.5 text-xs">
                    <span className="text-stone-400">{window.location.origin}/g/</span>
                    <input
                      value={customSlug}
                      onChange={(e) => setCustomSlug(e.target.value)}
                      className="flex-1 bg-transparent text-amber-100 outline-none"
                      placeholder="minh-va-lan"
                    />
                  </div>
                )}
              </div>
            )}

            {/* 3. Payment Method (VN VietQR vs Global Card) */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-300 mb-3">
                {t('paymentMethod')}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPayCurrency('VND')}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition cursor-pointer ${
                    payCurrency === 'VND'
                      ? 'border-amber-300 bg-amber-200/12'
                      : 'border-white/15 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <QrCode className="h-5 w-5 text-amber-200 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold">{t('paymentMethodVn')}</div>
                    <div className="text-[11px] text-stone-400">PayOS / SePay Auto-Webhook</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPayCurrency('USD')}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition cursor-pointer ${
                    payCurrency === 'USD'
                      ? 'border-amber-300 bg-amber-200/12'
                      : 'border-white/15 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <CreditCard className="h-5 w-5 text-amber-200 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold">{t('paymentMethodGlobal')}</div>
                    <div className="text-[11px] text-stone-400">LemonSqueezy / Stripe Global</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Summary & Action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/10 pt-5">
              <div>
                <div className="text-xs text-stone-400">{t('paymentTotal')}</div>
                <div className="font-display text-3xl font-bold text-amber-200">
                  {formatMoney(total, payCurrency)}
                </div>
              </div>

              <button
                type="button"
                disabled={processing}
                onClick={handleConfirmPayment}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-6 py-3.5 text-sm font-semibold text-stone-950 shadow-lg hover:brightness-105 transition cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                <span>{t('paymentConfirmSandbox')}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center space-y-5 py-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-300">
              <Check className="h-7 w-7" />
            </div>
            <h2 className="font-display text-3xl text-foil">{t('paymentSuccessTitle')}</h2>

            {qrDataUrl && (
              <div className="mx-auto inline-block rounded-2xl bg-[#fff9f0] p-4 shadow-xl">
                <img src={qrDataUrl} alt="Gift QR Code" className="h-44 w-44" />
              </div>
            )}

            <div className="mx-auto flex max-w-md items-center gap-2 rounded-full border border-white/15 bg-black/40 px-4 py-2 text-xs">
              <span className="truncate text-amber-100 flex-1 text-left">{shareUrl}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-medium hover:bg-white/25 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'OK' : t('paymentCopyLink')}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {qrDataUrl && (
                <a
                  href={qrDataUrl}
                  download={`lovegift-qr-${completedGift.slug}.png`}
                  className="inline-flex items-center gap-2 rounded-full border border-amber-200/35 bg-white/5 px-5 py-2.5 text-xs font-medium text-amber-100 hover:bg-white/10"
                >
                  <Download className="h-4 w-4" />
                  <span>{t('paymentDownloadQr')}</span>
                </a>
              )}
              <Link
                to={`/g/${completedGift.slug}`}
                onClick={onClose}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-6 py-2.5 text-xs font-semibold text-stone-950"
              >
                <ExternalLink className="h-4 w-4" />
                <span>{t('paymentOpenGift')}</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
