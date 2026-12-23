import test from 'node:test';
import assert from 'node:assert/strict';
import { KEEPSAKE_BONUS, getKeepsakeBonus, getKeepsakeHeirs } from '../js/Keepsake.js';
import { Game, isValidSavedGame } from '../js/GameEngine.js';
import { chooseAttack, chooseKeepsakeHeir } from '../js/OpponentAI.js';
import { cardCatalog, bestiaryPack } from '../js/CardData.js';

const card = name => cardCatalog.get(name);

function setUp(you, opponent) {
    const game = new Game({ mode: 'keepsake' });
    game.hands = { you: you.map(card), opponent: opponent.map(card) };
    return game;
}

test('the loser leaves a keepsake that can change a later duel', () => {
    const game = setUp(['Anão Colecionador', 'Minotauro Perdido'], ['Gárgula Espirrenta', 'Golem Boa-Praça']);
    // Strength 74 against Armor 79.
    game.declareAttack(card('Anão Colecionador'), 'Strength');
    assert.equal(game.answerAttack(card('Gárgula Espirrenta')).winner, 'opponent');
    assert.deepEqual(game.pendingKeepsake, { player: 'you', stat: 'Strength', card: card('Anão Colecionador') });

    game.giveKeepsake(card('Golem Boa-Praça'));
    assert.ok(game.pendingKeepsake, 'the rival can not get it');
    game.giveKeepsake(card('Minotauro Perdido'));
    assert.equal(game.pendingKeepsake, null);

    // 94 + 30 against Armor 97.
    game.attacker = 'you';
    game.declareAttack(card('Minotauro Perdido'), 'Strength');
    const { winner, battles } = game.answerAttack(card('Golem Boa-Praça'));
    assert.equal(winner, 'you');
    assert.equal(battles.you.value, 94 + KEEPSAKE_BONUS);
    assert.equal(battles.you.bonus, KEEPSAKE_BONUS);
    assert.deepEqual(game.keepsakes, {}, 'it leaves the game with the creature');
});

test('a keepsake counts only for its stat, and each creature carries one', () => {
    const [golem, yeti] = [card('Golem Boa-Praça'), card('Yeti Mão-na-Massa')];
    const keepsakes = { [golem.name]: 'Armor' };
    assert.equal(getKeepsakeBonus(golem, 'Armor', keepsakes), KEEPSAKE_BONUS);
    assert.equal(getKeepsakeBonus(golem, 'Health', keepsakes), 0);
    assert.equal(getKeepsakeBonus(yeti, 'Armor', keepsakes), 0);
    assert.deepEqual(getKeepsakeHeirs([golem, yeti], keepsakes), [yeti]);
});

test('no keepsake is left when the whole hand has one', () => {
    const game = setUp(['Anão Colecionador', 'Minotauro Perdido'], ['Gárgula Espirrenta', 'Golem Boa-Praça']);
    game.keepsakes = { 'Minotauro Perdido': 'Will' };
    game.declareAttack(card('Anão Colecionador'), 'Strength');
    game.answerAttack(card('Gárgula Espirrenta'));
    assert.equal(game.pendingKeepsake, null);
});

test('saved games with wrong keepsakes are rejected', () => {
    const game = new Game({ mode: 'keepsake' });
    game.deal();
    const [holder] = game.hands.you;
    game.keepsakes = { [holder.name]: 'Magic' };
    const saved = game.toSavedGame();
    assert.ok(isValidSavedGame(saved));
    for (const wrong of [
        { mode: 'classic' }, { keepsakes: { [holder.name]: 'Luck' } }, { keepsakes: { [game.decks.you[0].name]: 'Magic' } },
        { pendingKeepsake: { player: 'you', stat: 'Magic', card: 'Ninguém' } }
    ]) assert.ok(!isValidSavedGame({ ...saved, ...wrong }), JSON.stringify(wrong));
});

test('every level counts the keepsake as part of the number', () => {
    const hand = [card('Yeti Mão-na-Massa'), card('Anão Colecionador')];
    const view = {
        hand, player: 'opponent', goal: 4, difficulty: 'easy', defenseBonuses: {}, lanterns: {}, pack: bestiaryPack,
        hiddenCards: bestiaryPack.filter(other => !hand.includes(other)), keepsakes: { 'Anão Colecionador': 'Strength' }
    };
    // 74 + 30 is more than the 85 of the other creature's Health.
    const { card: chosen, stat } = chooseAttack(view);
    assert.deepEqual([chosen.name, stat], ['Anão Colecionador', 'Strength']);
});

test('the heir is always a creature without a keepsake', () => {
    const hand = [card('Yeti Mão-na-Massa'), card('Anão Colecionador'), card('Mago Descabelado')];
    const view = {
        hand, defenseBonuses: {}, pack: bestiaryPack, keepsakes: { 'Anão Colecionador': 'Strength' },
        hiddenCards: bestiaryPack.filter(other => !hand.includes(other)), random: () => 0.99
    };
    assert.equal(chooseKeepsakeHeir({ ...view, difficulty: 'easy' }, 'Strength'), hand[2]);
    // Strength 14 + 30 would still lose, so it goes to the 67.
    assert.equal(chooseKeepsakeHeir({ ...view, difficulty: 'hard' }, 'Strength'), hand[0]);
});
