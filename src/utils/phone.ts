const MOROCCAN_COUNTRY_CODE = "+212";
const MOROCCAN_LOCAL_MOBILE_PATTERN = /^0[67]\d{8}$/;

export function toLocalPhoneNumber(phoneNumber?: string | null): string {
  if (!phoneNumber) {
    return "";
  }

  return phoneNumber.replace(/^\+212(?=[67]\d{8}$)/, "0");
}

export function formatPhoneNumber(phoneNumber?: string | null): string {
  return toLocalPhoneNumber(phoneNumber) || "-";
}

export function toApiPhoneNumber(phoneNumber?: string | null): string | null {
  if (!phoneNumber) {
    return null;
  }

  return MOROCCAN_LOCAL_MOBILE_PATTERN.test(phoneNumber)
    ? `${MOROCCAN_COUNTRY_CODE}${phoneNumber.slice(1)}`
    : phoneNumber;
}
