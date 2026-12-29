import test from 'node:test';
import assert from 'node:assert/strict';
import { bestiaryPack } from '../js/CardData.js';
import { describeResult } from '../js/Daily.js';
import { getEvent } from '../js/Events.js';
import { GAMES_TO_INVITE, MAX_GAMES, MAX_NEWS, Notices } from '../js/Notices.js';

const KEY = 'avisos';
const [first, second] = bestiaryPack.map(card => card.name);

function createStorage(value = null) {
    const data = new Map(value === null ? [] : [[KEY, value]]);
    return { getItem: key => data.get(key) ?? null, setItem: (key, text) => data.set(key, text) };
}

const createGame = (outcome, lanterns = { you: 4, opponent: 2 }) =>
    ({ outcome, goal: 4, duels: 8, mode: 'classic', difficulty: 'easy', countLanterns: player => lanterns[player] });

test('news come newest first and stay unread until the list is opened', () => {
    const storage = createStorage();
    const notices = new Notices(storage, KEY);
    notices.add('pages', [first, second], new Date(1000));
    notices.add('seals', ['mao-leve'], new Date(2000));
    notices.add('modes', []);
    assert.deepEqual(notices.news.map(({ kind, at }) => [kind, at]), [['seals', 2000], ['pages', 1000]]);
    assert.equal(new Notices(storage, KEY).unreadCount, 2);
    notices.markAllRead();
    assert.equal(new Notices(storage, KEY).unreadCount, 0);
    assert.equal(notices.news.length, 2);
});

test('an event is announced once each time it comes, even across the turn of the year', () => {
    const storage = createStorage();
    const turn = getEvent('virada');
    const announce = (...date) => new Notices(storage, KEY).addEvent(turn, new Date(...date));
    assert.equal(announce(2026, 11, 30), true);
    assert.equal(announce(2026, 11, 31), false);
    assert.equal(announce(2027, 0, 3), false);
    assert.equal(announce(2027, 11, 29), true);
    assert.equal(new Notices(storage, KEY).news.length, 2);
});

test('an event that moves with Easter is announced once a year', () => {
    const storage = createStorage();
    const announce = (...date) => new Notices(storage, KEY).addEvent(getEvent('carnaval'), new Date(...date));
    assert.deepEqual([announce(2027, 0, 30), announce(2027, 1, 9), announce(2028, 1, 19)], [true, false, true]);
});

test('two events on the same days are announced once each', () => {
    const storage = createStorage();
    storage.setItem(KEY, '{"version":1,"news":[],"games":[],"lastEvent":"virada-2026"}');
    const announce = id => new Notices(storage, KEY).addEvent(getEvent(id), new Date(2027, 0, 5));
    assert.deepEqual(['virada', 'reis', 'virada', 'reis', 'galette', 'reis'].map(announce), [false, true, false, false, true, false]);
});

test('the log keeps the last games', () => {
    const storage = createStorage();
    const notices = new Notices(storage, KEY);
    for (let i = 0; i < MAX_GAMES + 5; i++) notices.addGame(createGame('win'), {}, new Date(i));
    notices.addGame(createGame('loss', { you: 1, opponent: 5 }), { stop: 'ponte' }, new Date(9000));
    const saved = new Notices(storage, KEY);
    assert.equal(saved.games.length, MAX_GAMES);
    assert.equal(saved.games[0].stop, 'ponte');
    // The fireworks can light a fifth lantern, but the score stops at the goal.
    assert.equal(describeResult(saved.games[0]), 'Derrota por 4 a 1 em 8 duelos');
    assert.equal(saved.unreadCount, 0);
});

test('the list of news has a limit', () => {
    const notices = new Notices(createStorage(), KEY);
    for (let i = 0; i < MAX_NEWS + 3; i++) notices.add('pages', [first]);
    assert.equal(notices.news.length, MAX_NEWS);
});

test('two open tabs add to the same lists', () => {
    const storage = createStorage();
    const [one, other] = [new Notices(storage, KEY), new Notices(storage, KEY)];
    one.addGame(createGame('win'));
    other.addGame(createGame('draw', { you: 0, opponent: 0 }));
    assert.deepEqual(other.games.map(({ outcome }) => outcome), ['draw', 'win']);
});

test('damaged or unknown entries are left out', () => {
    const news = { at: 1, kind: 'pages', items: [first], isRead: false };
    const save = JSON.stringify({
        version: 1, games: [null, { at: 1, outcome: 'win' }],
        news: [news, null, { ...news, items: ['Ninguém'] }, { ...news, kind: 'toString' }, { ...news, items: [] }]
    });
    const notices = new Notices(createStorage(save), KEY);
    assert.deepEqual([notices.news, notices.games], [[news], []]);
    ['{', '[]', '{"version":2}'].forEach(text => assert.equal(new Notices(createStorage(text), KEY).news.length, 0));
});

test('without storage, the notices last for the visit', () => {
    const blocked = () => { throw new Error('blocked'); };
    const notices = new Notices({ getItem: () => null, setItem: blocked }, KEY);
    notices.add('pages', [first]);
    notices.addGame(createGame('win'));
    assert.deepEqual([notices.unreadCount, notices.games.length], [1, 1]);
});

test('the invitation to comment comes once, after some games', () => {
    const storage = createStorage();
    const notices = new Notices(storage, KEY);
    for (let i = 1; i < GAMES_TO_INVITE; i++) notices.addGame(createGame('win'));
    assert.equal(notices.inviteToComment(), false);
    notices.addGame(createGame('loss'));
    assert.equal(notices.inviteToComment(), true);
    assert.equal(notices.inviteToComment(), false);
    assert.deepEqual(new Notices(storage, KEY).news.map(({ kind }) => kind), ['comment']);
});
