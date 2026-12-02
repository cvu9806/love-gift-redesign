import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';
import { BUSINESS_NAME, CONTACT_EMAIL, LEGAL, LegalDocId } from '../content/legal';

export const LegalPage: React.FC = () => {
  const { doc = 'terms' } = useParams();
  const { locale } = useI18n();
  const entry = LEGAL[doc as LegalDocId];

  if (!entry) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24">
        <Link to="/" className="btn-quiet">
          {locale === 'vi' ? 'Về trang chủ' : 'Back home'}
        </Link>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
      <h1 className="type-section font-display text-ink">{entry.title[locale]}</h1>
      <p className="mt-2 text-sm text-ink-subtle">
        {locale === 'vi' ? 'Cập nhật' : 'Updated'} {entry.updated} · {BUSINESS_NAME}
      </p>
      {entry.sections.map((s) => (
        <section key={s.h.en} className="mt-10">
          <h2 className="type-card font-display text-ink">{s.h[locale]}</h2>
          {s.p.map((para) => (
            <p key={para.en} className="measure mt-3 text-base leading-relaxed text-ink-muted">
              {para[locale]}
            </p>
          ))}
        </section>
      ))}
      <section className="mt-10 border-t border-line pt-6">
        <h2 className="type-card font-display text-ink">{locale === 'vi' ? 'Liên hệ' : 'Contact'}</h2>
        <p className="mt-3 text-base text-ink-muted">
          {CONTACT_EMAIL ? (
            <a className="underline underline-offset-4 hover:text-ink" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
          ) : locale === 'vi' ? (
            'Chưa cấu hình email liên hệ.'
          ) : (
            'Contact email not configured.'
          )}
        </p>
      </section>
    </article>
  );
};
