"use client";

import { AlertTriangle, RefreshCw, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTranslations } from "@/providers/i18n-provider";
import { cn } from "@/utils/cn";

export function ErrorState({
  title,
  description,
  onRetry,
  icon: Icon = AlertTriangle,
  className
}: {
  title: string;
  description?: string;
  onRetry?: () => void;
  icon?: LucideIcon;
  className?: string;
}) {
  const t = useTranslations("common");

  return (
    <div
      className={cn(
        "flex min-h-[calc(100vh-14rem)] w-full flex-col items-center justify-center p-8 text-center",
        className
      )}
      role="alert"
    >
      <div className="relative mb-4 flex h-20 w-20 items-center justify-center">
        <span className="absolute left-2 top-5 h-2 w-2 rounded-full bg-danger-200" />
        <span className="absolute right-3 top-2 h-1.5 w-1.5 rounded-full bg-warning-200" />
        <span className="absolute bottom-3 right-0 h-3 w-3 rounded-full bg-danger-100" />
        <span className="absolute bottom-4 left-0 h-2.5 w-2.5 rounded-full border border-danger-300" />
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-danger-50 text-danger-700">
          <Icon className="h-8 w-8" strokeWidth={1.8} />
        </div>
      </div>
      <div className="text-base font-semibold text-neutral-900">{title}</div>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-neutral-600">{description}</p>
      ) : null}
      {onRetry ? (
        <Button className="mt-4" variant="secondary" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" />
          {t("tryAgain")}
        </Button>
      ) : null}
    </div>
  );
}
