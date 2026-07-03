"use client";

import { useCallback } from "react";

import { matchesApi } from "@/api/matches/matches.api";
import { ConfirmAttendanceDialog } from "@/components/domains/attendance/ConfirmAttendanceDialog";
import { MatchDetailsPageSkeleton } from "@/components/domains/matches/MatchDetailsPageSkeleton";
import { MatchDetailsTabs } from "@/components/domains/matches/MatchDetailsTabs";
import { MatchStatusBadge } from "@/components/domains/matches/MatchStatusBadge";
import { AppShell } from "@/components/layout/AppShell";
import { DetailPageHeader } from "@/components/shared/DetailPageHeader";
import { ErrorState } from "@/components/shared/ErrorState";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useCurrentMinute } from "@/hooks/useCurrentMinute";
import { useTranslations } from "@/providers/i18n-provider";
import type { User } from "@/types/users.types";
import { formatDate, formatMatchTimeRange } from "@/utils/date";
import { getMatchStatus } from "@/utils/matchStatus";

export function PlayerMatchDetailsPage({ matchId, user }: { matchId: number; user: User }) {
  const tCommon = useTranslations("common");
  const tMatches = useTranslations("matches");
  const match = useAsyncData(useCallback(() => matchesApi.get(matchId), [matchId]));
  const playerMatches = useAsyncData(
    useCallback(() => matchesApi.forPlayer(user.id), [user.id])
  );
  const now = useCurrentMinute();
  const status = match.data ? getMatchStatus(match.data, now) : null;
  const attendance =
    playerMatches.data?.find((playerMatch) => playerMatch.match.id === matchId)?.attendance ?? null;

  return (
    <AppShell role="Player" user={user}>
      {match.error ? (
        <ErrorState title={tMatches("unableToLoadMatch")} description={match.error} onRetry={match.reload} />
      ) : match.loading ? (
        <MatchDetailsPageSkeleton />
      ) : match.data ? (
        <div className="space-y-3">
          <DetailPageHeader
            title={tMatches("versusTitle", { opponent: match.data.opponent })}
            facts={[
              { value: <MatchStatusBadge status={status ?? match.data.status} /> },
              { label: tCommon("date"), value: formatDate(match.data.date) },
              {
                label: tMatches("time"),
                value: formatMatchTimeRange(match.data.start_time, match.data.end_time)
              },
              { label: tMatches("players"), value: match.data.players.length }
            ]}
            actions={
              status === "Played" ? null : (
                <ConfirmAttendanceDialog
                  match={match.data}
                  attendance={attendance}
                  onConfirmed={playerMatches.reload}
                />
              )
            }
          />
          <MatchDetailsTabs match={match.data} showAttendanceTab={false} onRefresh={match.reload} />
        </div>
      ) : null}
    </AppShell>
  );
}
