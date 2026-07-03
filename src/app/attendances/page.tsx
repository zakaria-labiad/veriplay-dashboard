import { Suspense } from "react";

import { AdminAttendancesPage } from "@/components/domains/attendance/AdminAttendancesPage";

export default function Page() {
  return (
    <Suspense>
      <AdminAttendancesPage />
    </Suspense>
  );
}
