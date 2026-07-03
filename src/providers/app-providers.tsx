"use client";

import * as React from "react";

import { AlertProvider } from "@/lib/alerts";
import type { AppLocale, Messages } from "@/i18n/config";
import { I18nProvider } from "@/providers/i18n-provider";
import { PostHogProvider } from "@/providers/posthog-provider";

export function AppProviders({
  children,
  initialLocale,
  initialMessages
}: {
  children: React.ReactNode;
  initialLocale?: AppLocale;
  initialMessages?: Messages;
}) {
  return (
    <I18nProvider initialLocale={initialLocale} initialMessages={initialMessages}>
      <PostHogProvider>
        <AlertProvider>{children}</AlertProvider>
      </PostHogProvider>
    </I18nProvider>
  );
}
