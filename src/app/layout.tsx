import type { Metadata } from "next";
import { cookies } from "next/headers";

import { siteConfig } from "@/config/site";
import { getDirection, LOCALE_COOKIE, normalizeLocale } from "@/i18n/config";
import { loadMessages } from "@/i18n/load-messages";
import { AppProviders } from "@/providers/app-providers";

import "./globals.css";

export const metadata: Metadata = {
  title: siteConfig.name,
  description: siteConfig.description
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = normalizeLocale(cookies().get(LOCALE_COOKIE)?.value);
  const messages = await loadMessages(locale);

  return (
    <html lang={locale} dir={getDirection(locale)} suppressHydrationWarning>
      <body>
        <AppProviders initialLocale={locale} initialMessages={messages}>{children}</AppProviders>
      </body>
    </html>
  );
}
