import { game } from '../../engine.js';
import { PLAYER_MODEL } from '../config.js';

export function loadPlayer() {
    return game.modelFiles.load(PLAYER_MODEL.key, PLAYER_MODEL.url);
}
