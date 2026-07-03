import type { VehicleRequest } from "@/lib/types/vehicle-requests"

export type VehicleRequestOrigin = "shipper" | "carrier" | "internal"

type VehicleRequestOriginInput = Pick<VehicleRequest, "route" | "targets" | "responses" | "direction" | "items"> & {
  shipper_id?: number | null
}

export function getVehicleRequestOrigin(request?: VehicleRequestOriginInput | null): VehicleRequestOrigin {
  const source = request?.route?.source

  if (source === "carrier") {
    return "carrier"
  }

  const hasCarrierTarget = (request?.targets ?? []).some(
    (target) => typeof target?.carrier_id === "number" && target.carrier_id > 0
  )
  if (hasCarrierTarget) {
    return "carrier"
  }

  const hasCarrierResponse = (request?.responses ?? []).some(
    (response) => typeof response?.carrier_id === "number" && response.carrier_id > 0
  )
  if (hasCarrierResponse) {
    return "carrier"
  }

  const hasDispatchRouteKeyItems = (request?.items ?? []).some((item) => {
    const routeKey = typeof item?.route_key === "string" ? item.route_key.trim() : ""
    const hasDispatchId = typeof item?.dispatch_id === "number" && item.dispatch_id > 0
    const hasDispatchRouteKey = routeKey.startsWith("dispatch-")
    return hasDispatchId || hasDispatchRouteKey
  })
  if (hasDispatchRouteKeyItems) {
    return "carrier"
  }

  if (source === "shipper") {
    return "shipper"
  }

  if (request?.shipper_id) {
    return "shipper"
  }

  return "internal"
}

export function isShipperVehicleRequest(request?: VehicleRequestOriginInput | null) {
  return getVehicleRequestOrigin(request) === "shipper"
}

export function isCarrierVehicleRequest(request?: VehicleRequestOriginInput | null) {
  return getVehicleRequestOrigin(request) === "carrier"
}

export function getVehicleRequestOriginLabel(request?: VehicleRequestOriginInput | null) {
  const origin = getVehicleRequestOrigin(request)

  if (origin === "shipper") return "Shipper"
  if (origin === "carrier") return "Carrier"
  return "Internal"
}

export function matchesVehicleRequestOrigin(
  request: VehicleRequestOriginInput | null | undefined,
  originFilter?: VehicleRequestOrigin | "all"
) {
  if (!originFilter || originFilter === "all") {
    return true
  }

  const origin = getVehicleRequestOrigin(request)

  if (originFilter === "shipper") {
    return origin === "shipper" || origin === "internal"
  }

  return origin === originFilter
}
