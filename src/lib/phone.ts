export function normalizePhoneNumber(value?: string | null) {
  if (!value) {
    return ""
  }

  const trimmedValue = value.trim()
  const hasPlusPrefix = trimmedValue.startsWith("+")
  const digitsOnly = trimmedValue.replace(/\D/g, "")

  if (!digitsOnly) {
    return ""
  }

  if (hasPlusPrefix) {
    return digitsOnly
  }

  const withoutLeadingZeros = digitsOnly.replace(/^0+/, "")

  return withoutLeadingZeros ? `212${withoutLeadingZeros}` : ""
}

export function formatPhoneNumberForInput(value?: string | null) {
  if (!value) {
    return ""
  }

  const digitsOnly = value.replace(/\D/g, "")

  if (!digitsOnly) {
    return ""
  }

  return `+${digitsOnly}`
}
