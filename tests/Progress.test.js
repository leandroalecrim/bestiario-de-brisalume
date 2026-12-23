import test from 'node:test';
import assert from 'node:assert/strict';
import { exportProgress, importProgress } from '../js/Progress.js';

const COLLECTION = 'bestiario-de-brisalume:colecao:v1';
const GAME = 'bestiario-de-brisalume:partida:v2';

function createStorage(entries = {}, room = Infinity) {
    const data = new Map(Object.entries(entries));
    return {
        get length() { return data.size; },
        key: i => [...data.keys()][i] ?? null,
        getItem: key => data.get(key) ?? null,
        setItem(key, value) {
            if (value.length > room) throw new Error('No room');
            data.set(key, value);
        },
        removeItem: key => data.delete(key),
        all: () => Object.fromEntries(data)
    };
}

test('the progress goes from one browser to another and replaces what was there', () => {
    const text = exportProgress(createStorage({ [COLLECTION]: '{"a":1}', 'outro-projeto': 'x' }));
    assert.ok(!text.includes('outro-projeto'));
    const target = createStorage({ [GAME]: 'antiga', 'outro-projeto': 'y' });
    assert.equal(importProgress(target, text), true);
    assert.deepEqual(target.all(), { [COLLECTION]: '{"a":1}', 'outro-projeto': 'y' });
});

test('a text that is not a progress changes nothing', () => {
    const wrap = data => JSON.stringify({ app: 'bestiario-de-brisalume', version: 1, data });
    const texts = ['', 'oi', 'null', '{}', wrap({}), wrap(null), wrap({ outro: 'x' }), wrap({ [COLLECTION]: 3 }), exportProgress(createStorage())];
    texts.forEach(text => {
        const storage = createStorage({ [COLLECTION]: 'a' });
        assert.equal(importProgress(storage, text), false, text);
        assert.deepEqual(storage.all(), { [COLLECTION]: 'a' });
    });
});

test('without room for the new progress, the old one stays', () => {
    const storage = createStorage({ [COLLECTION]: 'a' }, 5);
    assert.equal(importProgress(storage, exportProgress(createStorage({ [GAME]: 'grande demais' }))), false);
    assert.deepEqual(storage.all(), { [COLLECTION]: 'a' });
});
