import { game } from '../engine.js';

export function startPressed() {
    return game.input.keyPressed('Space') || game.input.keyPressed('Enter');
}

export function pausePressed() {
    return game.input.keyPressed('KeyP') || game.input.keyPressed('Escape');
}

export function backPressed() {
    return game.input.keyPressed('Escape');
}
