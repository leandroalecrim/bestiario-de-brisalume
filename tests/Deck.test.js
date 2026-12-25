import test from 'node:test';
import assert from 'node:assert/strict';
import { Deck } from '../js/Deck.js';
import { bestiaryPack } from '../js/CardData.js';
import { Game, DECK_SIZE, isValidSavedGame } from '../js/GameEngine.js';
import { getAllies, getChosenCards, getRivalCards, journeyChapters, journeyStops } from '../js/Journey.js';

const KEY = 'baralho';
const names = bestiaryPack.map(card => card.name);
const everything = { has: () => true };

function createStorage(value = null) {
    const data = new Map(value === null ? [] : [[KEY, value]]);
    return { getItem: key => data.get(key) ?? null, setItem: (key, text) => data.set(key, text) };
}

function createDeck(chosen, storage = createStorage()) {
    const deck = new Deck(storage, KEY, everything);
    chosen.forEach(name => deck.toggle(name));
    return deck;
}

const getDealt = (game, player) => [...game.decks[player], ...game.hands[player]];

test('choosing a creature again takes it out', () => {
    const deck = createDeck(names.slice(0, 3));
    assert.equal(deck.toggle(names[1]), true);
    assert.deepEqual(deck.cards.map(({ name }) => name), [names[0], names[2]]);
});

test('sealed creatures and a full deck refuse new ones', () => {
    const sealed = new Deck(createStorage(), KEY, { has: name => name === names[0] });
    assert.equal(sealed.toggle(names[1]), false);
    assert.equal(sealed.toggle('Outra'), false);
    assert.equal(sealed.toggle(names[0]), true);

    const deck = createDeck(names.slice(0, DECK_SIZE));
    assert.ok(deck.isFull);
    assert.equal(deck.toggle(names[DECK_SIZE]), false);
    assert.equal(deck.size, DECK_SIZE);
    assert.equal(deck.toggle(names[0]), true);
});

test('the deck and whether it is used are kept for the next visit', () => {
    const storage = createStorage();
    createDeck(names.slice(0, 4), storage).setOn(false);
    const later = new Deck(storage, KEY, everything);
    assert.equal(later.size, 4);
    assert.equal(later.isOn, false);
    assert.deepEqual(later.cardsToDeal, []);
    later.setOn(true);
    assert.equal(later.cardsToDeal.length, 4);
});

test('an empty deck is not used, and the first choice puts it to use', () => {
    const deck = createDeck(names.slice(0, 2));
    deck.setOn(false);
    deck.clear();
    assert.equal(deck.isOn, false);
    deck.toggle(names[0]);
    assert.equal(deck.isOn, true);
});

test('a damaged save starts an empty deck; repeated, unknown, sealed and extra cards are ignored', t => {
    t.mock.method(console, 'warn', () => {});
    ['{', 'null', '{"version":1}'].forEach(text => assert.equal(new Deck(createStorage(text), KEY, everything).size, 0, text));
    const save = cards => createStorage(JSON.stringify({ version: 1, on: true, cards }));
    assert.equal(new Deck(save([names[0], names[0], 'Outra', null]), KEY, everything).size, 1);
    assert.equal(new Deck(save(names), KEY, everything).size, DECK_SIZE);
    assert.equal(new Deck(save(names.slice(0, 3)), KEY, { has: name => name !== names[0] }).size, 2);
});

test('a game deals your deck to you, completes it and never repeats a card', () => {
    [0, 1, 5, DECK_SIZE].forEach(size => {
        const { cardsToDeal } = createDeck(names.slice(0, size));
        const game = new Game();
        game.deal({ you: cardsToDeal });
        const yours = getDealt(game, 'you');
        assert.equal(yours.length, DECK_SIZE);
        assert.ok(cardsToDeal.every(card => yours.includes(card)));
        assert.equal(new Set([...yours, ...getDealt(game, 'opponent')]).size, DECK_SIZE * 2);
        assert.ok(isValidSavedGame(game.toSavedGame()));
    });
});

test('in the journey the rival keeps its element, even the creatures of your deck', () => {
    journeyStops.forEach(stop => {
        const rivals = getRivalCards(stop);
        const own = [...rivals.slice(0, 2), ...bestiaryPack.filter(card => !rivals.includes(card)).slice(0, DECK_SIZE - 2)];
        const game = new Game(stop);
        game.deal(getChosenCards(stop, own));
        assert.ok(getDealt(game, 'opponent').every(card => rivals.includes(card)), stop.id);
        assert.ok(rivals.every(card => !getDealt(game, 'you').includes(card)), stop.id);
        assert.ok(own.slice(2).every(card => getDealt(game, 'you').includes(card)), stop.id);
        assert.equal(getDealt(game, 'you').length, DECK_SIZE);
    });
});

test('in the last game of each chapter the allies take the places left in your deck', () => journeyChapters.forEach(({ stops }) => {
    const final = stops.at(-1);
    const allies = getAllies(final);
    const others = bestiaryPack.filter(card => !allies.includes(card) && !getRivalCards(final).includes(card));
    const half = getChosenCards(final, others.slice(0, 5)).you;
    assert.deepEqual(half, [...others.slice(0, 5), ...allies]);
    assert.deepEqual(getChosenCards(final, others.slice(0, DECK_SIZE)).you, others.slice(0, DECK_SIZE));
}));
