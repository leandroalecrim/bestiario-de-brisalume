import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { Journey, getAllies, getChosenCards, getRivalCards, getStop, getStopCard, journeyStops } from '../js/Journey.js';
import { bestiaryPack } from '../js/CardData.js';
import { Game, DECK_SIZE } from '../js/GameEngine.js';
import { getMode, gameModes } from '../js/Modes.js';
import { opponentDifficulties } from '../js/OpponentAI.js';
import { elementCircle } from '../js/Type.js';

const KEY = 'jornada';
const final = journeyStops.at(-1);

function createStorage(value = null) {
    const data = new Map(value === null ? [] : [[KEY, value]]);
    return { getItem: key => data.get(key) ?? null, setItem: (key, text) => data.set(key, text) };
}

test('each stop has a rival of its own element, a known mode and level, and its art', () => {
    assert.deepEqual(journeyStops.map(stop => getStopCard(stop).type).sort(), [...elementCircle].sort());
    assert.equal(new Set(journeyStops.map(({ id }) => id)).size, journeyStops.length);
    journeyStops.forEach(stop => {
        assert.ok(getMode(stop.mode), stop.id);
        assert.ok(opponentDifficulties.includes(stop.difficulty), stop.id);
        ['place', 'nickname', 'prologue', 'retry', 'win', 'loss'].forEach(text => assert.ok(stop[text], `${stop.id} ${text}`));
        assert.ok(existsSync(new URL(`../img/jornada/luz-${stop.id}.png`, import.meta.url)), stop.id);
    });
});

test('the journey uses every mode but the stroll, and the last stop has the rules of all of them', () => {
    // The stroll goes through the places by itself.
    const modes = gameModes.filter(({ id }) => id !== 'stroll');
    assert.deepEqual(new Set(journeyStops.map(({ mode }) => mode)), new Set(modes.map(({ id }) => id)));
    assert.deepEqual(new Set(getMode(final.mode).rules), new Set(modes.flatMap(({ rules }) => rules)));
});

test('a rival plays with all the creatures of its element', () => {
    journeyStops.forEach(stop => {
        const game = new Game(stop);
        game.deal(getChosenCards(stop));
        const cards = [...game.decks.opponent, ...game.hands.opponent];
        assert.equal(cards.length, DECK_SIZE);
        assert.ok(getRivalCards(stop).includes(getStopCard(stop)));
        assert.ok(getRivalCards(stop).every(card => cards.includes(card)), stop.id);
    });
});

test('only in the last game the other rivals are in your deck', () => {
    assert.deepEqual(getAllies(journeyStops[0]), []);
    const game = new Game(final);
    game.deal(getChosenCards(final));
    const cards = [...game.decks.you, ...game.hands.you];
    assert.equal(cards.length, DECK_SIZE);
    assert.ok(journeyStops.slice(0, -1).every(stop => cards.includes(getStopCard(stop))));
    assert.equal(new Set([...cards, ...game.decks.opponent, ...game.hands.opponent]).size, DECK_SIZE * 2);
});

test('the stops open one at a time and stay open after a win', () => {
    const journey = new Journey(createStorage(), KEY);
    journeyStops.forEach((stop, i) => {
        assert.equal(journey.next, stop);
        assert.deepEqual(journeyStops.map(({ id }) => journey.isOpen(id)), journeyStops.map((_, j) => j <= i));
        assert.equal(journey.win(stop.id), true);
        assert.equal(journey.win(stop.id), false);
    });
    assert.equal(journey.next, null);
    assert.ok(journey.isComplete);
});

test('the progress is kept for the next visit', () => {
    const storage = createStorage();
    new Journey(storage, KEY).win('ponte');
    const later = new Journey(storage, KEY);
    assert.equal(later.size, 1);
    assert.equal(later.next.id, 'mata');
});

test('a broken save or an unknown stop does not count', () => {
    const warn = console.warn;
    console.warn = () => {};
    ['{', 'null', '{"version":1}', '{"version":1,"won":["lua"]}'].forEach(text => {
        assert.equal(new Journey(createStorage(text), KEY).size, 0, text);
    });
    console.warn = warn;
    assert.equal(getStop('lua'), null);
    assert.equal(getStop(undefined), null);
    assert.equal(new Journey(createStorage(), KEY).win('lua'), false);
});

test('every creature can still be dealt when the journey chooses some', () => {
    const seen = new Set();
    for (let i = 0; i < 200; i++) {
        const game = new Game(final);
        game.deal(getChosenCards(final));
        game.decks.you.concat(game.hands.you).forEach(card => seen.add(card));
    }
    assert.equal(seen.size, bestiaryPack.length - getRivalCards(final).length);
});
