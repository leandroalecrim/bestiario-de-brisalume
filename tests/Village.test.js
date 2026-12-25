import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES_TO_OPEN, Village } from '../js/Village.js';

const KEY = 'vila';
const parts = Object.keys(GAMES_TO_OPEN);

function createStorage(value = null) {
    const data = new Map(value === null ? [] : [[KEY, value]]);
    return { getItem: key => data.get(key) ?? null, setItem: (key, text) => data.set(key, text) };
}

test('who is new starts with the menu closed, and each game opens something', () => {
    const storage = createStorage();
    const village = new Village(storage, KEY, true);
    assert.deepEqual(parts.filter(part => village.isOpen(part)), []);
    assert.deepEqual(village.addGame(), ['neighbors', 'event']);
    // The next visit goes on from there, new or not.
    const next = new Village(storage, KEY, true);
    assert.deepEqual(next.addGame(), ['clue']);
    assert.equal(next.isComplete, false);
    assert.deepEqual(next.addGame(), ['setup', 'deck']);
    assert.equal(next.isComplete, false);
    assert.deepEqual(next.addGame(), ['powers', 'daily']);
    assert.equal(next.isComplete, true);
    assert.deepEqual(next.addGame(), []);
});

test('who already played finds everything open', () => {
    const village = new Village(createStorage(), KEY, false);
    assert.ok(village.isComplete && parts.every(part => village.isOpen(part)));
});

test('everything can be opened at once, and stays open', () => {
    const storage = createStorage();
    new Village(storage, KEY, true).openAll();
    assert.ok(new Village(storage, KEY, true).isComplete);
});

test('the two powers that come later are presented once', () => {
    const storage = createStorage();
    const village = new Village(storage, KEY, true);
    assert.equal(village.hasNewPowers, false);
    village.openAll();
    // Also in another visit, if the player left before the next game.
    const next = new Village(storage, KEY, true);
    assert.equal(next.hasNewPowers, true);
    next.meetPowers();
    assert.equal(next.hasNewPowers, false);
    assert.equal(new Village(storage, KEY, true).hasNewPowers, false);
    assert.equal(new Village(createStorage(), KEY, false).hasNewPowers, false);
});

// Every game of version 1.12.0 had the six powers, and the challenge opened at the second.
test('who started in version 1.12.0 keeps the six powers and what was open', () => {
    const open = games => {
        const village = new Village(createStorage(`{"version":1,"games":${games}}`), KEY, true);
        assert.equal(village.hasNewPowers, false);
        return parts.filter(part => village.isOpen(part));
    };
    assert.deepEqual(open(0), []);
    assert.deepEqual(open(2), ['neighbors', 'event', 'clue', 'powers', 'daily']);
    assert.deepEqual(open(3), parts);
});

test('damaged data starts again', () => {
    ['{', '[]', '{"version":1}', '{"version":1,"games":-1}'].forEach(text => {
        assert.equal(new Village(createStorage(text), KEY, true).isOpen('event'), false);
        assert.equal(new Village(createStorage(text), KEY, false).isComplete, true);
    });
});
