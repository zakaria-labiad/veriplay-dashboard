import { AdministrativeUserDetailsPage } from "@/components/domains/settings/AdministrativeUserDetailsPage";

export default function AdministrativeUserDetails({
  params
}: {
  params: { userId: string };
}) {
  return <AdministrativeUserDetailsPage userId={Number(params.userId)} />;
}
