import { game } from '../engine.js';
import type { RoadReader, RoadSample } from '../road/types.js';
import { CAMERA_LOOK_AHEAD, CAMERA_DISTANCE, CAMERA_PITCH, CAMERA_LAG,
    DEBUG_TOP_DOWN_CAMERA, TOP_DOWN_CAMERA_DISTANCE, TOP_DOWN_CAMERA_PITCH } from './config.js';

export function createCamera() {
    game.rig.pan = false;
    game.rig.drag = false;
    if (DEBUG_TOP_DOWN_CAMERA) game.rig.maxPitch = TOP_DOWN_CAMERA_PITCH;
    game.rig.pitch = DEBUG_TOP_DOWN_CAMERA ? TOP_DOWN_CAMERA_PITCH : CAMERA_PITCH;
    game.rig.yaw = Math.PI;
    game.rig.distance = DEBUG_TOP_DOWN_CAMERA ? TOP_DOWN_CAMERA_DISTANCE : CAMERA_DISTANCE;
    game.rig.focus(0, 1, -CAMERA_LOOK_AHEAD);
    let cameraX = 0;
    return (road: RoadReader, here: RoadSample, distance: number, x: number, dt: number) => {
        const turn = road.sampleRoad(distance + CAMERA_LOOK_AHEAD).heading - here.heading;
        game.rig.yaw = DEBUG_TOP_DOWN_CAMERA ? Math.PI : Math.PI + turn;
        const desired = x * 0.91;
        cameraX += (desired - cameraX) * (1 - Math.exp(-CAMERA_LAG * dt));
        // Keep the ship visible even when a pointer crosses the screen in one tick.
        cameraX = Math.max(x - 1.45, Math.min(x + 1.45, cameraX));
        game.rig.focus(DEBUG_TOP_DOWN_CAMERA ? 0 : cameraX, 1, -CAMERA_LOOK_AHEAD);
        return turn;
    };
}
