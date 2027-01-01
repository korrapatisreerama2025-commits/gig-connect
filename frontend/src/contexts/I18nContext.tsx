import React, { createContext, useContext, useState } from 'react';
import { Lang, translate } from '../utils/i18n';

interface I18nContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('gig_connect_lang') as Lang | null;
    return saved === 'te' || saved === 'hi' || saved === 'ta' || saved === 'kn' || saved === 'ml' ? saved : 'en';
  });

  const setLang = (next: Lang) => {
    setLangState(next);
    localStorage.setItem('gig_connect_lang', next);
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, t: (k) => translate(lang, k) }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
