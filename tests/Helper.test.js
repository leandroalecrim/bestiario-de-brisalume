import test from 'node:test';
import assert from 'node:assert/strict';
import { HELPER_CALLS, canCallHelper, getHelperBonus } from '../js/Helper.js';
import { Game, DECK_SIZE, isValidSavedGame, players } from '../js/GameEngine.js';
import { chooseAnswer } from '../js/OpponentAI.js';
import { cardCatalog, bestiaryPack } from '../js/CardData.js';
import { stats } from '../js/Stat.js';

const card = name => cardCatalog.get(name);

function setUp(you, opponent, decks = {}) {
    const game = new Game({ mode: 'helpers' });
    game.hands = { you: you.map(card), opponent: opponent.map(card) };
    game.decks = { you: (decks.you ?? []).map(card), opponent: (decks.opponent ?? []).map(card) };
    return game;
}

test('a helper adds half of its value and leaves with the creature it helped', () => {
    const game = setUp(['Lobisomem Rouco', 'Troll Distraído', 'Grifo Zonzo'], ['Dragão Friorento', 'Golem Boa-Praça'],
        { you: ['Cão Chamuscado', 'Mago Descabelado'] });
    // Strength 82 × 0.5 = 41, and half of 78, against Armor 74.
    game.declareAttack(card('Lobisomem Rouco'), 'Strength', card('Troll Distraído'));
    const { winner, battles } = game.answerAttack(card('Dragão Friorento'));
    assert.equal(battles.you.value, 41 + 39);
    assert.equal(battles.you.bonus, 39);
    assert.equal(winner, 'you');
    assert.deepEqual(game.calls, { you: HELPER_CALLS - 1, opponent: HELPER_CALLS });
    assert.deepEqual(game.hands.you.map(({ name }) => name).sort(), ['Cão Chamuscado', 'Grifo Zonzo', 'Mago Descabelado']);
    assert.ok(game.played.includes(card('Troll Distraído')));
});

test('the answer can have a helper too, with the stat it uses', () => {
    const game = setUp(['Yeti Mão-na-Massa', 'Troll Distraído'], ['Golem Boa-Praça', 'Gárgula Espirrenta']);
    // Strength 82 × 1.5 = 123 against Armor 97 and half of 79.
    game.declareAttack(card('Yeti Mão-na-Massa'), 'Strength');
    const { winner, battles } = game.answerAttack(card('Golem Boa-Praça'), card('Gárgula Espirrenta'));
    assert.equal(winner, 'opponent');
    assert.equal(battles.opponent.value, 97 + 40);
    assert.ok(game.isOver, 'the opponent has no creatures left');
});

test('calling takes a call and a second creature', () => {
    const hand = [card('Golem Boa-Praça'), card('Yeti Mão-na-Massa')];
    assert.ok(canCallHelper(hand, 1));
    assert.ok(!canCallHelper(hand, 0));
    assert.ok(!canCallHelper(hand.slice(1), 1));
    assert.equal(getHelperBonus(null, 'Armor'), 0);
    assert.ok(!new Game().canCallHelper('you'), 'only in its mode');
});

test('whole games keep the count of cards and calls', () => {
    for (let i = 0; i < 40; i++) {
        const game = new Game({ mode: 'helpers', difficulty: 'hard' });
        game.deal();
        while (!game.isOver) {
            if (game.attacker === 'opponent') {
                const { card: attacker, stat, helper } = game.pickOpponentAttack();
                game.declareAttack(attacker, stat, helper);
                game.answerAttack(game.hands.you[0], game.canCallHelper('you') ? game.hands.you[1] : null);
            } else {
                game.declareAttack(game.hands.you[0], 'Agility');
                const { card: answer, helper } = game.pickOpponentAnswer();
                game.answerAttack(answer, helper);
            }
            players.forEach(player => {
                assert.ok(game.calls[player] >= 0);
                assert.equal(game.countCards(player), DECK_SIZE - game.duels - (HELPER_CALLS - game.calls[player]));
            });
            if (!game.isOver) assert.ok(isValidSavedGame(JSON.parse(JSON.stringify(game.toSavedGame()))));
        }
    }
});

test('saved games with wrong helpers are rejected', () => {
    const game = new Game({ mode: 'helpers' });
    game.deal();
    game.declareAttack(game.hands.you[0], 'Health', game.hands.you[1]);
    const saved = game.toSavedGame();
    assert.ok(isValidSavedGame(saved));
    for (const wrong of [
        { calls: { you: 3, opponent: 2 } }, { calls: { you: 1, opponent: 2 } }, { calls: null }, { mode: 'classic' },
        { attack: { ...saved.attack, helper: saved.attack.card } }, { attack: { ...saved.attack, helper: saved.hands.opponent[0] } }
    ]) assert.ok(!isValidSavedGame({ ...saved, ...wrong }), JSON.stringify(wrong));
});

test('hard calls a helper only when it matters, and easy never', () => {
    const hand = [card('Golem Boa-Praça'), card('Gárgula Espirrenta')];
    const lanterns = Object.fromEntries(stats.map((stat, i) => [stat, i < 3 ? 'you' : null]));
    const view = {
        hand, player: 'opponent', goal: 4, difficulty: 'hard', defenseBonuses: {}, lanterns, pack: bestiaryPack, calls: 2,
        hiddenCards: [card('Yeti Mão-na-Massa'), card('Troll Distraído')], hiddenCardTypes: ['Gelo']
    };
    // A Gelo creature hits with 100 or 112, more than either Armor alone.
    assert.ok(chooseAnswer({ ...view, stat: 'Strength' }).helper);
    assert.equal(chooseAnswer({ ...view, stat: 'Strength', calls: 0 }).helper, null);
    assert.equal(chooseAnswer({ ...view, stat: 'Strength', difficulty: 'easy' }).helper, null);
    // Will 43 beats Magic 29 × 1.5 only just, and no help is needed against 17.
    assert.equal(chooseAnswer({ ...view, stat: 'Will' }).helper, null);
});
