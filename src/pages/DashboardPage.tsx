import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Crown, ExternalLink, Heart, PlusCircle, Sparkles } from 'lucide-react';
import { BespokeRequestRecord, GiftRecord } from '../types/gift';
import { getDaysRemaining, giftRepository } from '../services/giftRepository';
import { THEMES } from '../themes/themeRegistry';
import { PLANS } from '../config/plans';
import { useI18n } from '../i18n/I18nContext';
import { WebGLBackdrop } from '../engine/WebGLBackdrop';
import { PaymentModal } from '../components/PaymentModal';

export const DashboardPage: React.FC = () => {
  const { locale, t } = useI18n();
  const [gifts, setGifts] = useState<GiftRecord[]>([]);
  const [bespoke, setBespoke] = useState<BespokeRequestRecord[]>([]);
  const [activeCheckoutGift, setActiveCheckoutGift] = useState<{
    gift: GiftRecord;
    isExtension: boolean;
  } | null>(null);

  const loadData = async () => {
    const [g, b] = await Promise.all([
      giftRepository.listGifts(true),
      giftRepository.listBespokeRequests(),
    ]);
    setGifts(g);
    setBespoke(b);
  };

  useEffect(() => {
    void loadData();
  }, []);

  return (
    <div className="relative min-h-[100dvh] pb-24">
      <WebGLBackdrop themeId="love" />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-12 space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl text-foil font-semibold">
              {t('dashboardTitle')}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-stone-300">{t('dashboardSubtitle')}</p>
          </div>
          <Link
            to="/studio"
            className="rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-5 py-2.5 text-xs font-semibold text-stone-950"
          >
            {t('dashboardCreateNew')}
          </Link>
        </div>

        {/* Gifts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {gifts.map((gift) => {
            const theme = THEMES[gift.themeId];
            const plan = PLANS[gift.planTier];
            const daysLeft = getDaysRemaining(gift);
            return (
              <div
                key={gift.id}
                className="glass-luxury flex flex-col justify-between rounded-[24px] p-5 space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-3">
                    <span className="inline-flex items-center gap-1.5 text-amber-200">
                      <span>{theme.emoji}</span>
                      <span>{plan.name[locale]}</span>
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                        gift.isPaid
                          ? 'bg-emerald-400/20 text-emerald-200'
                          : 'bg-amber-400/20 text-amber-200'
                      }`}
                    >
                      {gift.isDemo
                        ? 'Demo'
                        : gift.isPaid
                          ? locale === 'vi'
                            ? 'Đã mở khóa'
                            : 'Published'
                          : locale === 'vi'
                            ? 'Bản nháp'
                            : 'Draft'}
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-semibold text-amber-50">{gift.title}</h3>
                  <p className="text-xs text-stone-400 mt-1">
                    {gift.recipientName} • /g/{gift.slug}
                  </p>

                  <div className="mt-4 flex items-center gap-4 text-xs text-stone-300">
                    {gift.isPaid && (
                      <span className="inline-flex items-center gap-1 text-amber-200/90">
                        <CalendarClock className="h-3.5 w-3.5" />
                        {t('dashboardDaysLeft')}: {daysLeft} {t('dashboardDays')}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-rose-300/90">
                      <Heart className="h-3.5 w-3.5" />
                      {gift.reactions.length}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
                  <Link
                    to={`/g/${gift.slug}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-medium text-amber-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>{locale === 'vi' ? 'Mở quà' : 'Open'}</span>
                  </Link>

                  <Link
                    to={`/contribute/${gift.slug}`}
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 hover:bg-white/15 px-3 py-2 text-xs font-medium text-stone-200"
                    title={locale === 'vi' ? 'Thêm nhánh kỷ niệm mới / Mời bạn bè cùng góp' : 'Grow new memory branch / Invite group'}
                  >
                    <PlusCircle className="h-3.5 w-3.5 text-rose-300" />
                    <span>{locale === 'vi' ? 'Góp nhánh' : 'Add Branch'}</span>
                  </Link>

                  {!gift.isDemo && (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveCheckoutGift({ gift, isExtension: gift.isPaid })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-amber-200/40 bg-amber-200/10 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-200/20 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        {gift.isPaid ? t('dashboardExtend') : t('viewerUnlockNow')}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bespoke Requests Section */}
        {bespoke.length > 0 && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl text-amber-100 flex items-center gap-2">
              <Crown className="h-5 w-5 text-amber-300" />
              <span>{locale === 'vi' ? 'Yêu cầu Thiết kế Riêng (Bespoke)' : 'Bespoke Requests'}</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bespoke.map((req) => (
                <div key={req.id} className="glass-luxury rounded-2xl p-5 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-amber-100 text-sm">{req.customerName}</span>
                    <span className="rounded-full bg-amber-200/20 px-2.5 py-0.5 text-[10px] uppercase text-amber-200">
                      {req.status}
                    </span>
                  </div>
                  <p className="text-stone-300">
                    {THEMES[req.occasion].emoji} {THEMES[req.occasion].name[locale]} • {req.budgetTier} •{' '}
                    {req.targetDate}
                  </p>
                  {req.storyBrief && <p className="text-stone-400 italic">“{req.storyBrief}”</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {activeCheckoutGift && (
        <PaymentModal
          gift={activeCheckoutGift.gift}
          isExtension={activeCheckoutGift.isExtension}
          onClose={() => setActiveCheckoutGift(null)}
          onSuccess={() => void loadData()}
        />
      )}
    </div>
  );
};
