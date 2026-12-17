export const KMH_PER_MPS = 3.6;
export const ROLLING_SPEED_KMH = 20;
export const ACCEL_TIME = 2;

export const DIFFICULTIES = {
    easy: { label: 'Лёгкий', speedMps: 45 },
    medium: { label: 'Средний', speedMps: 55 },
    hard: { label: 'Тяжёлый', speedMps: 60 },
} as const;
export type Difficulty = keyof typeof DIFFICULTIES;
export const DIFFICULTY_ORDER = ['easy', 'medium', 'hard'] as const satisfies readonly Difficulty[];
export const DEFAULT_DIFFICULTY: Difficulty = 'medium';

export const CRAFT_BODY = { halfWidth: 1, halfLength: 4.13 / 2 };
export const SIDE_MARGIN = 0.30;
export const EDGE_GEOMETRY_ALLOWANCE = 0.30;

export const STEERING_METRES_PER_HALF_SCREEN = 10;
export const PLAYER_MODEL = { key: 'kestrel', url: 'assets/kestrel.glb' } as const;
