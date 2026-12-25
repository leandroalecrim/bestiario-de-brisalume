import test from 'node:test';
import assert from 'node:assert/strict';

import { CreatureCard } from '../js/CreatureCard.js';
import { bestiaryPack } from '../js/CardData.js';
import { Game } from '../js/GameEngine.js';
import { stats } from '../js/Stat.js';
import { chooseAttack, chooseAnswer, getDuelScore, getPossibleCards } from '../js/OpponentAI.js';

function card(name, type, values = {}) {
    return new CreatureCard(name, type, { health: 50, agility: 50, strength: 50, armor: 50, magic: 50, will: 50, ...values });
}

// What the opponent knows, with every other card of the pack still hidden.
function createView({ hand, others, lanterns = {}, ...rest }) {
    return {
        hand, player: 'opponent', goal: 4, difficulty: 'hard', defenseBonuses: {},
        lanterns: { ...Object.fromEntries(stats.map(stat => [stat, null])), ...lanterns },
        hiddenCards: others, pack: [...hand, ...others], ...rest
    };
}

test('easy attacks with the highest number of the hand', () => {
    const [weak, strong] = [card('Weak', 'Fogo', { armor: 70 }), card('Strong', 'Fogo', { health: 90 })];
    assert.deepEqual(chooseAttack(createView({ hand: [weak, strong], others: [card('Raio', 'Raio')], difficulty: 'easy' })),
        { card: strong, stat: 'Health', helper: null, sparks: 0 });
});

test('easy answers with the highest number of the stat it has to use', () => {
    const hand = [card('A', 'Fogo', { armor: 60, health: 99 }), card('B', 'Fogo', { armor: 80 })];
    const view = createView({ hand, others: [card('C', 'Raio')], difficulty: 'easy', stat: 'Strength', hiddenCardTypes: ['Raio'] });
    assert.deepEqual(chooseAnswer(view), { card: hand[1], helper: null, sparks: 0 });
});

test('hard avoids a high number that elements make useless', () => {
    // Fogo is weak against Raio, so 90 Health becomes 45 and loses to 50.
    const mine = card('Mine', 'Fogo', { health: 90, will: 80 });
    const others = [card('Raio A', 'Raio'), card('Raio B', 'Raio')];
    const attack = chooseAttack(createView({ hand: [mine], others }));
    assert.notEqual(attack.stat, 'Health');
    assert.equal(getDuelScore(mine, attack.stat, others[0]), 1);
});

test('hard prefers a lantern it does not have', () => {
    const hand = [card('Mine', 'Mata', { health: 95, agility: 90 })];
    const others = [card('Other', 'Mata'), card('Another', 'Raio')];
    assert.equal(chooseAttack(createView({ hand, others, lanterns: { Health: 'opponent' } })).stat, 'Agility');
    assert.equal(chooseAttack(createView({ hand, others, lanterns: { Agility: 'opponent' } })).stat, 'Health');
});

test('hard goes after the lanterns of a rival about to win', () => {
    const hand = [card('Mine', 'Mata', { health: 95, agility: 95 })];
    const view = createView({ hand, others: [card('Other', 'Mata')], lanterns: { Agility: 'you', Strength: 'you', Magic: 'you' } });
    assert.equal(chooseAttack(view).stat, 'Agility');
});

test('hard answers for the type hint', () => {
    // Fogo beats Gelo, and Gelo beats Mata.
    const hand = [card('Fogo', 'Fogo', { health: 60 }), card('Mata', 'Mata', { health: 60 })];
    const others = [card('Gelo', 'Gelo', { health: 50 }), card('Raio', 'Raio', { health: 50 })];
    const answerTo = type => chooseAnswer(createView({ hand, others, stat: 'Health', hiddenCardTypes: [type] })).card.name;
    assert.equal(answerTo('Gelo'), 'Fogo');
});

test('the hint leaves only the cards of its two elements', () => {
    const others = [card('Fogo', 'Fogo'), card('Gelo', 'Gelo'), card('Mata', 'Mata')];
    assert.deepEqual(getPossibleCards(others, ['Fogo']), others.slice(0, 2));
    assert.deepEqual(getPossibleCards(others, ['Gelo']), others.slice(0, 2));
});

test('no level depends on your hand, the decks or which card is face down', () => {
    const [a, b, c, d, e, f, ...rest] = bestiaryPack.filter(({ type }) => type !== 'Gelo');
    const [iceA, iceB] = bestiaryPack.filter(({ type }) => type === 'Gelo');
    for (const difficulty of ['easy', 'normal', 'hard']) {
        const choices = [[iceA, [iceA, a, b]], [iceB, [iceB, rest[0], rest[1]]]].map(([hidden, hand]) => {
            const game = new Game({ difficulty, random: () => 0.3 });
            game.hands = { you: hand, opponent: [d, e, f] };
            game.decks = { you: [c], opponent: [rest[5]] };
            const attack = game.pickOpponentAttack();
            game.declareAttack(hidden, 'Strength');
            return [attack.card.name, attack.stat, game.pickOpponentAnswer().card.name];
        });
        assert.deepEqual(choices[0], choices[1]);
    }
});

test('a tie counts as half a win', () => {
    assert.equal(getDuelScore(card('Mine', 'Mata'), 'Agility', card('Same', 'Mata')), 0.5);
});
