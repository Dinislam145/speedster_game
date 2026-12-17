import { game } from './engine.js';
import assets from './assets.json';
import { prepareLocation } from './gameplay/session.js';
import { locations, LOCATION_IDS, locationPreviewKey } from './locations/registry.js';
import { loadTraffic } from './traffic/view/assets.js';
import { loadPlayer } from './player/view/assets.js';
import { prepareExhaust } from './player/view/exhaust.js';
import { prepareInterface } from './ui/assets.js';
import { addDebugControls } from './debug.js';
import { Title } from './scenes/Title.js';
import { Play } from './scenes/Play.js';
import { Pause } from './scenes/Pause.js';

await Promise.all(LOCATION_IDS.map(id => locations[id].loadFonts?.()));
prepareExhaust();
prepareLocation();
prepareInterface();
await Promise.all([
    ...LOCATION_IDS.map(id => locations[id].loadAssets()),
    game.assets.load(LOCATION_IDS.map(id => ({
        kind: 'image', key: locationPreviewKey(id), url: locations[id].preview,
    }))),
    loadTraffic(),
    game.assets.load(assets, { pack: 'title' }), loadPlayer(),
]);

game.scenes.register(Title);
game.scenes.register(Play);
game.scenes.register(Pause);
addDebugControls();
await game.start();
game.scenes.go('title');
