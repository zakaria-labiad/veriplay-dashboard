declare namespace GeoJSON {
  type Position = number[];

  interface Geometry {
    type: string;
    coordinates?: unknown;
  }

  interface Polygon extends Geometry {
    type: "Polygon";
    coordinates: Position[][];
  }

  interface MultiPolygon extends Geometry {
    type: "MultiPolygon";
    coordinates: Position[][][];
  }

  interface Feature<TGeometry extends Geometry = Geometry> {
    type: "Feature";
    geometry: TGeometry;
    properties?: Record<string, unknown> | null;
  }

  interface FeatureCollection<TGeometry extends Geometry = Geometry> {
    type: "FeatureCollection";
    features: Array<Feature<TGeometry>>;
  }
}
