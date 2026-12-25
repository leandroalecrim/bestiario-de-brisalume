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
    assert.deepEqual(next.addGame(), ['clue', 'daily']);
    assert.equal(next.isComplete, false);
    assert.deepEqual(next.addGame(), ['setup', 'deck']);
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

test('damaged data starts again', () => {
    ['{', '[]', '{"version":1}', '{"version":1,"games":-1}'].forEach(text => {
        assert.equal(new Village(createStorage(text), KEY, true).isOpen('event'), false);
        assert.equal(new Village(createStorage(text), KEY, false).isComplete, true);
    });
});
