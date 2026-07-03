"use client";

import {
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import { SUPPORTED_LOCALES, type AppLocale } from "@/i18n/config";
import { captureMonitoringEvent } from "@/lib/monitoring";
import { useLocale, useSetLocale, useTranslations } from "@/providers/i18n-provider";

export function LanguageSwitcher() {
  const locale = useLocale();
  const setLocale = useSetLocale();
  const tShell = useTranslations("shell");

  async function changeLanguage(language: AppLocale) {
    await setLocale(language);
    captureMonitoringEvent("language_changed", { locale: language });
  }

  return (
    <>
      <DropdownMenuLabel className="text-xs text-neutral-500">{tShell("language")}</DropdownMenuLabel>
      {SUPPORTED_LOCALES.map((language) => (
        <DropdownMenuCheckboxItem
          key={language.code}
          checked={locale === language.code}
          className="min-w-44 cursor-pointer"
          onCheckedChange={() => changeLanguage(language.code)}
        >
          {language.nativeLabel}
        </DropdownMenuCheckboxItem>
      ))}
      <DropdownMenuSeparator />
    </>
  );
}
