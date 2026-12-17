import { routeHash } from '../../../utils/hash.js';
import { DISTRICTS, type District } from '../data/districts.js';

type Environment = { district: District; seed: number; remaining: number };

export function createDistricts(seed: number) {
    const lead: Environment = { district: 'retail', seed: routeHash(seed ^ 0x3c6ef372), remaining: 1 };
    const recent = new Map<number, Environment>();

    function environmentAt(id: number, previous?: Environment): Environment {
        const value = routeHash(seed ^ Math.imul(id + 1, 0x6d2b79f5));
        if (id === 0) return { district: 'retail', seed: value, remaining: 2 + (value % 3) };
        if (previous && previous.remaining > 1)
            return {
                district: previous.district,
                seed: value,
                remaining: previous.remaining - 1,
            };
        const alternatives = DISTRICTS.filter((district) => district !== previous?.district);
        return {
            district: alternatives[value % alternatives.length],
            seed: value,
            remaining: 2 + ((value >>> 8) % 3),
        };
    }

    // Retain a small window. A backwards seek outside it replays the seeded sequence.
    let last = -1;
    return (id: number): Environment => {
        if (id < 0) return lead;
        const cached = recent.get(id);
        if (cached) return cached;
        if (id < last) {
            recent.clear();
            last = -1;
        }
        while (last < id) {
            const next = last + 1;
            recent.set(next, environmentAt(next, recent.get(last)));
            recent.delete(next - 32);
            last = next;
        }
        return recent.get(id)!;
    };
}
