// Where the game keeps the player's data. Some browsers block localStorage, mostly when
// another site shows the game inside its page; then the data lasts while the page is open.
import { PREFIX } from './Progress.js';

export function createMemoryStorage() {
    const data = new Map();
    return {
        get length() { return data.size; },
        key: index => [...data.keys()][index] ?? null,
        getItem: key => data.get(key) ?? null,
        setItem: (key, value) => { data.set(key, String(value)); },
        removeItem: key => { data.delete(key); }
    };
}

// The storage of the page, or null where it is blocked: even looking at it may throw.
export function findStorage(page = globalThis) {
    try {
        const storage = page.localStorage;
        storage.getItem(PREFIX);
        return storage;
    } catch {
        return null;
    }
}

const pageStorage = findStorage();
export const isStorageBlocked = !pageStorage;
export const storage = pageStorage ?? createMemoryStorage();
