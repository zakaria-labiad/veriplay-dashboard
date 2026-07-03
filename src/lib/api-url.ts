const DEFAULT_API_BASE_URL = "http://localhost:8000/api/v0"

function normalizeVersionedApiPath(pathname: string): string {
  const normalizedPathname = pathname.replace(/\/+$/, "")

  if (normalizedPathname === "/v0" || normalizedPathname === "/v1") {
    return `/api${normalizedPathname}`
  }

  return normalizedPathname || "/api/v0"
}

export function getApiBaseUrl(): string {
  return normalizeApiBaseUrl(process.env.NEXT_PUBLIC_API_URL)
}

export function normalizeApiBaseUrl(rawValue?: string | null): string {
  const normalizedValue = rawValue?.trim()
  if (!normalizedValue) {
    return DEFAULT_API_BASE_URL
  }

  try {
    const parsedUrl = new URL(normalizedValue)
    parsedUrl.pathname = normalizeVersionedApiPath(parsedUrl.pathname)
    return parsedUrl.toString().replace(/\/+$/, "")
  } catch {
    return DEFAULT_API_BASE_URL
  }
}

export function getApiBaseUrlFromEnv(): string {
  return normalizeApiBaseUrl(process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL)
}
