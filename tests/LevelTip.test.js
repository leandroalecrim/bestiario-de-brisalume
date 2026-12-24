import test from 'node:test';
import assert from 'node:assert/strict';
import { LevelTip, getWinStreak } from '../js/LevelTip.js';

const KEY = 'nivel';

function createStorage(value = null) {
    const data = new Map(value === null ? [] : [[KEY, value]]);
    return { getItem: key => data.get(key) ?? null, setItem: (key, text) => data.set(key, text) };
}

const createGames = (count, outcome = 'win', others = {}) =>
    Array.from({ length: count }, () => ({ outcome, difficulty: 'easy', stop: null, day: null, ...others }));

test('the streak counts only the last wins of a level, where you chose the opponent', () => {
    const games = [
        ...createGames(1), ...createGames(1, 'loss', { stop: 'ponte' }), ...createGames(1, 'loss', { day: 12 }),
        ...createGames(1, 'loss', { difficulty: 'normal' }), ...createGames(1), ...createGames(1, 'loss'), ...createGames(4)
    ];
    assert.equal(getWinStreak(games, 'easy'), 2);
    assert.equal(getWinStreak(games, 'normal'), 0);
    assert.equal(getWinStreak([], 'easy'), 0);
});

test('two wins in a row suggest the next level, and the last level has none', () => {
    const tip = new LevelTip(createStorage(), KEY);
    assert.equal(tip.suggest(createGames(1), 'easy'), null);
    assert.deepEqual(tip.suggest(createGames(2), 'easy'), { next: 'normal', streak: 2 });
    assert.deepEqual(tip.suggest(createGames(3, 'win', { difficulty: 'normal' }), 'normal'), { next: 'hard', streak: 3 });
    assert.equal(tip.suggest(createGames(9, 'win', { difficulty: 'hard' }), 'hard'), null);
});

test('who stays in the level is only asked again after five wins in a row', () => {
    const storage = createStorage();
    new LevelTip(storage, KEY).suggest(createGames(2), 'easy');
    const tip = new LevelTip(storage, KEY);
    const asked = [1, 2, 3, 4, 5, 6].filter(count => tip.suggest(createGames(count), 'easy'));
    assert.deepEqual(asked, [5]);
});

test('damaged data starts again', () => {
    ['{', '[]', '{"version":1}'].forEach(text =>
        assert.ok(new LevelTip(createStorage(text), KEY).suggest(createGames(2), 'easy')));
});
