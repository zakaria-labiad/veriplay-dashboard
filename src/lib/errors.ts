export function isNotFoundError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false
  }

  const status = (error as { status?: number }).status
  return status === 404
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== "object") {
    return fallback
  }

  const message = (error as { message?: string }).message
  return typeof message === "string" && message.trim() ? message : fallback
}
