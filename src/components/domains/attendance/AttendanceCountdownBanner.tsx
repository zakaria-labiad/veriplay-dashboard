"use client";

import type { AttendanceStepKey } from "@/utils/attendanceWindows";
import { formatCountdown } from "@/utils/attendanceWindows";
import { useTranslations } from "@/providers/i18n-provider";

export function AttendanceCountdownBanner({
  step,
  target,
  now,
  mode
}: {
  step: AttendanceStepKey;
  target: Date | null;
  now: Date;
  mode: "opens" | "closes";
}) {
  const tAttendance = useTranslations("attendance");
  const tCommon = useTranslations("common");
  const checkpointLabel = labelForStep(step, tCommon);
  const actionLabel = tAttendance(mode === "opens" ? "opens" : "closes");
  const compactCountdown = formatCompactCountdown(target, now);

  return (
    <div className="flex min-h-[16rem] flex-col items-center justify-center px-4 py-8 text-center">
      <div className="text-sm font-semibold uppercase text-neutral-500">
        {tAttendance("countdownHeading", { checkpoint: checkpointLabel, action: actionLabel })}
      </div>
      <div
        className="mt-4 font-mono text-5xl font-bold leading-none text-neutral-900"
        aria-label={tAttendance("countdownAria", {
          checkpoint: checkpointLabel,
          action: actionLabel,
          time: formatCountdown(target, now)
        })}
      >
        {compactCountdown}
      </div>
      {target ? (
        <div className="mt-4 text-sm font-medium text-neutral-600">
          {tAttendance(mode === "opens" ? "opensAt" : "closesAt", {
            time: formatClock(target)
          })}
        </div>
      ) : null}
    </div>
  );
}

function formatCompactCountdown(target: Date | null, now: Date): string {
  if (!target) {
    return "0:00";
  }

  const totalSeconds = Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 1000));
  return formatDuration(totalSeconds);
}

function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function labelForStep(step: AttendanceStepKey, tCommon: (key: string) => string): string {
  return tCommon(step);
}

function formatClock(value: Date): string {
  return `${String(value.getHours()).padStart(2, "0")}:${String(value.getMinutes()).padStart(
    2,
    "0"
  )}`;
}
