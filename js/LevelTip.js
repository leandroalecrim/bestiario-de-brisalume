// When to suggest a harder opponent to who is winning. No DOM: the page
// (js/script.js) shows the suggestion and the tests use it.
import { opponentDifficulties } from './OpponentAI.js';
import * as SavedGameStore from './SavedGameStore.js';

// Wins in a row that bring the first suggestion of each level, and the ones that
// bring it again to who stayed in that level.
export const FIRST_STREAK = 2;
export const NEXT_STREAK = 5;

// games: newest first, as in Notices.js. Only the ones where you chose the opponent
// count, so not the journey nor the challenge of the day.
export function getWinStreak(games, difficulty) {
    const played = games.filter(game => game.difficulty === difficulty && !game.stop && !game.day);
    const end = played.findIndex(({ outcome }) => outcome !== 'win');
    return end === -1 ? played.length : end;
}

const isValidSave = saved => saved?.version === 1 && Array.isArray(saved.asked);

export class LevelTip {
    #storage;
    #key;
    #asked;

    constructor(storage, key) {
        this.#storage = storage;
        this.#key = key;
        this.#asked = SavedGameStore.read(storage, key, isValidSave)?.asked ?? [];
    }

    // Called after a win. Returns { next, streak }, or null when there is nothing to
    // suggest now. A suggestion counts as made, whatever the answer is.
    suggest(games, difficulty) {
        const next = opponentDifficulties[opponentDifficulties.indexOf(difficulty) + 1];
        const streak = getWinStreak(games, difficulty);
        const wasAsked = this.#asked.includes(difficulty);
        if (!next || (wasAsked ? streak !== NEXT_STREAK : streak < FIRST_STREAK)) return null;
        if (!wasAsked) {
            this.#asked = [...this.#asked, difficulty];
            SavedGameStore.write(this.#storage, this.#key, { version: 1, asked: this.#asked });
        }
        return { next, streak };
    }
}
