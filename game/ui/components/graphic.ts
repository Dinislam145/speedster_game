import { game } from '../../engine.js';
import { frames } from '../assets.js';

export function showGraphic(key: string, x: number, y: number) {
    const graphic = frames.get(key)!;
    return game.spawn({ id: key + '-art', layer: 'hud', x, y, ...graphic });
}
