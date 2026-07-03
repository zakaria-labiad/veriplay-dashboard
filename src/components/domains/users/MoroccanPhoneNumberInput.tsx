"use client";

import { Input } from "@/components/ui/input";
import { useTranslations } from "@/providers/i18n-provider";

function sanitizePhoneNumber(value: string): string {
  const localValue = value.trim().startsWith("+212") ? `0${value.trim().slice(4)}` : value;
  const digits = localValue.replace(/\D/g, "");

  if (!digits) {
    return "";
  }

  if (digits[0] !== "0") {
    return /^[67]/.test(digits) ? `0${digits}`.slice(0, 10) : "";
  }

  if (digits.length > 1 && !/[67]/.test(digits[1])) {
    return "0";
  }

  return digits.slice(0, 10);
}

export function MoroccanPhoneNumberInput({
  value,
  onValueChange,
  required = false
}: {
  value: string;
  onValueChange: (value: string) => void;
  required?: boolean;
}) {
  const t = useTranslations("users");

  return (
    <Input
      type="tel"
      inputMode="numeric"
      autoComplete="tel"
      required={required}
      maxLength={10}
      pattern="0[67][0-9]{8}"
      title={t("moroccanPhoneHint")}
      placeholder="0..."
      value={value}
      onChange={(event) => onValueChange(sanitizePhoneNumber(event.target.value))}
    />
  );
}
