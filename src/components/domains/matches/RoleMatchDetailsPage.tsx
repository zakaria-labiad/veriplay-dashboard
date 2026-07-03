"use client";

import { AdminMatchDetailsPage } from "@/components/domains/matches/AdminMatchDetailsPage";
import { ManagerMatchDetailsPage } from "@/components/domains/matches/ManagerMatchDetailsPage";
import { PlayerMatchDetailsPage } from "@/components/domains/matches/PlayerMatchDetailsPage";
import { MatchDetailsPageSkeleton } from "@/components/domains/matches/MatchDetailsPageSkeleton";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";

export function RoleMatchDetailsPage({ matchId }: { matchId: number }) {
  const current = useCurrentUser();

  if (current.loading || !current.user) {
    return <MatchDetailsPageSkeleton />;
  }

  switch (current.user.role.name) {
    case "Admin":
    case "SubAdmin":
      return <AdminMatchDetailsPage matchId={matchId} user={current.user} />;
    case "Manager":
      return <ManagerMatchDetailsPage matchId={matchId} user={current.user} />;
    case "Player":
      return <PlayerMatchDetailsPage matchId={matchId} user={current.user} />;
  }
}
