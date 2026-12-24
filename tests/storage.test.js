import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createMemoryStorage, findStorage } from '../js/storage.js';
import { exportProgress, importProgress } from '../js/Progress.js';

test('a blocked localStorage is noticed, whether it throws or is missing', () => {
    assert.equal(findStorage({ get localStorage() { throw new Error('blocked'); } }), null);
    assert.equal(findStorage({ localStorage: null }), null);
    assert.equal(findStorage({}), null);
    const storage = createMemoryStorage();
    assert.equal(findStorage({ localStorage: storage }), storage);
});

test('the memory works as localStorage does', () => {
    const storage = createMemoryStorage();
    assert.equal(storage.getItem('a'), null);
    storage.setItem('a', 1);
    assert.equal(storage.getItem('a'), '1');
    assert.equal(storage.length, 1);
    assert.equal(storage.key(0), 'a');
    assert.equal(storage.key(1), null);
    storage.removeItem('a');
    assert.equal(storage.length, 0);
});

test('the progress can be copied from the memory', () => {
    const [from, to] = [createMemoryStorage(), createMemoryStorage()];
    from.setItem('bestiario-de-brisalume:colecao:v1', '{"a":1}');
    assert.equal(importProgress(to, exportProgress(from)), true);
    assert.equal(to.getItem('bestiario-de-brisalume:colecao:v1'), '{"a":1}');
});

test('only js/storage.js uses localStorage, which may be blocked', () => {
    const folder = new URL('../js/', import.meta.url);
    const users = readdirSync(folder, { recursive: true }).map(file => file.replaceAll('\\', '/'))
        .filter(file => file.endsWith('.js') && /\blocalStorage[.,)\];]/.test(readFileSync(new URL(file, folder), 'utf8').replace(/\/\/.*/g, '')));
    assert.deepEqual(users, ['storage.js']);
});
