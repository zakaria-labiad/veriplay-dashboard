"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTranslations } from "@/providers/i18n-provider";
import { cn } from "@/utils/cn";
import { captureMonitoringEvent } from "@/lib/monitoring";

export type Alert = {
  id?: string | number;
  type?: string | null;
  title?: string | null;
  message?: string | null;
  severity?: "info" | "success" | "warning" | "error" | string | null;
};

export type GpsAlertCategory = "speed" | "geofence" | "fuel_drain" | "fuel_reconciliation";
export type ToastVariant = "info" | "success" | "warning" | "error";

export type ToastAlert = {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
};

type ToastInput = Omit<ToastAlert, "id" | "variant"> & {
  id?: string;
  variant?: ToastVariant;
};

type AlertContextValue = {
  alerts: ToastAlert[];
  notify: (alert: ToastInput) => string;
  dismiss: (id: string) => void;
};

const AlertContext = React.createContext<AlertContextValue | null>(null);

export const GPS_ALERT_CATEGORIES: GpsAlertCategory[] = [
  "speed",
  "geofence",
  "fuel_drain",
  "fuel_reconciliation"
];

function normalizeType(type: unknown): string {
  return typeof type === "string" ? type.trim().toLowerCase() : "";
}

function createAlertId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `alert-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function AlertProvider({ children }: { children: React.ReactNode }) {
  const [alerts, setAlerts] = React.useState<ToastAlert[]>([]);
  const t = useTranslations("alerts");

  const dismiss = React.useCallback((id: string) => {
    setAlerts((current) => current.filter((alert) => alert.id !== id));
  }, []);

  const notify = React.useCallback(
    (input: ToastInput) => {
      const id = input.id ?? createAlertId();
      const alert: ToastAlert = {
        id,
        title: input.title,
        description: input.description,
        variant: input.variant ?? "info"
      };

      setAlerts((current) => [alert, ...current.filter((item) => item.id !== id)].slice(0, 4));
      captureMonitoringEvent("ui_alert", {
        title: alert.title,
        variant: alert.variant,
        description: alert.description
      }, alert.variant === "error" ? "error" : alert.variant === "warning" ? "warning" : "info");

      window.setTimeout(() => dismiss(id), 6000);
      return id;
    },
    [dismiss]
  );

  React.useEffect(() => {
    const onAlert = (event: Event) => {
      const detail = (event as CustomEvent<ToastInput>).detail;
      if (detail?.title) {
        notify(detail);
      }
    };

    window.addEventListener("veriplay:alert", onAlert);
    return () => window.removeEventListener("veriplay:alert", onAlert);
  }, [notify]);

  const value = React.useMemo(() => ({ alerts, notify, dismiss }), [alerts, dismiss, notify]);

  return (
    <AlertContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-3 top-3 z-50 flex w-[calc(100vw-1.5rem)] max-w-sm flex-col gap-2 sm:right-4 sm:top-4">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-lg border bg-white-50 p-3 text-sm shadow-lg",
              alert.variant === "error" && "border-danger-200 text-danger-900",
              alert.variant === "warning" && "border-warning-200 text-warning-900",
              alert.variant === "success" && "border-success-200 text-success-900",
              alert.variant === "info" && "border-info-200 text-info-900"
            )}
            role={alert.variant === "error" ? "alert" : "status"}
          >
            <AlertIcon variant={alert.variant} />
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{alert.title}</div>
              {alert.description ? (
                <div className="mt-0.5 text-neutral-600">{alert.description}</div>
              ) : null}
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-6 w-6 shrink-0"
              aria-label={t("dismiss")}
              onClick={() => dismiss(alert.id)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </AlertContext.Provider>
  );
}

function AlertIcon({ variant }: { variant: ToastVariant }) {
  if (variant === "success") {
    return <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-700" />;
  }
  if (variant === "warning") {
    return <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-700" />;
  }
  if (variant === "error") {
    return <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-700" />;
  }
  return <Info className="mt-0.5 h-4 w-4 shrink-0 text-info-700" />;
}

export function useAlerts() {
  const context = React.useContext(AlertContext);
  if (!context) {
    throw new Error("useAlerts must be used within AlertProvider");
  }

  return context;
}

export function notifyAlert(alert: ToastInput) {
  if (typeof window === "undefined") {
    return "";
  }

  const id = alert.id ?? createAlertId();
  window.dispatchEvent(new CustomEvent("veriplay:alert", { detail: { ...alert, id } }));
  return id;
}

export function resolveGpsAlertCategory(alert: Pick<Alert, "type">): GpsAlertCategory | null {
  const type = normalizeType(alert.type);
  if (type === "overspeeding") {
    return "speed";
  }
  if (type === "geofence_in" || type === "geofence_out") {
    return "geofence";
  }
  if (type === "fuel_drain" || type === "refuel") {
    return "fuel_drain";
  }
  if (type === "fuel_reconciliation") {
    return "fuel_reconciliation";
  }

  return null;
}

export function getGpsAlertTypeFilters(category: GpsAlertCategory): NonNullable<Alert["type"]>[] {
  switch (category) {
    case "speed":
      return ["overspeeding"];
    case "geofence":
      return ["geofence_in", "geofence_out"];
    case "fuel_drain":
      return ["fuel_drain", "refuel"];
    case "fuel_reconciliation":
      return ["fuel_reconciliation"];
  }
}
