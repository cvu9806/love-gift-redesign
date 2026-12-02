import React, { createContext, useContext, useEffect, useState } from 'react';

export type AppearanceMode = 'light' | 'dark';

interface AppearanceContextValue {
  mode: AppearanceMode;
  setMode: (mode: AppearanceMode) => void;
  toggleMode: () => void;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

function safeGetAppearance(): AppearanceMode {
  try {
    if (typeof window !== 'undefined' && window.localStorage?.getItem) {
      const saved = window.localStorage.getItem('lg_appearance');
      if (saved === 'light' || saved === 'dark') return saved;
    }
  } catch {
    // ignore
  }
  // Mặc định là nền sơn mài. Nền giấy từng là mặc định và làm trang trông
  // nhạt; nền tối với vàng thếp là bộ mặt của thương hiệu.
  return 'dark';
}

export const AppearanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<AppearanceMode>(safeGetAppearance);

  const setMode = (next: AppearanceMode) => {
    setModeState(next);
    try {
      window.localStorage?.setItem?.('lg_appearance', next);
    } catch {
      // ignore
    }
  };

  const toggleMode = () => setMode(mode === 'light' ? 'dark' : 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-appearance', mode);
  }, [mode]);

  return (
    <AppearanceContext.Provider value={{ mode, setMode, toggleMode }}>
      {children}
    </AppearanceContext.Provider>
  );
};

export function useAppearance(): AppearanceContextValue {
  const ctx = useContext(AppearanceContext);
  if (!ctx) {
    return { mode: 'dark', setMode: () => {}, toggleMode: () => {} };
  }
  return ctx;
}
