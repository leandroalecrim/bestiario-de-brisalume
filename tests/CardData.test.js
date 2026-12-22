import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = path.join(import.meta.dirname, '..');
import { bestiaryPack, allCards, cardCatalog, evolutionMap, getEvolutionPack } from '../js/CardData.js';
import { elementCircle } from '../js/Type.js';
import { HAND_SIZE } from '../js/GameEngine.js';

const statProperties = ['health', 'agility', 'strength', 'armor', 'magic', 'will'];

test('every creature has its own name and image name', () => {
    assert.equal(cardCatalog.size, allCards.length);
    assert.equal(new Set(allCards.map(card => card.slug)).size, allCards.length);
});

test('the pack has cards for both players', () => {
    assert.ok(bestiaryPack.length >= HAND_SIZE * 2);
});

test('every creature has stats from 1 to 99 and a known element', () => {
    for (const card of allCards) {
        for (const property of statProperties) {
            assert.ok(Number.isInteger(card[property]) && card[property] > 0 && card[property] < 100, `${card.name}.${property} = ${card[property]}`);
        }
        for (const type of card.types) assert.ok(elementCircle.includes(type), `${card.name} has unknown element ${type}`);
        assert.equal(card.type, card.types[0]);
    }
});

test('every element has at least five creatures', () => {
    for (const element of elementCircle) {
        assert.ok(allCards.filter(card => card.type === element).length >= 5, element);
    }
});

test('no creature evolves while Evolution Mode is off', () => {
    assert.deepEqual(evolutionMap, {});
    assert.deepEqual(getEvolutionPack(), []);
});

test('every creature and element has an image', () => {
    const images = [
        ...allCards.map(card => path.join('img', 'criaturas', `${card.slug}.png`)),
        ...elementCircle.map(element => path.join('img', 'elementos', `${element.toLowerCase()}.png`)),
        path.join('img', 'emblema.png')
    ];
    for (const image of images) assert.ok(fs.existsSync(path.join(repoRoot, image)), `missing ${image}`);
});
