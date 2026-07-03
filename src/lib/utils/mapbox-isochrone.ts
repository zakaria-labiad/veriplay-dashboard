type IsochroneMode = "time" | "distance"

type IsochroneCenter = {
  lat: number
  lng: number
}

type FetchMapboxIsochroneInput = {
  center: IsochroneCenter
  value: number
  mode: IsochroneMode
  signal?: AbortSignal
}

type IsochroneFeature = GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>

type MapboxIsochroneResponse = GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon>

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN?.trim()
const MAPBOX_ISOCHRONE_BASE_URL = "https://api.mapbox.com/isochrone/v1/mapbox/driving"

export function isIsochroneGeometry(
  geometry: GeoJSON.Geometry | null | undefined
): geometry is GeoJSON.Polygon | GeoJSON.MultiPolygon {
  if (!geometry) {
    return false
  }

  return geometry.type === "Polygon" || geometry.type === "MultiPolygon"
}

export async function fetchMapboxIsochrone({
  center,
  value,
  mode,
  signal,
}: FetchMapboxIsochroneInput): Promise<IsochroneFeature> {
  if (!MAPBOX_TOKEN) {
    throw new Error("Mapbox token is missing. Configure NEXT_PUBLIC_MAPBOX_TOKEN.")
  }

  const contourParam = mode === "time" ? "contours_minutes" : "contours_meters"
  const query = new URLSearchParams({
    [contourParam]: String(value),
    polygons: "true",
    denoise: "1",
    access_token: MAPBOX_TOKEN,
  })

  const response = await fetch(
    `${MAPBOX_ISOCHRONE_BASE_URL}/${center.lng},${center.lat}?${query.toString()}`,
    { signal }
  )

  if (!response.ok) {
    const payload = await response.text()
    throw new Error(`Mapbox isochrone request failed (${response.status}): ${payload}`)
  }

  const payload = (await response.json()) as MapboxIsochroneResponse
  const feature = payload.features?.[0]

  if (!feature || !isIsochroneGeometry(feature.geometry)) {
    throw new Error("Mapbox isochrone response does not include a polygon geometry.")
  }

  return feature
}
