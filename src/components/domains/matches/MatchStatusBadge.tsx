"use client";

import { Badge } from "@/components/ui/badge";
import { useTranslations } from "@/providers/i18n-provider";
import type { MatchStatus } from "@/types/matches.types";

const tones: Record<MatchStatus, "neutral" | "success" | "warning"> = {
  "Not yet": "neutral",
  "In progress": "warning",
  Played: "success"
};

export function MatchStatusBadge({ status }: { status: MatchStatus }) {
  const t = useTranslations("matches.statuses");
  const labels: Record<MatchStatus, string> = {
    "Not yet": t("notYet"),
    "In progress": t("inProgress"),
    Played: t("played")
  };

  return <Badge tone={tones[status]}>{labels[status]}</Badge>;
}
