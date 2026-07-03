import { getApiBaseUrl } from "@/lib/api-url"

const PLACEHOLDER_HOSTS = ["dicebear.com", "ui-avatars.com"]
const API_URL = getApiBaseUrl()

function resolveApiOrigin(): string | null {
  try {
    return new URL(API_URL).origin
  } catch {
    return null
  }
}

function isLocalHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname.endsWith(".test")
}

export function isPlaceholderImage(src?: string | null): boolean {
  if (!src) {
    return false
  }

  const normalized = src.toLowerCase()
  return PLACEHOLDER_HOSTS.some((host) => normalized.includes(host))
}

export function resolveImageSrc(src?: string | null): string | undefined {
  if (!src) {
    return undefined
  }

  const trimmed = src.trim()
  if (!trimmed || isPlaceholderImage(trimmed)) {
    return undefined
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    const apiOrigin = resolveApiOrigin()
    if (!apiOrigin) {
      return trimmed
    }

    try {
      const parsed = new URL(trimmed)
      const apiUrl = new URL(apiOrigin)

      if (isLocalHost(parsed.hostname) && parsed.origin !== apiUrl.origin) {
        return `${apiUrl.origin}${parsed.pathname}${parsed.search}${parsed.hash}`
      }
    } catch {
      return trimmed
    }

    return trimmed
  }

  const apiOrigin = resolveApiOrigin()
  if (!apiOrigin) {
    return trimmed
  }

  if (trimmed.startsWith("/")) {
    return `${apiOrigin}${trimmed}`
  }

  if (trimmed.startsWith("storage/")) {
    return `${apiOrigin}/${trimmed}`
  }

  return trimmed
}

export function getInitials(name?: string | null): string {
  const trimmed = name?.trim()
  if (!trimmed) {
    return "?"
  }

  const parts = trimmed.split(/\s+/)
  const initials = parts
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()

  return initials || trimmed[0]!.toUpperCase()
}
