import type { VehicleRequest, VehicleRequestItem } from "@/lib/types/vehicle-requests"

export type VehicleRequestRouteSummary = {
  key: string
  label: string
  order: number | null
}

export function getVehicleRequestItemRouteLabel(item: Pick<VehicleRequestItem, "route_name" | "route_order" | "route_id">) {
  if (item.route_name?.trim()) {
    return item.route_name.trim()
  }

  if (typeof item.route_order === "number") {
    return `Route #${item.route_order}`
  }

  if (typeof item.route_id === "number") {
    return `Route #${item.route_id}`
  }

  return null
}

export function getVehicleRequestRouteSummaries(request: Pick<VehicleRequest, "items">): VehicleRequestRouteSummary[] {
  const seen = new Set<string>()
  const routes: VehicleRequestRouteSummary[] = []

  for (const item of request.items ?? []) {
    if (typeof item.route_id !== "number") {
      continue
    }

    const label = getVehicleRequestItemRouteLabel(item)

    if (!label) {
      continue
    }

    const key = String(item.route_id)

    if (seen.has(key)) {
      continue
    }

    seen.add(key)
    routes.push({
      key,
      label,
      order: item.route_order ?? null,
    })
  }

  return routes.sort((left, right) => {
    if (left.order !== null && right.order !== null && left.order !== right.order) {
      return left.order - right.order
    }

    if (left.order !== null) {
      return -1
    }

    if (right.order !== null) {
      return 1
    }

    return left.label.localeCompare(right.label)
  })
}

export function formatVehicleRequestRouteSummary(
  request: Pick<VehicleRequest, "items">,
  maxVisibleRoutes = 2
) {
  const routes = getVehicleRequestRouteSummaries(request)

  if (routes.length === 0) {
    return "—"
  }

  if (routes.length <= maxVisibleRoutes) {
    return routes.map((route) => route.label).join(", ")
  }

  const visible = routes.slice(0, maxVisibleRoutes).map((route) => route.label).join(", ")
  return `${visible} +${routes.length - maxVisibleRoutes}`
}
