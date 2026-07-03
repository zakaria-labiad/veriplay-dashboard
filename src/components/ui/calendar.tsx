"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker } from "react-day-picker";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

export function Calendar({
  className,
  classNames,
  components,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("relative p-4", className)}
      classNames={{
        months: "flex flex-col gap-4 sm:flex-row",
        month: "space-y-4",
        month_caption: "relative flex h-8 items-center justify-center",
        caption_label: "text-sm font-semibold text-neutral-900",
        nav: "absolute inset-x-4 top-4 z-10 flex h-8 items-center justify-between",
        button_previous: cn(
          buttonVariants({ variant: "secondary", size: "icon" }),
          "h-8 w-8 rounded-full bg-transparent p-0 opacity-70 hover:bg-primary-50 hover:text-primary-800 hover:opacity-100"
        ),
        button_next: cn(
          buttonVariants({ variant: "secondary", size: "icon" }),
          "h-8 w-8 rounded-full bg-transparent p-0 opacity-70 hover:bg-primary-50 hover:text-primary-800 hover:opacity-100"
        ),
        month_grid: "w-full border-collapse space-y-1",
        weekdays: "flex",
        weekday: "w-9 rounded-md text-center text-[0.8rem] font-normal text-neutral-500",
        week: "mt-1.5 flex w-full",
        day: "relative h-9 w-9 p-0 text-center text-sm",
        day_button: cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "h-9 w-9 rounded-full p-0 font-normal aria-selected:opacity-100"
        ),
        selected:
          "rounded-full [&>button]:bg-primary-700 [&>button]:text-white-50 [&>button]:shadow-sm [&>button:hover]:bg-primary-700 [&>button:hover]:text-white-50 [&>button:focus]:bg-primary-700 [&>button:focus]:text-white-50",
        today: "rounded-full bg-primary-50 font-semibold text-primary-800",
        outside:
          "text-neutral-400 opacity-50 aria-selected:bg-primary-50 aria-selected:text-neutral-500",
        disabled: "text-neutral-400 opacity-50",
        range_start:
          "day-range-start rounded-l-full bg-primary-100 text-primary-900 [&:not(.day-range-end)]:!rounded-r-none [&>button]:rounded-full [&>button]:bg-primary-700 [&>button]:text-white-50",
        range_end:
          "day-range-end rounded-r-full bg-primary-100 text-primary-900 [&:not(.day-range-start)]:!rounded-l-none [&>button]:rounded-full [&>button]:bg-primary-700 [&>button]:text-white-50",
        range_middle:
          "rounded-none !bg-primary-100 !text-primary-900 [&>button]:!rounded-none [&>button]:!bg-primary-100 [&>button]:!text-primary-900 [&>button]:!shadow-none",
        hidden: "invisible",
        ...classNames
      }}
      components={{
        Chevron: ({ orientation, className: chevronClassName }) =>
          orientation === "left" ? (
            <ChevronLeft className={cn("h-4 w-4", chevronClassName)} />
          ) : (
            <ChevronRight className={cn("h-4 w-4", chevronClassName)} />
          ),
        ...components
      }}
      {...props}
    />
  );
}
