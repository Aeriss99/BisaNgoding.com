/**
 * Two languages for the app: English (default) and Indonesian, chosen in Settings.
 * The language is read once at startup; changing it saves the choice and reloads the page,
 * so every text (including text built outside React) uses the same language.
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import id from './id.json';

export type Language = 'en' | 'id';
export const LANGUAGE_KEY = 'bn_bahasa';
export const DEFAULT_LANGUAGE: Language = 'en';

export function storedLanguage(): Language {
  try {
    const v = localStorage.getItem(LANGUAGE_KEY);
    if (v === 'en' || v === 'id') return v;
  } catch {
    /* storage unavailable */
  }
  return DEFAULT_LANGUAGE;
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, id: { translation: id } },
  lng: storedLanguage(),
  fallbackLng: 'id',
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
  returnNull: false,
  initAsync: false,
});

if (typeof document !== 'undefined') document.documentElement.lang = i18n.language;

export function currentLanguage(): Language {
  return i18n.language === 'id' ? 'id' : 'en';
}

/** Locale tag for numbers and dates. */
export function localeTag(): string {
  return currentLanguage() === 'id' ? 'id-ID' : 'en-US';
}

export function formatNumber(n: number): string {
  return n.toLocaleString(localeTag());
}

/** Save the choice and reload so the whole app switches language. */
export function setLanguage(lang: Language, reload = true): void {
  try {
    localStorage.setItem(LANGUAGE_KEY, lang);
  } catch {
    /* storage unavailable */
  }
  void i18n.changeLanguage(lang);
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
  if (reload && typeof window !== 'undefined') window.location.reload();
}

export function t(key: string, options?: Record<string, unknown>): string {
  return String(i18n.t(key, options ?? {}));
}
export default i18n;
