const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN

type StaticMapOptions = {
    width: number
    height: number
    padding?: number
    strokeColor?: string
    strokeWidth?: number
    fillColor?: string
    fillOpacity?: number
}

type LocationStaticMapOptions = {
    width: number
    height: number
    zoom?: number
}

export function getZoneStaticMapUrl(
    geometry: GeoJSON.Polygon | null | undefined,
    options: StaticMapOptions
): string | null {
    if (!geometry || !MAPBOX_TOKEN) {
        return null
    }

    try {
        const {
            width,
            height,
            padding = 50,
            strokeColor = "2563eb", // blue-600
            strokeWidth = 2,
            fillColor = "3b82f6", // blue-500
            fillOpacity = 0.2,
        } = options

        // Create a simplified Feature for the overlay
        const overlay = {
            type: "Feature",
            properties: {
                "stroke": `#${strokeColor}`,
                "stroke-width": strokeWidth,
                "fill": `#${fillColor}`,
                "fill-opacity": fillOpacity,
            },
            geometry: geometry,
        }

        // URL encode the GeoJSON
        // We need to verify coordinates are valid numbers and not too precise to save URL space
        // But for a start, simply stringify and encode should work for simple zones
        const geojsonStr = JSON.stringify(overlay)
        const encodedGeojson = encodeURIComponent(geojsonStr)

        // Using "auto" for viewport adaptation
        const url = `https://api.mapbox.com/styles/v1/mapbox/outdoors-v12/static/geojson(${encodedGeojson})/auto/${width}x${height}@2x?padding=${padding}&access_token=${MAPBOX_TOKEN}&logo=false&attribution=false`

        return url
    } catch (error) {
        console.error("Failed to generate static map URL", error)
        return null
    }
}

export function getLocationStaticMapUrl(
    lat: number | null | undefined,
    lng: number | null | undefined,
    options: LocationStaticMapOptions
): string | null {
    if (lat == null || lng == null || !MAPBOX_TOKEN) {
        return null
    }

    const { width, height, zoom = 14 } = options
    const markerColor = "2563eb"
    const marker = `pin-s+${markerColor}(${lng},${lat})`

    return `https://api.mapbox.com/styles/v1/mapbox/outdoors-v12/static/${marker}/${lng},${lat},${zoom}/` +
        `${width}x${height}@2x?access_token=${MAPBOX_TOKEN}&logo=false&attribution=false`
}
