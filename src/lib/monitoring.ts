export type MonitoringLevel = "info" | "warning" | "error";

export type MonitoringEvent = {
  name: string;
  level: MonitoringLevel;
  properties?: Record<string, unknown>;
  timestamp: string;
};

const MONITORING_ENDPOINT = process.env.NEXT_PUBLIC_MONITORING_ENDPOINT;
const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://eu.i.posthog.com";

function sendJson(url: string, payload: unknown) {
  if (typeof window === "undefined") {
    return;
  }

  const body = JSON.stringify(payload);

  if (navigator.sendBeacon) {
    navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));
    return;
  }

  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true
  }).catch(() => undefined);
}

export function captureMonitoringEvent(
  name: string,
  properties?: Record<string, unknown>,
  level: MonitoringLevel = "info"
) {
  const event: MonitoringEvent = {
    name,
    level,
    properties,
    timestamp: new Date().toISOString()
  };

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("veriplay:monitoring", { detail: event }));
  }

  if (MONITORING_ENDPOINT) {
    sendJson(MONITORING_ENDPOINT, event);
  }

  if (POSTHOG_KEY) {
    sendJson(`${POSTHOG_HOST.replace(/\/$/, "")}/capture/`, {
      api_key: POSTHOG_KEY,
      event: name,
      properties: {
        ...properties,
        level,
        timestamp: event.timestamp,
        $current_url: typeof window !== "undefined" ? window.location.href : undefined
      }
    });
  }

  if (process.env.NODE_ENV === "development") {
    const method = level === "error" ? "error" : level === "warning" ? "warn" : "debug";
    console[method]("[monitoring]", name, properties ?? {});
  }
}

export function reportMonitoringError(error: unknown, context?: Record<string, unknown>) {
  const message = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;

  captureMonitoringEvent(
    "error",
    {
      message,
      stack,
      ...context
    },
    "error"
  );
}
