import test from 'node:test';
import assert from 'node:assert/strict';
import { Collection, PAGES_PER_WIN, pickPagesToOpen } from '../js/Collection.js';
import { bestiaryPack, visitors } from '../js/CardData.js';
import { lore } from '../js/Lore.js';

const KEY = 'colecao';
const names = bestiaryPack.map(card => card.name);

function memoryStorage(initial = {}) {
    const items = new Map(Object.entries(initial));
    return {
        getItem: key => items.get(key) ?? null,
        setItem: (key, value) => items.set(key, value)
    };
}

const wonGame = (lighters, difficulty = 'normal') => ({ outcome: 'win', getLighters: () => lighters, difficulty });

test('every creature has one sentence in the book, and no sentence is left over', () => {
    assert.deepEqual(Object.keys(lore).sort(), [...names, ...visitors.map(card => card.name)].sort());
    Object.entries(lore).forEach(([name, text]) => assert.match(text, /^[^.!?]+\.$/, name));
});

test('a win opens the pages of the creatures holding your lanterns, last one lit first', () => {
    assert.deepEqual(pickPagesToOpen(wonGame(bestiaryPack.slice(4, 10)), new Set()), names.slice(4, 7));
});

test('harder opponents open more pages', () => {
    for (const [difficulty, count] of Object.entries(PAGES_PER_WIN)) {
        assert.equal(pickPagesToOpen(wonGame(bestiaryPack.slice(0, 8), difficulty), new Set()).length, count);
    }
    assert.ok(PAGES_PER_WIN.easy < PAGES_PER_WIN.normal && PAGES_PER_WIN.normal < PAGES_PER_WIN.hard);
});

test('a win skips open pages and completes the prize with other sealed ones', () => {
    const opened = new Set(names.slice(0, 5));
    const pages = pickPagesToOpen(wonGame(bestiaryPack.slice(0, 6)), opened, () => 0);
    assert.deepEqual(pages, [names[5], names[6], names[7]]);
});

test('a loss or a draw opens nothing', () => {
    assert.deepEqual(pickPagesToOpen({ outcome: 'loss' }, new Set()), []);
    assert.deepEqual(pickPagesToOpen({ outcome: 'draw' }, new Set()), []);
});

test('wins always complete the book, and then open nothing more', () => {
    const collection = new Collection(memoryStorage(), KEY);
    const game = wonGame(bestiaryPack.slice(0, 1));
    for (let wins = 0; wins < Math.ceil(names.length / PAGES_PER_WIN.normal); wins++) {
        assert.ok(collection.openPagesFor(game).length > 0);
    }
    assert.ok(collection.isComplete);
    assert.deepEqual(collection.openPagesFor(game), []);
});

test('one page can be opened by itself, only once', () => {
    const storage = memoryStorage();
    const collection = new Collection(storage, KEY);
    assert.equal(collection.openPage(names[3]), true);
    assert.equal(collection.openPage(names[3]), false);
    assert.equal(collection.openPage('Outra'), false);
    assert.ok(new Collection(storage, KEY).has(names[3]));
    assert.equal(collection.size, 1);
    assert.equal(new Collection(storage, KEY).hasWonPages, false);
    collection.openPagesFor(wonGame(bestiaryPack.slice(0, 1)));
    assert.ok(new Collection(storage, KEY).hasWonPages);
});

test('open pages are still open on the next visit', () => {
    const storage = memoryStorage();
    const pages = new Collection(storage, KEY).openPagesFor(wonGame(bestiaryPack.slice(0, 3)));
    const nextVisit = new Collection(storage, KEY);
    assert.equal(nextVisit.size, 3);
    assert.ok(pages.every(name => nextVisit.has(name)));
});

test('pages opened in another tab are kept', () => {
    const storage = memoryStorage();
    const [one, other] = [new Collection(storage, KEY), new Collection(storage, KEY)];
    one.openPagesFor(wonGame(bestiaryPack.slice(0, 3)));
    other.openPagesFor(wonGame(bestiaryPack.slice(3, 6)));
    assert.equal(new Collection(storage, KEY).size, 6);
});

test('a damaged save starts a new book and unknown creatures are ignored', t => {
    t.mock.method(console, 'warn', () => {});
    assert.equal(new Collection(memoryStorage({ [KEY]: '{' }), KEY).size, 0);
    assert.equal(new Collection(memoryStorage({ [KEY]: '{"version":1}' }), KEY).size, 0);
    const saved = JSON.stringify({ version: 1, opened: [names[0], names[0], 'Outra'] });
    assert.equal(new Collection(memoryStorage({ [KEY]: saved }), KEY).size, 1);
});

test('without storage the book still works for the visit', t => {
    t.mock.method(console, 'warn', () => {});
    const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
    const collection = new Collection(blocked, KEY);
    collection.openPagesFor(wonGame(bestiaryPack.slice(0, 3)));
    assert.equal(collection.size, 3);
});

test('beating a rival of the journey opens its page first', () => {
    const [rival] = bestiaryPack.slice(-1);
    assert.equal(pickPagesToOpen(wonGame(bestiaryPack.slice(0, 6)), new Set(), Math.random, rival.name)[0], rival.name);
    assert.ok(!pickPagesToOpen(wonGame(bestiaryPack.slice(0, 6)), new Set([rival.name]), Math.random, rival.name).includes(rival.name));
});
