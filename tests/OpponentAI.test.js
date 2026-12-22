import test from 'node:test';
import assert from 'node:assert/strict';

import { CreatureCard } from '../js/CreatureCard.js';
import { chooseOpponentStat, getTypeHintKey, scoreStats } from '../js/OpponentAI.js';

function card(name, type, values = {}) {
    return new CreatureCard(name, type, { health: 50, agility: 50, strength: 50, armor: 50, magic: 50, will: 50, ...values });
}

test('easy picks the highest raw stat', () => {
    const mine = card('Mine', 'Fogo', { health: 90, strength: 80 });
    assert.equal(chooseOpponentStat(mine, { difficulty: 'easy', cardsInGame: [card('Other', 'Sombra')] }), 'Health');
});

test('normal avoids a high stat that elements make useless', () => {
    // Fogo is weak against Raio, so 90 Health becomes 45 and always loses to 50.
    const mine = card('Mine', 'Fogo', { health: 90, will: 80 });
    const others = [card('Raio A', 'Raio'), card('Raio B', 'Raio')];
    const choice = chooseOpponentStat(mine, { difficulty: 'normal', cardsInGame: [mine, ...others] });
    assert.notEqual(choice, 'Health');
    assert.equal(scoreStats(mine, others)[choice], 1);
});

test('hard narrows the guess to cards matching the type hint', () => {
    const mine = card('Mine', 'Fogo', { health: 60, armor: 70 });
    const cardsInGame = [mine,
        card('Gelo', 'Gelo', { strength: 95 }), card('Gelo 2', 'Gelo', { strength: 95 }),
        card('Raio', 'Raio', { strength: 40 }), card('Sombra', 'Sombra', { strength: 40 })];
    const vsColdHint = chooseOpponentStat(mine, { difficulty: 'hard', hiddenCardTypes: ['Gelo'], cardsInGame });
    const vsStormHint = chooseOpponentStat(mine, { difficulty: 'hard', hiddenCardTypes: ['Raio'], cardsInGame });
    assert.equal(vsColdHint, 'Health');
    assert.equal(vsStormHint, 'Armor');
});

test('hard only uses the hint, never the hidden card itself', () => {
    const mine = card('Mine', 'Fogo', { strength: 70 });
    const cardsInGame = [mine, card('A', 'Mata'), card('B', 'Pedra', { armor: 90 }), card('C', 'Raio')];
    const asForest = chooseOpponentStat(mine, { difficulty: 'hard', hiddenCardTypes: ['Mata'], cardsInGame });
    const asStone = chooseOpponentStat(mine, { difficulty: 'hard', hiddenCardTypes: ['Pedra'], cardsInGame });
    assert.equal(asForest, asStone);
});

test('the hint key ignores type order and repeated groups', () => {
    assert.equal(getTypeHintKey(['Fogo', 'Raio']), getTypeHintKey(['Raio', 'Fogo']));
    assert.equal(getTypeHintKey(['Fogo', 'Gelo']), getTypeHintKey('Gelo'));
});

test('a tie counts as half a win', () => {
    const scores = scoreStats(card('Mine', 'Mata'), [card('Same', 'Mata')]);
    assert.equal(scores.Agility, 0.5);
});
