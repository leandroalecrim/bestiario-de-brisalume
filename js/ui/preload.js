// Inside another site's page, like itch.io, no copy of the game is kept on the device, so
// each picture would only be asked for when it appears. Here they come early, a few at a time.
import { getLivingImage, isEmbedded, prefersReducedMotion } from './dom.js';

const DOWNLOADS_AT_ONCE = 6;
// From the first needed to the last. The cutscene brings its own pictures (cutscene.js).
const FOLDERS = ['elementos/vivos', 'elementos', 'criaturas/vivas', 'moradores/vivos', 'lugares', 'eventos', 'criaturas', 'moradores', 'jornada', 'pista', 'selos'];
const MOVING = /\/viv[ao]s$/;

// The pictures of the game, in the order they should come.
function getPreloadOrder(files, reducedMotion) {
    return FOLDERS.filter(folder => !reducedMotion || !MOVING.test(folder))
        .flatMap(folder => files.filter(file => file.slice(0, file.lastIndexOf('/')) === `img/${folder}`));
}

// The browser only reuses a picture for sure while the page still holds it.
const images = new Map();
let waiting = [];
let downloads = 0;

function downloadNext() {
    while (downloads < DOWNLOADS_AT_ONCE && waiting.length) {
        const path = waiting.shift();
        if (images.has(path)) continue;
        const image = new Image();
        const finish = () => {
            downloads--;
            downloadNext();
        };
        images.set(path, image);
        downloads++;
        image.onload = finish;
        image.onerror = finish;
        image.src = path;
    }
}

export async function setupPreload() {
    if (!isEmbedded) return;
    // The page itself comes first.
    if (document.readyState !== 'complete') await new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
    // It only fills self.APP_FILES, the list the installed game also uses.
    await import('../../app-files.js');
    waiting.push(...getPreloadOrder(self.APP_FILES, prefersReducedMotion()));
    downloadNext();
}

// The cards of the game that starts come before everything else, first the ones in the hands.
export function preloadCards({ hands, decks }) {
    if (!isEmbedded) return;
    const nextFirst = cards => [...cards].reverse();
    const cards = [...hands.you, ...hands.opponent, ...nextFirst(decks.you), ...nextFirst(decks.opponent)];
    waiting = [...cards.map(getLivingImage).filter(path => !images.has(path)), ...waiting];
    downloadNext();
}
