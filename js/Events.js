// The events of the village: a few days of the year with a mode, a scenery, a song
// and visiting creatures of their own. No DOM: the page (js/ui/event.js) and the
// tests use it.
//
// To add one, put it in the calendars below (and, for a new country, in i18n/country.js), its visitors in CardData.js and Lore.js (or
// use ones that exist), its mode in Modes.js (or use one that exists), its song in
// audio/eventSongs.js, its scenery in tools/eventos.py and what falls behind the menu in
// style.css. Song and scenery have the id of the event as their name.
import { t } from './i18n/language.js';
import { country } from './i18n/country.js';
import { bestiaryPack, cardCatalog } from './CardData.js';
import { getMode } from './Modes.js';

// from and to: [month, day], both included. An event can cross the turn of the year.
// easter: instead of them, for one that moves with Easter: its first and last days, counted
// from it. datesIn: other dates, for the countries that have their own.
// modeName: only when the name of the mode doesn't suit the event.
const christmas = {
    id: 'natal', name: t('Natal na Vila'), mode: 'gifts', from: [12, 18], to: [12, 28],
    visitors: ['Rena Estagiária', 'Duende Embrulhão'],
    story: t('A praça amanheceu com neve, luzes e uma pilha de pacotes sem nome. Alguém vai ter que descobrir de quem é cada um.')
};
const newYear = {
    id: 'virada', name: t('Virada na Vila'), mode: 'countdown', from: [12, 29], to: [1, 6],
    visitors: ['Sapo Fogueteiro', 'Cuco Adiantado'],
    story: t('A vila inteira olha para o relógio da torre. Ele já deu meia-noite três vezes hoje, então ninguém larga os fogos.')
};
// Where January 6 has a party of its own, New Year ends earlier.
const shortNewYear = { ...newYear, to: [1, 2] };
const grapes = {
    ...shortNewYear,
    story: t('São doze uvas, uma para cada badalada. O relógio da torre já deu meia-noite três vezes hoje, e a vila inteira está de boca cheia.')
};
// The visitors of Christmas come back with the last presents.
const threeKings = {
    ...christmas, id: 'reis', name: t('Dia de Reis na Vila'), modeName: t('Troca de presentes'), from: [1, 3], to: [1, 6],
    story: t('Os três camelos ainda nem chegaram, e a Rena Estagiária já se apresentou como o quarto. Todo mundo deixou os sapatos na praça, e agora ninguém acha o par do seu.')
};
const kingsCake = {
    ...threeKings, id: 'galette', name: t('Bolo de Reis na Vila'),
    story: t('O Yeti Mão-na-Massa escondeu uma fava em uma fatia do bolo e esqueceu em qual. Quem achar vira rei por um dia, então ninguém come: todo mundo só troca de fatia.')
};

// Shrove Tuesday comes 47 days before Easter. The Dominican Republic has its Carnival in
// February, until Independence Day.
const carnival = {
    id: 'carnaval', name: t('Carnaval na Vila'), mode: 'costumes', easter: [-57, -47], datesIn: { DO: { from: [2, 1], to: [2, 27] } },
    visitors: ['Pinguim Folião', 'Tatu Batuqueiro'],
    story: t('O bloco da vila saiu cedo e já deu três voltas na mesma praça. Todo mundo trocou de fantasia no caminho, e agora ninguém sabe mais quem é quem.')
};
const mardiGras = {
    ...carnival, id: 'mardigras', name: t('Terça-Feira Gorda na Vila'),
    story: t('O Yeti Mão-na-Massa fritou uma montanha de bolinhos, e só come quem vier fantasiado. A fila já deu a volta na praça, e tem gente passando de novo com outra fantasia.')
};

const everywhere = [christmas, newYear];
// The countries with events of their own. id: what the player's choice keeps.
export const regions = [
    {
        id: 'brasil', countries: ['BR', 'PT', 'IT', 'DE', 'BO', 'CO', 'EC', 'PA', 'VE'], events: [...everywhere, carnival],
        places: t('Brasil, Portugal, Itália, Alemanha, Bolívia, Colômbia, Equador, Panamá e Venezuela')
    },
    {
        id: 'espanha', countries: ['ES', 'MX', 'AR', 'UY', 'PY', 'DO', 'PR'], events: [christmas, grapes, threeKings, carnival],
        places: t('Espanha, México, Argentina, Uruguai, Paraguai, República Dominicana e Porto Rico')
    },
    {
        id: 'franca', countries: ['FR', 'BE', 'LU', 'CH'], events: [christmas, shortNewYear, kingsCake, mardiGras],
        places: t('França, Bélgica, Luxemburgo e Suíça')
    }
];
export const calendarCountries = regions.flatMap(region => region.countries);

export const getCalendar = country => (regions.find(region => region.countries.includes(country))?.events ?? everywhere)
    .map(event => event.datesIn?.[country] ? { ...event, easter: null, ...event.datesIn[country] } : event);
export const villageEvents = getCalendar(country);

// What a region has that a calendar doesn't. The same party on other dates doesn't count.
export const getRegionEvents = (region, calendar = villageEvents) => region.events.filter(({ id }) => !calendar.some(event => event.id === id));

// The regions that have something new for the player.
export const getOtherRegions = (calendar = villageEvents) => regions.filter(region => getRegionEvents(region, calendar).length);

// The events of a calendar and, after them, the ones of the regions that the player also follows.
// One that more than one region has comes only once.
export const addRegions = (ids, calendar = villageEvents) => regions.filter(({ id }) => ids.includes(id))
    .reduce((events, region) => [...events, ...getRegionEvents(region, events)], calendar);

const monthNames = [
    t('janeiro'), t('fevereiro'), t('março'), t('abril'), t('maio'), t('junho'),
    t('julho'), t('agosto'), t('setembro'), t('outubro'), t('novembro'), t('dezembro')
];
const toNumber = ([month, day]) => month * 100 + day;

const DAY = 24 * 60 * 60 * 1000;

// Easter Sunday of a year, by the Gregorian calendar, at midnight UTC.
export function getEaster(year) {
    const century = Math.floor(year / 100);
    const golden = year % 19;
    const moon = (19 * golden + century - Math.floor(century / 4) - Math.floor((century - Math.floor((century + 8) / 25) + 1) / 3) + 15) % 30;
    const weekday = (32 + 2 * (century % 4) + 2 * Math.floor(year % 100 / 4) - moon - year % 100 % 4) % 7;
    const shift = moon + weekday - 7 * Math.floor((golden + 11 * moon + 22 * weekday) / 451) + 114;
    return new Date(Date.UTC(year, Math.floor(shift / 31) - 1, shift % 31 + 1));
}

const getDaysIn = (year, { from, to, easter }) => {
    if (!easter) return { from, to };
    const [first, last] = easter.map(days => new Date(getEaster(year).getTime() + days * DAY)).map(day => [day.getUTCMonth() + 1, day.getUTCDate()]);
    return { from: first, to: last };
};

const getToday = date => toNumber([date.getMonth() + 1, date.getDate()]);

// The { from, to } of an event as told on a date: for the ones that move with Easter, the days
// of that year or, once they are over, of the next.
export function getEventDays(event, date = new Date()) {
    const days = getDaysIn(date.getFullYear(), event);
    return event.easter && getToday(date) > toNumber(days.to) ? getDaysIn(date.getFullYear() + 1, event) : days;
}

// Also finds the ones of other countries: a game or a notice stays after a trip.
export const getEvent = id => [...villageEvents, ...regions.flatMap(region => region.events)].find(event => event.id === id);

export const getEventModeName = event => event.modeName ?? getMode(event.mode).name;

// The events of a date on the player's own calendar. Only the ones of other regions share a day.
export function getActiveEvents(date = new Date(), events = villageEvents) {
    const today = getToday(date);
    return events.filter(event => {
        // Not getEventDays: the days of the next year could be the ones of today.
        const { from, to } = getDaysIn(date.getFullYear(), event);
        const [first, last] = [toNumber(from), toNumber(to)];
        return first <= last ? today >= first && today <= last : today >= first || today <= last;
    });
}

// The first of them, or null.
export const getActiveEvent = (date, events) => getActiveEvents(date, events)[0] ?? null;

const formatDay = ([month, day]) => t('{day} de {month}', { day, month: monthNames[month - 1] });

// "28 de dezembro"
export const formatEventEnd = (event, date) => formatDay(getEventDays(event, date).to);

// "18 a 28 de dezembro" or "29 de dezembro a 6 de janeiro"
export function formatEventDates(event, date) {
    const { from, to } = getEventDays(event, date);
    return from[0] === to[0] ? t('{first} a {last} de {month}', { first: from[1], last: to[1], month: monthNames[to[0] - 1] })
        : t('{from} a {to}', { from: formatDay(from), to: formatDay(to) });
}

// The first one of the calendar, for a visitor that comes to more than one, or else the one
// of another region.
export const getEventOf = visitor => [...villageEvents, ...regions.flatMap(region => region.events)].find(event => event.visitors.includes(visitor));

const packs = new Map();

// The visitors join the usual creatures only in the games of their event. The same
// list every time, because the opponent keeps what it learns about each pack.
export function getEventPack(event) {
    if (!packs.has(event)) packs.set(event, [...bestiaryPack, ...event.visitors.map(name => cardCatalog.get(name))]);
    return packs.get(event);
}

// The visitor whose page the next win opens, or null once they are all open.
export const getNextVisitor = (event, collection) => event.visitors.find(name => !collection.has(name)) ?? null;

// One visitor for each player. Yours is the one still sealed in the book, if any, and
// comes with the cards of your own deck.
export function getEventCards(event, collection, deckCards = [], random = Math.random) {
    const yours = getNextVisitor(event, collection) ?? event.visitors[Math.floor(random() * event.visitors.length)];
    const others = event.visitors.filter(name => name !== yours);
    const getCard = name => cardCatalog.get(name);
    return { you: [getCard(yours), ...deckCards], opponent: [getCard(others[Math.floor(random() * others.length)])] };
}
