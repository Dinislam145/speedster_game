import { game } from '../engine.js';
import { actions } from '../gameplay/actions.js';
import { enterSession, exitSession } from '../gameplay/session.js';
import { showHud } from '../ui/screens/hud.js';
import { pausePressed } from '../input/keyboard.js';
import { dragReader } from '../input/drag.js';

export const Play = {
    name: 'play',
    enter(): void {
        const session = enterSession('play');
        const drag = dragReader();
        const updateHud = showHud(actions.pause);
        game.step('drive', dt => {
            if (pausePressed()) return actions.pause();
            actions.steer(drag());
            if (session.tick(dt)) {
                const { progress, player } = session.state;
                updateHud({ distance: progress.distance, hint: player.hintVisible });
            }
        });
    },
    exit: () => exitSession('play'),
};
