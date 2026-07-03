export const locales = ["fr", "en", "ar"] as const;
export type Locale = (typeof locales)[number];
export type AppLocale = Locale;
export type Messages = Record<string, unknown>;

export const defaultLocale: Locale = "fr";
export const DEFAULT_LOCALE = defaultLocale;
export const rtlLocales: Locale[] = ["ar"];
export const LOCALE_COOKIE = "veriplay-locale";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
export const LOCALE_STORAGE_KEY = "veriplay-language";

export const SUPPORTED_LOCALES = [
  { code: "fr", label: "Francais", nativeLabel: "Francais", dir: "ltr" },
  { code: "en", label: "English", nativeLabel: "English", dir: "ltr" },
  { code: "ar", label: "Arabic", nativeLabel: "العربية", dir: "rtl" }
] as const;

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}

export function normalizeLocale(locale?: string | null): Locale {
  const value = locale?.toLowerCase().split(",", 1)[0].split(";", 1)[0].split(/[-_]/)[0];
  return value && isLocale(value) ? value : defaultLocale;
}

export function getDirection(locale: Locale) {
  return rtlLocales.includes(locale) ? "rtl" : "ltr";
}

export const getLocaleDirection = getDirection;

export function readLocaleCookie(): Locale | null {
  if (typeof document === "undefined") {
    return null;
  }

  const match = document.cookie.match(new RegExp(`${LOCALE_COOKIE}=([^;]+)`));
  return match ? normalizeLocale(decodeURIComponent(match[1])) : null;
}

export function writeLocaleCookie(locale: Locale) {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
}

export function resolveLocale(): Locale {
  const cookieLocale = readLocaleCookie();
  if (cookieLocale) {
    return cookieLocale;
  }

  if (typeof window !== "undefined") {
    const storedLocale = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (storedLocale) {
      return normalizeLocale(storedLocale);
    }
  }

  return defaultLocale;
}

export function getMessage(messages: Messages, key: string): string | null {
  const directValue = lookupValue(messages, key);
  if (typeof directValue === "string") {
    return directValue;
  }

  const [namespace, ...rest] = key.split(".");
  const namespaceMessages = messages[namespace];
  if (!namespace || !rest.length || !isRecord(namespaceMessages)) {
    return null;
  }

  const restKey = rest.join(".");
  const relaxedRestKey = rest.slice(1).join(".");

  for (const fileMessages of Object.values(namespaceMessages)) {
    if (!isRecord(fileMessages)) {
      continue;
    }

    const nestedValue = lookupValue(fileMessages, restKey);
    if (typeof nestedValue === "string") {
      return nestedValue;
    }

    if (relaxedRestKey) {
      const relaxedValue = lookupValue(fileMessages, relaxedRestKey);
      if (typeof relaxedValue === "string") {
        return relaxedValue;
      }
    }
  }

  return null;
}

function lookupValue(messages: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((current, part) => {
    if (!isRecord(current)) {
      return undefined;
    }
    return current[part];
  }, messages);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export { loadMessages } from "@/i18n/load-messages";
