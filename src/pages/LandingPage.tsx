import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check } from 'lucide-react';
import { ThemeId } from '../types/gift';
import { THEME_LIST } from '../themes/themeRegistry';
import { PLANS, SELF_SERVE_PLANS, formatMoney } from '../config/plans';
import { track } from '../lib/analytics';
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
 * Một giá trị cuộn ảo duy nhất, trôi mượt về đích, điều khiển mọi chuyển
 * động của hero. Đây là kiến trúc các trang cuộn-WebGL dùng: thay vì mỗi
 * khối tự nghe sự kiện scroll, tất cả đọc chung một số 0 → 1.
 *
 * Cập nhật bằng CSS variable chứ không qua React state, nên không có lần
 * render lại nào mỗi khung hình.
 */
function useThaw(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      node.style.setProperty('--thaw', '1');
      return;
    }

    let target = 0;
    let current = 0;
    let frame = 0;

    const read = () => {
      // Tan hết sau khi cuộn qua 70% chiều cao màn hình.
      target = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.7)));
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const tick = () => {
      current += (target - current) * 0.12;
      node.style.setProperty('--thaw', current.toFixed(3));
      if (Math.abs(target - current) > 0.001) {
        frame = requestAnimationFrame(tick);
      } else {
        frame = 0;
      }
    };

    read();
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read);
    return () => {
      window.removeEventListener('scroll', read);
      window.removeEventListener('resize', read);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref]);
}

/**
 * Khung điện thoại ở hero. Đây là chỗ duy nhất trên trang được phép "to
 * tiếng": nó cho thấy chính thứ đang bán — một món quà đang niêm phong, chờ
 * được mở. Vẽ xong ngay lập tức bằng gradient, 3D chồng lên sau.
 */
const GiftFrame: React.FC<{
  themeId: ThemeId;
  hint: string;
  onCycle: () => void;
  cycleLabel: string;
}> = ({ themeId, hint, onCycle, cycleLabel }) => {
  const { locale } = useI18n();
  const theme = THEME_LIST.find((item) => item.id === themeId) ?? THEME_LIST[0];
  const richBackdrop = useDeferredRichBackdrop();
  const frameRef = React.useRef<HTMLDivElement>(null);
  useThaw(frameRef);

  return (
    /*
      Trên điện thoại đây KHÔNG còn là khung điện thoại. Vẽ một chiếc điện
      thoại bên trong một chiếc điện thoại là thừa: cả màn hình đã là thiết
      bị rồi. Ở đây nó là một ô tràn chiều ngang, tỉ lệ thấp hơn; chỉ từ
      màn hình lớn mới lấy lại dáng dọc 9:16.

      Và nó chạm được: trên cảm ứng không có hover, nên chạm để đổi dịp.
    */
    <div ref={frameRef} className="relative mx-auto w-full lg:max-w-[19rem]">
      <button
        type="button"
        onClick={onCycle}
        aria-label={cycleLabel}
        className="relative block w-full cursor-pointer overflow-hidden rounded-[1.25rem] border border-line-strong aspect-[4/5] lg:aspect-[9/16] lg:rounded-[2rem]"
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

        {/* Lớp băng: trong dần khi cuộn. Phủ lên nền nhưng dưới chữ. */}
        <div className="frost layer-grain" aria-hidden="true" />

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

          <p
            className="font-script text-[0.9375rem] text-ink-muted transition-opacity duration-300"
            style={{ opacity: 'calc(1 - var(--thaw, 0))' }}
          >
            {hint}
          </p>
        </div>
      </button>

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

  const cycleTheme = () => {
    const index = THEME_LIST.findIndex((item) => item.id === activeTheme);
    setActiveTheme(THEME_LIST[(index + 1) % THEME_LIST.length].id);
  };

  const occasions = showAllOccasions ? THEME_LIST : THEME_LIST.slice(0, 6);

  return (
    /* pb-28 chừa chỗ cho thanh hành động dính đáy trên di động. */
    <div
      className="lacquer pb-28 lg:pb-0"
      onClickCapture={(e) => {
        // Đo mọi lượt bấm vào lối đi tới Studio (hero, thẻ dịp, bảng giá, thanh đáy).
        const link = (e.target as HTMLElement).closest('a[href*="studio"]');
        if (link) track('landing_cta_click', { props: { href: link.getAttribute('href') ?? '' } });
      }}
    >
      <div className="grain layer-grain" aria-hidden="true" />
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

          <GiftFrame
            themeId={activeTheme}
            hint={t('heroFrameHint')}
            onCycle={cycleTheme}
            cycleLabel={t('heroCycleLabel')}
          />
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

          {/*
            Trước đây đây là các hàng ngăn nhau bằng đường kẻ. Trên điện
            thoại kiểu đó không đọc ra là "các lựa chọn": mọi thứ trôi thành
            một dải chữ. Giờ mỗi dịp là một THẺ riêng, có nền và viền, với
            hai nút thật ở đáy.
          */}
          <ul className="mt-10 grid gap-4 sm:grid-cols-2">
            {occasions.map((theme) => (
              <li key={theme.id} className="panel flex flex-col gap-5 p-5">
                <div className="flex items-start gap-4">
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl"
                    style={{
                      background: `${theme.primaryHex}26`,
                      border: `2px solid ${theme.primaryHex}`,
                    }}
                    aria-hidden="true"
                  >
                    {theme.emoji}
                  </span>

                  <div className="min-w-0 flex-1">
                    <h3 className="type-card font-display text-ink">{theme.name[locale]}</h3>
                    <p className="mt-1.5 text-sm text-ink-muted">{theme.subtitle[locale]}</p>
                  </div>
                </div>

                {/* Hai nút chia đôi chiều ngang: cả hai đều đủ to cho ngón
                    cái, và nút chính có nền đặc nên nhìn ra ngay. */}
                <div className="mt-auto grid grid-cols-2 gap-2.5">
                  <Link to={`/g/demo-${theme.id}`} className="btn-gold !px-3 text-sm">
                    {t('showcaseTryDemo')}
                    <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>
                  <Link to={`/studio?theme=${theme.id}`} className="btn-quiet !px-3 text-sm">
                    {t('showcaseCreateWithTheme')}
                  </Link>
                </div>
              </li>
            ))}
          </ul>

          {!showAllOccasions && THEME_LIST.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllOccasions(true)}
              className="btn-quiet mt-6 w-full cursor-pointer sm:w-auto"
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
                    className={`mt-8 w-full ${featured ? 'btn-seal justify-center' : 'btn-quiet'}`}
                  >
                    {t('pricingStartFree')}
                  </Link>
                </div>
              );
            })}
          </div>

          <p className="measure mt-6 text-sm text-ink-muted">
            {locale === 'vi'
              ? `Chưa muốn trả? Mọi món quà đều xem trọn vẹn miễn phí, và có thể gửi thử ${PLANS.free_draft.durationDays} ngày (tối đa 5 ảnh, 1 video).`
              : `Not ready to pay? Every gift previews in full for free, and can be shared for ${PLANS.free_draft.durationDays} days (up to 5 photos, 1 video).`}
          </p>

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

      {/*
        Thanh hành động dính đáy, chỉ trên di động. Nút chính phải nằm trong
        tầm ngón cái; ở hero nó trôi mất ngay sau màn hình đầu tiên.
      */}
      <div className="layer-chrome fixed inset-x-0 bottom-0 border-t border-line bg-canvas px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <Link
          to={`/studio?theme=${activeTheme}`}
          className="btn-seal w-full justify-center"
        >
          {t('heroCtaPrimary')}
        </Link>
      </div>
    </div>
  );
};
