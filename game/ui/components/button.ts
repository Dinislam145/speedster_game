import { game } from '../../engine.js';
import { frames } from '../assets.js';
import { showGraphic } from './graphic.js';

// The painted face supplies the Cyrillic lettering on every platform; the UI
// widget owns pointer capture, keyboard focus, hit testing and activation.
export function control(key: string, x: number, y: number, click: () => void,
    { disabled = false, art = key }: { disabled?: boolean; art?: string } = {}): () => void {
    const { width, height } = frames.get(art)!;
    const face = showGraphic(art, x, y);
    if (disabled) face.alpha = 0.42;
    const button = game.ui.button({
        id: key,
        anchor: 'center',
        x: x - game.screen.width / 2,
        y: y - game.screen.height / 2,
        w: width,
        h: height,
        safeArea: false,
        disabled,
        onClick: click,
        style: {
            fill: '#00000000',
            border: 0,
            shadow: 0,
            gloss: 0,
            bevel: 0,
            radius: 0,
        },
    });
    return () => {
        face.kill();
        button.kill();
    };
}
