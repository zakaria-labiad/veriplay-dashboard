"use client";

import { LoaderCircle } from "lucide-react";

import { cn } from "@/utils/cn";
import { useTranslations } from "@/providers/i18n-provider";

export function LoadingView({ className }: { className?: string }) {
  const t = useTranslations("common");

  return (
    <div className={cn("grid min-h-screen place-items-center", className)} role="status">
      <LoaderCircle className="h-10 w-10 animate-spin text-primary-700" />
      <span className="sr-only">{t("loadingPage")}</span>
    </div>
  );
}
