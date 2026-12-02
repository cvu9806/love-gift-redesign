import React from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';
import { BUSINESS_NAME, CONTACT_EMAIL } from '../content/legal';

export const Footer: React.FC = () => {
  const { locale } = useI18n();
  const links = [
    { to: '/legal/terms', label: locale === 'vi' ? 'Điều khoản' : 'Terms' },
    { to: '/legal/privacy', label: locale === 'vi' ? 'Quyền riêng tư' : 'Privacy' },
    { to: '/legal/refund', label: locale === 'vi' ? 'Hoàn tiền' : 'Refunds' },
  ];
  return (
    <footer className="border-t border-line px-5 pb-28 pt-8 text-sm text-ink-subtle lg:pb-8">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <span>© {new Date().getFullYear()} {BUSINESS_NAME}</span>
        <nav className="flex flex-wrap gap-x-5 gap-y-1" aria-label={locale === 'vi' ? 'Chính sách' : 'Policies'}>
          {links.map((l) => (
            <Link key={l.to} to={l.to} className="inline-flex min-h-11 items-center hover:text-ink">
              {l.label}
            </Link>
          ))}
          {CONTACT_EMAIL && (
            <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex min-h-11 items-center hover:text-ink">
              {CONTACT_EMAIL}
            </a>
          )}
        </nav>
      </div>
    </footer>
  );
};
