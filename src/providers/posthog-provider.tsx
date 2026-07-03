"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { captureMonitoringEvent, reportMonitoringError } from "@/lib/monitoring";

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  React.useEffect(() => {
    captureMonitoringEvent("$pageview", {
      pathname,
      search: searchParams?.toString() ?? "",
      url: typeof window !== "undefined" ? window.location.href : undefined
    });
  }, [pathname, searchParams]);

  React.useEffect(() => {
    const onUnhandledError = (event: ErrorEvent) => {
      reportMonitoringError(event.error ?? event.message, { source: "window.error" });
    };
    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      reportMonitoringError(event.reason, { source: "unhandledrejection" });
    };

    window.addEventListener("error", onUnhandledError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);

    return () => {
      window.removeEventListener("error", onUnhandledError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
    };
  }, []);

  return <>{children}</>;
}
