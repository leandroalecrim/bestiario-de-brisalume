import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = path.join(import.meta.dirname, '..');
import { bestiaryPack, cardCatalog, visitors } from '../js/CardData.js';
import { elementCircle } from '../js/Type.js';
import { DECK_SIZE } from '../js/GameEngine.js';

const everyone = [...bestiaryPack, ...visitors];
const statProperties = ['health', 'agility', 'strength', 'armor', 'magic', 'will'];

test('every creature has its own name and image name', () => {
    assert.equal(cardCatalog.size, everyone.length);
    assert.equal(new Set(everyone.map(card => card.slug)).size, everyone.length);
});

test('the pack has cards for both players', () => {
    assert.ok(bestiaryPack.length >= DECK_SIZE * 2);
});

test('every creature has stats from 1 to 99 and a known element', () => {
    for (const card of everyone) {
        for (const property of statProperties) {
            assert.ok(Number.isInteger(card[property]) && card[property] > 0 && card[property] < 100, `${card.name}.${property} = ${card[property]}`);
        }
        for (const type of card.types) assert.ok(elementCircle.includes(type), `${card.name} has unknown element ${type}`);
        assert.equal(card.type, card.types[0]);
    }
});

test('every element has at least five creatures', () => {
    for (const element of elementCircle) {
        assert.ok(bestiaryPack.filter(card => card.type === element).length >= 5, element);
    }
});

test('every living picture is animated, repeats forever and has the size of the still one', () => {
    for (const { slug } of everyone) {
        const [still, living] = ['', 'vivas'].map(folder => fs.readFileSync(path.join(repoRoot, 'img', 'criaturas', folder, `${slug}.png`)));
        const control = living.indexOf('acTL') + 4;
        assert.ok(control > 4 && control < living.indexOf('IDAT'), `${slug} isn't animated`);
        assert.ok(living.readUInt32BE(control) > 1, `${slug} has one frame`);
        assert.equal(living.readUInt32BE(control + 4), 0, `${slug} stops`);
        assert.deepEqual(living.subarray(16, 24), still.subarray(16, 24), slug);
    }
});

test('every creature and element has an image', () => {
    const images = [
        ...everyone.flatMap(card => ['.', 'recortes', 'vivas'].map(folder => path.join('img', 'criaturas', folder, `${card.slug}.png`))),
        ...elementCircle.map(element => path.join('img', 'elementos', `${element.toLowerCase()}.png`)),
        path.join('img', 'emblema.png')
    ];
    for (const image of images) assert.ok(fs.existsSync(path.join(repoRoot, image)), `missing ${image}`);
});
