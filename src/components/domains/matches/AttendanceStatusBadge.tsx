"use client";

import { Badge } from "@/components/ui/badge";
import { useTranslations } from "@/providers/i18n-provider";
import type { AttendanceStatus } from "@/types/attendance.types";

export function AttendanceStatusBadge({ status }: { status?: AttendanceStatus | null }) {
  const t = useTranslations("attendance.statuses");

  if (!status) {
    return <Badge>{t("missing")}</Badge>;
  }
  const tone = status === "Valid" ? "success" : status === "Suspicious" ? "warning" : "danger";
  const labels: Record<AttendanceStatus, string> = {
    Valid: t("valid"),
    Suspicious: t("suspicious"),
    Rejected: t("rejected")
  };

  return <Badge tone={tone}>{labels[status]}</Badge>;
}
