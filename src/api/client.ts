import { env } from "@/config/env";
import { DEFAULT_LOCALE, getMessage, resolveLocale, type Locale, type Messages } from "@/i18n/config";
import arApiValidation from "@/i18n/messages/ar/api/validation.json";
import arCommonErrors from "@/i18n/messages/ar/common/errors.json";
import enApiValidation from "@/i18n/messages/en/api/validation.json";
import enCommonErrors from "@/i18n/messages/en/common/errors.json";
import frApiValidation from "@/i18n/messages/fr/api/validation.json";
import frCommonErrors from "@/i18n/messages/fr/common/errors.json";
import { getAccessToken } from "@/lib/auth/token-storage";
import { reportMonitoringError } from "@/lib/monitoring";

export type ApiError = {
  detail?: unknown;
  message?: unknown;
  error?: unknown;
};

const apiMessages: Record<Locale, Messages> = {
  fr: { api: { validation: frApiValidation }, common: { errors: frCommonErrors } },
  en: { api: { validation: enApiValidation }, common: { errors: enCommonErrors } },
  ar: { api: { validation: arApiValidation }, common: { errors: arCommonErrors } }
};

function formatFieldName(value: unknown): string | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  const field = String(value[value.length - 1]).replace(/[_-]+/g, " ");
  return field.charAt(0).toUpperCase() + field.slice(1);
}

function translate(key: string, fallback: string): string {
  const locale = resolveLocale();
  return (
    getMessage(apiMessages[locale], key) ??
    getMessage(apiMessages[DEFAULT_LOCALE], key) ??
    fallback
  );
}

function formatValidationMessage(message: string, fieldName: string | null): string {
  const subject = fieldName ?? translate("api.validation.thisField", "This field");
  const lessThanOrEqualMatch = message.match(/^Input should be less than or equal to (.+)$/i);
  if (lessThanOrEqualMatch) {
    return translate("api.validation.lessThanOrEqual", "{field} must be {value} or less.")
      .replace("{field}", subject)
      .replace("{value}", lessThanOrEqualMatch[1]);
  }

  const greaterThanOrEqualMatch = message.match(/^Input should be greater than or equal to (.+)$/i);
  if (greaterThanOrEqualMatch) {
    return translate("api.validation.greaterThanOrEqual", "{field} must be at least {value}.")
      .replace("{field}", subject)
      .replace("{value}", greaterThanOrEqualMatch[1]);
  }

  if (/^(field required|missing)$/i.test(message)) {
    return translate("api.validation.required", "{field} is required.").replace("{field}", subject);
  }

  if (/^Input should be a valid/i.test(message)) {
    return translate("api.validation.invalid", "{field} has an invalid value.").replace(
      "{field}",
      subject
    );
  }

  return message.endsWith(".") ? message : `${message}.`;
}

function formatErrorValue(value: unknown): string | null {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const message = formatErrorValue(item);
      if (message) {
        return message;
      }
    }
    return null;
  }

  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const message = formatErrorValue(record.message ?? record.msg ?? record.detail ?? record.error);
    if (message) {
      return formatValidationMessage(message, formatFieldName(record.loc));
    }

    for (const [key, item] of Object.entries(record)) {
      const itemMessage = formatErrorValue(item);
      if (itemMessage) {
        return formatValidationMessage(itemMessage, key.charAt(0).toUpperCase() + key.slice(1));
      }
    }
    return null;
  }

  return null;
}

function getErrorMessage(payload: ApiError, fallback: string): string {
  return (
    formatErrorValue(payload.detail) ??
    formatErrorValue(payload.message) ??
    formatErrorValue(payload.error) ??
    fallback
  );
}

export async function apiRequest<TResponse>(
  path: string,
  options: RequestInit = {}
): Promise<TResponse> {
  const headers = new Headers(options.headers);
  const token = getAccessToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const locale = resolveLocale();
  headers.set("Accept-Language", locale);
  headers.set("X-Language", locale);
  headers.set("X-Locale", locale);

  let response: Response;

  try {
    response = await fetch(`${env.apiBaseUrl}${path}`, {
      ...options,
      headers,
      cache: "no-store"
    });
  } catch (error) {
    reportMonitoringError(error, { source: "api", path, status: 0 });
    throw error;
  }

  if (!response.ok) {
    const requestFailed = translate("common.requestFailed", "Request failed");
    const payload = (await response.json().catch(() => ({ detail: requestFailed }))) as ApiError;
    const error = new Error(getErrorMessage(payload, response.statusText || requestFailed));
    reportMonitoringError(error, { source: "api", path, status: response.status });
    throw error;
  }

  if (response.status === 204) {
    return undefined as TResponse;
  }
  return (await response.json()) as TResponse;
}

export async function apiBlobRequest(
  path: string,
  options: RequestInit = {}
): Promise<Blob> {
  const headers = new Headers(options.headers);
  const token = getAccessToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const locale = resolveLocale();
  headers.set("Accept-Language", locale);
  headers.set("X-Language", locale);
  headers.set("X-Locale", locale);

  const response = await fetch(`${env.apiBaseUrl}${path}`, {
    ...options,
    headers,
    cache: "no-store"
  });
  if (!response.ok) {
    const requestFailed = translate("common.requestFailed", "Request failed");
    const payload = (await response.json().catch(() => ({ detail: requestFailed }))) as ApiError;
    throw new Error(getErrorMessage(payload, response.statusText || requestFailed));
  }
  return response.blob();
}
