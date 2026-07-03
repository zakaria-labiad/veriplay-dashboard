import { RoleMatchDetailsPage } from "@/components/domains/matches/RoleMatchDetailsPage";

export default function Page({ params }: { params: { matchId: string } }) {
  return <RoleMatchDetailsPage matchId={Number(params.matchId)} />;
}
