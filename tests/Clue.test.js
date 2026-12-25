import test from 'node:test';
import assert from 'node:assert/strict';
import { bestiaryPack } from '../js/CardData.js';
import { ClueRecord, DETECTIVE, getClue, getDaysToNextClue, getRuledOut, getWeek } from '../js/Clue.js';
import { riddles } from '../js/Riddles.js';
import { elementCircle } from '../js/Type.js';

const KEY = 'pista';
const authors = bestiaryPack.filter(card => card !== DETECTIVE);
// Monday to Sunday of the first week.
const DAYS = Array.from({ length: 7 }, (_, i) => new Date(2026, 11, 21 + i, 12));
const NEXT_MONDAY = new Date(2026, 11, 28, 0, 0);

function createStorage(value = null) {
    const data = new Map(value === null ? [] : [[KEY, value]]);
    return { getItem: key => data.get(key) ?? null, setItem: (key, text) => data.set(key, text) };
}

const create = (storage = createStorage()) => new ClueRecord(storage, KEY);
const getWrong = ({ suspects, answer, ruledOut }) => suspects.map(card => card.name).filter(name => name !== answer.name && !ruledOut.includes(name));

test('every creature of the pack but the detective has a riddle, in short sentences', () => {
    assert.deepEqual(Object.keys(riddles).sort(), authors.map(card => card.name).sort());
    assert.equal(new Set(Object.values(riddles)).size, authors.length);
    Object.entries(riddles).forEach(([name, text]) => {
        assert.match(text, /[.!?]$/, name);
        assert.ok(text.length <= 100, name);
    });
});

test('the week changes on Monday, at midnight', () => {
    DAYS.forEach(day => assert.equal(getWeek(day), 1));
    assert.equal(getWeek(new Date(2026, 11, 27, 23, 59)), 1);
    assert.equal(getWeek(NEXT_MONDAY), 2);
    assert.deepEqual(DAYS.map(day => getDaysToNextClue(day)), [7, 6, 5, 4, 3, 2, 1]);
});

test('the clue is always the same in a week, with one suspect of each element and the author among them', () => {
    for (let week = -3; week <= 130; week++) {
        const { answer, suspects, riddle } = getClue(week);
        assert.deepEqual(getClue(week), getClue(week));
        assert.deepEqual(suspects.map(card => card.type).sort(), [...elementCircle].sort());
        assert.ok(suspects.includes(answer) && !suspects.includes(DETECTIVE));
        assert.equal(riddle, riddles[answer.name]);
        assert.notEqual(answer.type, getClue(week + 1).answer.type);
    }
});

test('every creature writes once before any of them writes again', () => {
    const written = authors.map((_, i) => getClue(i + 1).answer.name);
    assert.equal(new Set(written).size, authors.length);
});

test('one guess a day, and a wrong one leaves fewer suspects', () => {
    const record = create();
    const wrong = getWrong(record.getState(DAYS[0]));
    assert.equal(record.guess(wrong[0], DAYS[0]), false);
    const state = record.getState(DAYS[0]);
    assert.equal(state.canGuess, false);
    assert.equal(state.ruledOut.length, 3);
    assert.ok(!state.ruledOut.includes(state.answer.name));
    assert.equal(record.guess(state.answer.name, DAYS[0]), null);
    assert.equal(record.getState(DAYS[1]).canGuess, true);
    assert.equal(record.guess(state.ruledOut[1], DAYS[1]), null, 'who is out can\'t be named');
});

test('who comes back every day always finds the answer by the fourth', () => {
    for (let week = 1; week <= authors.length; week++) {
        const record = create();
        const days = DAYS.map(day => new Date(2026, 11, day.getDate() + (week - 1) * 7, 12));
        for (const day of days.slice(0, 3)) {
            const [wrong] = getWrong(record.getState(day));
            if (wrong) assert.equal(record.guess(wrong, day), false);
        }
        const { answer, ruledOut } = record.getState(days[3]);
        assert.equal(ruledOut.length, 5);
        assert.equal(record.guess(answer.name, days[3]), true);
    }
});

test('the order of the guesses never brings a suspect back', () => {
    const clue = getClue(1);
    const wrong = getWrong({ ...clue, ruledOut: [] });
    const [first] = wrong;
    const before = getRuledOut(clue, [first]);
    const second = wrong.find(name => !before.includes(name));
    assert.deepEqual(getRuledOut(clue, [first, second]).slice(0, 3), before);
});

test('a right guess is kept, and the next week has a new clue', () => {
    const storage = createStorage();
    const { answer } = getClue(1);
    assert.equal(create(storage).guess(answer.name, DAYS[2]), true);
    const record = create(storage);
    assert.ok(record.getState(DAYS[3]).isSolved && !record.getState(DAYS[3]).canGuess);
    assert.equal(record.guess(answer.name, DAYS[3]), null);
    const next = record.getState(NEXT_MONDAY);
    assert.ok(!next.isSolved && next.canGuess);
    assert.deepEqual(next.guesses, []);
    assert.ok(record.hasFound(answer.name) && !record.hasFound(next.answer.name));
});

test('a guess in another tab counts, and a damaged save starts again', t => {
    t.mock.method(console, 'warn', () => {});
    const storage = createStorage();
    const [one, other] = [create(storage), create(storage)];
    one.guess(getClue(1).answer.name, DAYS[0]);
    assert.ok(other.getState(DAYS[0]).isSolved);
    ['{', '{"version":1}', '{"version":1,"week":1,"lastDay":1,"guesses":[3],"found":[]}'].forEach(saved => {
        assert.ok(create(createStorage(saved)).getState(DAYS[0]).canGuess);
    });
});
