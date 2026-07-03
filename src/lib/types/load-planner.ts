export type BoundingBoxCm = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
};

export type CameraPreset = "isometric" | "top" | "front" | "side" | string;
export type ContainerSpec = Record<string, any>;
export type PalletTemplate = Record<string, any>;
export type PlannerDocument = Record<string, any> & {
  container: ContainerSpec;
  templates: PalletTemplate[];
  placements: PlacedPallet[];
};
export type PlannerSummary = Record<string, any>;
export type PlannerWarning = string;
export type PlacedPallet = Record<string, any>;
export type PlacementValidation = Record<string, any>;
