"use client";

import { useCallback } from "react";

import { ManagerMatchQrDialog } from "@/components/domains/matches/ManagerMatchQrDialog";
import { MatchDetailsPageSkeleton } from "@/components/domains/matches/MatchDetailsPageSkeleton";
import { MatchDetailsTabs } from "@/components/domains/matches/MatchDetailsTabs";
import { MatchStatusBadge } from "@/components/domains/matches/MatchStatusBadge";
import { matchesApi } from "@/api/matches/matches.api";
import { DetailPageHeader } from "@/components/shared/DetailPageHeader";
import { ErrorState } from "@/components/shared/ErrorState";
import { AppShell } from "@/components/layout/AppShell";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useCurrentMinute } from "@/hooks/useCurrentMinute";
import { useTranslations } from "@/providers/i18n-provider";
import type { User } from "@/types/users.types";
import { formatDate, formatMatchTimeRange } from "@/utils/date";
import { getMatchStatus } from "@/utils/matchStatus";

export function ManagerMatchDetailsPage({ matchId, user }: { matchId: number; user: User }) {
  const tCommon = useTranslations("common");
  const tMatches = useTranslations("matches");
  const match = useAsyncData(useCallback(() => matchesApi.get(matchId), [matchId]));
  const now = useCurrentMinute();

  return (
    <AppShell role="Manager" user={user}>
      {match.error ? (
        <ErrorState title={tMatches("unableToLoadMatch")} description={match.error} onRetry={match.reload} />
      ) : match.loading ? (
        <MatchDetailsPageSkeleton />
      ) : match.data ? (
        <div className="space-y-3">
          <DetailPageHeader
            title={match.data.opponent}
            facts={[
              { value: <MatchStatusBadge status={getMatchStatus(match.data, now)} /> },
              { label: tCommon("date"), value: formatDate(match.data.date) },
              {
                label: tMatches("time"),
                value: formatMatchTimeRange(match.data.start_time, match.data.end_time)
              },
              { label: tMatches("players"), value: match.data.players.length }
            ]}
            actions={<ManagerMatchQrDialog match={match.data} />}
          />
          <MatchDetailsTabs match={match.data} onRefresh={match.reload} />
        </div>
      ) : null}
    </AppShell>
  );
}
