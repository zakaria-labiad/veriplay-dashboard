"use client";

import { Copy, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTranslations } from "@/providers/i18n-provider";

export function GeneratedPasswordInput({
  value,
  onValueChange,
  onRegenerate,
  readOnly = false,
  required = false
}: {
  value: string;
  onValueChange?: (value: string) => void;
  onRegenerate: () => void;
  readOnly?: boolean;
  required?: boolean;
}) {
  const tCommon = useTranslations("common");
  const tUsers = useTranslations("users");

  return (
    <div className="flex flex-wrap gap-2">
      <Input
        required={required}
        readOnly={readOnly}
        value={value}
        aria-label={tUsers("fields.password")}
        autoComplete="new-password"
        className="min-w-56 flex-1"
        onChange={onValueChange ? (event) => onValueChange(event.target.value) : undefined}
      />
      <Button
        type="button"
        variant="secondary"
        size="input"
        aria-label={tCommon("copy")}
        title={tCommon("copy")}
        onClick={() => void navigator.clipboard.writeText(value)}
      >
        <Copy className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="input"
        aria-label={tCommon("regenerate")}
        title={tCommon("regenerate")}
        onClick={onRegenerate}
      >
        <RefreshCw className="h-4 w-4" />
      </Button>
    </div>
  );
}
