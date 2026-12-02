import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check } from 'lucide-react';
import { ThemeId } from '../types/gift';
import { THEME_LIST } from '../themes/themeRegistry';
import { PLANS, SELF_SERVE_PLANS, formatMoney } from '../config/plans';
import { useI18n } from '../i18n/I18nContext';

/**
 * Nền WebGL chỉ được nạp SAU khung hình đầu tiên, và chỉ trên máy đủ khoẻ.
 * Trước đây three.js nằm trong bundle chính của trang chủ — trang mà phần
 * lớn khách mở lần đầu bằng 3G trong trình duyệt của Zalo.
 */
const WebGLBackdrop = lazy(() =>
  import('../engine/WebGLBackdrop').then((m) => ({ default: m.WebGLBackdrop }))
);

function useDeferredRichBackdrop(): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
      deviceMemory?: number;
    };

    // matchMedia có thể không tồn tại (jsdom, webview cũ) nên phải phòng.
    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saveData = nav.connection?.saveData === true;
    const slowLink = /(^|-)2g$/.test(nav.connection?.effectiveType ?? '');
    const weakDevice = (nav.hardwareConcurrency ?? 8) <= 4;

    if (reducedMotion || saveData || slowLink || weakDevice) return;

    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(() => setReady(true), { timeout: 2500 })
      : window.setTimeout(() => setReady(true), 1200);

    return () => {
      if (window.cancelIdleCallback && typeof idle === 'number') window.cancelIdleCallback(idle);
      else window.clearTimeout(idle as number);
    };
  }, []);

  return ready;
}

/**
 * Khung điện thoại ở hero. Đây là chỗ duy nhất trên trang được phép "to
 * tiếng": nó cho thấy chính thứ đang bán — một món quà đang niêm phong, chờ
 * được mở. Vẽ xong ngay lập tức bằng gradient, 3D chồng lên sau.
 */
const GiftFrame: React.FC<{ themeId: ThemeId; hint: string }> = ({ themeId, hint }) => {
  const { locale } = useI18n();
  const theme = THEME_LIST.find((item) => item.id === themeId) ?? THEME_LIST[0];
  const richBackdrop = useDeferredRichBackdrop();

  return (
    <div className="relative mx-auto w-full max-w-[19rem]">
      <div
        className="relative overflow-hidden rounded-[2rem] border border-line-strong"
        style={{ aspectRatio: '9 / 16' }}
      >
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(120% 70% at 50% 18%, ${theme.primaryHex}2e 0%, transparent 62%),
                         radial-gradient(90% 60% at 80% 96%, ${theme.accentHex}26 0%, transparent 58%),
                         linear-gradient(176deg, #1b1510 0%, #120d09 100%)`,
          }}
        />

        {richBackdrop && (
          <Suspense fallback={null}>
            {/* WebGLBackdrop tự render `fixed inset-0`, tức là phủ cả màn
                hình. Ở đây nó phải nằm gọn trong khung điện thoại, trên lớp
                gradient và dưới nội dung, nên ép lại thành absolute và trả
                z-index về thứ tự DOM. */}
            <div className="absolute inset-0 overflow-hidden opacity-70 [&>*]:!absolute [&>*]:!inset-0 [&>*]:!z-auto">
              <WebGLBackdrop themeId={theme.id} />
            </div>
          </Suspense>
        )}

        <div className="relative flex h-full flex-col items-center justify-center gap-5 px-7 text-center">
          <div
            className="animate-seal-press flex h-20 w-20 items-center justify-center rounded-full bg-seal"
            style={{
              boxShadow:
                'inset 0 0 0 1px color-mix(in oklab, var(--lg-gold) 60%, transparent), 0 10px 26px rgba(0,0,0,.4)',
            }}
          >
            <span className="font-display text-2xl text-seal-ink">LG</span>
          </div>

          <p className="font-script text-[0.9375rem] text-ink-muted">{hint}</p>
        </div>
      </div>

      {/* Nhãn dịp — gắn vào khung, không phải một thẻ rời. */}
      <div className="panel absolute -bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 px-3.5 py-2">
        <span
          className="h-2 w-2 rounded-full"
          style={{ background: theme.primaryHex }}
          aria-hidden="true"
        />
        <span className="text-xs text-ink-muted">{theme.musicName[locale]}</span>
      </div>
    </div>
  );
};

export const LandingPage: React.FC = () => {
  const { locale, currency, t } = useI18n();
  const [activeTheme, setActiveTheme] = useState<ThemeId>('love');
  const [showAllOccasions, setShowAllOccasions] = useState(false);

  const occasions = showAllOccasions ? THEME_LIST : THEME_LIST.slice(0, 6);

  return (
    <div className="lacquer">
      {/* ================= HERO ================= */}
      <section className="mx-auto max-w-6xl px-4 pt-14 pb-20 sm:px-6 sm:pt-20 sm:pb-28">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
          <div className="animate-rise">
            <h1 className="type-hero font-display text-ink">
              {t('heroTitle1')}
              <br />
              <em className="text-gilt italic">{t('heroTitle2')}</em>
            </h1>

            <p className="measure mt-7 text-base text-ink-muted">{t('heroSubtitle')}</p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link to={`/studio?theme=${activeTheme}`} className="btn-seal">
                {t('heroCtaPrimary')}
              </Link>
              <Link to={`/g/demo-${activeTheme}`} className="btn-quiet">
                {t('heroCtaSecondary')}
              </Link>
            </div>

            <p className="mt-5 text-sm text-ink-subtle">{t('heroNote')}</p>
          </div>

          <GiftFrame themeId={activeTheme} hint={t('heroFrameHint')} />
        </div>
      </section>

      {/* ================= DỊP ================= */}
      {/*
        Trước đây là lưới 10 thẻ kính mờ giống hệt nhau. Đây là một danh
        sách, nên nó được trình bày như danh sách: hàng, có đường kẻ mảnh.
      */}
      <section id="showcase" className="border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-18 sm:px-6 sm:py-24">
          <h2 className="type-section font-display text-ink">{t('showcaseTitle')}</h2>
          <p className="measure mt-4 text-base text-ink-muted">{t('showcaseSubtitle')}</p>

          <ul className="mt-12 border-t border-line">
            {occasions.map((theme) => (
              <li key={theme.id} className="border-b border-line">
                <div
                  onMouseEnter={() => setActiveTheme(theme.id)}
                  className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:gap-8"
                >
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg"
                    style={{
                      background: `${theme.primaryHex}1f`,
                      border: `1px solid ${theme.primaryHex}4d`,
                    }}
                    aria-hidden="true"
                  >
                    {theme.emoji}
                  </span>

                  <div className="min-w-0 flex-1">
                    <h3 className="type-card font-display text-ink">{theme.name[locale]}</h3>
                    <p className="mt-1.5 text-sm text-ink-muted">{theme.subtitle[locale]}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-5">
                    <Link
                      to={`/g/demo-${theme.id}`}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-gold hover:text-ink"
                    >
                      {t('showcaseTryDemo')}
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <Link
                      to={`/studio?theme=${theme.id}`}
                      className="text-sm text-ink-muted hover:text-ink"
                    >
                      {t('showcaseCreateWithTheme')}
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {!showAllOccasions && THEME_LIST.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllOccasions(true)}
              className="mt-8 text-sm font-medium text-gold hover:text-ink cursor-pointer"
            >
              {t('showcaseSeeAll')} ({THEME_LIST.length})
            </button>
          )}
        </div>
      </section>

      {/* ================= BA BƯỚC ================= */}
      {/* Nội dung này thực sự là một trình tự, nên đánh số là đúng chỗ. */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-18 sm:px-6 sm:py-24">
          <h2 className="type-section font-display text-ink">{t('howTitle')}</h2>

          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {[
              { title: t('howStep1Title'), desc: t('howStep1Desc') },
              { title: t('howStep2Title'), desc: t('howStep2Desc') },
              { title: t('howStep3Title'), desc: t('howStep3Desc') },
            ].map((step, index) => (
              <li key={step.title} className="border-t border-line-strong pt-5">
                <span className="font-display text-sm text-gold">{index + 1}</span>
                <h3 className="type-card mt-2 font-display text-ink">{step.title}</h3>
                <p className="mt-2.5 text-sm text-ink-muted">{step.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ================= GIÁ ================= */}
      <section id="pricing" className="border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-18 sm:px-6 sm:py-24">
          <h2 className="type-section font-display text-ink">{t('pricingTitle')}</h2>
          <p className="measure mt-4 text-base text-ink-muted">{t('pricingSubtitle')}</p>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {SELF_SERVE_PLANS.map((plan) => {
              const price = currency === 'VND' ? plan.priceVnd : plan.priceUsd;
              const featured = plan.recommended === true;

              return (
                <div
                  key={plan.id}
                  className={`${featured ? 'panel-raised gilt-edge' : 'panel'} flex flex-col p-7`}
                >
                  <h3 className="type-card font-display text-ink">{plan.name[locale]}</h3>
                  <p className="mt-1 text-sm text-ink-subtle">{plan.tagline[locale]}</p>

                  <p className="mt-6 flex items-baseline gap-2">
                    <span className="font-display text-3xl text-ink">
                      {formatMoney(price, currency)}
                    </span>
                    <span className="text-sm text-ink-subtle">
                      / {plan.durationLabel[locale]}
                    </span>
                  </p>

                  <ul className="mt-7 flex-1 space-y-3">
                    {plan.features[locale].map((feature) => (
                      <li key={feature} className="flex gap-2.5 text-sm text-ink-muted">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    to="/studio"
                    className={`mt-8 justify-center ${featured ? 'btn-seal' : 'btn-quiet'}`}
                  >
                    {t('pricingStartFree')}
                  </Link>
                </div>
              );
            })}
          </div>

          {/* Bespoke không phải một bậc giá ngang hàng, nên không trình bày
              như cột thứ tư. */}
          <div className="panel mt-6 flex flex-col gap-5 p-7 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="type-card font-display text-ink">{t('pricingBespokeTitle')}</h3>
              <p className="measure mt-1.5 text-sm text-ink-muted">{t('pricingBespokeBody')}</p>
            </div>
            <Link to="/bespoke" className="btn-quiet shrink-0">
              {t('pricingBespokeCta')}
              <span className="text-ink-subtle">
                {formatMoney(
                  currency === 'VND' ? PLANS.bespoke.priceVnd : PLANS.bespoke.priceUsd,
                  currency
                )}
                +
              </span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
