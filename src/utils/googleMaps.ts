export type MapCoordinates = {
  latitude: number;
  longitude: number;
};

const COORDINATE_PAIR_PATTERN = /(-?\d{1,2}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)/;
const PLACE_COORDINATE_PATTERN = /\/place\/(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)(?:\/|$)/;
const PATH_COORDINATE_PATTERN = /@(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)/;
const DATA_COORDINATE_PATTERN = /!3d(-?\d{1,2}(?:\.\d+)?)[^!]*!4d(-?\d{1,3}(?:\.\d+)?)/;

function isGoogleMapsHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === "maps.app.goo.gl" || host === "goo.gl" || /(^|\.)google\.[a-z.]+$/.test(host);
}

function validCoordinates(latitude: number, longitude: number): MapCoordinates | null {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  return { latitude, longitude };
}

function parseCoordinatePair(value: string): MapCoordinates | null {
  const match = COORDINATE_PAIR_PATTERN.exec(value);
  return match ? validCoordinates(Number(match[1]), Number(match[2])) : null;
}

export function parseGoogleMapsCoordinates(value: string): MapCoordinates | null {
  let url: URL;

  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }

  if (url.protocol !== "https:" || !isGoogleMapsHost(url.hostname)) {
    return null;
  }

  for (const key of ["query", "q", "destination", "ll"]) {
    const coordinates = parseCoordinatePair(url.searchParams.get(key) ?? "");
    if (coordinates) {
      return coordinates;
    }
  }

  const decodedUrl = decodeURIComponent(url.toString());
  const dataMatch = DATA_COORDINATE_PATTERN.exec(decodedUrl);
  if (dataMatch) {
    return validCoordinates(Number(dataMatch[1]), Number(dataMatch[2]));
  }

  for (const pattern of [PLACE_COORDINATE_PATTERN, PATH_COORDINATE_PATTERN]) {
    const match = pattern.exec(decodedUrl);
    if (match) {
      return validCoordinates(Number(match[1]), Number(match[2]));
    }
  }

  return null;
}

export function googleMapsLocationUrl(coordinates: MapCoordinates): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${coordinates.latitude},${coordinates.longitude}`
  )}`;
}

export const googleMapsStadiumSearchUrl = "https://www.google.com/maps";
