"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { LoadingView } from "@/components/shared/LoadingView";
import { roleHomeRoutes } from "@/constants/routes";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";

export default function HomePage() {
  const router = useRouter();
  const current = useCurrentUser();

  useEffect(() => {
    if (current.user) {
      router.replace(roleHomeRoutes[current.user.role.name]);
    }
  }, [current.user, router]);

  return <LoadingView />;
}
