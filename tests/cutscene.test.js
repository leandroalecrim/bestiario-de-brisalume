import test from 'node:test';
import assert from 'node:assert/strict';
import { getJourneyCast, pickCast } from '../js/cutscene/cast.js';
import { Stage, WIDTH, HEIGHT, createSprite, doubleSprite } from '../js/cutscene/Stage.js';
import { journeyChapters } from '../js/Journey.js';
import { scenes, findShot, getStillTime, drawScene } from '../js/cutscene/scenes.js';
import { bestiaryPack } from '../js/CardData.js';

const [hero, rival, ...others] = bestiaryPack;

function image(width, height, colorAt) {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i++) data.set(colorAt(i), i * 4);
    return { width, height, data };
}

// A finished game with the creatures that hold each side's lanterns.
const finished = (outcome, lighters) => ({ outcome, getLighters: player => lighters[player] ?? [] });
const lastDuel = { cards: { you: hero, opponent: rival } };

test('a win stars the creature of your last lantern and up to three others', () => {
    const cast = pickCast(finished('win', { you: [others[0], ...others.slice(1, 6)] }), lastDuel);
    assert.equal(cast.hero, others[0]);
    assert.deepEqual(cast.companions, others.slice(1, 4));
});

test('a win with a single lantern has no companions', () => {
    assert.deepEqual(pickCast(finished('win', { you: [hero] }), lastDuel).companions, []);
});

test('a loss stars your last creature and the one of the last rival lantern', () => {
    const cast = pickCast(finished('loss', { opponent: [others[2], rival] }), lastDuel);
    assert.equal(cast.hero, hero);
    assert.equal(cast.rival, others[2]);
});

test('a draw has no cutscene', () => {
    assert.equal(pickCast(finished('draw', {}), lastDuel), null);
});

test('createSprite sorts the colors of a creature from darkest to lightest', () => {
    const colors = [[248, 240, 184, 255], [24, 16, 8, 255], [152, 184, 64, 255], [136, 72, 32, 255], [0, 0, 0, 0]];
    assert.deepEqual([...createSprite(image(5, 1, i => colors[i])).tones], [3, 0, 2, 1, 255]);
});

test('createSprite keeps the tone of scenery that uses only some of the grays', () => {
    const grays = [[170, 170, 170, 255], [255, 255, 255, 255]];
    assert.deepEqual([...createSprite(image(2, 1, i => grays[i])).tones], [2, 3]);
});

test('createSprite takes slightly different pixels as the same color', () => {
    assert.equal(createSprite(image(9, 1, i => [100 + i % 3, 40, 20, 255])).palette.length, 1);
});

test('doubleSprite doubles the size and keeps flat areas flat', () => {
    const doubled = doubleSprite({ width: 2, height: 2, palette: [], tones: new Uint8Array(4).fill(2) });
    assert.deepEqual([doubled.width, doubled.height], [4, 4]);
    assert.ok(doubled.tones.every(tone => tone === 2));
});

test('render dithers tones in between and fades to the darkest one', () => {
    const stage = new Stage();
    const pixels = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
    stage.palettes = [[[0, 0, 0], [1, 1, 1], [2, 2, 2], [3, 3, 3]]];
    stage.fill(() => 1.5);
    stage.render(pixels);
    const share = pixels.filter((value, i) => i % 4 === 0 && value === 2).length / (WIDTH * HEIGHT);
    assert.equal(share, 0.5);
    stage.render(pixels, 3);
    assert.ok(pixels.every((value, i) => value === (i % 4 === 3 ? 255 : 0)));
});

for (const outcome of ['win', 'loss']) {
    test(`the ${outcome} cutscene draws every moment, with and without companions`, () => {
        const strip = { width: WIDTH, height: 24, palette: scenes.loss.palettes()[0], tones: new Uint8Array(WIDTH * 24).fill(2) };
        const scene = scenes[outcome];
        for (const companions of [[], others.slice(0, 3)]) {
            const cast = { outcome, hero, rival, companions };
            const pieces = ['vila', 'vila-janelas', 'catavento', 'catavento-pequeno', 'nuvens', 'mureta', 'colina', 'lampiao', 'hero', 'giantRival'];
            const art = { ...Object.fromEntries(pieces.map(name => [name, strip])), companions: companions.map(() => strip) };
            const captions = new Set();
            for (let time = 0; time < 20; time += 0.25) {
                const pixels = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
                drawScene(scene, new Stage(), { cast, art, time, pixels });
                captions.add(findShot(scene, cast, time).shot.caption(cast));
            }
            assert.equal(captions.size, 3);
            assert.ok(findShot(scene, cast, getStillTime(scene, cast)).isLast);
        }
    });
}

for (const { id, scene } of journeyChapters) test(`the end of the chapter ${id} shows its six rivals from start to finish`, () => {
    const cast = getJourneyCast(bestiaryPack.slice(0, 6), scene);
    assert.equal(cast.outcome, scene);
    assert.equal(cast.hero, bestiaryPack[5]);
    assert.deepEqual(cast.companions, bestiaryPack.slice(0, 5));

    const palette = [[0, 0, 0], [80, 80, 80], [160, 160, 160], [240, 240, 240]];
    const sprite = { width: 8, height: 8, palette, tones: new Uint8Array(64).fill(2) };
    const names = ['vila', 'vila-janelas', 'catavento', 'nuvens', 'mureta', 'colina', 'placa'];
    const art = { ...Object.fromEntries(names.map(name => [name, sprite])), hero: sprite, companions: Array(5).fill(sprite) };
    const pixels = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
    const end = getStillTime(scenes[scene], cast);
    for (let time = 0; time <= end; time += 0.25) {
        assert.doesNotThrow(() => drawScene(scenes[scene], new Stage(), { cast, art, time, pixels }), `at ${time}`);
    }
    assert.ok(findShot(scenes[scene], cast, end).isLast);
});
