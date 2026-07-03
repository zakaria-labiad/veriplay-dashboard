import type { Match, MatchStatus } from "@/types/matches.types";

export function getMatchStatus(match: Match, now = new Date()): MatchStatus {
  const startAt = parseMatchDateTime(match.date, match.start_time);
  const endAt = parseMatchDateTime(match.date, match.end_time);

  if (!startAt || !endAt) {
    return match.status;
  }

  if (now.getTime() < startAt.getTime()) {
    return "Not yet";
  }
  if (now.getTime() < endAt.getTime()) {
    return "In progress";
  }
  return "Played";
}

function parseMatchDateTime(dateValue: string, timeValue: string): Date | null {
  const [yearValue, monthValue, dayValue] = dateValue.slice(0, 10).split("-");
  const [hourValue = "0", minuteValue = "0", secondValue = "0"] = timeValue.split(":");
  const year = Number(yearValue);
  const month = Number(monthValue);
  const day = Number(dayValue);
  const hour = Number(hourValue);
  const minute = Number(minuteValue);
  const second = Number(secondValue);

  if ([year, month, day, hour, minute, second].some(Number.isNaN)) {
    return null;
  }

  return new Date(year, month - 1, day, hour, minute, second);
}
