// The player's own deck: up to DECK_SIZE creatures with open pages in the
// Bestiary. The deal completes a smaller one, so it can be used from the first
// open page. No DOM: the page (js/ui/deck.js) and the tests use it.
import { bestiaryPack, cardCatalog } from './CardData.js';
import { DECK_SIZE } from './GameEngine.js';
import * as SavedGameStore from './SavedGameStore.js';

// The visitors of the events have pages too, but don't stay for other games.
const packNames = new Set(bestiaryPack.map(card => card.name));
const isValidDeck = saved => saved?.version === 1 && Array.isArray(saved.cards);

export class Deck {
    #storage;
    #key;
    #collection;
    #names = new Set();
    #isOn = true;

    // collection: what has(name) of the Bestiary says about each creature.
    constructor(storage, key, collection) {
        this.#storage = storage;
        this.#key = key;
        this.#collection = collection;
        const saved = SavedGameStore.read(storage, key, isValidDeck);
        if (!saved) return;
        [...new Set(saved.cards)].filter(name => this.canChoose(name)).slice(0, DECK_SIZE).forEach(name => this.#names.add(name));
        this.#isOn = saved.on !== false;
    }

    #save() {
        SavedGameStore.write(this.#storage, this.#key, { version: 1, on: this.#isOn, cards: [...this.#names] });
    }

    // The chosen creatures, in the order they were chosen.
    get cards() {
        return [...this.#names].map(name => cardCatalog.get(name));
    }

    get size() {
        return this.#names.size;
    }

    get isFull() {
        return this.size >= DECK_SIZE;
    }

    // Whether the games use it. When they don't, every card is dealt at random.
    get isOn() {
        return this.#isOn && this.size > 0;
    }

    // The cards that are sure to be yours in a game.
    get cardsToDeal() {
        return this.isOn ? this.cards : [];
    }

    has(name) {
        return this.#names.has(name);
    }

    canChoose(name) {
        return packNames.has(name) && this.#collection.has(name);
    }

    // Puts a creature in the deck or takes it out. Returns whether anything
    // changed: sealed creatures and a full deck refuse new ones.
    toggle(name) {
        if (!this.#names.delete(name)) {
            if (this.isFull || !this.canChoose(name)) return false;
            // The first choice of an empty deck puts it to use.
            if (!this.size) this.#isOn = true;
            this.#names.add(name);
        }
        this.#save();
        return true;
    }

    setOn(isOn) {
        this.#isOn = isOn;
        this.#save();
    }

    clear() {
        this.#names.clear();
        this.#save();
    }
}
