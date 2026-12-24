import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { bestiaryPack, cardCatalog, visitors } from '../js/CardData.js';
import { Collection, PAGES_PER_WIN } from '../js/Collection.js';
import { Deck } from '../js/Deck.js';
import {
    addRegions, calendarCountries, formatEventDates, getActiveEvent, getActiveEvents, getCalendar, getEaster, getEvent, getEventCards, getEventModeName,
    getEventOf, getEventPack, getNextVisitor, getOtherRegions, regions, villageEvents
} from '../js/Events.js';
import { DECK_SIZE, Game, isValidSavedGame, players } from '../js/GameEngine.js';
import { gameModes, isGameMode } from '../js/Modes.js';
import { calculateDefenseBonuses } from '../js/Stat.js';
import { songs } from '../js/audio/songs.js';
import { findCountry } from '../js/i18n/country.js';

const [christmas, newYear] = villageEvents;
const none = new Set();
const calendars = [villageEvents, ...calendarCountries.map(getCalendar)];

function memoryStorage(initial = {}) {
    const items = new Map(Object.entries(initial));
    return { getItem: key => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
}

const activeOn = (year, month, day, ...rest) => getActiveEvent(new Date(year, month - 1, day, ...rest))?.id ?? null;

test('Christmas and New Year have their days, first and last included', () => {
    assert.equal(activeOn(2026, 12, 17, 23, 59), null);
    assert.equal(activeOn(2026, 12, 18), 'natal');
    assert.equal(activeOn(2026, 12, 25), 'natal');
    assert.equal(activeOn(2026, 12, 28, 23, 59), 'natal');
    assert.equal(activeOn(2026, 12, 29), 'virada');
    assert.equal(activeOn(2026, 12, 31), 'virada');
    assert.equal(activeOn(2027, 1, 1), 'virada');
    assert.equal(activeOn(2027, 1, 6, 23, 59), 'virada');
    assert.equal(activeOn(2027, 1, 7), null);
    assert.equal(activeOn(2027, 6, 24), null);
    assert.equal(activeOn(2027, 12, 24), 'natal');
});

test('another event only has to be in the list', () => {
    const fair = { id: 'feira', from: [6, 20], to: [7, 2] };
    const find = (month, day) => getActiveEvent(new Date(2027, month - 1, day), [...villageEvents, fair]);
    assert.equal(find(6, 24), fair);
    assert.equal(find(7, 2), fair);
    assert.equal(find(7, 3), null);
    assert.equal(find(12, 25), christmas);
});

test('no day has two events', () => {
    // From the earliest Carnival, in 2285, to the latest.
    for (const [year, day] of [2027, 2028, 2038, 2285].flatMap(year => Array.from({ length: 366 }, (_, i) => [year, i + 1]))) {
        const date = new Date(year, 0, day);
        calendars.forEach(events => assert.ok(events.filter(event => getActiveEvent(date, [event])).length <= 1, date.toString()));
    }
});

test('the dates are written as people say them', () => {
    assert.equal(formatEventDates(christmas), '18 a 28 de dezembro');
    assert.equal(formatEventDates(newYear), '29 de dezembro a 6 de janeiro');
});

test('every event has a mode, a song, a scenery and visitors, and every visitor has an event', () => {
    calendars.flat().forEach(event => {
        assert.ok(isGameMode(event.mode), event.mode);
        assert.ok(songs[event.id], event.id);
        assert.ok(existsSync(new URL(`../img/eventos/${event.id}.png`, import.meta.url)), event.id);
        assert.ok(event.visitors.length >= players.length);
    });
    visitors.forEach(({ name }) => {
        assert.ok(getEventOf(name), name);
        // Carnival isn't everywhere, but who lives without it can still get it.
        calendars.forEach(events => assert.ok(addRegions(regions.map(({ id }) => id), events).some(event => event.visitors.includes(name)), name));
    });
});

test('the country comes from the time zone, and from the language only when the browser hides it', () => {
    assert.equal(findCountry('Europe/Madrid', 'fr-FR'), 'ES');
    assert.equal(findCountry('America/Argentina/Ushuaia', 'en-US'), 'AR');
    assert.equal(findCountry('America/Sao_Paulo', 'es-MX'), 'BR');
    assert.equal(findCountry('America/New_York', 'es-MX'), null);
    assert.equal(findCountry('UTC', 'es-MX'), 'MX');
    assert.equal(findCountry('Etc/UTC', 'fr-Latn-CH'), 'CH');
    assert.equal(findCountry('UTC', 'pt-BR'), 'BR');
    assert.equal(findCountry('UTC', 'en-US'), null);
    assert.equal(findCountry('UTC', 'es'), null);
    assert.equal(findCountry(undefined, undefined), null);
});

test('each country has its own event on the first days of January', () => {
    const find = (country, month, day) => getActiveEvent(new Date(2027, month - 1, day), getCalendar(country))?.id ?? null;
    assert.deepEqual(['BR', 'ES', 'MX', 'AR', 'FR', null].map(country => find(country, 1, 5)), ['virada', 'reis', 'reis', 'reis', 'galette', 'virada']);
    calendarCountries.forEach(country => {
        const hasKings = getCalendar(country).some(({ id }) => ['reis', 'galette'].includes(id));
        assert.equal(find(country, 12, 25), 'natal');
        assert.equal(find(country, 1, 2), 'virada');
        assert.equal(find(country, 1, 3) !== 'virada', hasKings);
        assert.notEqual(find(country, 1, 6), null);
        assert.equal(find(country, 1, 7), null);
    });
});

test('Easter falls on the right day', () => {
    const dates = { 2024: '03-31', 2025: '04-20', 2026: '04-05', 2027: '03-28', 2028: '04-16', 2029: '04-01', 2038: '04-25', 2285: '03-22' };
    Object.entries(dates).forEach(([year, day]) => assert.equal(getEaster(Number(year)).toISOString().slice(0, 10), `${year}-${day}`));
});

test('Carnival moves every year, and each country has its own', () => {
    const find = (country, year, month, day, ...rest) => getActiveEvent(new Date(year, month - 1, day, ...rest), getCalendar(country))?.id ?? null;
    assert.equal(find('BR', 2027, 1, 29, 23, 59), null);
    assert.equal(find('BR', 2027, 1, 30), 'carnaval');
    assert.equal(find('BR', 2027, 2, 9, 23, 59), 'carnaval');
    assert.equal(find('BR', 2027, 2, 10), null);
    // One of the days of 2028.
    assert.equal(find('BR', 2027, 2, 27), null);
    assert.equal(find('BR', 2028, 2, 9), null);
    assert.equal(find('BR', 2028, 2, 29), 'carnaval');
    assert.deepEqual(['PT', 'MX', 'AR', 'ES', 'FR', 'CH', 'DO', null].map(country => find(country, 2027, 2, 9)),
        ['carnaval', 'carnaval', 'carnaval', 'carnaval', 'mardigras', 'mardigras', 'carnaval', null]);
    assert.deepEqual([[1, 31], [2, 1], [2, 27], [2, 28]].map(day => find('DO', 2027, ...day)), [null, 'carnaval', 'carnaval', null]);
});

test('the dates of Carnival are the next ones', () => {
    const carnival = getEvent('carnaval');
    assert.equal(formatEventDates(carnival, new Date(2027, 0, 5)), '30 de janeiro a 9 de fevereiro');
    assert.equal(formatEventDates(carnival, new Date(2027, 1, 9, 23)), '30 de janeiro a 9 de fevereiro');
    assert.equal(formatEventDates(carnival, new Date(2027, 1, 10)), '19 a 29 de fevereiro');
    assert.equal(formatEventDates(getCalendar('DO').find(({ id }) => id === 'carnaval')), '1 a 27 de fevereiro');
});

test('a party that two regions have comes only once', () => {
    const events = addRegions(['brasil', 'espanha', 'franca']);
    assert.equal(new Set(events.map(({ id }) => id)).size, events.length);
    assert.deepEqual(getActiveEvents(new Date(2027, 1, 9), events).map(({ id }) => id), ['carnaval', 'mardigras']);
});

test('the player can also get the events of other regions, after the ones of their country', () => {
    const find = (country, ids, month, day) => getActiveEvents(new Date(2027, month - 1, day), addRegions(ids, getCalendar(country))).map(({ id }) => id);
    assert.deepEqual(find('BR', [], 1, 5), ['virada']);
    assert.deepEqual(find('BR', ['franca', 'espanha', 'outra', ''], 1, 5), ['virada', 'reis', 'galette']);
    assert.deepEqual(find('ES', ['espanha', 'franca'], 1, 5), ['reis', 'galette']);
    assert.deepEqual(find('FR', ['espanha'], 1, 1), ['virada']);
    assert.deepEqual(find('BR', ['franca', 'espanha'], 12, 25), ['natal']);
    const offered = country => getOtherRegions(getCalendar(country)).map(({ id }) => id);
    assert.deepEqual(['BR', 'MX', 'CH'].map(offered), [['espanha', 'franca'], ['franca'], ['brasil', 'espanha']]);
    assert.deepEqual(getOtherRegions().map(({ id }) => id), ['brasil', 'espanha', 'franca']);
    // The id is what the choice keeps.
    assert.deepEqual(regions.map(({ id }) => id), ['brasil', 'espanha', 'franca']);
});

test('a game of an event of another country can go on after a trip', () => {
    calendars.flat().forEach(event => assert.equal(getEvent(event.id)?.mode, event.mode));
    assert.equal(getEvent('outro'), undefined);
    assert.equal(getEventModeName(getEvent('natal')), 'Amigo secreto');
    assert.equal(getEventModeName(getEvent('reis')), 'Troca de presentes');
});

test('the visitors stay out of the other games', () => {
    visitors.forEach(card => {
        assert.ok(!bestiaryPack.includes(card), card.name);
        assert.equal(cardCatalog.get(card.name), card);
    });
    villageEvents.forEach(event => assert.ok(!gameModes.some(({ id }) => id === event.mode)));
    const game = new Game();
    game.deal();
    assert.ok(players.every(player => [...game.decks[player], ...game.hands[player]].every(card => !visitors.includes(card))));
});

test('the pack of an event is always the same list and keeps the stats even', () => {
    villageEvents.forEach(event => {
        assert.equal(getEventPack(event), getEventPack(event));
        assert.equal(getEventPack(event).length, bestiaryPack.length + event.visitors.length);
        assert.deepEqual(calculateDefenseBonuses(getEventPack(event)), { Armor: 1, Will: 1 });
    });
});

test('each player gets a visitor, and yours is the one still sealed', () => {
    const [first, second] = christmas.visitors;
    for (const random of [() => 0, () => 0.99]) {
        const cards = getEventCards(christmas, none, [], random);
        assert.deepEqual([cards.you[0].name, cards.opponent[0].name], [first, second]);
        assert.equal(getEventCards(christmas, new Set([first]), [], random).you[0].name, second);
    }
    assert.equal(getEventCards(christmas, new Set(christmas.visitors), [], () => 0.99).you[0].name, second);
});

test('a full deck gives its last place to the visitor', () => {
    const own = bestiaryPack.slice(0, DECK_SIZE);
    const game = new Game({ pack: getEventPack(newYear), mode: newYear.mode });
    game.deal(getEventCards(newYear, none, own));
    const dealt = player => [...game.decks[player], ...game.hands[player]];
    assert.equal(dealt('you').length, DECK_SIZE);
    assert.deepEqual(dealt('you').filter(card => own.includes(card)).length, DECK_SIZE - 1);
    assert.ok(dealt('you').includes(cardCatalog.get(newYear.visitors[0])));
    assert.ok(dealt('opponent').includes(cardCatalog.get(newYear.visitors[1])));
    assert.equal(new Set(players.flatMap(dealt)).size, DECK_SIZE * 2);
    assert.ok(isValidSavedGame(JSON.parse(JSON.stringify(game.toSavedGame()))));
});

test('each win opens the page of one visitor besides the usual ones', () => {
    const storage = memoryStorage();
    const collection = new Collection(storage, 'colecao');
    const win = { outcome: 'win', difficulty: 'normal', getLighters: () => [cardCatalog.get(christmas.visitors[0]), ...bestiaryPack.slice(0, 5)] };
    const pages = collection.openPagesFor(win, null, getNextVisitor(christmas, collection));
    assert.equal(pages[0], christmas.visitors[0]);
    assert.equal(pages.length, PAGES_PER_WIN.normal + 1);
    assert.equal(getNextVisitor(christmas, collection), christmas.visitors[1]);
    collection.openPagesFor({ outcome: 'loss' }, null, getNextVisitor(christmas, collection));
    assert.ok(!collection.has(christmas.visitors[1]));
    collection.openPagesFor(win, null, getNextVisitor(christmas, collection));
    assert.equal(getNextVisitor(christmas, collection), null);
    const nextVisit = new Collection(storage, 'colecao');
    assert.ok(christmas.visitors.every(name => nextVisit.has(name)));
    assert.equal(nextVisit.size, PAGES_PER_WIN.normal * 2);
});

test('the book is complete without the visitors, and they never enter your deck', () => {
    const saved = JSON.stringify({ version: 1, opened: bestiaryPack.map(card => card.name) });
    assert.ok(new Collection(memoryStorage({ colecao: saved }), 'colecao').isComplete);
    const deck = new Deck(memoryStorage(), 'baralho', { has: () => true });
    assert.ok(deck.canChoose(bestiaryPack[0].name));
    visitors.forEach(({ name }) => assert.equal(deck.toggle(name), false));
});
