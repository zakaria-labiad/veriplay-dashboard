"use client";

import Link from "next/link";
import {
  Bell,
  CalendarDays,
  CalendarX,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LayoutGrid,
  MapPin,
  UserRound,
  Users
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { MatchStatusBadge } from "@/components/domains/matches/MatchStatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { useCurrentMinute } from "@/hooks/useCurrentMinute";
import { useTranslations } from "@/providers/i18n-provider";
import type { Match } from "@/types/matches.types";
import { cn } from "@/utils/cn";
import { getMatchStatus } from "@/utils/matchStatus";
import { getScheduleVisibleDays } from "@/utils/scheduleWindow";

const HOUR_HEIGHT = 60;
const DAY_HOURS = 24;
const DAY_HEIGHT = HOUR_HEIGHT * DAY_HOURS;
const VISIBLE_DAY_COUNT = 7;
const dayColumnClasses = [
  "hidden xl:block",
  "hidden lg:block",
  "hidden sm:block",
  "block",
  "hidden sm:block",
  "hidden lg:block",
  "hidden xl:block"
];
const scheduleGridClass =
  "grid grid-cols-[3.25rem_minmax(0,1fr)] sm:grid-cols-[3.25rem_repeat(3,minmax(0,1fr))] lg:grid-cols-[3.25rem_repeat(5,minmax(0,1fr))] xl:grid-cols-[3.25rem_repeat(7,minmax(0,1fr))]";
const monthWeekdayKeys = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
type HoveredMatch = {
  match: Match;
  status: Match["status"];
  position: { left: number; top: number };
};
type ScheduleView = "Week" | "Month";

export function MobileMatchTimeline({
  matches,
  basePath,
  emptyTitle,
  emptyDescription
}: {
  matches: Match[];
  basePath: string;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const t = useTranslations("matches.timeline");
  const now = useCurrentMinute();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const hoverHideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [hoveredMatch, setHoveredMatch] = useState<HoveredMatch | null>(null);
  const [scheduleView, setScheduleView] = useState<ScheduleView>("Week");
  const sortedMatches = useMemo(() => {
    return [...matches].sort((left, right) => {
      const dateComparison = left.date.localeCompare(right.date);
      return dateComparison || left.start_time.localeCompare(right.start_time);
    });
  }, [matches]);
  const firstMatchMinutes = sortedMatches.length ? timeToMinutes(sortedMatches[0].start_time) : 0;
  const visibleDays = useMemo(() => getScheduleVisibleDays(), []);
  const centerDay = useMemo(
    () => visibleDays[Math.floor(visibleDays.length / 2)] ?? new Date(),
    [visibleDays]
  );
  const todayKey = dateKey(centerDay);
  const monthDays = useMemo(() => getCurrentMonthDays(centerDay), [centerDay]);
  const monthCells = useMemo(() => getCalendarMonthCells(monthDays), [monthDays]);
  const matchesByDate = useMemo(() => {
    return sortedMatches.reduce<Record<string, Match[]>>((groups, match) => {
      const key = dateKey(parseMatchDate(match.date));
      groups[key] = [...(groups[key] ?? []), match];
      return groups;
    }, {});
  }, [sortedMatches]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || sortedMatches.length === 0 || scheduleView !== "Week") {
      return;
    }

    const firstMatchPosition = (firstMatchMinutes / 60) * HOUR_HEIGHT;
    container.scrollTop = Math.max(0, firstMatchPosition - 24);
  }, [firstMatchMinutes, scheduleView, sortedMatches.length]);

  useEffect(() => {
    return () => clearHoverHideTimeout();
  }, []);

  function clearHoverHideTimeout() {
    if (hoverHideTimeoutRef.current) {
      clearTimeout(hoverHideTimeoutRef.current);
      hoverHideTimeoutRef.current = null;
    }
  }

  function showMatchHover(match: Match, status: Match["status"], element: HTMLElement) {
    clearHoverHideTimeout();
    setHoveredMatch({
      match,
      status,
      position: getHoverPosition(element)
    });
  }

  function scheduleHideMatchHover() {
    clearHoverHideTimeout();
    hoverHideTimeoutRef.current = setTimeout(() => setHoveredMatch(null), 120);
  }

  if (sortedMatches.length === 0) {
    return (
      <EmptyState
        title={emptyTitle ?? t("noMatchesToday")}
        description={emptyDescription}
        icon={CalendarX}
      />
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white-50">
        <div className="border-b border-neutral-200 bg-white-50">
          <div className="flex flex-col gap-3 px-3 py-2.5 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:gap-4 sm:px-4">
            <p className="text-sm font-semibold text-neutral-900">{formatMonthYear(centerDay)}</p>

            <div className="hidden w-max overflow-hidden rounded-md border border-neutral-200 bg-white-50 shadow-sm xl:inline-flex">
              {(["Week", "Month"] satisfies ScheduleView[]).map((view) => (
                <button
                  key={view}
                  type="button"
                  onClick={() => setScheduleView(view)}
                  className={cn(
                    "h-8 px-4 text-xs font-semibold text-neutral-600 transition-colors",
                    view === scheduleView
                      ? "bg-primary-600 text-white-50"
                      : "border-l border-neutral-200 first:border-l-0 hover:bg-neutral-50"
                  )}
                  aria-pressed={view === scheduleView}
                >
                  {view === "Week" ? t("week") : t("month")}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              <div className="inline-flex overflow-hidden rounded-md border border-neutral-200 bg-white-50 shadow-sm">
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center text-neutral-500 hover:bg-neutral-50"
                  aria-label={t("previousWeek")}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className="h-8 border-x border-neutral-200 px-3 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                >
                  {t("today")}
                </button>
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center text-neutral-500 hover:bg-neutral-50"
                  aria-label={t("nextWeek")}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-neutral-200 bg-white-50 px-3 text-xs font-semibold text-neutral-700 shadow-sm hover:bg-neutral-50"
              >
                <CalendarDays className="h-4 w-4 text-neutral-500" />
                {t("jumpToDate")}
              </button>
              <button
                type="button"
                className="inline-flex h-8 items-center gap-2 rounded-md border border-neutral-200 bg-white-50 px-2.5 text-neutral-500 shadow-sm hover:bg-neutral-50"
                aria-label={t("calendarOptions")}
              >
                <LayoutGrid className="h-4 w-4" />
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {scheduleView === "Month" ? (
          <div className="max-h-[calc(100dvh-12rem)] overflow-y-auto p-3 sm:p-4">
            <div className="overflow-hidden rounded-md border border-neutral-200 bg-white-50">
              <div className="grid grid-cols-7 border-b border-neutral-200 bg-neutral-50">
                {monthWeekdayKeys.map((weekday) => (
                  <div
                    key={weekday}
                    className="border-r border-neutral-200 px-3 py-3 text-xs font-semibold text-neutral-600 last:border-r-0"
                  >
                    {t(`weekdays.${weekday}`)}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {monthCells.map((day, index) => {
                  const key = day ? dateKey(day) : `empty-${index}`;
                  const dayMatches = day ? (matchesByDate[dateKey(day)] ?? []) : [];

                  return (
                    <section
                      key={key}
                      className={cn(
                        "min-h-32 border-r border-b border-neutral-200 bg-white-50 p-2 last:border-r-0",
                        (index + 1) % 7 === 0 && "border-r-0",
                        index >= monthCells.length - 7 && "border-b-0",
                        day && dateKey(day) === todayKey && "bg-primary-50"
                      )}
                    >
                      {day ? (
                        <div
                          className={cn(
                            "flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold",
                            dateKey(day) === todayKey
                              ? "bg-primary-600 text-white-50"
                              : "text-neutral-800"
                          )}
                        >
                          {day.getDate()}
                        </div>
                      ) : null}

                      <div className="mt-3 space-y-1.5">
                        {dayMatches.map((match) => {
                          const status = getMatchStatus(match, now);

                          return (
                            <Link
                              key={match.id}
                              href={`${basePath}/${match.id}`}
                              onMouseEnter={(event) =>
                                showMatchHover(match, status, event.currentTarget)
                              }
                              onFocus={(event) =>
                                showMatchHover(match, status, event.currentTarget)
                              }
                              onMouseLeave={scheduleHideMatchHover}
                              onBlur={(event) => {
                                if (!event.currentTarget.contains(event.relatedTarget)) {
                                  scheduleHideMatchHover();
                                }
                              }}
                              className={cn(
                                "relative block overflow-hidden rounded-md border border-neutral-200 bg-white-50 py-1.5 pl-3 pr-2 text-xs font-semibold text-neutral-900 shadow-sm transition-colors hover:border-neutral-300 hover:bg-neutral-50 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600",
                                statusAccentClasses[status].background
                              )}
                              aria-label={t("viewAt", {
                                opponent: match.opponent,
                                time: formatClockTime(match.start_time)
                              })}
                            >
                              <span
                                className={cn(
                                  "absolute inset-y-1 left-0 w-1",
                                  statusAccentClasses[status].stripe
                                )}
                              />
                              <span className="block truncate">
                                {t("versusShort", { opponent: match.opponent })}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className={cn(scheduleGridClass, "border-b border-neutral-200 bg-white-50")}>
              <div className="border-r border-neutral-200" />
              {visibleDays.map((day, index) => (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "border-r border-neutral-200 px-2 py-2.5 last:border-r-0",
                    dayColumnClasses[index]
                  )}
                >
                  <div className="text-[10px] font-semibold text-neutral-500">
                    {formatWeekday(day)}
                  </div>
                  <div
                    className={cn(
                      "mt-1 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold",
                      dateKey(day) === todayKey
                        ? "bg-primary-600 text-white-50"
                        : "text-neutral-800"
                    )}
                  >
                    {day.getDate()}
                  </div>
                </div>
              ))}
            </div>

            <div
              ref={scrollContainerRef}
              className="h-[calc(100dvh-15.5rem)] min-h-96 overflow-y-auto overscroll-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              aria-label={t("schedule")}
            >
              <div className="relative" style={{ height: DAY_HEIGHT }}>
                {Array.from({ length: DAY_HOURS }, (_, hour) => (
                  <div
                    key={hour}
                    className={cn("absolute left-0 right-0", scheduleGridClass)}
                    style={{ top: hour * HOUR_HEIGHT }}
                  >
                    <div className="-translate-y-2 border-r border-neutral-200 pr-2 text-right text-[10px] font-medium text-neutral-400">
                      {formatHour(hour)}
                    </div>
                    {visibleDays.map((day, index) => (
                      <div
                        key={day.toISOString()}
                        className={cn(
                          "border-r border-t border-neutral-100 last:border-r-0",
                          dayColumnClasses[index]
                        )}
                      />
                    ))}
                  </div>
                ))}

                <div className={cn("absolute inset-0", scheduleGridClass)}>
                  <div className="border-r border-neutral-200" />
                  {visibleDays.map((day, dayIndex) => {
                    const dayMatches = matchesByDate[dateKey(day)] ?? [];

                    return (
                      <div
                        key={day.toISOString()}
                        className={cn(
                          "relative border-r border-neutral-200 last:border-r-0",
                          dayColumnClasses[dayIndex]
                        )}
                      >
                        {dayMatches.map((match) => {
                          const startMinutes = timeToMinutes(match.start_time);
                          const endMinutes = timeToMinutes(match.end_time);
                          const top = (startMinutes / 60) * HOUR_HEIGHT;
                          const durationMinutes = Math.max(30, endMinutes - startMinutes) + 5;
                          const height = Math.max(54, (durationMinutes / 60) * HOUR_HEIGHT - 4);
                          const status = getMatchStatus(match, now);

                          return (
                            <div
                              key={match.id}
                              className="group absolute left-0 right-0 z-10 hover:z-40 focus-within:z-40"
                              style={{ top, height }}
                              onMouseLeave={scheduleHideMatchHover}
                              onBlur={(event) => {
                                if (!event.currentTarget.contains(event.relatedTarget)) {
                                  scheduleHideMatchHover();
                                }
                              }}
                            >
                              <Link
                                href={`${basePath}/${match.id}`}
                                onMouseEnter={(event) =>
                                  showMatchHover(match, status, event.currentTarget)
                                }
                                onFocus={(event) =>
                                  showMatchHover(match, status, event.currentTarget)
                                }
                                className={cn(
                                  "relative block h-full overflow-hidden rounded-md border border-neutral-200 bg-white-50 py-2 pl-3.5 pr-2 shadow-sm transition-all hover:border-neutral-300 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 active:scale-[0.99]",
                                  statusAccentClasses[status].background
                                )}
                                aria-label={t("viewDetails", { opponent: match.opponent })}
                              >
                                <span
                                  className={cn(
                                    "absolute inset-y-2 left-0 top-0 h-full w-1.5",
                                    statusAccentClasses[status].stripe
                                  )}
                                />
                                <div className="flex h-full w-full items-center justify-between">
                                  <div className="flex h-full min-w-0 flex-col justify-center">
                                    <div className="flex min-w-0 items-center justify-between gap-2">
                                      <div className="min-w-0">
                                        <h2 className="truncate text-sm font-bold text-neutral-900">
                                          vs {match.opponent}
                                        </h2>
                                        <p className="mt-0.5 truncate text-xs font-medium text-neutral-500">
                                          {t("players", {
                                            count: match.players.length,
                                            label:
                                              match.players.length === 1
                                                ? t("playerSingular")
                                                : t("playerPlural")
                                          })}
                                        </p>
                                      </div>
                                    </div>
                                    <p className="mt-1.5 truncate text-xs font-semibold text-neutral-600">
                                      {formatClockTime(match.start_time)} -{" "}
                                      {formatClockTime(match.end_time)}
                                    </p>
                                  </div>
                                  <ChevronRight className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5" />
                                </div>
                              </Link>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      {hoveredMatch ? (
        <MatchHoverCard
          match={hoveredMatch.match}
          status={hoveredMatch.status}
          position={hoveredMatch.position}
          onMouseEnter={clearHoverHideTimeout}
          onMouseLeave={scheduleHideMatchHover}
        />
      ) : null}
    </>
  );
}

const statusAccentClasses: Record<
  Match["status"],
  { stripe: string; background: string; text: string; dot: string }
> = {
  "Not yet": {
    stripe: "bg-neutral-500",
    background: "hover:bg-neutral-100",
    text: "text-neutral-700",
    dot: "bg-neutral-500"
  },
  "In progress": {
    stripe: "bg-warning-500",
    background: "hover:bg-warning-50",
    text: "text-warning-700",
    dot: "bg-warning-500"
  },
  Played: {
    stripe: "bg-success-600",
    background: "hover:bg-success-50",
    text: "text-success-700",
    dot: "bg-success-600"
  }
};

function MatchHoverCard({
  match,
  status,
  position,
  onMouseEnter,
  onMouseLeave
}: {
  match: Match;
  status: Match["status"];
  position: { left: number; top: number };
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}) {
  const t = useTranslations("matches.timeline");
  const tCommon = useTranslations("common");
  const mapUrl = googleMapsUrl(match);
  const playerLabel =
    match.players.length === 1 ? t("playerSingular") : t("playerPlural");
  const detailRows = [
    {
      icon: UserRound,
      label: t("manager", { manager: match.manager?.full_name ?? tCommon("unassigned") })
    },
    {
      icon: Users,
      label: t("players", { count: match.players.length, label: playerLabel })
    }
  ];

  return (
    <div
      className="pointer-events-auto fixed z-50 w-[min(20rem,calc(100vw-1.5rem))] rounded-md border border-neutral-200 bg-white-50 p-4 text-neutral-900 shadow-xl"
      style={{ left: position.left, top: position.top }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="min-w-0 gap-1">
        <div className="flex justify-between items-center">
          <h3 className="truncate text-sm font-bold text-neutral-900">{match.opponent}</h3>
          <MatchStatusBadge status={status} />
        </div>
        <p className="mt-1 text-xs font-semibold text-neutral-600">
          {formatLongDate(match.date)} - {formatClockTime(match.start_time)} -{" "}
          {formatClockTime(match.end_time)}
        </p>
      </div>

      <div className="mt-4 space-y-3">
        <div className="flex items-center gap-3 text-xs font-medium text-neutral-600">
          <MapPin className="h-4 w-4 shrink-0 text-neutral-400" />
          <a
            href={mapUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-w-0 items-center gap-1 font-semibold text-primary-700 underline-offset-2 hover:underline"
          >
            <span className="truncate">{t("openStadiumLocation")}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>
        </div>
        {detailRows.map(({ icon: Icon, label }) => (
          <div key={label} className="flex items-center gap-3 text-xs font-medium text-neutral-600">
            <Icon className="h-4 w-4 shrink-0 text-neutral-400" />
            <span className="min-w-0 truncate">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function googleMapsUrl(match: Match): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${match.latitude},${match.longitude}`
  )}`;
}

function getHoverPosition(element: HTMLElement): { left: number; top: number } {
  const rect = element.getBoundingClientRect();
  const popoverWidth = Math.min(320, window.innerWidth - 24);
  const estimatedHeight = 220;
  const gap = 12;
  const margin = 12;
  const fitsRight = rect.right + gap + popoverWidth <= window.innerWidth - margin;
  const fitsLeft = rect.left - gap - popoverWidth >= margin;
  const centeredLeft = rect.left + rect.width / 2 - popoverWidth / 2;
  const maxLeft = Math.max(margin, window.innerWidth - popoverWidth - margin);
  const left = fitsRight
    ? rect.right + gap
    : fitsLeft
      ? rect.left - popoverWidth - gap
      : clamp(centeredLeft, margin, maxLeft);
  const centeredTop = rect.top + rect.height / 2 - estimatedHeight / 2;
  const maxTop = Math.max(margin, window.innerHeight - estimatedHeight - margin);
  const top = clamp(centeredTop, margin, maxTop);

  return { left, top };
}

export function MatchScheduleSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white-50">
      <div className="border-b border-neutral-200 px-3 py-3 sm:px-4">
        <div className="h-4 w-36 animate-pulse rounded bg-neutral-100" />
        <div className="mt-2 h-3 w-24 animate-pulse rounded bg-neutral-100" />
      </div>
      <div className={cn(scheduleGridClass, "border-b border-neutral-200")}>
        <div className="border-r border-neutral-200" />
        {Array.from({ length: VISIBLE_DAY_COUNT }, (_, index) => (
          <div
            key={index}
            className={cn(
              "border-r border-neutral-200 px-2 py-2 last:border-r-0",
              dayColumnClasses[index]
            )}
          >
            <div className="mx-auto h-3 w-8 animate-pulse rounded bg-neutral-100" />
            <div className="mx-auto mt-2 h-7 w-14 animate-pulse rounded-md bg-neutral-100" />
          </div>
        ))}
      </div>
      <div className="h-[calc(100dvh-15.5rem)] min-h-96 overflow-hidden">
        <div className="relative" style={{ height: DAY_HEIGHT }}>
          {Array.from({ length: 8 }, (_, index) => (
            <div
              key={index}
              className={cn("absolute left-0 right-0", scheduleGridClass)}
              style={{ top: index * HOUR_HEIGHT }}
            >
              <div className="-translate-y-2 border-r border-neutral-200 pr-2 text-right">
                <div className="ml-auto h-3 w-8 animate-pulse rounded bg-neutral-100" />
              </div>
              {Array.from({ length: VISIBLE_DAY_COUNT }, (_, dayIndex) => (
                <div
                  key={dayIndex}
                  className={cn(
                    "h-px border-r border-t border-neutral-100 last:border-r-0",
                    dayColumnClasses[dayIndex]
                  )}
                />
              ))}
            </div>
          ))}
          <div className={cn("absolute inset-0", scheduleGridClass)}>
            <div className="border-r border-neutral-200" />
            {Array.from({ length: VISIBLE_DAY_COUNT }, (_, dayIndex) => (
              <div
                key={dayIndex}
                className={cn(
                  "relative border-r border-neutral-200 last:border-r-0",
                  dayColumnClasses[dayIndex]
                )}
              >
                {dayIndex === 0 ? (
                  <div className="absolute left-1.5 right-1.5 top-[7rem] h-28 animate-pulse rounded-lg bg-neutral-100" />
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function parseMatchDate(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  const parsed = new Date(year, month - 1, day);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function startOfDay(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function getCurrentMonthDays(value: Date): Date[] {
  const firstDay = new Date(value.getFullYear(), value.getMonth(), 1);
  const totalDays = new Date(value.getFullYear(), value.getMonth() + 1, 0).getDate();

  return Array.from({ length: totalDays }, (_, index) =>
    startOfDay(new Date(firstDay.getFullYear(), firstDay.getMonth(), index + 1))
  );
}

function getCalendarMonthCells(monthDays: Date[]): Array<Date | null> {
  const firstDay = monthDays[0];
  const leadingEmptyDays = firstDay ? (firstDay.getDay() + 6) % 7 : 0;
  const cellCount = Math.ceil((leadingEmptyDays + monthDays.length) / 7) * 7;

  return Array.from({ length: cellCount }, (_, index) => {
    const dayIndex = index - leadingEmptyDays;
    return monthDays[dayIndex] ?? null;
  });
}

function dateKey(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatMonthYear(value: Date): string {
  return value.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function formatWeekday(value: Date): string {
  return value.toLocaleDateString("en-US", { weekday: "long" });
}

function formatLongDate(value: string): string {
  return parseMatchDate(value).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric"
  });
}

function formatClockTime(value: string): string {
  const [hoursValue, minutes = "00"] = value.split(":");
  const hours = Number(hoursValue);
  if (Number.isNaN(hours)) {
    return value;
  }

  return `${String(hours).padStart(2, "0")}:${minutes}`;
}

function formatHour(hour: number): string {
  return hour === 0 ? "" : `${String(hour).padStart(2, "0")}:00`;
}

function timeToMinutes(value: string): number {
  const [hoursValue = "0", minutesValue = "0"] = value.split(":");
  const hours = Number(hoursValue);
  const minutes = Number(minutesValue);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return 0;
  }

  return Math.min(DAY_HOURS * 60, Math.max(0, hours * 60 + minutes));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
