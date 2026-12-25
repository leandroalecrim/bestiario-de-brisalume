// The menu opens little by little for who is new: each finished game shows something else,
// so nobody meets everything at once. No DOM: the page (js/ui/village.js) and the tests use it.
import * as SavedGameStore from './SavedGameStore.js';

// How many finished games open each part.
export const GAMES_TO_OPEN = { neighbors: 1, event: 1, clue: 2, daily: 2, setup: 3, deck: 3 };

const isValidSave = saved => saved?.version === 1 && Number.isInteger(saved.games) && saved.games >= 0;
const LAST = Math.max(...Object.values(GAMES_TO_OPEN));

export class Village {
    #storage;
    #key;
    #games;

    // isNew: who already played before there was this finds everything open.
    constructor(storage, key, isNew) {
        this.#storage = storage;
        this.#key = key;
        this.#games = SavedGameStore.read(storage, key, isValidSave)?.games ?? (isNew ? 0 : LAST);
        this.#save();
    }

    #save() {
        SavedGameStore.write(this.#storage, this.#key, { version: 1, games: this.#games });
    }

    isOpen(part) {
        return this.#games >= GAMES_TO_OPEN[part];
    }

    get isComplete() {
        return this.#games >= LAST;
    }

    // Called at the end of each game, whoever won. Returns the parts it opened.
    addGame() {
        if (this.isComplete) return [];
        this.#games += 1;
        this.#save();
        return Object.keys(GAMES_TO_OPEN).filter(part => GAMES_TO_OPEN[part] === this.#games);
    }

    openAll() {
        this.#games = LAST;
        this.#save();
    }
}
