import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Globe, Moon, Sparkles, Sun } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAppearance } from '../context/AppearanceContext';

export const Navbar: React.FC = () => {
  const { locale, currency, setLocale, setCurrency, t } = useI18n();
  const { mode, toggleMode } = useAppearance();
  const location = useLocation();
  const isLight = mode === 'light';

  const navLinks = [
    { to: '/studio', label: t('navStudio') },
    { to: '/bespoke', label: t('navBespoke') },
    { to: '/partner', label: locale === 'vi' ? 'Đối tác B2B' : 'Partners' },
    { to: '/dashboard', label: t('navDashboard') },
  ];

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-xl transition-colors duration-300 ${
        isLight
          ? 'border-rose-200/70 bg-[#fff5f8]/82'
          : 'border-white/10 bg-[#09080d]/75'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-rose-400/30 to-amber-300/30 border border-amber-200/30 text-amber-200 group-hover:scale-105 transition">
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="leading-tight">
            <span className="font-display text-xl font-semibold tracking-wide text-foil block">
              Love Gift
            </span>
            <span className="hidden sm:block text-[10px] uppercase tracking-[0.2em] text-stone-400">
              {t('brandTagline')}
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map((item) => {
            const active = location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`text-sm transition ${
                  active ? 'text-amber-200 font-medium' : 'text-stone-300 hover:text-amber-100'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {/* Appearance switcher: Blush Rose Light <-> Noir Dark */}
          <button
            type="button"
            onClick={toggleMode}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              isLight
                ? 'border-rose-300/70 bg-rose-100/80 text-rose-800 hover:bg-rose-200/70'
                : 'border-white/15 bg-white/5 text-amber-100 hover:bg-white/10'
            }`}
            title={isLight ? 'Switch to Dark Mode' : 'Switch to Blush Pink Light Mode'}
          >
            {isLight ? <Sun className="h-3.5 w-3.5 text-rose-600" /> : <Moon className="h-3.5 w-3.5 text-amber-200" />}
            <span className="hidden sm:inline">
              {isLight
                ? locale === 'vi'
                  ? 'Hồng sáng'
                  : 'Blush'
                : locale === 'vi'
                  ? 'Tối sang'
                  : 'Noir'}
            </span>
          </button>

          {/* Language switcher */}
          <div className="flex items-center rounded-full border border-white/15 bg-white/5 p-0.5 text-xs">
            <Globe className="ml-2 mr-1 h-3.5 w-3.5 text-amber-200/80" />
            <button
              type="button"
              onClick={() => setLocale('vi')}
              className={`rounded-full px-2.5 py-1 transition cursor-pointer ${
                locale === 'vi' ? 'bg-amber-200 text-stone-950 font-semibold' : 'text-stone-300'
              }`}
            >
              VI
            </button>
            <button
              type="button"
              onClick={() => setLocale('en')}
              className={`rounded-full px-2.5 py-1 transition cursor-pointer ${
                locale === 'en' ? 'bg-amber-200 text-stone-950 font-semibold' : 'text-stone-300'
              }`}
            >
              EN
            </button>
          </div>

          {/* Currency switcher */}
          <button
            type="button"
            onClick={() => setCurrency(currency === 'VND' ? 'USD' : 'VND')}
            className="hidden sm:inline-flex rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-white/10 transition cursor-pointer"
            title="Switch currency"
          >
            {currency}
          </button>

          <Link
            to="/studio"
            className="rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-4 py-1.5 text-xs font-semibold text-stone-950 hover:brightness-105 transition"
          >
            {t('navStudio')}
          </Link>
        </div>
      </div>
    </header>
  );
};
