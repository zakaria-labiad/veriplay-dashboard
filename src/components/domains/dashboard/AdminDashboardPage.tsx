"use client";

import { useCallback, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CalendarX2,
  CheckCircle2,
  ClipboardList,
  RefreshCw,
  ShieldAlert
} from "lucide-react";

import { analyticsApi } from "@/api/analytics/analytics.api";
import { DashboardCharts } from "@/components/domains/dashboard/DashboardCharts";
import {
  DashboardDateRange,
  type DashboardRangePreset
} from "@/components/domains/dashboard/DashboardDateRange";
import { DashboardOperations } from "@/components/domains/dashboard/DashboardOperations";
import { AppShell } from "@/components/layout/AppShell";
import { ErrorState } from "@/components/shared/ErrorState";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/constants/routes";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { administrativeRoles } from "@/constants/roles";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useTranslations } from "@/providers/i18n-provider";
import type { AdminDashboardAnalytics, AnalyticsDateRange } from "@/types/analytics.types";
import { formatDate, formatDateTime, toApiDate } from "@/utils/date";

const PRESET_DAYS = {
  "7d": 7,
  "30d": 30,
  "90d": 90
} as const;

function presetRange(preset: keyof typeof PRESET_DAYS): AnalyticsDateRange {
  const dateTo = new Date();
  const dateFrom = new Date(dateTo);
  dateFrom.setDate(dateFrom.getDate() - (PRESET_DAYS[preset] - 1));
  return {
    date_from: toApiDate(dateFrom),
    date_to: toApiDate(dateTo)
  };
}

function validApiDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00`);
  return !Number.isNaN(parsed.getTime());
}

export function AdminDashboardPage() {
  const current = useCurrentUser(administrativeRoles);
  const t = useTranslations("dashboard.page");
  const searchParams = useSearchParams();
  const router = useRouter();
  const presetParam = searchParams.get("range");
  const preset: DashboardRangePreset =
    presetParam === "7d" || presetParam === "90d" || presetParam === "custom" ? presetParam : "30d";
  const range = useMemo<AnalyticsDateRange>(() => {
    const dateFrom = searchParams.get("date_from");
    const dateTo = searchParams.get("date_to");
    if (validApiDate(dateFrom) && validApiDate(dateTo) && dateFrom <= dateTo) {
      return { date_from: dateFrom, date_to: dateTo };
    }
    return presetRange(preset === "custom" ? "30d" : preset);
  }, [preset, searchParams]);
  const analytics = useAsyncData(useCallback(() => analyticsApi.adminDashboard(range), [range]));

  const updateRange = useCallback(
    (nextPreset: DashboardRangePreset, nextRange: AnalyticsDateRange) => {
      const params = new URLSearchParams({
        range: nextPreset,
        date_from: nextRange.date_from,
        date_to: nextRange.date_to
      });
      router.replace(`${routes.dashboard}?${params.toString()}`, { scroll: false });
    },
    [router]
  );

  useEffect(() => {
    if (
      !searchParams.has("range") ||
      !searchParams.has("date_from") ||
      !searchParams.has("date_to")
    ) {
      updateRange("30d", presetRange("30d"));
    }
  }, [searchParams, updateRange]);

  return (
    <AppShell role={current.user?.role.name ?? "Admin"} user={current.user}>
      <div className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <h1 className="text-2xl font-semibold text-neutral-900">{t("title")}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <DashboardDateRange
              range={range}
              preset={preset}
              onPresetChange={(nextPreset) => updateRange(nextPreset, presetRange(nextPreset))}
              onCustomChange={(nextRange) => updateRange("custom", nextRange)}
            />
            <Button
              type="button"
              size="icon"
              variant="secondary"
              disabled={analytics.loading}
              aria-label={t("refresh")}
              onClick={analytics.reload}
            >
              <RefreshCw className={analytics.loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            </Button>
          </div>
        </div>

        {analytics.error ? (
          <ErrorState
            title={t("unableToLoad")}
            description={analytics.error}
            onRetry={analytics.reload}
          />
        ) : analytics.data ? (
          <DashboardContent data={analytics.data} />
        ) : (
          <DashboardSkeleton />
        )}
      </div>
    </AppShell>
  );
}

function DashboardContent({ data }: { data: AdminDashboardAnalytics }) {
  const t = useTranslations("dashboard.page");
  const cards = [
    {
      label: t("pendingReviews"),
      value: String(data.summary.pending_reviews),
      helper: t("urgentReviews", { count: data.summary.urgent_reviews }),
      icon: ClipboardList,
      iconClass: "bg-warning-50 text-warning-700"
    },
    {
      label: t("matchesNeedSetup"),
      value: String(data.summary.matches_needing_setup),
      helper: null,
      icon: CalendarX2,
      iconClass: "bg-info-50 text-info-700"
    },
    {
      label: t("completionRate"),
      value: `${data.summary.attendance_completion_rate.toFixed(1)}%`,
      helper: t("submittedCheckpoints", {
        submitted: data.summary.submitted_checkpoints,
        expected: data.summary.expected_checkpoints
      }),
      icon: CheckCircle2,
      iconClass: "bg-success-50 text-success-700"
    },
    {
      label: t("evidenceConcernRate"),
      value: String(data.summary.evidence_concerns),
      helper: t("evidenceRate", {
        rate: data.summary.evidence_concern_rate.toFixed(1)
      }),
      icon: ShieldAlert,
      iconClass: "bg-danger-50 text-danger-700"
    }
  ];

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
        <span>
          {formatDate(data.period.date_from)} – {formatDate(data.period.date_to)}
        </span>
        <span aria-hidden="true">·</span>
        <span>{t("clubPlayers", { count: data.club_snapshot.active_players })}</span>
        <span aria-hidden="true">·</span>
        <span>{t("clubManagers", { count: data.club_snapshot.active_managers })}</span>
        <span className="sr-only">
          {t("updatedAt", { value: formatDateTime(data.generated_at) })}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardContent className="flex items-start justify-between gap-4 p-5">
              <div>
                <div className="text-sm font-medium text-neutral-600">{card.label}</div>
                <div className="mt-2 text-3xl font-semibold text-neutral-900">{card.value}</div>
                {card.helper ? (
                  <div className="mt-1 text-xs text-neutral-500">{card.helper}</div>
                ) : null}
              </div>
              <div className={`rounded-lg p-2.5 ${card.iconClass}`}>
                <card.icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <DashboardOperations
        reviewQueue={data.review_queue}
        upcomingMatches={data.upcoming_matches}
        players={data.players_needing_attention}
      />
      <DashboardCharts data={data} />
    </>
  );
}

function DashboardSkeleton() {
  const t = useTranslations("dashboard.page");

  return (
    <div className="space-y-4" aria-label={t("loading")}>
      <Skeleton className="h-4 w-72" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-32 w-full" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-[460px] w-full" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-[390px] w-full" />
        ))}
      </div>
    </div>
  );
}
