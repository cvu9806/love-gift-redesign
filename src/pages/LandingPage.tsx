import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Crown, Play, ShieldCheck, Sparkles, Wand2 } from 'lucide-react';
import { ThemeId } from '../types/gift';
import { THEME_LIST } from '../themes/themeRegistry';
import { PLANS, SELF_SERVE_PLANS, formatMoney } from '../config/plans';
import { useI18n } from '../i18n/I18nContext';
import { WebGLBackdrop } from '../engine/WebGLBackdrop';

export const LandingPage: React.FC = () => {
  const { locale, currency, t } = useI18n();
  const [heroTheme, setHeroTheme] = useState<ThemeId>('love');

  return (
    <div className="relative min-h-screen">
      <WebGLBackdrop themeId={heroTheme} />

      {/* Sandbox notice strip */}
      <div className="border-b border-amber-200/15 bg-amber-200/8 px-4 py-2 text-center text-[11px] text-amber-100/85">
        {t('sandboxNotice')}
      </div>

      {/* HERO SECTION */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-16 pb-20 sm:pt-24 sm:pb-28 text-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-amber-200/25 bg-amber-200/10 px-4 py-1.5 text-[11px] font-medium tracking-[0.2em] text-amber-200"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{t('heroEyebrow')}</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.8 }}
          className="font-display text-4xl sm:text-6xl lg:text-7xl font-semibold leading-[1.08] tracking-tight max-w-4xl mx-auto"
        >
          <span className="text-stone-100 block">{t('heroTitle1')}</span>
          <span className="text-foil block mt-1">{t('heroTitle2')}</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.8 }}
          className="mt-6 max-w-2xl mx-auto text-sm sm:text-base text-stone-300 leading-relaxed"
        >
          {t('heroSubtitle')}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.8 }}
          className="mt-9 flex flex-wrap items-center justify-center gap-4"
        >
          <Link
            to={`/studio?theme=${heroTheme}`}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-200 via-rose-200 to-amber-200 px-7 py-3.5 text-sm font-semibold text-stone-950 shadow-[0_0_40px_rgba(246,211,160,0.35)] hover:scale-[1.02] transition"
          >
            <Wand2 className="h-4 w-4" />
            <span>{t('heroCtaPrimary')}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          <a
            href="#showcase"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-medium text-amber-50 hover:bg-white/10 transition"
          >
            <Play className="h-4 w-4 text-amber-200" />
            <span>{t('heroCtaSecondary')}</span>
          </a>
        </motion.div>

        {/* Live 3D Backdrop Switcher Pills */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
          {THEME_LIST.map((theme) => (
            <button
              key={theme.id}
              type="button"
              onClick={() => setHeroTheme(theme.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs transition cursor-pointer ${
                heroTheme === theme.id
                  ? 'border border-amber-300/70 bg-amber-200/20 text-amber-100'
                  : 'border border-white/10 bg-white/5 text-stone-300 hover:bg-white/10'
              }`}
            >
              {theme.emoji} {theme.name[locale]}
            </button>
          ))}
        </div>

        {/* Trust bullets */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs text-stone-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-300/80" /> {t('heroTrust1')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-300/80" /> {t('heroTrust2')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-300/80" /> {t('heroTrust3')}
          </span>
        </div>
      </section>

      {/* 5 THEMES SHOWCASE */}
      <section id="showcase" className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
        <div className="text-center mb-12">
          <h2 className="font-display text-3xl sm:text-5xl text-foil font-semibold">
            {t('showcaseTitle')}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-stone-300 max-w-2xl mx-auto">
            {t('showcaseSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {THEME_LIST.map((theme) => (
            <div
              key={theme.id}
              onMouseEnter={() => setHeroTheme(theme.id)}
              className="glass-luxury group flex flex-col justify-between rounded-[26px] p-6 transition hover:-translate-y-1 hover:border-amber-200/35"
            >
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-2xl text-2xl"
                    style={{
                      background: `radial-gradient(circle, ${theme.primaryHex}33, transparent 80%)`,
                      border: `1px solid ${theme.primaryHex}55`,
                    }}
                  >
                    {theme.emoji}
                  </span>
                  <span className="text-[11px] uppercase tracking-widest text-stone-400">
                    WebGL 3D
                  </span>
                </div>
                <h3 className="font-display text-2xl font-semibold text-amber-50">
                  {theme.name[locale]}
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-stone-300 leading-relaxed">
                  {theme.subtitle[locale]}
                </p>
              </div>

              <div className="mt-6 flex items-center gap-2.5 pt-4 border-t border-white/10">
                <Link
                  to={`/g/demo-${theme.id}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-semibold text-amber-100 transition"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>{t('showcaseTryDemo')}</span>
                </Link>
                <Link
                  to={`/studio?theme=${theme.id}`}
                  className="inline-flex items-center justify-center rounded-full border border-amber-200/35 px-4 py-2 text-xs font-medium text-amber-200 hover:bg-amber-200/15 transition"
                >
                  {t('showcaseCreateWithTheme')}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
        <h2 className="font-display text-3xl sm:text-4xl text-center text-amber-50 font-semibold mb-10">
          {t('howTitle')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { title: t('howStep1Title'), desc: t('howStep1Desc') },
            { title: t('howStep2Title'), desc: t('howStep2Desc') },
            { title: t('howStep3Title'), desc: t('howStep3Desc') },
          ].map((step, i) => (
            <div key={i} className="glass-luxury rounded-[24px] p-6">
              <div className="mb-3 font-display text-2xl text-amber-200">{step.title}</div>
              <p className="text-sm text-stone-300 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PRICING SECTION */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 sm:px-6 py-16 pb-24">
        <div className="text-center mb-12">
          <h2 className="font-display text-3xl sm:text-5xl text-foil font-semibold">
            {t('pricingTitle')}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-stone-300 max-w-2xl mx-auto">
            {t('pricingSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[...SELF_SERVE_PLANS, PLANS.bespoke].map((plan) => {
            const price = currency === 'VND' ? plan.priceVnd : plan.priceUsd;
            const isBespoke = plan.id === 'bespoke';
            return (
              <div
                key={plan.id}
                className={`glass-luxury relative flex flex-col justify-between rounded-[26px] p-6 ${
                  plan.recommended ? 'border-2 border-amber-300/70 shadow-[0_0_50px_rgba(246,211,160,0.18)]' : ''
                }`}
              >
                <div>
                  {plan.badge && (
                    <span className="mb-3 inline-flex items-center gap-1 rounded-full bg-amber-200/20 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-200">
                      {isBespoke && <Crown className="h-3 w-3" />}
                      {plan.badge[locale]}
                    </span>
                  )}
                  <h3 className="font-display text-2xl font-semibold text-amber-50">
                    {plan.name[locale]}
                  </h3>
                  <p className="mt-1 text-xs text-stone-400">{plan.tagline[locale]}</p>

                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="font-display text-4xl font-bold text-foil">
                      {isBespoke ? (locale === 'vi' ? 'Từ ' : 'From ') : ''}
                      {formatMoney(price, currency)}
                    </span>
                    <span className="text-xs text-stone-400">/ {plan.durationLabel[locale]}</span>
                  </div>

                  <ul className="mt-6 space-y-2.5 text-xs text-stone-200">
                    {plan.features[locale].map((f, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={isBespoke ? '/bespoke' : '/studio'}
                  className={`mt-7 inline-flex items-center justify-center rounded-full px-5 py-3 text-xs font-semibold transition ${
                    plan.recommended
                      ? 'bg-gradient-to-r from-amber-200 to-rose-200 text-stone-950 hover:brightness-105'
                      : 'border border-white/20 bg-white/8 text-amber-50 hover:bg-white/15'
                  }`}
                >
                  {isBespoke ? t('pricingBespokeCta') : t('pricingStartFree')}
                </Link>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
