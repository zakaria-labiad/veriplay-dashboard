"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import {
  DayButton as ReactDayPickerButton,
  type DateRange,
  type DayButtonProps
} from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useTranslations } from "@/providers/i18n-provider";
import type { AnalyticsDateRange } from "@/types/analytics.types";
import { formatDate, toApiDate } from "@/utils/date";

export type DashboardRangePreset = "7d" | "30d" | "90d" | "custom";

function parseApiDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function orderedRange(anchor: Date, target: Date): DateRange {
  return anchor <= target ? { from: anchor, to: target } : { from: target, to: anchor };
}

const EDGE_NAVIGATION_ZONE = 36;
const EDGE_NAVIGATION_DELAY = 450;
const EDGE_NAVIGATION_INTERVAL = 650;

export function DashboardDateRange({
  range,
  preset,
  onPresetChange,
  onCustomChange
}: {
  range: AnalyticsDateRange;
  preset: DashboardRangePreset;
  onPresetChange: (preset: Exclude<DashboardRangePreset, "custom">) => void;
  onCustomChange: (range: AnalyticsDateRange) => void;
}) {
  const t = useTranslations("dashboard.page");
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>({
    from: parseApiDate(range.date_from),
    to: parseApiDate(range.date_to)
  });
  const [visibleMonth, setVisibleMonth] = useState(() => parseApiDate(range.date_from));
  const calendarRef = useRef<HTMLDivElement>(null);
  const dragAnchorRef = useRef<Date>();
  const dragPointerRef = useRef<number>();
  const dragPositionRef = useRef<{ x: number; y: number }>();
  const edgeDirectionRef = useRef<-1 | 0 | 1>(0);
  const edgeTimerRef = useRef<number>();
  const suppressClickRef = useRef(false);
  const label = `${formatDate(range.date_from)} – ${formatDate(range.date_to)}`;

  const selectRangeTo = useCallback((target: Date) => {
    if (dragAnchorRef.current) {
      setDraft(orderedRange(dragAnchorRef.current, target));
    }
  }, []);

  const selectRangeAtPoint = useCallback(
    (clientX: number, clientY: number) => {
      const element = document.elementFromPoint(clientX, clientY);
      const dayCell = element?.closest<HTMLElement>("[data-day]");
      if (
        !dayCell ||
        !calendarRef.current?.contains(dayCell) ||
        dayCell.dataset.disabled === "true"
      ) {
        return;
      }

      const value = dayCell.dataset.day;
      if (value) {
        selectRangeTo(parseApiDate(value));
      }
    },
    [selectRangeTo]
  );

  const stopEdgeNavigation = useCallback(() => {
    edgeDirectionRef.current = 0;
    if (edgeTimerRef.current !== undefined) {
      window.clearTimeout(edgeTimerRef.current);
      edgeTimerRef.current = undefined;
    }
  }, []);

  const scheduleEdgeNavigation = useCallback(
    (direction: -1 | 0 | 1) => {
      if (direction === 0) {
        stopEdgeNavigation();
        return;
      }
      if (edgeDirectionRef.current === direction && edgeTimerRef.current !== undefined) {
        return;
      }

      stopEdgeNavigation();
      edgeDirectionRef.current = direction;

      const advanceMonth = () => {
        if (edgeDirectionRef.current !== direction || dragPointerRef.current === undefined) {
          return;
        }

        setVisibleMonth(
          (current) => new Date(current.getFullYear(), current.getMonth() + direction, 1)
        );
        window.requestAnimationFrame(() => {
          const position = dragPositionRef.current;
          if (position) {
            selectRangeAtPoint(position.x, position.y);
          }
        });
        edgeTimerRef.current = window.setTimeout(advanceMonth, EDGE_NAVIGATION_INTERVAL);
      };

      edgeTimerRef.current = window.setTimeout(advanceMonth, EDGE_NAVIGATION_DELAY);
    },
    [selectRangeAtPoint, stopEdgeNavigation]
  );

  useEffect(() => {
    const finishDrag = () => {
      dragAnchorRef.current = undefined;
      dragPointerRef.current = undefined;
      dragPositionRef.current = undefined;
      stopEdgeNavigation();
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (dragPointerRef.current !== event.pointerId) {
        return;
      }

      dragPositionRef.current = { x: event.clientX, y: event.clientY };
      selectRangeAtPoint(event.clientX, event.clientY);

      const bounds = calendarRef.current?.getBoundingClientRect();
      let direction: -1 | 0 | 1 = 0;
      if (bounds && event.clientY >= bounds.top && event.clientY <= bounds.bottom) {
        if (event.clientX <= bounds.left + EDGE_NAVIGATION_ZONE) {
          direction = -1;
        } else if (event.clientX >= bounds.right - EDGE_NAVIGATION_ZONE) {
          direction = 1;
        }
      }
      scheduleEdgeNavigation(direction);

      if (event.cancelable) {
        event.preventDefault();
      }
    };

    const handlePointerEnd = (event: PointerEvent) => {
      if (dragPointerRef.current === event.pointerId) {
        finishDrag();
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: false });
    window.addEventListener("pointerup", handlePointerEnd);
    window.addEventListener("pointercancel", handlePointerEnd);
    window.addEventListener("blur", finishDrag);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerEnd);
      window.removeEventListener("pointercancel", handlePointerEnd);
      window.removeEventListener("blur", finishDrag);
      stopEdgeNavigation();
    };
  }, [scheduleEdgeNavigation, selectRangeAtPoint, stopEdgeNavigation]);

  const rangeDayButton = useCallback(
    function RangeDayButton(buttonProps: DayButtonProps) {
      const { day, modifiers } = buttonProps;

      return (
        <ReactDayPickerButton
          {...buttonProps}
          onPointerDown={(event) => {
            buttonProps.onPointerDown?.(event);
            if (
              event.defaultPrevented ||
              modifiers.disabled ||
              (event.pointerType === "mouse" && event.button !== 0)
            ) {
              return;
            }

            dragAnchorRef.current = day.date;
            dragPointerRef.current = event.pointerId;
            dragPositionRef.current = { x: event.clientX, y: event.clientY };
            suppressClickRef.current = true;
            stopEdgeNavigation();
            setDraft({ from: day.date, to: day.date });
          }}
          onClick={(event) => {
            if (suppressClickRef.current) {
              suppressClickRef.current = false;
              event.preventDefault();
              return;
            }
            buttonProps.onClick?.(event);
          }}
        />
      );
    },
    [stopEdgeNavigation]
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="hidden rounded-md border border-neutral-300 bg-white-50 p-1 sm:flex">
        {(["7d", "30d", "90d"] as const).map((item) => (
          <Button
            key={item}
            type="button"
            size="sm"
            variant={preset === item ? "primary" : "ghost"}
            className="h-8 min-w-12"
            onClick={() => onPresetChange(item)}
          >
            {t(`range${item.slice(0, -1)}`)}
          </Button>
        ))}
      </div>
      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (nextOpen) {
            setVisibleMonth(parseApiDate(range.date_from));
            setDraft({
              from: parseApiDate(range.date_from),
              to: parseApiDate(range.date_to)
            });
          } else {
            dragAnchorRef.current = undefined;
            dragPointerRef.current = undefined;
            dragPositionRef.current = undefined;
            suppressClickRef.current = false;
            stopEdgeNavigation();
          }
        }}
      >
        <PopoverTrigger asChild>
          <Button type="button" variant="secondary" className="min-w-44 justify-between">
            <span className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4" />
              {label}
            </span>
            <ChevronDown className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-auto max-w-[calc(100vw-2rem)] overflow-auto p-0">
          <div ref={calendarRef}>
            <Calendar
              mode="range"
              selected={draft}
              month={visibleMonth}
              onMonthChange={setVisibleMonth}
              numberOfMonths={1}
              className="touch-none select-none p-2"
              components={{ DayButton: rangeDayButton }}
              onSelect={(value) =>
                setDraft(
                  value?.from
                    ? {
                        from: value.from,
                        to: value.to ?? value.from
                      }
                    : { from: undefined, to: undefined }
                )
              }
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2 px-2 pb-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(false)}>
              {t("cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!draft.from || !draft.to}
              onClick={() => {
                if (!draft.from || !draft.to) {
                  return;
                }
                onCustomChange({
                  date_from: toApiDate(draft.from),
                  date_to: toApiDate(draft.to)
                });
                setOpen(false);
              }}
            >
              {t("apply")}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
