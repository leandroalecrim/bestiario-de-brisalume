// The book of creatures: which pages the player has opened, and which ones a
// won game opens. No DOM: the page (js/ui/bestiary.js) and the tests use it.
import { bestiaryPack, cardCatalog } from './CardData.js';
import { DEFAULT_OPPONENT_DIFFICULTY } from './OpponentAI.js';
import * as SavedGameStore from './SavedGameStore.js';

// Pages a win opens at each opponent level.
export const PAGES_PER_WIN = { easy: 2, normal: 3, hard: 4 };

// The visitors of the events have pages too, but a complete book doesn't need them.
const knownNames = new Set(bestiaryPack.map(card => card.name));

function isValidCollection(saved) {
    return saved?.version === 1 && Array.isArray(saved.opened);
}

// Every win opens new pages while there are sealed ones. The creatures
// holding your lanterns come first, starting with the last one lit; when they
// are not enough, random sealed pages complete the prize. rival: the name of the
// creature beaten in the journey, whose page comes before all.
export function pickPagesToOpen(game, opened, random = Math.random, rival = null) {
    if (game.outcome !== 'win') return [];
    const prize = PAGES_PER_WIN[game.difficulty] ?? PAGES_PER_WIN[DEFAULT_OPPONENT_DIFFICULTY];
    const isSealed = name => knownNames.has(name) && !opened.has(name);
    const pages = [...new Set([rival, ...game.getLighters('you').map(card => card.name)])].filter(isSealed).slice(0, prize);
    const others = bestiaryPack.map(card => card.name).filter(name => isSealed(name) && !pages.includes(name));
    while (pages.length < prize && others.length) {
        pages.push(...others.splice(Math.floor(random() * others.length), 1));
    }
    return pages;
}

export class Collection {
    #storage;
    #key;
    #opened = new Set();
    // The pages that no win opened.
    #given = new Set();

    constructor(storage, key) {
        this.#storage = storage;
        this.#key = key;
        this.#load();
    }

    // Pages opened in another tab are added to the ones already known here, which
    // also keeps the collection for this visit when the browser can't store it.
    #load() {
        const saved = SavedGameStore.read(this.#storage, this.#key, isValidCollection);
        saved?.opened.filter(name => cardCatalog.has(name)).forEach(name => this.#opened.add(name));
        if (Array.isArray(saved?.given)) saved.given.forEach(name => this.#given.add(name));
    }

    get size() {
        return [...this.#opened].filter(name => knownNames.has(name)).length;
    }

    // Whether a win ever opened a page.
    get hasWonPages() {
        return [...this.#opened].some(name => !this.#given.has(name));
    }

    get isComplete() {
        return this.size === bestiaryPack.length;
    }

    has(name) {
        return this.#opened.has(name);
    }

    // Opens the page of one creature without a win. Returns whether it was sealed.
    openPage(name) {
        this.#load();
        if (this.has(name) || !cardCatalog.has(name)) return false;
        this.#given.add(name);
        this.#add([name]);
        return true;
    }

    #add(pages) {
        pages.forEach(name => this.#opened.add(name));
        SavedGameStore.write(this.#storage, this.#key, { version: 1, opened: [...this.#opened], given: [...this.#given] });
    }

    // Opens the pages a finished game earned and returns their creatures' names.
    // visitor: the name of a creature of an event, whose page a win opens besides the others.
    openPagesFor(game, rival = null, visitor = null) {
        this.#load();
        const pages = pickPagesToOpen(game, this.#opened, Math.random, rival);
        if (visitor && game.outcome === 'win' && !this.has(visitor)) pages.unshift(visitor);
        if (pages.length) this.#add(pages);
        return pages;
    }
}
