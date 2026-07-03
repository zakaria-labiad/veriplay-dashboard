import { toApiDate } from "@/utils/date";

const VISIBLE_DAY_COUNT = 7;
const TODAY_INDEX = Math.floor(VISIBLE_DAY_COUNT / 2);

function startOfDay(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function addDays(value: Date, days: number): Date {
  const next = new Date(value);
  next.setDate(value.getDate() + days);
  return next;
}

function startOfMonth(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), 1);
}

function endOfMonth(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth() + 1, 0);
}

export function getScheduleVisibleDays(today = new Date()): Date[] {
  const centeredToday = startOfDay(today);

  return Array.from({ length: VISIBLE_DAY_COUNT }, (_, index) =>
    addDays(centeredToday, index - TODAY_INDEX)
  );
}

export function scheduleDateRangeQuery(today = new Date()): {
  date_from: string;
  date_to: string;
} {
  const visibleDays = getScheduleVisibleDays(today);
  const firstVisibleDay = visibleDays[0];
  const lastVisibleDay = visibleDays[visibleDays.length - 1];
  const firstDay = new Date(
    Math.min(firstVisibleDay.getTime(), startOfMonth(today).getTime())
  );
  const lastDay = new Date(Math.max(lastVisibleDay.getTime(), endOfMonth(today).getTime()));

  return {
    date_from: toApiDate(firstDay),
    date_to: toApiDate(lastDay)
  };
}
