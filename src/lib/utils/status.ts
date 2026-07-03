const WORD_BOUNDARY_REGEX = /([a-z0-9])([A-Z])/g
const NON_WORD_REGEX = /[^a-z0-9]+/gi

function capitalize(word: string) {
  return word.charAt(0).toUpperCase() + word.slice(1)
}

export function normalizeStatusKey(value?: string | null, fallback = "unknown") {
  if (!value) {
    return fallback
  }

  const lastSegment = value.split(".").pop() ?? value
  const snakeCase = lastSegment
    .replace(WORD_BOUNDARY_REGEX, "$1_$2")
    .replace(NON_WORD_REGEX, "_")
    .replace(/_{2,}/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase()

  return snakeCase || fallback
}

export function formatStatusLabel(value?: string | null, fallback = "—") {
  const normalized = normalizeStatusKey(value, "")
  if (!normalized) {
    return fallback
  }

  return normalized
    .split("_")
    .filter(Boolean)
    .map(capitalize)
    .join(" ")
}
