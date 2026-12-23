import test from 'node:test';
import assert from 'node:assert/strict';
import * as SavedGameStore from '../js/SavedGameStore.js';

function createMemoryStorage(initialValue) {
    const values = new Map();
    if (initialValue !== undefined) values.set('game', initialValue);
    return {
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
        removeItem: key => values.delete(key)
    };
}

const isValid = saved => saved?.version === 2;

test('writes, reads and removes a saved state', () => {
    const storage = createMemoryStorage();
    assert.equal(SavedGameStore.read(storage, 'game', isValid), null);
    assert.equal(SavedGameStore.write(storage, 'game', { version: 2, duels: 3 }), true);
    assert.deepEqual(SavedGameStore.read(storage, 'game', isValid), { version: 2, duels: 3 });
    assert.equal(SavedGameStore.remove(storage, 'game'), true);
    assert.equal(storage.getItem('game'), null);
});

test('rejects malformed JSON and states that are not valid', t => {
    t.mock.method(console, 'warn', () => {});
    assert.equal(SavedGameStore.read(createMemoryStorage('{bad json'), 'game', isValid), null);
    assert.equal(SavedGameStore.read(createMemoryStorage('{"version":1}'), 'game', isValid), null);
});

test('a blocked storage never throws', t => {
    t.mock.method(console, 'warn', () => {});
    const fail = () => { throw new Error('blocked'); };
    const blocked = { getItem: fail, setItem: fail, removeItem: fail };
    assert.equal(SavedGameStore.read(blocked, 'game', isValid), null);
    assert.equal(SavedGameStore.write(blocked, 'game', {}), false);
    assert.equal(SavedGameStore.remove(blocked, 'game'), false);
});
