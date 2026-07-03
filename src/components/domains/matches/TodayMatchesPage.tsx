"use client";

import { useCallback } from "react";

import { matchesApi } from "@/api/matches/matches.api";
import {
  MatchScheduleSkeleton,
  MobileMatchTimeline
} from "@/components/domains/matches/MobileMatchTimeline";
import { AppShell } from "@/components/layout/AppShell";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingView } from "@/components/shared/LoadingView";
import { routes } from "@/constants/routes";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useTranslations } from "@/providers/i18n-provider";
import { scheduleDateRangeQuery } from "@/utils/scheduleWindow";

const todayRoles = ["Manager", "Player"] as const;

export function TodayMatchesPage() {
  const current = useCurrentUser(todayRoles);
  const tMatches = useTranslations("matches");
  const role = current.user?.role.name;
  const matches = useAsyncData(
    useCallback(() => {
      if (role === "Manager") {
        return matchesApi.managerToday(scheduleDateRangeQuery());
      }

      if (role === "Player") {
        return matchesApi.playerToday(scheduleDateRangeQuery());
      }

      return Promise.resolve([]);
    }, [role])
  );

  if (current.loading || (role !== "Manager" && role !== "Player")) {
    return <LoadingView />;
  }

  return (
    <AppShell role={role} user={current.user}>
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold text-neutral-900">{tMatches("todayTitle")}</h1>
        <div>
          {matches.error ? (
            <ErrorState
              title={tMatches("unableToLoad")}
              description={matches.error}
              onRetry={matches.reload}
            />
          ) : matches.loading ? (
            <MatchScheduleSkeleton />
          ) : matches.data ? (
            <MobileMatchTimeline
              matches={matches.data}
              basePath={routes.matches}
              emptyTitle={role === "Player" ? tMatches("noMatchToday") : tMatches("noMatchesToday")}
            />
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}
