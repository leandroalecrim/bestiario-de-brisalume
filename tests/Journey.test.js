import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { Journey, getAllies, getChapter, getChosenCards, getRivalCards, getStop, getStopCard, getStopPlace, isLastStop, journeyChapters, journeyStops } from '../js/Journey.js';
import { bestiaryPack } from '../js/CardData.js';
import { Game, DECK_SIZE } from '../js/GameEngine.js';
import { getMode, gameModes, prizeModes } from '../js/Modes.js';
import { DUELS_PER_PLACE, getHinderedElement, getPlace, places } from '../js/Places.js';
import { scenes } from '../js/cutscene/scenes.js';
import { opponentDifficulties } from '../js/OpponentAI.js';
import { elementCircle } from '../js/Type.js';

const KEY = 'jornada';
const [lanterns, signs, band] = journeyChapters;
const finals = journeyChapters.map(({ stops }) => stops.at(-1));

function createStorage(value = null) {
    const data = new Map(value === null ? [] : [[KEY, value]]);
    return { getItem: key => data.get(key) ?? null, setItem: (key, text) => data.set(key, text) };
}

test('each stop of a chapter has a rival of its own element, a known mode and level, and its art', () => {
    journeyChapters.forEach(({ stops, scene }) => {
        assert.deepEqual(stops.map(stop => getStopCard(stop).type).sort(), [...elementCircle].sort());
        assert.deepEqual(stops.map(({ site }) => site).sort(), places.map(({ id }) => id).sort());
        assert.ok(scenes[scene], scene);
    });
    assert.equal(new Set(journeyStops.map(({ rival }) => rival)).size, journeyStops.length);
    assert.equal(new Set(journeyStops.map(({ id }) => id)).size, journeyStops.length);
    journeyStops.forEach(stop => {
        assert.ok(getMode(stop.mode), stop.id);
        assert.ok(opponentDifficulties.includes(stop.difficulty), stop.id);
        assert.ok(getStopPlace(stop), stop.id);
        ['nickname', 'prologue', 'retry', 'win', 'loss'].forEach(text => assert.ok(stop[text], `${stop.id} ${text}`));
    });
    lanterns.stops.forEach(({ id }) => assert.ok(existsSync(new URL(`../img/jornada/luz-${id}.png`, import.meta.url)), id));
});

test('the first chapter uses the modes without places, music or sparks, and its last stop has the rules of all of them', () => {
    const modes = gameModes.filter(({ rules }) => !['places', 'music', 'sparks'].some(rule => rules.includes(rule)));
    assert.deepEqual(new Set(lanterns.stops.map(({ mode }) => mode)), new Set(modes.map(({ id }) => id)));
    assert.deepEqual(new Set(getMode(finals[0].mode).rules), new Set(modes.flatMap(({ rules }) => rules)));
    lanterns.stops.forEach(({ route }) => assert.equal(route, undefined));
});

test('in the second chapter each game goes once through the place that helps the rival and once through the one that hinders it', () => {
    signs.stops.forEach(stop => {
        const { type } = getStopCard(stop);
        assert.ok(getMode(stop.mode).rules.includes('places'), stop.id);
        assert.equal(stop.route[0], stop.site);
        assert.equal(new Set(stop.route).size, stop.route.length);
        // Enough places for the longest game.
        assert.equal(stop.route.length * DUELS_PER_PLACE, DECK_SIZE);
        const route = stop.route.map(getPlace);
        assert.ok(route.slice(1).some(({ element }) => element === type), stop.id);
        assert.ok(route.slice(1).some(place => getHinderedElement(place) === type), stop.id);
        const game = new Game(stop);
        game.deal(getChosenCards(stop));
        assert.deepEqual(game.route.slice(0, stop.route.length), stop.route);
    });
});

test('every game of the third chapter has music, and only them', () => {
    journeyChapters.forEach(chapter => chapter.stops.forEach(({ id, mode }) =>
        assert.equal(getMode(mode).rules.includes('music'), chapter === band, id)));
});

test('who finished the second chapter before the third existed goes on from there', () => {
    const won = [...lanterns.stops, ...signs.stops].map(({ id }) => id);
    const journey = new Journey(createStorage(JSON.stringify({ version: 1, won })), KEY);
    assert.equal(journey.next, band.stops[0]);
    assert.ok(journey.isChapterOpen(band) && !journey.isComplete);
    assert.deepEqual(journey.prizes, ['festival', 'parade']);
});

test('the prize of each chapter is the mode of its last game', () => {
    assert.deepEqual(journeyChapters.map(({ prize }) => prize), prizeModes);
    assert.deepEqual(finals.map(({ mode }) => mode), prizeModes);
});

test('a rival plays with itself and with creatures of its element', () => {
    journeyStops.forEach(stop => {
        const game = new Game(stop);
        game.deal(getChosenCards(stop));
        const cards = [...game.decks.opponent, ...game.hands.opponent];
        assert.equal(cards.length, DECK_SIZE);
        assert.ok(cards.includes(getStopCard(stop)), stop.id);
        assert.ok(cards.every(card => getRivalCards(stop).includes(card)), stop.id);
        // The ones left out of its deck don't go to yours.
        assert.ok([...game.decks.you, ...game.hands.you].every(card => !getRivalCards(stop).includes(card)), stop.id);
    });
});

test('every creature of the element can come with the rival', () => {
    const [stop] = journeyStops;
    const seen = new Set();
    let seed = 0;
    const random = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 40; i++) getChosenCards(stop, [], random).opponent.slice(0, DECK_SIZE).forEach(card => seen.add(card));
    assert.equal(seen.size, getRivalCards(stop).length);
});

test('only in the last game of a chapter its other rivals are in your deck', () => journeyChapters.forEach(({ stops }) => {
    const final = stops.at(-1);
    stops.slice(0, -1).forEach(stop => assert.deepEqual(getAllies(stop), []));
    const game = new Game(final);
    game.deal(getChosenCards(final));
    const cards = [...game.decks.you, ...game.hands.you];
    assert.equal(cards.length, DECK_SIZE);
    assert.ok(stops.slice(0, -1).every(stop => cards.includes(getStopCard(stop))));
    assert.equal(new Set([...cards, ...game.decks.opponent, ...game.hands.opponent]).size, DECK_SIZE * 2);
}));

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

test('who was in the first chapter before the second existed goes on from there', () => {
    const load = won => new Journey(createStorage(JSON.stringify({ version: 1, won })), KEY);
    const halfway = load(['ponte', 'mata', 'moinho']);
    assert.equal(halfway.next.id, 'sotao');
    assert.ok(!halfway.isChapterOpen(signs));
    assert.deepEqual(halfway.prizes, []);
    const complete = load(['ponte', 'mata', 'moinho', 'sotao', 'padaria', 'chamine']);
    assert.ok(complete.isChapterComplete(lanterns) && complete.isChapterOpen(signs) && !complete.isComplete);
    assert.equal(complete.next, signs.stops[0]);
    assert.deepEqual(complete.prizes, ['festival']);
    assert.equal(complete.countWon(signs), 0);
});

test('every stop knows its chapter', () => {
    journeyChapters.forEach(chapter => chapter.stops.forEach((stop, i) => {
        assert.equal(getChapter(stop), chapter);
        assert.equal(isLastStop(stop), i === chapter.stops.length - 1);
    }));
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

test('every creature can still be dealt when the journey chooses some', () => finals.forEach(final => {
    const seen = new Set();
    for (let i = 0; i < 200; i++) {
        const game = new Game(final);
        game.deal(getChosenCards(final));
        game.decks.you.concat(game.hands.you).forEach(card => seen.add(card));
    }
    assert.equal(seen.size, bestiaryPack.length - getRivalCards(final).length);
}));
