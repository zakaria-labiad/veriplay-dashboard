"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { authApi } from "@/api/auth/auth.api";
import { routes } from "@/constants/routes";
import { getAccessToken, clearTokens } from "@/lib/auth/token-storage";
import { reportMonitoringError } from "@/lib/monitoring";
import { useAppStore } from "@/lib/store";
import { useTranslations } from "@/providers/i18n-provider";

interface UserProviderProps {
  children: React.ReactNode;
}

export function UserProvider({ children }: UserProviderProps) {
  const router = useRouter();
  const setUser = useAppStore((state) => state.setUser);
  const clearAll = useAppStore((state) => state.clearAll);
  const t = useTranslations("common");
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;

    const loadUser = async () => {
      const token = getAccessToken();
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const user = await authApi.me();
        if (mounted) {
          setUser(user);
        }
      } catch (error) {
        reportMonitoringError(error, { source: "user_provider" });
        clearTokens();
        clearAll();
        router.replace(routes.login);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    void loadUser();

    return () => {
      mounted = false;
    };
  }, [clearAll, router, setUser]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center" suppressHydrationWarning>
        <div className="text-sm text-muted-foreground" suppressHydrationWarning>
          {t("loading")}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
