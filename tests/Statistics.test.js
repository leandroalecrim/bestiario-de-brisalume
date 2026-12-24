import test from 'node:test';
import assert from 'node:assert/strict';
import { bestiaryPack } from '../js/CardData.js';
import { Game } from '../js/GameEngine.js';
import { Statistics } from '../js/Statistics.js';

const KEY = 'estatisticas';
const [first, second, third] = bestiaryPack.map(card => card.name);

function createStorage(value = null) {
    const data = new Map(value === null ? [] : [[KEY, value]]);
    return { getItem: key => data.get(key) ?? null, setItem: (key, text) => data.set(key, text) };
}

const createGame = (outcome, mode = 'classic', history = []) => ({ outcome, mode, history });
const count = (outcomes, storage = createStorage()) => {
    const statistics = new Statistics(storage, KEY);
    outcomes.forEach(outcome => statistics.addGame(createGame(outcome)));
    return statistics;
};
const getUses = statistics => statistics.creatures.map(({ card, duels, wins }) => [card.name, duels, wins]);

test('every game counts in the totals', () => {
    const storage = createStorage();
    count(['win', 'loss', 'win', 'draw'], storage);
    const saved = new Statistics(storage, KEY);
    assert.deepEqual(saved.totals, { win: 2, loss: 1, draw: 1 });
    assert.equal(saved.games, 4);
});

test('a loss or a draw ends the streak, and the longest one stays', () => {
    const getStreaks = outcomes => { const { streak, best } = count(outcomes); return [streak, best]; };
    assert.deepEqual(getStreaks([]), [0, 0]);
    assert.deepEqual(getStreaks(['win', 'win', 'win']), [3, 3]);
    assert.deepEqual(getStreaks(['win', 'win', 'loss', 'win']), [1, 2]);
    assert.deepEqual(getStreaks(['win', 'draw']), [0, 1]);
});

test('the modes come from the most wins to the fewest', () => {
    const statistics = new Statistics(createStorage(), KEY);
    [['loss', 'classic'], ['win', 'classic'], ['win', 'wind'], ['loss', 'helpers'], ['win', 'gifts'], ['win', 'gifts']]
        .forEach(([outcome, mode]) => statistics.addGame(createGame(outcome, mode)));
    assert.deepEqual(statistics.modes, [
        { id: 'gifts', games: 2, wins: 2 }, { id: 'wind', games: 1, wins: 1 },
        { id: 'classic', games: 2, wins: 1 }, { id: 'helpers', games: 1, wins: 0 }
    ]);
});

test('the creatures count the duels they fought, helpers included', () => {
    const statistics = new Statistics(createStorage(), KEY);
    const history = [
        { winner: 'you', creatures: [first, second] }, { winner: null, creatures: [third] }, { winner: 'opponent', creatures: [second] }
    ];
    statistics.addGame(createGame('win', 'helpers', history));
    statistics.addGame(createGame('loss', 'classic', [{ winner: 'you', creatures: [second] }]));
    assert.deepEqual(getUses(statistics), [[second, 3, 2], [first, 1, 1], [third, 1, 0]]);
});

test('a game started before this version counts only its result', () => {
    const statistics = new Statistics(createStorage(), KEY);
    statistics.addGame(createGame('win', 'classic', null));
    statistics.addGame(createGame('win', 'classic', [{ winner: 'you' }]));
    assert.deepEqual([statistics.games, statistics.creatures], [2, []]);
});

test('a real game says which of your creatures fought, even after a save', () => {
    let game = new Game({ mode: 'helpers' });
    game.deal();
    const yours = new Set([...game.decks.you, ...game.hands.you].map(({ name }) => name));
    let helped = 0;
    while (!game.isOver) {
        const [card, other] = game.hands.you;
        const helper = other && game.canCallHelper('you') ? other : null;
        if (game.attacker === 'you') {
            game.declareAttack(card, 'Health', helper);
            const answer = game.pickOpponentAnswer();
            game.answerAttack(answer.card, answer.helper);
        } else {
            const choice = game.pickOpponentAttack();
            game.declareAttack(choice.card, choice.stat, choice.helper);
            game.answerAttack(card, helper);
        }
        assert.deepEqual(game.history.at(-1).creatures, [card, helper].filter(Boolean).map(({ name }) => name));
        if (helper) helped += 1;
        if (!game.isOver) game = Game.fromSavedGame(JSON.parse(JSON.stringify(game.toSavedGame())));
    }
    const statistics = new Statistics(createStorage(), KEY);
    statistics.addGame(game);
    assert.ok(helped > 0);
    assert.ok(statistics.creatures.every(({ card }) => yours.has(card.name)));
    assert.equal(statistics.creatures.reduce((sum, { duels }) => sum + duels, 0), game.duels + helped);
});

test('a saved game with an unknown creature in the history is not valid', () => {
    const game = new Game();
    game.deal();
    const duel = { winner: null, lantern: null, stolen: false, second: null, boosts: [] };
    const load = creatures => Game.fromSavedGame({ ...game.toSavedGame(), duels: 1, history: [{ ...duel, creatures }] });
    assert.equal(load(['Ninguém']), null);
    assert.equal(load('Ninguém'), null);
});

test('two open tabs add to the same numbers', () => {
    const storage = createStorage();
    const [one, other] = [new Statistics(storage, KEY), new Statistics(storage, KEY)];
    one.addGame(createGame('win'));
    other.addGame(createGame('win'));
    assert.deepEqual([other.games, other.best], [2, 2]);
});

test('damaged or unknown entries are left out', () => {
    const save = JSON.stringify({
        version: 1, streak: 2, best: 1,
        modes: { classic: { win: 2, loss: 0, draw: 0 }, toString: { win: 1, loss: 0, draw: 0 }, wind: { win: -1 } },
        creatures: { [first]: { duels: 2, wins: 1 }, [second]: { duels: 1, wins: 2 }, Ninguém: { duels: 1, wins: 1 } }
    });
    const statistics = new Statistics(createStorage(save), KEY);
    assert.deepEqual([statistics.games, statistics.best, getUses(statistics)], [2, 2, [[first, 2, 1]]]);
    ['{', '[]', '{"version":2}', '{"version":1,"modes":[],"creatures":{},"streak":0,"best":0}']
        .forEach(text => assert.equal(new Statistics(createStorage(text), KEY).games, 0));
});

test('without storage, the numbers last for the visit', () => {
    const blocked = () => { throw new Error('blocked'); };
    const statistics = count(['win', 'win'], { getItem: () => null, setItem: blocked });
    assert.deepEqual([statistics.games, statistics.streak], [2, 2]);
});
