"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MoreVertical, Pencil, Trash2 } from "lucide-react";

import { MatchForm } from "@/components/domains/matches/MatchForm";
import { MatchDetailsPageSkeleton } from "@/components/domains/matches/MatchDetailsPageSkeleton";
import { MatchDetailsTabs } from "@/components/domains/matches/MatchDetailsTabs";
import { MatchStatusBadge } from "@/components/domains/matches/MatchStatusBadge";
import { matchesApi } from "@/api/matches/matches.api";
import { usersApi } from "@/api/users/users.api";
import { DetailPageHeader } from "@/components/shared/DetailPageHeader";
import { ErrorState } from "@/components/shared/ErrorState";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useCurrentMinute } from "@/hooks/useCurrentMinute";
import { routes } from "@/constants/routes";
import { useTranslations } from "@/providers/i18n-provider";
import type { User } from "@/types/users.types";
import { formatDate, formatMatchTimeRange } from "@/utils/date";
import { getMatchStatus } from "@/utils/matchStatus";

export function AdminMatchDetailsPage({ matchId, user }: { matchId: number; user: User }) {
  const router = useRouter();
  const tCommon = useTranslations("common");
  const tMatches = useTranslations("matches");
  const match = useAsyncData(useCallback(() => matchesApi.get(matchId), [matchId]));
  const now = useCurrentMinute();
  const users = useAsyncData(useCallback(() => usersApi.list({ role_name: "Manager" }), []));
  const managers = useMemo(
    () => users.data?.filter((user) => user.role.name === "Manager") ?? [],
    [users.data]
  );
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const matchStatus = match.data ? getMatchStatus(match.data, now) : null;
  const isPlayed = matchStatus === "Played";

  async function deleteMatch() {
    if (!match.data || !window.confirm(tMatches("deleteConfirm"))) {
      return;
    }
    if (isPlayed) {
      setActionError("Played matches cannot be edited or deleted");
      return;
    }

    setDeleting(true);
    setActionError(null);
    try {
      await matchesApi.delete(match.data.id);
      router.push(routes.matches);
    } catch (deleteError) {
      setActionError(deleteError instanceof Error ? deleteError.message : tMatches("unableToDelete"));
      setDeleting(false);
    }
  }

  return (
    <AppShell role={user.role.name === "SubAdmin" ? "SubAdmin" : "Admin"} user={user}>
      {match.error ? (
        <ErrorState title={tMatches("unableToLoadMatch")} description={match.error} onRetry={match.reload} />
      ) : match.loading ? (
        <MatchDetailsPageSkeleton />
      ) : match.data ? (
        <div className="space-y-3">
          <DetailPageHeader
            title={match.data.opponent}
            facts={[
              { value: <MatchStatusBadge status={matchStatus ?? match.data.status} /> },
              { label: tCommon("date"), value: formatDate(match.data.date) },
              {
                label: tMatches("time"),
                value: formatMatchTimeRange(match.data.start_time, match.data.end_time)
              },
              { label: tMatches("players"), value: match.data.players.length }
            ]}
            actions={
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-neutral-500 hover:text-primary-700"
                    aria-label={tMatches("openActions")}
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-40">
                  <DropdownMenuItem
                    disabled={users.loading || isPlayed}
                    onSelect={() => setEditing(true)}
                  >
                    <Pencil className="h-4 w-4" />
                    {tCommon("edit")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-danger-700 focus:bg-danger-50 focus:text-danger-700"
                    disabled={deleting || isPlayed}
                    onSelect={deleteMatch}
                  >
                    <Trash2 className="h-4 w-4" />
                    {tCommon("delete")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            }
          />
          {actionError ? <div className="text-sm text-danger-700">{actionError}</div> : null}
          <div>
            <MatchDetailsTabs
              match={match.data}
              canAssignPlayers={!isPlayed}
              canReviewAttendance
              onAssigned={match.reload}
              onRefresh={match.reload}
            />
          </div>
          <Dialog open={editing} onOpenChange={setEditing}>
            <DialogContent className="max-w-3xl">
              <DialogTitle>{tMatches("updateTitle")}</DialogTitle>
              <div className="mt-4">
                <MatchForm
                  managers={managers}
                  match={match.data}
                  onSaved={() => {
                    setEditing(false);
                    match.reload();
                  }}
                />
              </div>
            </DialogContent>
          </Dialog>
        </div>
      ) : null}
    </AppShell>
  );
}
