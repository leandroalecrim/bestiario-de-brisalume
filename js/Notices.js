// The notices of the menu: what the games earned, the news of the village and the log
// of finished games. No DOM: the page (js/ui/notices.js) and the tests use it.
import { achievements } from './Achievements.js';
import { cardCatalog } from './CardData.js';
import { getEvent } from './Events.js';
import { LANTERN_GOAL, players } from './GameEngine.js';
import { isGameMode } from './Modes.js';
import * as SavedGameStore from './SavedGameStore.js';

// The oldest ones leave the lists. The totals keep counting every game.
export const MAX_NEWS = 30;
export const MAX_GAMES = 50;

const outcomes = ['win', 'loss', 'draw'];
const isCount = value => Number.isInteger(value) && value >= 0;

// What the items of each kind of news are.
const newsItems = {
    pages: name => cardCatalog.has(name),
    seals: id => achievements.some(achievement => achievement.id === id),
    modes: isGameMode,
    event: id => !!getEvent(id)
};

const isValidNews = news => Number.isFinite(news?.at) && typeof news.isRead === 'boolean' && Object.hasOwn(newsItems, news.kind) &&
    Array.isArray(news.items) && news.items.length > 0 && news.items.every(newsItems[news.kind]);
const isValidGame = game => Number.isFinite(game?.at) && outcomes.includes(game.outcome) && isGameMode(game.mode) &&
    isCount(game.duels) && players.every(player => isCount(game.lanterns?.[player]));
const isValidSave = saved => saved?.version === 1 && Array.isArray(saved.news) && Array.isArray(saved.games) &&
    outcomes.every(outcome => isCount(saved.totals?.[outcome]));

export class Notices {
    #storage;
    #key;
    #saved = { news: [], games: [], totals: { win: 0, loss: 0, draw: 0 }, lastEvent: null };
    #isStored = true;

    constructor(storage, key) {
        this.#storage = storage;
        this.#key = key;
        this.#load();
    }

    // Another tab may have added something. When the browser can't store the notices,
    // the ones of this visit stay in memory.
    #load() {
        const saved = this.#isStored && SavedGameStore.read(this.#storage, this.#key, isValidSave);
        if (!saved) return;
        const { news, games, totals, lastEvent = null } = saved;
        this.#saved = { news: news.filter(isValidNews), games: games.filter(isValidGame), totals, lastEvent };
    }

    #change(changes) {
        this.#saved = { ...this.#saved, ...changes };
        this.#isStored = SavedGameStore.write(this.#storage, this.#key, { version: 1, ...this.#saved });
    }

    // Newest first: { at, kind, items, isRead }. items: the names of the creatures, or
    // the ids of the seals, modes or event.
    get news() {
        return this.#saved.news;
    }

    // Newest first: { at, outcome, lanterns, duels, mode, difficulty, stop, event, day }.
    get games() {
        return this.#saved.games;
    }

    // How many games ended in each outcome.
    get totals() {
        return this.#saved.totals;
    }

    get unreadCount() {
        return this.news.filter(({ isRead }) => !isRead).length;
    }

    add(kind, items, now = new Date()) {
        if (!items.length) return;
        this.#load();
        this.#change({ news: [{ at: now.getTime(), kind, items, isRead: false }, ...this.news].slice(0, MAX_NEWS) });
    }

    // Tells once about each time an event comes. Returns whether it was news.
    addEvent({ id, from, to }, now = new Date()) {
        // In January, an event that crossed the turn of the year started the year before.
        const hasCrossed = from[0] > to[0] && now.getMonth() + 1 <= to[0];
        const edition = `${id}-${now.getFullYear() - (hasCrossed ? 1 : 0)}`;
        this.#load();
        if (this.#saved.lastEvent === edition) return false;
        this.#change({ lastEvent: edition });
        this.add('event', [id], now);
        return true;
    }

    // stop and event: ids of where the game was played, if it wasn't a game of the menu.
    addGame(game, { stop = null, event = null } = {}, now = new Date()) {
        this.#load();
        const entry = {
            at: now.getTime(), outcome: game.outcome, duels: game.duels, mode: game.mode, difficulty: game.difficulty,
            // The fireworks can light one more than needed.
            lanterns: Object.fromEntries(players.map(player => [player, Math.min(game.countLanterns(player), LANTERN_GOAL)])),
            stop, event, day: game.day ?? null
        };
        this.#change({
            games: [entry, ...this.games].slice(0, MAX_GAMES),
            totals: { ...this.totals, [game.outcome]: this.totals[game.outcome] + 1 }
        });
    }

    markAllRead() {
        this.#load();
        if (this.unreadCount) this.#change({ news: this.news.map(news => ({ ...news, isRead: true })) });
    }
}
