import { DEFAULT_DIFFICULTY, type Difficulty } from '../player/config.js';
import { createDrivePace } from '../player/movement.js';
import type { LocationId } from '../locations/registry.js';

export function createRun(locationId: LocationId, road: number, traffic: number, rolling: boolean,
    difficulty: Difficulty = DEFAULT_DIFFICULTY) {
    const pace = createDrivePace(difficulty);
    return {
        locationId, difficulty, pace,
        seeds: { road, traffic },
        progress: { started: !rolling, time: 0, distance: 0, roadDistance: 0, startDistance: 0 },
        player: { x: 0, speed: pace.rolling, hintVisible: true },
    };
}

export type RunState = ReturnType<typeof createRun>;
