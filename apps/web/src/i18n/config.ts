export const locales = ["en", "es", "fr", "de", "pt", "ar", "hi", "ja"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export const localeNames: Record<Locale, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  pt: "Português",
  ar: "العربية",
  hi: "हिन्दी",
  ja: "日本語",
};

/** RTL locales — affects layout direction. */
export const rtlLocales: Locale[] = ["ar"];
