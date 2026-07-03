"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarClock,
  ClipboardCheck,
  UserRoundSearch
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { routes } from "@/constants/routes";
import { useTranslations } from "@/providers/i18n-provider";
import type { PlayerAttention, ReviewQueueItem, UpcomingMatch } from "@/types/analytics.types";
import type { AttendanceStatus } from "@/types/attendance.types";
import type { MatchStatus } from "@/types/matches.types";
import { formatDate, formatDateTime, formatMatchTimeRange } from "@/utils/date";

export function DashboardOperations({
  reviewQueue,
  upcomingMatches,
  players
}: {
  reviewQueue: ReviewQueueItem[];
  upcomingMatches: UpcomingMatch[];
  players: PlayerAttention[];
}) {
  const t = useTranslations("dashboard.page");

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <OperationCard
        title={t("reviewQueue")}
        icon={ClipboardCheck}
        empty={reviewQueue.length === 0}
        emptyText={t("reviewQueueEmpty")}
        footerHref={`${routes.attendances}?status=Pending`}
        footerLabel={t("viewAllAttendances")}
        contentClassName="sm:grid-cols-2"
      >
        {reviewQueue.map((item) => (
          <Link
            key={item.attendance_id}
            href={`${routes.attendances}?record_id=${item.attendance_id}`}
            className="flex items-start justify-between gap-3 rounded-md border border-neutral-200 p-3 transition-colors hover:border-primary-200 hover:bg-primary-50"
          >
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-neutral-900">
                {item.player_name}
              </div>
              <div className="mt-0.5 truncate text-xs text-neutral-600">
                {item.opponent} · {t(item.checkpoint.toLowerCase())}
              </div>
              <div className="mt-1 text-xs text-neutral-500">
                {formatDateTime(item.timestamp)} · {item.calculated_distance.toFixed(0)}m
              </div>
            </div>
            <DashboardAttendanceStatusBadge status={item.validation_status} />
          </Link>
        ))}
      </OperationCard>

      <OperationCard
        title={t("matchReadiness")}
        icon={CalendarClock}
        empty={upcomingMatches.length === 0}
        emptyText={t("upcomingEmpty")}
        footerHref={routes.matches}
        footerLabel={t("viewAllMatches")}
        contentClassName="sm:grid-cols-2"
      >
        {upcomingMatches.slice(0, 4).map((match) => (
          <Link
            key={match.match_id}
            href={routes.matchDetails(match.match_id)}
            className="block rounded-md border border-neutral-200 p-3 transition-colors hover:border-primary-200 hover:bg-primary-50"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-neutral-900">
                  {match.opponent}
                </div>
                <div className="mt-0.5 text-xs text-neutral-600">
                  {formatDate(match.date)} ·{" "}
                  {formatMatchTimeRange(match.start_time, match.end_time)}
                </div>
              </div>
              <DashboardMatchStatusBadge status={match.status} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-neutral-600">
              <span>{match.manager_name ?? t("managerMissing")}</span>
              <span>·</span>
              <span>{t("activePlayersCount", { count: match.active_players })}</span>
            </div>
            {match.readiness_issues.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {match.readiness_issues.map((issue) => (
                  <Badge key={issue} tone="danger">
                    {t(issue)}
                  </Badge>
                ))}
              </div>
            ) : (
              <div className="mt-2">
                <Badge tone="success">{t("ready")}</Badge>
              </div>
            )}
          </Link>
        ))}
      </OperationCard>

      <OperationCard
        title={t("playersAttention")}
        icon={UserRoundSearch}
        empty={players.length === 0}
        emptyText={t("playersAttentionEmpty")}
        footerHref={routes.players}
        footerLabel={t("viewAllPlayers")}
        className="xl:col-span-2"
        contentClassName="sm:grid-cols-2 xl:grid-cols-4"
      >
        {players.map((player) => (
          <Link
            key={player.player_id}
            href={routes.playerDetails(player.player_id)}
            className="block rounded-md border border-neutral-200 p-3 transition-colors hover:border-primary-200 hover:bg-primary-50"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="truncate text-sm font-semibold text-neutral-900">
                {player.player_name}
              </div>
              <span className="text-sm font-semibold text-neutral-900">
                {player.completion_rate.toFixed(1)}%
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-200">
              <div
                className="h-full rounded-full bg-primary-600"
                style={{ width: `${Math.min(player.completion_rate, 100)}%` }}
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-neutral-600">
              <span>
                {t("submittedOfExpected", {
                  submitted: player.submitted_checkpoints,
                  expected: player.expected_checkpoints
                })}
              </span>
              {player.evidence_concerns > 0 ? (
                <span className="flex items-center gap-1 text-warning-700">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {t("concernsCount", { count: player.evidence_concerns })}
                </span>
              ) : null}
            </div>
          </Link>
        ))}
      </OperationCard>
    </div>
  );
}

function DashboardAttendanceStatusBadge({ status }: { status: AttendanceStatus }) {
  const t = useTranslations("dashboard.page");
  const tone = status === "Valid" ? "success" : status === "Suspicious" ? "warning" : "danger";
  const labels: Record<AttendanceStatus, string> = {
    Valid: t("validationValid"),
    Suspicious: t("validationSuspicious"),
    Rejected: t("validationRejected")
  };
  return <Badge tone={tone}>{labels[status]}</Badge>;
}

function DashboardMatchStatusBadge({ status }: { status: MatchStatus }) {
  const t = useTranslations("dashboard.page");
  const tone = status === "Played" ? "success" : status === "In progress" ? "warning" : "neutral";
  const labels: Record<MatchStatus, string> = {
    "Not yet": t("matchNotYet"),
    "In progress": t("matchInProgress"),
    Played: t("matchPlayed")
  };
  return <Badge tone={tone}>{labels[status]}</Badge>;
}

function OperationCard({
  title,
  icon: Icon,
  empty,
  emptyText,
  footerHref,
  footerLabel,
  className,
  contentClassName,
  children
}: {
  title: string;
  icon: typeof ClipboardCheck;
  empty: boolean;
  emptyText: string;
  footerHref: string;
  footerLabel: string;
  className?: string;
  contentClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={`flex h-full flex-col ${className ?? ""}`}>
      <CardHeader>
        <div className="flex items-center gap-3">
          <Icon className="h-5 w-5" />
          <CardTitle>{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {empty ? (
          <div className="flex flex-1 items-center justify-center text-center text-sm text-neutral-500">
            {emptyText}
          </div>
        ) : (
          <div className={`grid gap-2 ${contentClassName ?? ""}`}>{children}</div>
        )}
        <Link
          href={footerHref}
          className="mt-auto flex items-center justify-end gap-1 pt-4 text-sm font-medium text-primary-700 hover:text-primary-800"
        >
          {footerLabel}
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </CardContent>
    </Card>
  );
}
