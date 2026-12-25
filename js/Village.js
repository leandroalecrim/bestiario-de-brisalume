// The menu opens little by little for who is new: each finished game shows something else,
// so nobody meets everything at once. No DOM: the page (js/ui/village.js) and the tests use it.
import * as SavedGameStore from './SavedGameStore.js';

// How many finished games open each part.
// powers: Health and Agility. The challenge of the day, the same for everyone, needs them.
export const GAMES_TO_OPEN = { neighbors: 1, event: 1, clue: 2, setup: 3, deck: 3, powers: 4, daily: 4 };

const isValidSave = saved => saved?.version === 1 && Number.isInteger(saved.games) && saved.games >= 0;
const parts = Object.keys(GAMES_TO_OPEN);
const LAST = Math.max(...Object.values(GAMES_TO_OPEN));

export class Village {
    #storage;
    #key;
    #games;
    // Whether the player already met Health and Agility.
    #knowsPowers;

    // isNew: who already played before there was this finds everything open.
    constructor(storage, key, isNew) {
        this.#storage = storage;
        this.#key = key;
        const saved = SavedGameStore.read(storage, key, isValidSave);
        this.#games = saved?.games ?? (isNew ? 0 : LAST);
        // Until version 1.12.0 every game had the six powers.
        this.#knowsPowers = saved?.knowsPowers ?? (saved ? saved.games > 0 : !isNew);
        this.#save();
    }

    #save() {
        SavedGameStore.write(this.#storage, this.#key, { version: 1, games: this.#games, knowsPowers: this.#knowsPowers });
    }

    isOpen(part) {
        if (this.#knowsPowers && ['powers', 'daily'].includes(part)) return true;
        return this.#games >= GAMES_TO_OPEN[part];
    }

    get isComplete() {
        return parts.every(part => this.isOpen(part));
    }

    // Whether the next game is the first with Health and Agility.
    get hasNewPowers() {
        return this.isOpen('powers') && !this.#knowsPowers;
    }

    meetPowers() {
        this.#knowsPowers = true;
        this.#save();
    }

    // Called at the end of each game, whoever won. Returns the parts it opened.
    addGame() {
        const closed = parts.filter(part => !this.isOpen(part));
        if (!closed.length) return [];
        this.#games += 1;
        this.#save();
        return closed.filter(part => this.isOpen(part));
    }

    openAll() {
        this.#games = LAST;
        this.#save();
    }
}
