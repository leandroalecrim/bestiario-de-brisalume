// The numbers of the finished games: results by mode, winning streaks and the
// creatures the player uses. No DOM: the page (js/ui/statistics.js) and the tests use it.
import { language } from './i18n/language.js';
import { cardCatalog } from './CardData.js';
import { gameModes, journeyModes, eventModes, isGameMode } from './Modes.js';
import * as SavedGameStore from './SavedGameStore.js';

const outcomes = ['win', 'loss', 'draw'];
const isCount = value => Number.isInteger(value) && value >= 0;
const isObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);

const isValidMode = ([id, results]) => isGameMode(id) && outcomes.every(outcome => isCount(results?.[outcome]));
const isValidCreature = ([name, use]) => cardCatalog.has(name) && isCount(use?.duels) && isCount(use.wins) && use.wins <= use.duels;
const isValidSave = saved => saved?.version === 1 && isObject(saved.modes) && isObject(saved.creatures) &&
    isCount(saved.streak) && isCount(saved.best);

const keepValid = (entries, isValid) => Object.fromEntries(Object.entries(entries).filter(isValid));
const modeOrder = [...gameModes, ...journeyModes, ...eventModes].map(({ id }) => id);

export class Statistics {
    #storage;
    #key;
    // modes: { win, loss, draw } by id. creatures: { duels, wins } by name.
    // streak: the wins in a row up to the last game; best: the longest ever.
    #saved = { modes: {}, creatures: {}, streak: 0, best: 0 };
    #isStored = true;

    constructor(storage, key) {
        this.#storage = storage;
        this.#key = key;
        this.#load();
    }

    // Another tab may have counted a game. When the browser can't store the numbers,
    // the ones of this visit stay in memory.
    #load() {
        const saved = this.#isStored && SavedGameStore.read(this.#storage, this.#key, isValidSave);
        if (!saved) return;
        const { modes, creatures, streak, best } = saved;
        this.#saved = {
            modes: keepValid(modes, isValidMode), creatures: keepValid(creatures, isValidCreature),
            streak, best: Math.max(streak, best)
        };
    }

    // How many games ended in each outcome.
    get totals() {
        const results = Object.values(this.#saved.modes);
        return Object.fromEntries(outcomes.map(outcome => [outcome, results.reduce((sum, result) => sum + result[outcome], 0)]));
    }

    get games() {
        return Object.values(this.totals).reduce((sum, amount) => sum + amount, 0);
    }

    get streak() {
        return this.#saved.streak;
    }

    get best() {
        return this.#saved.best;
    }

    // The modes already played, as { id, games, wins }, from the most wins to the fewest.
    // With the same wins, the one that took fewer games comes first.
    get modes() {
        return modeOrder.filter(id => Object.hasOwn(this.#saved.modes, id)).map(id => {
            const { win, loss, draw } = this.#saved.modes[id];
            return { id, games: win + loss + draw, wins: win };
        }).sort((a, b) => b.wins - a.wins || a.games - b.games);
    }

    // The creatures that fought for the player, as { card, duels, wins }, from the most
    // used to the least. With the same duels, the one that won more comes first.
    get creatures() {
        return Object.entries(this.#saved.creatures).map(([name, use]) => ({ card: cardCatalog.get(name), ...use }))
            .sort((a, b) => b.duels - a.duels || b.wins - a.wins || a.card.label.localeCompare(b.card.label, language));
    }

    // Counts a game that just ended. A helper fought in the duel too.
    addGame({ outcome, mode, history }) {
        this.#load();
        const { modes, creatures, best } = this.#saved;
        const results = modes[mode] ?? { win: 0, loss: 0, draw: 0 };
        const uses = { ...creatures };
        // A game that started before there was a history, or without the creatures in it,
        // counts only its result.
        (history ?? []).forEach(({ winner, creatures: names = [] }) => names.forEach(name => {
            const { duels, wins } = uses[name] ?? { duels: 0, wins: 0 };
            uses[name] = { duels: duels + 1, wins: wins + (winner === 'you' ? 1 : 0) };
        }));
        const streak = outcome === 'win' ? this.streak + 1 : 0;
        this.#saved = {
            modes: { ...modes, [mode]: { ...results, [outcome]: results[outcome] + 1 } },
            creatures: uses, streak, best: Math.max(best, streak)
        };
        this.#isStored = SavedGameStore.write(this.#storage, this.#key, { version: 1, ...this.#saved });
    }
}
