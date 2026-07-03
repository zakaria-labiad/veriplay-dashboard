import { DEFAULT_LOCALE, isLocale, type Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/load-messages";

export async function getI18nRequestConfig(localeInput?: string | null) {
  const locale: Locale = localeInput && isLocale(localeInput) ? localeInput : DEFAULT_LOCALE;

  return {
    locale,
    messages: await loadMessages(locale)
  };
}
