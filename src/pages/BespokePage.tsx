import React, { useState } from 'react';
import { Check, Crown, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ThemeId } from '../types/gift';
import { THEME_LIST } from '../themes/themeRegistry';
import { useI18n } from '../i18n/I18nContext';
import { giftRepository } from '../services/giftRepository';
import { WebGLBackdrop } from '../engine/WebGLBackdrop';

export const BespokePage: React.FC = () => {
  const { locale, currency, t } = useI18n();
  const [customerName, setCustomerName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [occasion, setOccasion] = useState<ThemeId>('love');
  const [targetDate, setTargetDate] = useState('');
  const [budgetTier, setBudgetTier] = useState(
    currency === 'VND' ? '999.000đ (Cinema + NFC)' : '$99 (Cinema + Keepsake)'
  );
  const [storyBrief, setStoryBrief] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const budgets =
    currency === 'VND'
      ? [
          '499.000đ (Concierge 24h)',
          '999.000đ (Cinema + Thiệp/NFC)',
          '1.990.000đ+ (Thiệp cưới 3D / Độc bản)',
        ]
      : ['$49 (Concierge 24h)', '$99 (Cinema + Custom 3D)', '$199+ (3D Wedding / Full Bespoke)'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !contactInfo.trim()) return;
    await giftRepository.createBespokeRequest({
      locale,
      customerName: customerName.trim(),
      contactInfo: contactInfo.trim(),
      occasion,
      targetDate: targetDate || 'Flexible',
      budgetTier,
      currency,
      storyBrief: storyBrief.trim(),
    });
    setSubmitted(true);
  };

  return (
    <div className="relative min-h-[100dvh] pb-24">
      <WebGLBackdrop themeId={occasion} />

      <div className="mx-auto max-w-3xl px-4 sm:px-6 pt-12">
        <div className="text-center mb-10">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-amber-200/30 bg-amber-200/10 px-4 py-1 text-xs uppercase tracking-widest text-amber-200">
            <Crown className="h-3.5 w-3.5" />
            <span>Bespoke 1-on-1 Concierge</span>
          </span>
          <h1 className="font-display text-4xl sm:text-5xl text-foil font-semibold">
            {t('bespokeTitle')}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-stone-300 leading-relaxed">
            {t('bespokeSubtitle')}
          </p>
        </div>

        <div className="glass-luxury rounded-[28px] p-6 sm:p-10">
          {submitted ? (
            <div className="py-8 text-center space-y-5">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                <Check className="h-7 w-7" />
              </div>
              <p className="text-base text-emerald-100">{t('bespokeSuccess')}</p>
              <Link
                to="/dashboard"
                className="inline-flex rounded-full bg-amber-200 px-6 py-2.5 text-xs font-semibold text-stone-950"
              >
                {t('navDashboard')}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-stone-300 mb-1.5">
                    {locale === 'vi' ? 'Tên của bạn *' : 'Your Name *'}
                  </label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-3 text-sm text-stone-100 outline-none focus:border-amber-300"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-300 mb-1.5">
                    {locale === 'vi' ? 'Zalo / SĐT / Email liên hệ *' : 'Email / WhatsApp / Phone *'}
                  </label>
                  <input
                    required
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-3 text-sm text-stone-100 outline-none focus:border-amber-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-stone-300 mb-1.5">
                    {locale === 'vi' ? 'Dịp tặng' : 'Occasion'}
                  </label>
                  <select
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value as ThemeId)}
                    className="w-full rounded-xl border border-white/15 bg-stone-900 px-3 py-3 text-sm text-stone-100 outline-none"
                  >
                    {THEME_LIST.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.emoji} {item.name[locale]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-stone-300 mb-1.5">
                    {locale === 'vi' ? 'Ngày dự kiến tặng' : 'Target Gift Date'}
                  </label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-3 text-sm text-stone-100 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-300 mb-1.5">
                    {locale === 'vi' ? 'Gói ngân sách' : 'Budget Tier'}
                  </label>
                  <select
                    value={budgetTier}
                    onChange={(e) => setBudgetTier(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-stone-900 px-3 py-3 text-sm text-stone-100 outline-none"
                  >
                    {budgets.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-stone-300 mb-1.5">
                  {locale === 'vi'
                    ? 'Kể sơ qua câu chuyện hoặc ý tưởng đặc biệt bạn mong muốn'
                    : 'Tell us about your story, mood, or special requests'}
                </label>
                <textarea
                  rows={4}
                  value={storyBrief}
                  onChange={(e) => setStoryBrief(e.target.value)}
                  className="w-full rounded-2xl border border-white/15 bg-black/35 p-4 text-sm text-stone-100 outline-none focus:border-amber-300"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 py-3.5 text-sm font-semibold text-stone-950 hover:brightness-105 transition cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>{t('bespokeSubmit')}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
