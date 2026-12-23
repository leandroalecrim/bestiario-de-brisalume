// Reads and writes saved data in localStorage-like storage.
export function read(storage, key, validate) {
    try {
        const raw = storage.getItem(key);
        if (raw === null) return null;
        const savedGame = JSON.parse(raw);
        return typeof validate === 'function' && !validate(savedGame) ? null : savedGame;
    } catch (error) {
        console.warn('The saved game could not be read.', error);
        return null;
    }
}

export function write(storage, key, state) {
    try {
        storage.setItem(key, JSON.stringify(state));
        return true;
    } catch (error) {
        console.warn('The game could not be saved.', error);
        return false;
    }
}

export function remove(storage, key) {
    try {
        storage.removeItem(key);
        return true;
    } catch (error) {
        console.warn('The game could not be removed.', error);
        return false;
    }
}
