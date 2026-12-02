import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAppearance } from '../context/AppearanceContext';

/**
 * Dấu niêm phong — thay cho icon ✨ trước đây.
 * Là một hình duy nhất, nhận ra được ở 32px, và nhắc lại hành động cốt lõi
 * của sản phẩm: mở một thứ đang được niêm.
 */
const SealMark: React.FC = () => (
  <span
    aria-hidden="true"
    className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-seal"
    style={{ boxShadow: 'inset 0 0 0 1px color-mix(in oklab, var(--lg-gold) 55%, transparent)' }}
  >
    <span className="h-2.5 w-2.5 rounded-full border border-gold-soft/70" />
  </span>
);

export const Navbar: React.FC = () => {
  const { locale, currency, setLocale, setCurrency, t } = useI18n();
  const { mode, toggleMode } = useAppearance();
  const location = useLocation();
  const isLight = mode === 'light';

  const navLinks = [
    { to: '/studio', label: t('navStudio') },
    { to: '/bespoke', label: t('navBespoke') },
    { to: '/partner', label: locale === 'vi' ? 'Đối tác' : 'Partners' },
    { to: '/dashboard', label: t('navDashboard') },
  ];

  return (
    <header className="layer-chrome sticky top-0 border-b border-line bg-canvas lg:bg-canvas/88 lg:backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5" aria-label="Love Gift">
          <SealMark />
          <span className="font-display text-xl text-ink">Love Gift</span>
        </Link>

        <nav className="ml-6 hidden items-center gap-6 md:flex">
          {navLinks.map((item) => {
            const active = location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`text-sm transition-colors ${
                  active ? 'text-gold' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          {/* Ngôn ngữ. Đổi ngôn ngữ cũng đổi tiền tệ mặc định (xem I18nContext). */}
          <div
            className="flex items-center rounded-full border border-line p-0.5"
            role="group"
            aria-label={locale === 'vi' ? 'Ngôn ngữ' : 'Language'}
          >
            {(['vi', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLocale(code)}
                aria-pressed={locale === code}
                className={`min-w-10 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  locale === code
                    ? 'bg-gold text-ink-inverse'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {code === 'vi' ? 'VI' : 'EN'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setCurrency(currency === 'VND' ? 'USD' : 'VND')}
            className="hidden min-h-10 items-center rounded-full border border-line px-3 text-xs font-medium text-ink-muted transition-colors hover:text-ink sm:inline-flex cursor-pointer"
            aria-label={
              locale === 'vi'
                ? `Đang hiển thị giá bằng ${currency}, chạm để đổi`
                : `Showing prices in ${currency}, tap to switch`
            }
          >
            {currency}
          </button>

          <button
            type="button"
            onClick={toggleMode}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink-muted transition-colors hover:text-ink cursor-pointer"
            aria-label={
              locale === 'vi'
                ? isLight
                  ? 'Chuyển sang nền sơn mài'
                  : 'Chuyển sang nền giấy'
                : isLight
                  ? 'Switch to lacquer background'
                  : 'Switch to paper background'
            }
          >
            {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <Link to="/studio" className="btn-seal ml-1 hidden !py-2 !text-sm sm:inline-flex">
            {t('navStudio')}
          </Link>
        </div>
      </div>
    </header>
  );
};
