"use client";

import * as React from "react";

import {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  getLocaleDirection,
  getMessage,
  loadMessages,
  normalizeLocale,
  resolveLocale,
  writeLocaleCookie,
  type AppLocale,
  type Messages
} from "@/i18n/config";
import { useAppStore } from "@/lib/store";

type Translate = (key: string, values?: Record<string, string | number>) => string;

interface I18nContextValue {
  locale: AppLocale;
  messages: Messages;
  setLocale: (locale: AppLocale) => Promise<void>;
  t: Translate;
}

const I18nContext = React.createContext<I18nContextValue | null>(null);

function formatFallback(key: string) {
  return key
    .split(".")
    .at(-1)!
    .replace(/[-_]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (value) => value.toUpperCase());
}

function interpolate(message: string, values?: Record<string, string | number>) {
  if (!values) {
    return message;
  }

  return Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    message
  );
}

export function I18nProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
  initialMessages = {}
}: {
  children: React.ReactNode;
  initialLocale?: AppLocale;
  initialMessages?: Messages;
}) {
  const [locale, setLocaleState] = React.useState<AppLocale>(initialLocale);
  const [messages, setMessages] = React.useState<Messages>(initialMessages);
  const setStoreLocale = useAppStore((state) => state.setLocale);

  const applyLocale = React.useCallback(
    async (nextLocaleInput: AppLocale | string) => {
      const nextLocale = normalizeLocale(nextLocaleInput);
      const nextMessages = await loadMessages(nextLocale);

      setLocaleState(nextLocale);
      setMessages(nextMessages);
      setStoreLocale(nextLocale);
      writeLocaleCookie(nextLocale);

      if (typeof window !== "undefined") {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
      }
      if (typeof document !== "undefined") {
        document.documentElement.lang = nextLocale;
        document.documentElement.dir = getLocaleDirection(nextLocale);
      }
    },
    [setStoreLocale]
  );

  React.useEffect(() => {
    void applyLocale(resolveLocale());
  }, [applyLocale]);

  const t = React.useCallback<Translate>(
    (key, values) => {
      const message =
        getMessage(messages, key) ??
        formatFallback(key);

      return interpolate(message, values);
    },
    [messages]
  );

  const contextValue = React.useMemo<I18nContextValue>(
    () => ({
      locale,
      messages,
      setLocale: applyLocale,
      t
    }),
    [applyLocale, locale, messages, t]
  );

  return <I18nContext.Provider value={contextValue}>{children}</I18nContext.Provider>;
}

export function useTranslations(namespace?: string) {
  const context = React.useContext(I18nContext);
  if (!context) {
    throw new Error("useTranslations must be used within I18nProvider");
  }

  return React.useCallback<Translate>(
    (key, values) => context.t(namespace ? `${namespace}.${key}` : key, values),
    [context, namespace]
  );
}

export function useLocale() {
  const context = React.useContext(I18nContext);
  if (!context) {
    throw new Error("useLocale must be used within I18nProvider");
  }

  return context.locale;
}

export function useSetLocale() {
  const context = React.useContext(I18nContext);
  if (!context) {
    throw new Error("useSetLocale must be used within I18nProvider");
  }

  return context.setLocale;
}
