"use client";

import { useState } from "react";
import { CalendarIcon, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useTranslations } from "@/providers/i18n-provider";
import { formatDate, parseDisplayDate } from "@/utils/date";
import { cn } from "@/utils/cn";

export function DatePicker({
  value,
  onChange,
  placeholder = "DD/MM/YYYY",
  disabled = false,
  allowClear = false,
  className,
  ariaLabel
}: {
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  allowClear?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const tCommon = useTranslations("common");
  const [open, setOpen] = useState(false);
  const selected = value ? parseDisplayDate(value) ?? undefined : undefined;

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="secondary"
            disabled={disabled}
            aria-label={ariaLabel}
            className={cn(
              "w-full justify-start px-3 text-left font-normal",
              !selected && "text-neutral-500"
            )}
          >
            <CalendarIcon className="h-4 w-4" />
            {selected ? formatDate(selected) : placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto overflow-hidden p-0 shadow-xl">
          <div className="border-b border-neutral-200 bg-neutral-50 px-4 py-3">
            <div className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              {tCommon("selectDate")}
            </div>
            <div className="mt-1 text-sm font-semibold text-neutral-900">
              {selected ? formatDate(selected) : tCommon("noDateSelected")}
            </div>
          </div>
          <Calendar
            mode="single"
            selected={selected}
            defaultMonth={selected}
            className="p-4"
            onSelect={(date) => {
              if (date) {
                onChange(formatDate(date));
                setOpen(false);
              }
            }}
            autoFocus
          />
          <div className="flex justify-end border-t border-neutral-200 bg-neutral-50 p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onChange(formatDate(new Date()));
                setOpen(false);
              }}
            >
              {tCommon("today")}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      {allowClear && value ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={tCommon("clearDate")}
          onClick={() => onChange("")}
        >
          <X className="h-4 w-4" />
        </Button>
      ) : null}
    </div>
  );
}
