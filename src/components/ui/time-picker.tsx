"use client";

import { Clock } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/utils/cn";

export function TimePicker({
  value,
  onChange,
  className,
  ariaLabel
}: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
      <Input
        required
        type="time"
        step={300}
        value={value}
        aria-label={ariaLabel}
        className="pl-10 [color-scheme:light]"
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
