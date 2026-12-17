import { game } from '../../engine.js';
import { MODELS } from '../models.js';

export function loadTraffic() {
    return Promise.all(MODELS.map(key => game.modelFiles.load(key, 'assets/npc_cars/' + key + '.glb')));
}
