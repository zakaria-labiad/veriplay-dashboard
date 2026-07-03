export type VehicleRequestItem = {
  route_id?: number | null;
  route_name?: string | null;
  route_order?: number | null;
  route_key?: string | null;
  dispatch_id?: number | null;
};

export type VehicleRequest = {
  items?: VehicleRequestItem[] | null;
  route?: {
    source?: "shipper" | "carrier" | "internal" | string | null;
  } | null;
  targets?: Array<{ carrier_id?: number | null }> | null;
  responses?: Array<{ carrier_id?: number | null }> | null;
  direction?: string | null;
  shipper_id?: number | null;
};
