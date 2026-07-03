import type { VehicleHistoryPoint } from "@/lib/types/map"

export function decodePolyline(polyline: string, begin?: number, end?: number): VehicleHistoryPoint[] {
  if (!polyline) return []

  const coordinates: Array<[number, number]> = []
  let index = 0
  let lat = 0
  let lng = 0

  while (index < polyline.length) {
    let result = 0
    let shift = 0
    let byte: number
    do {
      byte = polyline.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20)
    const deltaLat = (result & 1) ? ~(result >> 1) : (result >> 1)
    lat += deltaLat

    result = 0
    shift = 0
    do {
      byte = polyline.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20)
    const deltaLng = (result & 1) ? ~(result >> 1) : (result >> 1)
    lng += deltaLng

    coordinates.push([lat * 1e-5, lng * 1e-5])
  }

  const total = coordinates.length
  const startTs = typeof begin === "number" ? begin : null
  const endTs = typeof end === "number" ? end : null
  const step = startTs !== null && endTs !== null && total > 1
    ? (endTs - startTs) / (total - 1)
    : null

  return coordinates.map(([latValue, lngValue], i) => ({
    lat: latValue,
    lng: lngValue,
    speed: 0,
    heading: 0,
    timestamp: step !== null && startTs !== null
      ? new Date((startTs + step * i) * 1000).toISOString()
      : new Date().toISOString(),
  }))
}
