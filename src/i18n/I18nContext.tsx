import React, { createContext, useContext, useEffect, useState } from 'react';
import { Currency, Locale } from '../types/gift';
import { TRANSLATIONS } from './translations';

interface I18nContextValue {
  locale: Locale;
  currency: Currency;
  setLocale: (locale: Locale) => void;
  setCurrency: (currency: Currency) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function safeStorageGet(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage || typeof window.localStorage.getItem !== 'function') {
      return null;
    }
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage && typeof window.localStorage.setItem === 'function') {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function detectInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'vi';
  const saved = safeStorageGet('lg_locale');
  if (saved === 'vi' || saved === 'en') return saved;
  const lang = window.navigator.language?.toLowerCase() || 'vi';
  return lang.startsWith('vi') ? 'vi' : 'en';
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(detectInitialLocale);
  const [currency, setCurrencyState] = useState<Currency>(() => {
    if (typeof window === 'undefined') return 'VND';
    const saved = safeStorageGet('lg_currency');
    if (saved === 'VND' || saved === 'USD') return saved;
    return detectInitialLocale() === 'vi' ? 'VND' : 'USD';
  });

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    setCurrencyState(next === 'vi' ? 'VND' : 'USD');
    safeStorageSet('lg_locale', next);
    safeStorageSet('lg_currency', next === 'vi' ? 'VND' : 'USD');
  };

  const setCurrency = (next: Currency) => {
    setCurrencyState(next);
    safeStorageSet('lg_currency', next);
  };

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = (key: string): string => TRANSLATIONS[locale][key] ?? TRANSLATIONS.en[key] ?? key;

  return (
    <I18nContext.Provider value={{ locale, currency, setLocale, setCurrency, t }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
