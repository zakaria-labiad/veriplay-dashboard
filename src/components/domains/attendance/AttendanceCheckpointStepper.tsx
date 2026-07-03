"use client";

import { Check } from "lucide-react";

import type { Match } from "@/types/matches.types";
import { cn } from "@/utils/cn";
import {
  attendanceSteps,
  getAttendanceStepStatus,
  type AttendanceStepKey,
  type PlayerAttendanceState
} from "@/utils/attendanceWindows";

export function AttendanceCheckpointStepper({
  match,
  now,
  attendance,
  activeStep,
  onSelect
}: {
  match: Match;
  now: Date;
  attendance: PlayerAttendanceState | null;
  activeStep: AttendanceStepKey;
  onSelect: (step: AttendanceStepKey) => void;
}) {
  const stepStatuses = attendanceSteps.map((step) =>
    getAttendanceStepStatus({ match, step: step.key, now, attendance })
  );

  return (
    <div className="px-1 py-2">
      <div className="relative">
        <div className="absolute left-[16.666%] right-[16.666%] top-3 h-px bg-neutral-200" />
        {attendanceSteps.slice(0, -1).map((step, index) => {
          const isConnectorActive =
            stepStatuses[index] === "confirmed" || attendanceSteps[index + 1].key === activeStep;

          return (
            <div
              key={step.key}
              className={cn(
                "absolute top-3 h-px",
                isConnectorActive ? "bg-primary-500" : "bg-neutral-200"
              )}
              style={{
                left: `${16.666 + index * 33.333}%`,
                width: "33.333%"
              }}
            />
          );
        })}
        <div className="relative grid grid-cols-3">
          {attendanceSteps.map((step, index) => {
            const status = stepStatuses[index];
            const isActive = step.key === activeStep;
            const disabled = status === "locked";

            return (
              <button
                key={step.key}
                type="button"
                className={cn(
                  "flex min-w-0 flex-col items-center text-center focus-visible:outline-none",
                  disabled ? "cursor-not-allowed" : "cursor-pointer"
                )}
                disabled={disabled}
                onClick={() => onSelect(step.key)}
              >
                <span
                  className={cn(
                    "relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 bg-white-50 text-[10px] font-bold transition-colors",
                    status === "confirmed"
                      ? "border-primary-600 bg-primary-600 text-white-50"
                      : isActive
                        ? "border-primary-600 text-primary-700 ring-2 ring-primary-100"
                        : "border-primary-100 bg-primary-100 text-primary-400"
                  )}
                >
                  {status === "confirmed" ? <Check className="h-3.5 w-3.5" /> : null}
                </span>
                <span
                  className={cn(
                    "mt-3 text-sm font-semibold",
                    isActive ? "text-neutral-900" : "text-neutral-600"
                  )}
                >
                  {step.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
