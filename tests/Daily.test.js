import test from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_DIFFICULTY, DailyGame, DailyRecord, createRandom, describeResult, getDailyMode, getDay, getShareText, getTimeToNextDay } from '../js/Daily.js';
import { DECK_SIZE, Game, players } from '../js/GameEngine.js';
import { prizeModes } from '../js/Modes.js';
import { stats } from '../js/Stat.js';

const KEY = 'desafio';
const DAYS = Array.from({ length: 12 }, (_, i) => i + 1);

function createStorage(value = null) {
    const data = new Map(value === null ? [] : [[KEY, value]]);
    return { getItem: key => data.get(key) ?? null, setItem: (key, text) => data.set(key, text) };
}

const getNames = game => players.map(player => [...game.decks[player], ...game.hands[player]].map(card => card.name));

function deal(day) {
    const game = new DailyGame({ day });
    game.deal();
    return game;
}

// Plays one duel always choosing the first card. The stat changes with the duel.
function playDuel(game) {
    if (game.windTurner) game.turnWind(game.windTurner === 'you' ? game.wind : game.pickOpponentWind());
    if (game.pendingKeepsake) {
        const heir = game.pendingKeepsake.player === 'you' ? game.hands.you.find(card => !game.keepsakes[card.name]) : game.pickOpponentHeir();
        game.giveKeepsake(heir);
    }
    if (game.attacker === 'you') {
        game.declareAttack(game.hands.you[0], stats[game.duels % stats.length]);
        const { card, helper } = game.pickOpponentAnswer();
        return game.answerAttack(card, helper);
    }
    const { card, stat, helper } = game.pickOpponentAttack();
    game.declareAttack(card, stat, helper);
    return game.answerAttack(game.hands.you[0]);
}

function play(game, onDuel = () => game) {
    while (!game.isOver) {
        playDuel(game);
        if (!game.isOver) game = onDuel(game);
    }
    return game;
}

const finished = (day, outcome = 'win') => ({
    day, outcome, history: [{ winner: 'you', lantern: 'Magic' }, { winner: null, lantern: null }, { winner: 'opponent', lantern: 'Will' }],
    countLanterns: player => (player === 'you') === (outcome === 'win') ? 4 : 2
});

test('the challenge changes at midnight on the player\'s calendar', () => {
    assert.equal(getDay(new Date(2026, 11, 23, 0, 0)), 1);
    assert.equal(getDay(new Date(2026, 11, 23, 23, 59, 59)), 1);
    assert.equal(getDay(new Date(2026, 11, 24)), 2);
    assert.equal(getDay(new Date(2027, 11, 23, 12)), 366);
    assert.equal(getTimeToNextDay(new Date(2026, 11, 23, 22, 30)), 90 * 60 * 1000);
});

test('each day has an open mode, and all of them take turns', () => {
    assert.equal(new Set(DAYS.slice(0, 4).map(getDailyMode)).size, 4);
    assert.ok(!DAYS.map(getDailyMode).some(mode => prizeModes.includes(mode)));
    // A clock set before the first day still gets a game.
    assert.ok(getDailyMode(-6));
});

test('the cards are the same for everyone on a day and change on the next', () => {
    DAYS.forEach(day => {
        const names = getNames(deal(day));
        assert.deepEqual(getNames(deal(day)), names);
        assert.notDeepEqual(getNames(deal(day + 1)), names);
        assert.equal(new Set(names.flat()).size, DECK_SIZE * 2);
        assert.equal(deal(day).wind, deal(day).wind);
        assert.equal(deal(day).difficulty, DAILY_DIFFICULTY);
    });
});

test('the same choices lead to the same game, even when it is continued later', () => {
    DAYS.forEach(day => {
        const { history } = play(deal(day));
        assert.deepEqual(play(deal(day)).history, history);
        const resumed = play(deal(day), game => {
            const saved = JSON.parse(JSON.stringify(game.toSavedGame()));
            assert.ok(DailyGame.isValidSave(saved, day));
            return DailyGame.fromSavedGame(saved, { day });
        });
        assert.ok(resumed instanceof DailyGame);
        assert.deepEqual(resumed.history, history);
    });
});

test('a saved challenge only continues on its own day', () => {
    const saved = deal(3).toSavedGame();
    assert.ok(DailyGame.isValidSave(saved, 3));
    assert.ok(!DailyGame.isValidSave(saved, 4));
    assert.ok(!DailyGame.isValidSave({ ...saved, day: 4 }, 4));
    assert.ok(!DailyGame.isValidSave({ ...saved, history: null }, 3));
    assert.ok(!DailyGame.isValidSave(null, 3));
    const other = new Game({ mode: getDailyMode(3), difficulty: DAILY_DIFFICULTY });
    other.deal();
    assert.ok(!DailyGame.isValidSave(other.toSavedGame(), 3));
});

test('the numbers of a text are spread between 0 and 1', () => {
    const random = createRandom('1:0:deal');
    const numbers = Array.from({ length: 2000 }, random);
    assert.ok(numbers.every(number => number >= 0 && number < 1));
    assert.ok(Math.abs(numbers.reduce((sum, number) => sum + number, 0) / numbers.length - 0.5) < 0.03);
});

test('each day counts once, and the days in a row build a streak', () => {
    const storage = createStorage();
    const record = new DailyRecord(storage, KEY);
    assert.equal(record.getResult(1), null);
    assert.equal(record.getStreak(1), 0);
    assert.equal(record.finish(finished(1)), true);
    assert.equal(record.finish(finished(1, 'loss')), false);
    assert.equal(record.getResult(1).outcome, 'win');
    assert.equal(record.getResult(2), null);
    record.finish(finished(2, 'loss'));
    assert.deepEqual([record.played, record.wins, record.best, record.getStreak(2), record.getStreak(3), record.getStreak(4)], [2, 1, 2, 2, 2, 0]);
    record.finish(finished(5));

    const later = new DailyRecord(storage, KEY);
    assert.deepEqual([later.played, later.wins, later.best, later.getStreak(5)], [3, 2, 2, 1]);
    // Another time zone can bring the day before back, but not an older one.
    assert.equal(later.getResult(4).day, 5);
    assert.equal(later.getResult(3), null);
});

test('a broken record does not count', () => {
    const warn = console.warn;
    console.warn = () => {};
    ['{', 'null', '{"version":1}', '{"version":1,"last":{"day":1},"played":1,"wins":1,"streak":1,"best":1}'].forEach(text => {
        const record = new DailyRecord(createStorage(text), KEY);
        assert.equal(record.getResult(1), null, text);
        assert.equal(record.played, 0, text);
    });
    console.warn = warn;
});

test('the shared text tells the result without the cards or the stats', () => {
    const record = new DailyRecord(createStorage(), KEY);
    record.finish(finished(2));
    const result = record.getResult(2);
    assert.equal(describeResult(result), 'Vitória por 4 a 2 em 3 duelos');
    assert.equal(getShareText(result, 1), [
        'Bestiário de Brisalume · Desafio nº 2', 'Vento na vila · Vitória por 4 a 2 em 3 duelos', '🟩➖🔴',
        'https://leandroalecrim.github.io/bestiario-de-brisalume/'
    ].join('\n'));
    assert.ok(getShareText(result, 5).includes('5 dias seguidos'));
});
