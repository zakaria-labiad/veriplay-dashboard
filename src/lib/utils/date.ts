import { format, parseISO } from "date-fns"

export const DATE_STORAGE_FORMAT = "yyyy-MM-dd"

export function parseDateValue(value?: string | null): Date | undefined {
  if (!value) {
    return undefined
  }

  try {
    const parsed = parseISO(value)
    return Number.isNaN(parsed.getTime()) ? undefined : parsed
  } catch {
    return undefined
  }
}

export function formatDateValue(date?: Date | null): string {
  if (!date) {
    return ""
  }

  try {
    return format(date, DATE_STORAGE_FORMAT)
  } catch {
    return ""
  }
}
