import { UserDetailsPage } from "@/components/domains/users/UserDetailsPage";

export default function Page({ params }: { params: { userId: string } }) {
  return <UserDetailsPage role="Manager" userId={Number(params.userId)} />;
}
