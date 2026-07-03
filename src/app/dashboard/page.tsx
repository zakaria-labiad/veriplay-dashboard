import { Suspense } from "react";

import { AdminDashboardPage } from "@/components/domains/dashboard/AdminDashboardPage";

export default function Page() {
  return (
    <Suspense>
      <AdminDashboardPage />
    </Suspense>
  );
}
