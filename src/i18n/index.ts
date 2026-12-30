import { en } from './en';
import { it } from './it';

/** Same keys as the English dictionary: a missing or extra translation fails the typecheck. */
type Widen<T> = T extends string ? string
  : T extends (...args: infer A) => string ? (...args: A) => string
  : { [K in keyof T]: Widen<T[K]> };

export type Messages = Widen<typeof en>;
export type Lang = 'en' | 'it';

export const LANGS: Lang[] = ['en', 'it'];
export const DEFAULT_LANG: Lang = 'en';
export const MESSAGES: Record<Lang, Messages> = { en, it };
/** en-GB rather than en-US: 24-hour clock and day before month, as in the rest of the app. */
export const LOCALE: Record<Lang, string> = { en: 'en-GB', it: 'it-IT' };

const LANG_KEY = 'allmeteo:lang';

/** Saved choice, or English: the browser language is deliberately ignored. */
export function readLang(): Lang {
  try {
    const v = localStorage.getItem(LANG_KEY);
    return LANGS.includes(v as Lang) ? (v as Lang) : DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
}

export function saveLang(lang: Lang): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // localStorage unavailable: the choice lasts until the page is closed
  }
}
