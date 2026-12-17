import { game } from '../engine.js';
import { currentSession } from './session.js';

export interface GameActions {
    start(): void;
    pause(): void;
    resume(): void;
    restart(): void;
    steer(deltaPixels: number): void;
}

export const actions: GameActions = {
    start() {
        const session = currentSession();
        if (!session || session.state.progress.started) return;
        session.simulation.start();
        game.scenes.push('play', { suspend: false });
    },
    pause: () => game.scenes.push('pause'),
    resume: () => game.scenes.pop(),
    restart: () => game.scenes.go('title'),
    steer: pixels => currentSession()?.simulation.steer(pixels),
};
