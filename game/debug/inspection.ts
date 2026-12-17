import { game } from '../engine.js';
import { currentSession } from '../gameplay/session.js';
import { KMH_PER_MPS } from '../player/config.js';
import { craftLimit } from '../player/movement.js';
import { DEFAULT_LANE_COUNT } from '../road/config.js';

export function inspectRun() {
    const session = currentSession();
    if (!session) return {};
    const { state, profile, report, requestedLaneCount } = session;
    const { player, progress, seeds, locationId } = state;
    const { laneCount, laneWidth, minLane, maxLane, width } = profile;
    return {
        started: progress.started, time: progress.time, distance: progress.distance,
        roadDistance: progress.roadDistance, speed: player.speed, x: player.x, hint: player.hintVisible,
        map: locationId,
        pace: {
            difficulty: state.difficulty,
            speedKmh: player.speed * KMH_PER_MPS,
            targetSpeedMps: state.pace.cruise,
        },
        seed: seeds.road, trafficSeed: seeds.traffic,
        requestedLaneCount: requestedLaneCount ?? DEFAULT_LANE_COUNT,
        laneCount, laneWidth, minLane, maxLane, width, craftLimit: craftLimit(profile),
        section: report.section, traffic: report.traffic, trafficGap: report.trafficGap,
        // Phaser's inspector lists up to 24 keys per object. Keep the report together.
        world: {
            fragments: report.fragments, allocated: report.allocated, meshSlots: report.meshSlots,
            objects: report.objects, lightsSent: game.lights.active, lightsAll: game.lights.all.length,
            lightsMax: game.lights.max, sections: report.sections, loaded: report.loaded,
            retired: report.retired, angle: report.angle, preparedThrough: report.preparedThrough, generated: report.generated,
        },
        safePassage: report.safePassage, trafficSpeeds: report.trafficSpeeds,
    };
}
