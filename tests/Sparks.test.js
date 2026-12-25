import test from 'node:test';
import assert from 'node:assert/strict';
import { SNACK_BONUS } from '../js/Neighbors.js';
import { SPARKS, SPARK_BONUS, getSparkBonus } from '../js/Sparks.js';
import { Game, DECK_SIZE, isValidSavedGame, players } from '../js/GameEngine.js';
import { chooseAnswer } from '../js/OpponentAI.js';
import { cardCatalog, bestiaryPack } from '../js/CardData.js';
import { stats } from '../js/Stat.js';

const card = name => cardCatalog.get(name);
const copy = value => JSON.parse(JSON.stringify(value));

function deal(options) {
    const game = new Game({ mode: 'sparks', ...options });
    game.deal();
    return game;
}

// A game out of cards, with these lanterns: a letter for each stat, y, o or -.
function finish(owners, sparks) {
    const game = new Game({ mode: 'sparks' });
    stats.forEach((stat, i) => {
        const owner = { y: 'you', o: 'opponent' }[owners[i]];
        game.lanterns[stat] = owner ? { owner, card: bestiaryPack[i], duel: i + 1 } : null;
    });
    game.sparks = sparks;
    return game;
}

test('each spark makes the creature stronger, for both players, and is gone after the duel', () => {
    const game = deal();
    assert.deepEqual(game.sparks, { you: SPARKS, opponent: SPARKS });
    const [attacker] = game.hands.you;
    const [defender] = game.hands.opponent;
    game.declareAttack(attacker, 'Armor', null, 2);
    assert.deepEqual(game.sparks, { you: SPARKS, opponent: SPARKS }, 'the duel is still open');
    const { battles, spent } = game.answerAttack(defender, null, 1);
    assert.deepEqual(spent, { you: 2, opponent: 1 });
    assert.equal(battles.you.bonus, 2 * SPARK_BONUS);
    assert.equal(battles.opponent.bonus, SPARK_BONUS);
    assert.deepEqual(game.sparks, { you: SPARKS - 2, opponent: SPARKS - 1 });
    assert.equal(game.countCards('you'), DECK_SIZE - 1, 'no other creature leaves');
});

test('only its mode has sparks', () => {
    assert.deepEqual(new Game().sparks, { you: 0, opponent: 0 });
    assert.equal(getSparkBonus(0), 0);
});

test('with the same number of lanterns, who saved more sparks wins', () => {
    // The opponent lit the last lantern.
    assert.equal(finish('yyyooo', { you: 2, opponent: 1 }).outcome, 'win');
    assert.equal(finish('oooyyy', { you: 0, opponent: 1 }).outcome, 'loss');
    assert.ok(finish('yyyooo', { you: 2, opponent: 1 }).isDecidedBySparks);
    // Without a difference in the sparks, whoever lit the last one, as in every mode.
    assert.equal(finish('yyyooo', { you: 1, opponent: 1 }).outcome, 'loss');
    assert.ok(!finish('yyyooo', { you: 1, opponent: 1 }).isDecidedBySparks);
    // More lanterns are worth more than any spark.
    assert.equal(finish('yyo---', { you: 0, opponent: 5 }).outcome, 'win');
    assert.ok(!finish('yyo---', { you: 0, opponent: 5 }).isDecidedBySparks);
    assert.equal(finish('------', { you: 5, opponent: 0 }).outcome, 'draw');
});

test('whole games keep the count of sparks, and their saves are valid all along', () => {
    for (const difficulty of ['easy', 'normal', 'hard']) {
        for (let i = 0; i < 20; i++) {
            let game = deal({ difficulty });
            while (!game.isOver) {
                const left = { ...game.sparks };
                const yours = Math.min(i % 3, left.you);
                if (game.attacker === 'opponent') {
                    const choice = game.pickOpponentAttack();
                    game.declareAttack(choice.card, choice.stat, choice.helper, choice.sparks);
                } else {
                    game.declareAttack(game.hands.you[0], 'Agility', null, yours);
                }
                const saved = copy(game.toSavedGame());
                assert.ok(isValidSavedGame(saved));
                game = Game.fromSavedGame(saved);
                const answer = game.attacker === 'you' ? game.pickOpponentAnswer() : { card: game.hands.you[0], sparks: yours };
                const { spent } = game.answerAttack(answer.card, null, answer.sparks);
                players.forEach(player => {
                    assert.equal(game.sparks[player], left[player] - spent[player]);
                    assert.ok(game.sparks[player] >= 0);
                });
                if (!game.isOver) assert.ok(isValidSavedGame(copy(game.toSavedGame())));
            }
        }
    }
});

test('saved games with wrong sparks are rejected', () => {
    const game = deal();
    game.declareAttack(game.hands.you[0], 'Health', null, 2);
    const saved = game.toSavedGame();
    assert.ok(isValidSavedGame(saved));
    for (const wrong of [
        { sparks: { you: SPARKS + 1, opponent: 0 } }, { sparks: { you: 1, opponent: 5 } }, { sparks: { you: -1, opponent: 5 } },
        { sparks: null }, { mode: 'classic' }, { attack: { ...saved.attack, sparks: 1.5 } }
    ]) assert.ok(!isValidSavedGame({ ...saved, ...wrong }), JSON.stringify(wrong));
});

test('games saved before the sparks existed are still valid', () => {
    const game = new Game();
    game.deal();
    game.declareAttack(game.hands.you[0], 'Health');
    const saved = copy(game.toSavedGame());
    delete saved.sparks;
    delete saved.attack.sparks;
    assert.ok(isValidSavedGame(saved));
    assert.deepEqual(Game.fromSavedGame(saved).sparks, { you: 0, opponent: 0 });
    assert.equal(Game.fromSavedGame(saved).attack.sparks, 0);
});

test('hard spends only the sparks that matter', () => {
    const lanterns = Object.fromEntries(stats.map((stat, i) => [stat, i < 3 ? 'you' : null]));
    const view = {
        hand: [card('Golem Boa-Praça')], player: 'opponent', goal: 4, difficulty: 'hard', defenseBonuses: {}, lanterns, pack: bestiaryPack,
        sparks: 5, hiddenCards: [card('Yeti Mão-na-Massa')], hiddenCardTypes: ['Gelo']
    };
    // Strength 82 × 1.5 = 123 against Armor 97: three sparks are enough.
    assert.equal(chooseAnswer({ ...view, stat: 'Strength' }).sparks, 3);
    assert.equal(chooseAnswer({ ...view, stat: 'Strength', sparks: 2 }).sparks, 0, 'two would be lost');
    // Without any it already wins, or can't win with all of them.
    assert.equal(chooseAnswer({ ...view, stat: 'Strength', attackBonus: -40 }).sparks, 0);
    assert.equal(chooseAnswer({ ...view, stat: 'Strength', attackBonus: 60 }).sparks, 0);
});

test('easy spends a spark now and then, and none when they are over', () => {
    const view = { hand: [card('Golem Boa-Praça')], difficulty: 'easy', stat: 'Strength', hiddenCardTypes: ['Gelo'], sparks: 3 };
    assert.equal(chooseAnswer({ ...view, random: () => 0.1 }).sparks, 1);
    assert.equal(chooseAnswer({ ...view, random: () => 0.9 }).sparks, 0);
    assert.equal(chooseAnswer({ ...view, sparks: 0, random: () => 0.1 }).sparks, 0);
});

test('the snack of the neighbour adds to the sparks, only on your side', () => {
    const game = deal({ neighbor: 'snack' });
    game.askNeighbor();
    game.declareAttack(game.hands.you[0], 'Armor', null, 2);
    assert.ok(isValidSavedGame(copy(game.toSavedGame())));
    const { battles } = game.answerAttack(game.hands.opponent[0], null, 1);
    assert.equal(battles.you.bonus, 2 * SPARK_BONUS + SNACK_BONUS);
    assert.equal(battles.opponent.bonus, SPARK_BONUS);
});
