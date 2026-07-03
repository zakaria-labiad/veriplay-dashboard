export type VehicleHistoryPoint = {
  lat: number;
  lng: number;
  speed?: number;
  heading?: number;
  timestamp?: string;
};

export type VehicleDetails = Record<string, unknown>;
export type RouteStations = Record<string, unknown>;
export type VehicleTimelineMonitoringResponse = Record<string, unknown>;
