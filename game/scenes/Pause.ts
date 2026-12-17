import { game } from '../engine.js';
import { actions } from '../gameplay/actions.js';
import { showPause } from '../ui/screens/pause.js';
import { pausePressed } from '../input/keyboard.js';

export const Pause = {
    name: 'pause',
    enter(): void {
        showPause(actions.resume, actions.restart);
        game.step('pause', () => {
            if (pausePressed()) actions.resume();
        });
    },
};
