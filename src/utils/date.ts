export type DateValue = Date | string | number | null | undefined;

const DISPLAY_DATE_PATTERN = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const API_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/;

function validDateParts(year: number, month: number, day: number): boolean {
  const candidate = new Date(Date.UTC(year, month - 1, day));
  return (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day
  );
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function apiDateParts(value: string): [number, number, number] | null {
  const match = API_DATE_PATTERN.exec(value.trim());
  if (!match) {
    return null;
  }

  const [, yearValue, monthValue, dayValue] = match;
  const year = Number(yearValue);
  const month = Number(monthValue);
  const day = Number(dayValue);
  return validDateParts(year, month, day) ? [year, month, day] : null;
}

export function parseDisplayDate(value: string): Date | null {
  const match = DISPLAY_DATE_PATTERN.exec(value.trim());
  if (!match) {
    return null;
  }

  const [, dayValue, monthValue, yearValue] = match;
  const year = Number(yearValue);
  const month = Number(monthValue);
  const day = Number(dayValue);
  return validDateParts(year, month, day) ? new Date(year, month - 1, day) : null;
}

export function isValidDisplayDate(value: string): boolean {
  return parseDisplayDate(value) !== null;
}

export function formatDate(value: DateValue): string {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  if (typeof value === "string") {
    const displayDate = parseDisplayDate(value);
    if (displayDate) {
      return value.trim();
    }

    const parts = apiDateParts(value);
    if (parts) {
      const [year, month, day] = parts;
      return `${pad(day)}/${pad(month)}/${year}`;
    }

    return "";
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export function formatDateTime(value: DateValue): string {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return `${formatDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatTime(value: DateValue): string {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatMatchTime(value: string): string {
  const [hours = "", minutes = ""] = value.split(":");
  if (!hours || !minutes) {
    return value;
  }
  return `${hours.padStart(2, "0")}:${minutes.padStart(2, "0")}`;
}

export function formatMatchTimeRange(startTime: string, endTime: string): string {
  return `${formatMatchTime(startTime)} - ${formatMatchTime(endTime)}`;
}

export function toApiDate(value: Date | string): string {
  if (typeof value === "string") {
    const parts = apiDateParts(value);
    if (parts) {
      const [year, month, day] = parts;
      return `${year}-${pad(month)}-${pad(day)}`;
    }

    const displayDate = parseDisplayDate(value);
    if (displayDate) {
      return `${displayDate.getFullYear()}-${pad(displayDate.getMonth() + 1)}-${pad(
        displayDate.getDate()
      )}`;
    }

    throw new Error("Enter a valid date in DD/MM/YYYY format.");
  }

  const date = value;
  if (Number.isNaN(date.getTime())) {
    throw new Error("Enter a valid date in DD/MM/YYYY format.");
  }
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromApiDate(value: DateValue): string {
  return formatDate(value);
}
