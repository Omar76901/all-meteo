import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_LANG, MESSAGES, readLang, saveLang, type Lang, type Messages } from '../i18n';

interface I18nContextValue { lang: Lang; t: Messages; setLang: (l: Lang) => void }

// without a provider (e.g. in component tests) the default language applies
const I18nContext = createContext<I18nContextValue>({ lang: DEFAULT_LANG, t: MESSAGES[DEFAULT_LANG], setLang: () => {} });

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setState] = useState<Lang>(readLang);

  // screen readers and the browser's translation prompt rely on it
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const setLang = (l: Lang) => { setState(l); saveLang(l); };
  return <I18nContext.Provider value={{ lang, t: MESSAGES[lang], setLang }}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
