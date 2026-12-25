// Plays a cutscene over the page: loads its art, runs it on the canvas and
// closes when the player skips or continues. The shots choose the sound.
import { t } from '../i18n/language.js';
import { getElement, prefersReducedMotion } from './dom.js';
import { Stage, WIDTH, HEIGHT, createSprite, doubleSprite } from '../cutscene/Stage.js';
import { scenes, findShot, findEffects, getStillTime, drawScene } from '../cutscene/scenes.js';
import { playEffect, playSong } from './sound.js';

const FRAMES_PER_SECOND = 20;
const LOADING_LIMIT = 4000;
// After a pause longer than this, in seconds, the effects missed stay silent.
const LATE_EFFECT = 0.3;
const scenery = ['vila', 'vila-janelas', 'catavento', 'catavento-pequeno', 'nuvens', 'mureta', 'colina', 'lampiao', 'placa'];
const loadedSprites = new Map();

async function readSprite(path) {
    const image = new Image();
    image.src = path;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    return createSprite(context.getImageData(0, 0, canvas.width, canvas.height));
}

function loadSprite(path) {
    if (!loadedSprites.has(path)) {
        const sprite = readSprite(path);
        // A failed download can be tried again in the next game.
        sprite.catch(() => loadedSprites.delete(path));
        loadedSprites.set(path, sprite);
    }
    return loadedSprites.get(path);
}

const loadCreature = card => loadSprite(`img/criaturas/recortes/${card.slug}.png`);

async function loadArt({ hero, rival, companions }) {
    const [pieces, heroSprite, rivalSprite, companionSprites] = await Promise.all([
        Promise.all(scenery.map(async name => [name, await loadSprite(`img/cenas/${name}.png`)])),
        loadCreature(hero),
        rival && loadCreature(rival),
        Promise.all(companions.map(loadCreature))
    ]);
    return {
        ...Object.fromEntries(pieces),
        hero: heroSprite,
        giantRival: rivalSprite && doubleSprite(rivalSprite),
        companions: companionSprites
    };
}

// Starts the downloads early, so the cutscene opens without a wait.
export function preloadCutscene(cast) {
    if (cast) loadArt(cast).catch(() => {});
}

// The largest size in which every art pixel covers whole screen pixels.
function fitScreen(screen) {
    const density = window.devicePixelRatio || 1;
    // The caption and the buttons grow on large monitors (js/ui/layout.js).
    const zoom = parseFloat(document.documentElement.style.getPropertyValue('--zoom')) || 1;
    const reserved = 150 * zoom;
    const available = Math.min((window.innerWidth - 16) / WIDTH, (window.innerHeight - reserved) / HEIGHT);
    const scale = Math.max(1, Math.floor(available * density)) / density;
    screen.style.width = `${WIDTH * scale}px`;
    screen.style.height = `${HEIGHT * scale}px`;
}

// Resolves when the player leaves the cutscene. It never rejects: if the art
// can't be loaded, the game just goes on to its result.
export function playCutscene(cast) {
    const dialog = getElement('cutscene');
    const screen = getElement('cutscene-screen');
    const title = getElement('cutscene-title');
    const caption = getElement('cutscene-caption');
    const button = getElement('cutscene-leave');
    const context = getElement('cutscene-canvas').getContext('2d');
    const scene = scenes[cast.outcome];
    const stage = new Stage();
    const picture = context.createImageData(WIDTH, HEIGHT);
    const resize = () => fitScreen(screen);

    return new Promise(resolve => {
        let animation = 0;
        let shownShot = null;
        let lastFrame = -1;
        let soundTime = 0;

        function draw(art, time) {
            const { shot, time: shotTime, isLast } = findShot(scene, cast, time);
            if (shot !== shownShot) {
                shownShot = shot;
                soundTime = -1;
                playSong(shot.song);
                caption.innerText = shot.caption(cast);
                title.hidden = !isLast;
                button.innerText = isLast ? t('Continuar') : t('Pular');
            }
            findEffects(shot, Math.max(soundTime, shotTime - LATE_EFFECT), shotTime).forEach(playEffect);
            soundTime = shotTime;
            drawScene(scene, stage, { cast, art, time, pixels: picture.data });
            context.putImageData(picture, 0, 0);
        }

        function play(art) {
            if (prefersReducedMotion()) {
                draw(art, getStillTime(scene, cast));
                return;
            }
            let start = null;
            const step = now => {
                start ??= now;
                const frame = Math.floor((now - start) / 1000 * FRAMES_PER_SECOND);
                if (frame !== lastFrame) {
                    lastFrame = frame;
                    draw(art, frame / FRAMES_PER_SECOND);
                }
                animation = requestAnimationFrame(step);
            };
            animation = requestAnimationFrame(step);
        }

        function leave() {
            clearTimeout(loadingTimeout);
            cancelAnimationFrame(animation);
            window.removeEventListener('resize', resize);
            dialog.removeEventListener('close', leave);
            button.removeEventListener('click', leave);
            if (dialog.open) dialog.close();
            resolve();
        }

        context.clearRect(0, 0, WIDTH, HEIGHT);
        dialog.dataset.outcome = cast.outcome;
        title.innerText = scene.title;
        title.hidden = true;
        caption.innerText = '';
        button.innerText = t('Pular');
        resize();

        window.addEventListener('resize', resize);
        // Esc closes the dialog by itself, which also leaves the cutscene.
        dialog.addEventListener('close', leave);
        button.addEventListener('click', leave);
        playSong(null);
        dialog.showModal();
        button.focus();

        const loadingTimeout = setTimeout(leave, LOADING_LIMIT);
        loadArt(cast).then(art => {
            clearTimeout(loadingTimeout);
            if (dialog.open) play(art);
        }).catch(leave);
    });
}
