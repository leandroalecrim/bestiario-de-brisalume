// The player's saved data as a text, to take it from one browser to another. On
// the iPhone and the iPad, the installed game can't see what Safari saved.
export const PREFIX = 'bestiario-de-brisalume:';
const APP = 'bestiario-de-brisalume';

export const getKeys = storage => Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(key => key.startsWith(PREFIX));

export function exportProgress(storage) {
    const data = Object.fromEntries(getKeys(storage).map(key => [key, storage.getItem(key)]));
    return JSON.stringify({ app: APP, version: 1, data });
}

function parse(text) {
    try {
        const { app, version, data } = JSON.parse(text);
        if (app !== APP || version !== 1) return null;
        const entries = Object.entries(data);
        const isValid = entries.length && entries.every(([key, value]) => key.startsWith(PREFIX) && typeof value === 'string');
        return isValid ? entries : null;
    } catch {
        return null;
    }
}

// Replaces the saved data by the one in the text. Returns whether the text had
// any; without it, or without room for it, nothing changes. What each entry
// holds is checked by who reads it, as in any visit.
export function importProgress(storage, text) {
    const entries = parse(text);
    if (!entries) return false;
    const previous = getKeys(storage).map(key => [key, storage.getItem(key)]);
    const replace = newEntries => {
        getKeys(storage).forEach(key => storage.removeItem(key));
        newEntries.forEach(([key, value]) => storage.setItem(key, value));
    };
    try {
        replace(entries);
        return true;
    } catch {
        replace(previous);
        return false;
    }
}
