export const GARAGES = ['depot_closed', 'depot_left', 'depot_middle', 'depot_outer', 'depot_all'] as const;
export const TOWERS = ['prism', 'spire'] as const;
export const MODELS = ['arcade', ...TOWERS, ...GARAGES] as const;
export const FRONTAGES = {
    retail: ['arcade', 'arcade', 'prism', 'garage'],
    residential: ['prism', 'spire', 'arcade'],
    industrial: ['garage', 'garage', 'prism'],
} as const;

export type Building = (typeof MODELS)[number];
export const LOT_GAP = 1.2;
export const MIN_LOT_SCALE = 0.75;
export const GARAGE_THRESHOLD = 4.54;
export const GARAGE_PROP_CLEARANCE = 0.06;
export const GARAGE_FLOOR = 0.18;
export const GARAGE_PROP_YAW = [Math.PI / 4, Math.PI / 2];
export const NIGHT_ROWS = [{ offset: 0, scale: 1 }, { offset: 23, scale: 1 }, { offset: 44, scale: 1.25 }];
export const BACKGROUND_BUILDING_SIDE = 1;
