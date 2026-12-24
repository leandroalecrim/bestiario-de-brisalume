// The events of the village: a few days of the year with a mode, a scenery, a song
// and visiting creatures of their own. No DOM: the page (js/ui/event.js) and the
// tests use it.
//
// To add one, put it in the list below, its visitors in CardData.js and Lore.js, its
// mode in Modes.js (or use one that exists), its song in audio/eventSongs.js and its
// scenery in tools/eventos.py. Song and scenery have the id of the event as their name.
import { t } from './i18n/language.js';
import { bestiaryPack, cardCatalog } from './CardData.js';

// from and to: [month, day], both included. An event can cross the turn of the year.
export const villageEvents = [
    {
        id: 'natal', name: t('Natal na Vila'), mode: 'gifts', from: [12, 18], to: [12, 28],
        visitors: ['Rena Estagiária', 'Duende Embrulhão'],
        story: t('A praça amanheceu com neve, luzes e uma pilha de pacotes sem nome. Alguém vai ter que descobrir de quem é cada um.')
    },
    {
        id: 'virada', name: t('Virada na Vila'), mode: 'countdown', from: [12, 29], to: [1, 6],
        visitors: ['Sapo Fogueteiro', 'Cuco Adiantado'],
        story: t('A vila inteira olha para o relógio da torre. Ele já deu meia-noite três vezes hoje, então ninguém larga os fogos.')
    }
];

const monthNames = [
    t('janeiro'), t('fevereiro'), t('março'), t('abril'), t('maio'), t('junho'),
    t('julho'), t('agosto'), t('setembro'), t('outubro'), t('novembro'), t('dezembro')
];
const toNumber = ([month, day]) => month * 100 + day;

export const getEvent = id => villageEvents.find(event => event.id === id);

// The event of a date on the player's own calendar, or null.
export function getActiveEvent(date = new Date(), events = villageEvents) {
    const today = toNumber([date.getMonth() + 1, date.getDate()]);
    return events.find(({ from, to }) => {
        const [first, last] = [toNumber(from), toNumber(to)];
        return first <= last ? today >= first && today <= last : today >= first || today <= last;
    }) ?? null;
}

const formatDay = ([month, day]) => t('{day} de {month}', { day, month: monthNames[month - 1] });

// "28 de dezembro"
export const formatEventEnd = ({ to }) => formatDay(to);

// "18 a 28 de dezembro" or "29 de dezembro a 6 de janeiro"
export const formatEventDates = ({ from, to }) => from[0] === to[0]
    ? t('{first} a {last} de {month}', { first: from[1], last: to[1], month: monthNames[to[0] - 1] })
    : t('{from} a {to}', { from: formatDay(from), to: formatDay(to) });

export const getEventOf = visitor => villageEvents.find(event => event.visitors.includes(visitor));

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
