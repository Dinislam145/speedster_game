import { currentSession, location } from '../gameplay/session.js';
import { STREAM } from '../road/config.js';
import { makeRoute } from '../road/generator.js';

const BEND = 96;

export function roadCheckpoint(name: string) {
    const session = currentSession();
    if (!session) return;
    if (name === 'bend') return BEND;
    if (name === 'wrap') return STREAM.behind + session.profile.fragmentLength - 1;
    if (name === 'left') {
        const route = makeRoute(session.state.seeds.road, session.profile);
        route.cover(BEND, BEND);
        const section = route.sectionFor(BEND);
        return (section.start + section.end) / 2;
    }
    const points = location.checkpoints;
    if (points && Object.hasOwn(points, name)) return points[name];
}
