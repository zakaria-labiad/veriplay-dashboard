"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { authApi } from "@/api/auth/auth.api";
import { roleHomeRoutes, routes } from "@/constants/routes";
import { clearTokens } from "@/lib/auth/token-storage";
import { useAppStore } from "@/lib/store";
import { captureMonitoringEvent, reportMonitoringError } from "@/lib/monitoring";
import type { RoleName } from "@/types/auth.types";
import type { User } from "@/types/users.types";

type UserState = {
  user: User | null;
  loading: boolean;
  error: string | null;
};

export function useCurrentUser(requiredRole?: RoleName | readonly RoleName[]) {
  const router = useRouter();
  const setUser = useAppStore((store) => store.setUser);
  const clearAll = useAppStore((store) => store.clearAll);
  const [state, setState] = useState<UserState>({ user: null, loading: true, error: null });

  useEffect(() => {
    let mounted = true;
    authApi
      .me()
      .then((user) => {
        if (!mounted) {
          return;
        }
        const hasRequiredRole =
          !requiredRole ||
          (Array.isArray(requiredRole)
            ? requiredRole.includes(user.role.name)
            : user.role.name === requiredRole);

        if (!hasRequiredRole) {
          captureMonitoringEvent("role_redirect", {
            actualRole: user.role.name,
            requiredRole: Array.isArray(requiredRole) ? requiredRole.join(",") : requiredRole
          });
          router.replace(roleHomeRoutes[user.role.name]);
          return;
        }
        setUser(user);
        setState({ user, loading: false, error: null });
      })
      .catch((error: Error) => {
        clearTokens();
        clearAll();
        reportMonitoringError(error, { source: "current_user" });
        setState({ user: null, loading: false, error: error.message });
        router.replace(routes.login);
      });
    return () => {
      mounted = false;
    };
  }, [clearAll, requiredRole, router, setUser]);

  return state;
}
