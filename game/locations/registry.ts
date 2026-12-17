import { nightCity } from './night-city/index.js';
import type { LocationDefinition } from './types.js';

export const locations = { night: nightCity } as const satisfies Record<string, LocationDefinition>;
export type LocationId = keyof typeof locations;
export const DEFAULT_LOCATION: LocationId = 'night';

export const LOCATION_IDS = Object.keys(locations) as LocationId[];

export function locationPreviewKey(id: LocationId) {
    return 'location-preview-' + id;
}
