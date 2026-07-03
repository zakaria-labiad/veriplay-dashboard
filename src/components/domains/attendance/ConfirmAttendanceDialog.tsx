"use client";

import { useEffect, useMemo, useState } from "react";
import { ClipboardCheck } from "lucide-react";

import { AttendanceCheckpointStepper } from "@/components/domains/attendance/AttendanceCheckpointStepper";
import { AttendanceConfirmationForm } from "@/components/domains/attendance/AttendanceConfirmationForm";
import { AttendanceCountdownBanner } from "@/components/domains/attendance/AttendanceCountdownBanner";
import { AttendanceSuccessAnimation } from "@/components/domains/attendance/AttendanceSuccessAnimation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { useTranslations } from "@/providers/i18n-provider";
import type { AttendanceRecord } from "@/types/attendance.types";
import type { Match } from "@/types/matches.types";
import {
  attendanceSteps,
  getAttendanceStepStatus,
  getNextActionableStep,
  getNextTargetDate,
  type AttendanceStepKey,
  type PlayerAttendanceState
} from "@/utils/attendanceWindows";

export function ConfirmAttendanceDialog({
  match,
  attendance,
  onConfirmed
}: {
  match: Match;
  attendance: PlayerAttendanceState | null;
  onConfirmed?: () => void;
}) {
  const t = useTranslations("attendance.confirm");
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [localAttendance, setLocalAttendance] = useState<PlayerAttendanceState>(() =>
    normalizeAttendance(attendance)
  );
  const [activeStep, setActiveStep] = useState<AttendanceStepKey>(() =>
    getNextActionableStep({ match, now: new Date(), attendance })
  );
  const [successStep, setSuccessStep] = useState<AttendanceStepKey | null>(null);
  const effectiveAttendance = useMemo(
    () => mergeAttendance(attendance, localAttendance),
    [attendance, localAttendance]
  );
  const activeDefinition =
    attendanceSteps.find((step) => step.key === activeStep) ?? attendanceSteps[0];
  const activeStatus = getAttendanceStepStatus({
    match,
    step: activeStep,
    now,
    attendance: effectiveAttendance
  });
  const target = getNextTargetDate({ match, step: activeStep, now });
  const canSubmit = activeStatus === "open" && !successStep;
  const showWaitingTimer = activeStatus === "upcoming" && !successStep;
  const blockedMessage =
    activeStatus === "upcoming"
      ? t("notOpenYet", { stepLabel: activeDefinition.label })
      : activeStatus === "confirmed"
        ? t("alreadyConfirmed", { stepLabel: activeDefinition.label })
        : activeStatus === "locked"
          ? t("unavailable", { stepLabel: activeDefinition.label })
          : t("windowClosed", { stepLabel: activeDefinition.label });

  useEffect(() => {
    setLocalAttendance(normalizeAttendance(attendance));
  }, [attendance]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    setActiveStep(getNextActionableStep({ match, now: new Date(), attendance: effectiveAttendance }));
  }, [effectiveAttendance, match, open]);

  useEffect(() => {
    if (!open || successStep || (activeStatus !== "confirmed" && activeStatus !== "missed")) {
      return;
    }

    const nextStep = getNextActionableStep({ match, now, attendance: effectiveAttendance });
    if (nextStep !== activeStep) {
      setActiveStep(nextStep);
    }
  }, [activeStatus, activeStep, effectiveAttendance, match, now, open, successStep]);

  useEffect(() => {
    if (!successStep) {
      return;
    }

    const timer = window.setTimeout(() => setSuccessStep(null), 1800);
    return () => window.clearTimeout(timer);
  }, [successStep]);

  function handleOpenChange(isOpen: boolean) {
    setOpen(isOpen);
    if (isOpen) {
      const openedAt = new Date();
      setNow(openedAt);
      setActiveStep(
        getNextActionableStep({ match, now: openedAt, attendance: effectiveAttendance })
      );
    } else {
      setSuccessStep(null);
    }
  }

  function handleConfirmed(record: AttendanceRecord) {
    const confirmedStep = keyForCheckpoint(record.checkpoint);
    setLocalAttendance((current) => ({ ...current, [confirmedStep]: record }));
    setSuccessStep(confirmedStep);
    onConfirmed?.();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <ClipboardCheck className="h-4 w-4" />
          {t("button")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto">
        {showWaitingTimer ? (
          <div className="space-y-8 py-4">
            <AttendanceCheckpointStepper
              match={match}
              now={now}
              attendance={effectiveAttendance}
              activeStep={activeStep}
              onSelect={setActiveStep}
            />
            <AttendanceCountdownBanner step={activeStep} target={target} now={now} mode="opens" />
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{t("title")}</DialogTitle>
            </DialogHeader>

            <div className="mt-5 space-y-5">
              <AttendanceCheckpointStepper
                match={match}
                now={now}
                attendance={effectiveAttendance}
                activeStep={activeStep}
                onSelect={setActiveStep}
              />

              {successStep ? (
                <AttendanceSuccessAnimation label={labelForStep(successStep)} />
              ) : activeStatus === "confirmed" ? (
                <div className="rounded-md border border-success-100 bg-success-50 px-4 py-3 text-sm font-medium text-success-800">
                  {t("alreadyConfirmed", { stepLabel: activeDefinition.label })}
                </div>
              ) : activeStatus === "missed" ? (
                <div className="rounded-md border border-danger-100 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-800">
                  {t("windowClosed", { stepLabel: activeDefinition.label })}
                </div>
              ) : (
                <AttendanceConfirmationForm
                  key={activeStep}
                  step={activeDefinition}
                  canSubmit={canSubmit}
                  submittingLabel={t("confirmStep", { stepLabel: activeDefinition.label })}
                  blockedMessage={blockedMessage}
                  onConfirmed={handleConfirmed}
                />
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function normalizeAttendance(attendance: PlayerAttendanceState | null): PlayerAttendanceState {
  return {
    start: attendance?.start ?? null,
    middle: attendance?.middle ?? null,
    end: attendance?.end ?? null
  };
}

function mergeAttendance(
  source: PlayerAttendanceState | null,
  local: PlayerAttendanceState
): PlayerAttendanceState {
  return {
    start: source?.start ?? local.start,
    middle: source?.middle ?? local.middle,
    end: source?.end ?? local.end
  };
}

function keyForCheckpoint(checkpoint: AttendanceRecord["checkpoint"]): AttendanceStepKey {
  if (checkpoint === "Middle") {
    return "middle";
  }
  if (checkpoint === "End") {
    return "end";
  }
  return "start";
}

function labelForStep(step: AttendanceStepKey): string {
  return step === "start" ? "Start" : step === "middle" ? "Middle" : "End";
}
