import type { AttendanceRecord } from "@/types/attendance.types";
import type { Checkpoint, Match } from "@/types/matches.types";

export type AttendanceStepKey = "start" | "middle" | "end";
export type AttendanceStepStatus = "confirmed" | "open" | "upcoming" | "missed" | "locked";

export type AttendanceStepDefinition = {
  key: AttendanceStepKey;
  checkpoint: Checkpoint;
  label: string;
};

export type AttendanceWindowBounds = {
  opensAt: Date;
  closesAt: Date;
};

export type PlayerAttendanceState = {
  start: AttendanceRecord | null;
  middle: AttendanceRecord | null;
  end: AttendanceRecord | null;
};

const MINUTE_MS = 60_000;
export const attendanceSteps: AttendanceStepDefinition[] = [
  { key: "start", checkpoint: "Start", label: "Start" },
  { key: "middle", checkpoint: "Middle", label: "Middle" },
  { key: "end", checkpoint: "End", label: "End" }
];

export function getAttendanceWindow(
  match: Match,
  step: AttendanceStepKey
): AttendanceWindowBounds | null {
  const startAt = parseMatchDateTime(match.date, match.start_time);
  const endAt = parseMatchDateTime(match.date, match.end_time);

  if (!startAt || !endAt) {
    return null;
  }

  if (step === "start") {
    return createWindow(startAt, match.windows.start.opens, match.windows.start.closes);
  }

  if (step === "middle") {
    return createWindow(startAt, match.windows.middle.opens, match.windows.middle.closes);
  }

  return createWindow(endAt, match.windows.end.opens, match.windows.end.closes);
}

export function getAttendanceStepStatus({
  match,
  step,
  now,
  attendance
}: {
  match: Match;
  step: AttendanceStepKey;
  now: Date;
  attendance: PlayerAttendanceState | null;
}): AttendanceStepStatus {
  if (attendance?.[step]) {
    return "confirmed";
  }

  const window = getAttendanceWindow(match, step);
  if (!window) {
    return "locked";
  }

  const nowTime = now.getTime();
  if (nowTime < window.opensAt.getTime()) {
    return "upcoming";
  }
  if (nowTime > window.closesAt.getTime()) {
    return "missed";
  }
  return "open";
}

export function getNextActionableStep({
  match,
  now,
  attendance
}: {
  match: Match;
  now: Date;
  attendance: PlayerAttendanceState | null;
}): AttendanceStepKey {
  const pendingSteps = attendanceSteps.filter((step) => !attendance?.[step.key]);
  const openStep = pendingSteps.find(
    (step) => getAttendanceStepStatus({ match, step: step.key, now, attendance }) === "open"
  );
  if (openStep) {
    return openStep.key;
  }

  const upcomingStep = pendingSteps.find(
    (step) => getAttendanceStepStatus({ match, step: step.key, now, attendance }) === "upcoming"
  );
  if (upcomingStep) {
    return upcomingStep.key;
  }

  for (let index = pendingSteps.length - 1; index >= 0; index -= 1) {
    const step = pendingSteps[index];
    if (getAttendanceStepStatus({ match, step: step.key, now, attendance }) === "missed") {
      return step.key;
    }
  }

  return "end";
}

export function getNextTargetDate({
  match,
  step,
  now
}: {
  match: Match;
  step: AttendanceStepKey;
  now: Date;
}): Date | null {
  const window = getAttendanceWindow(match, step);
  if (!window) {
    return null;
  }

  if (now.getTime() < window.opensAt.getTime()) {
    return window.opensAt;
  }

  if (now.getTime() <= window.closesAt.getTime()) {
    return window.closesAt;
  }

  return null;
}

export function formatCountdown(target: Date | null, now: Date): string {
  if (!target) {
    return "00:00";
  }

  const totalSeconds = Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }

  return `${pad(minutes)}:${pad(seconds)}`;
}

export function formatWindowTime(window: AttendanceWindowBounds | null): string {
  if (!window) {
    return "Unavailable";
  }

  return `${formatClock(window.opensAt)} - ${formatClock(window.closesAt)}`;
}

function createWindow(baseDate: Date, opens: number, closes: number): AttendanceWindowBounds {
  return {
    opensAt: new Date(baseDate.getTime() + opens * MINUTE_MS),
    closesAt: new Date(baseDate.getTime() + closes * MINUTE_MS)
  };
}

function parseMatchDateTime(dateValue: string, timeValue: string): Date | null {
  const [yearValue, monthValue, dayValue] = dateValue.slice(0, 10).split("-");
  const [hourValue = "0", minuteValue = "0", secondValue = "0"] = timeValue.split(":");
  const parts = [yearValue, monthValue, dayValue, hourValue, minuteValue, secondValue].map(Number);

  if (parts.some(Number.isNaN)) {
    return null;
  }

  const [year, month, day, hour, minute, second] = parts;
  return new Date(year, month - 1, day, hour, minute, second);
}

function formatClock(value: Date): string {
  return `${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}
