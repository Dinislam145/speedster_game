export interface ModelMetrics {
    size: { x: number; y: number; z: number };
    fit: { cx: number; cz: number };
}
export type Catalog = ReadonlyMap<string, ModelMetrics>;
