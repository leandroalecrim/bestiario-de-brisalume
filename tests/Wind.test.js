import test from 'node:test';
import assert from 'node:assert/strict';
import { WIND_BONUS, getNextWind, getWindBonus, getWindOptions } from '../js/Wind.js';
import { Game, isValidSavedGame } from '../js/GameEngine.js';
import { chooseAttack, chooseWind } from '../js/OpponentAI.js';
import { cardCatalog, bestiaryPack } from '../js/CardData.js';
import { elementCircle } from '../js/Type.js';
import { stats } from '../js/Stat.js';
import { CreatureCard } from '../js/CreatureCard.js';

const card = name => cardCatalog.get(name);
const creature = (name, type, values = {}) =>
    new CreatureCard(name, type, { health: 50, agility: 50, strength: 50, armor: 50, magic: 50, will: 50, ...values });

function setUp(you, opponent, wind) {
    const game = new Game({ mode: 'wind' });
    game.hands = { you: you.map(card), opponent: opponent.map(card) };
    game.wind = wind;
    return game;
}

function duel(game, attack, stat, answer) {
    game.declareAttack(card(attack), stat);
    return game.answerAttack(card(answer));
}

const createView = (hand, others, rest) => ({
    hand, hiddenCards: others, pack: [...hand, ...others], player: 'opponent', goal: 4, difficulty: 'hard', defenseBonuses: {},
    lanterns: Object.fromEntries(stats.map(stat => [stat, null])), ...rest
});

test('the wind moves one step at most, around the circle', () => {
    assert.deepEqual(getWindOptions('Fogo'), ['Sombra', 'Fogo', 'Gelo']);
    assert.deepEqual(getWindOptions('Sombra'), ['Raio', 'Sombra', 'Fogo']);
    assert.equal(getNextWind('Sombra'), 'Fogo');
});

test('only creatures of the element get the bonus, and none without wind', () => {
    assert.equal(getWindBonus(card('Golem Boa-Praça'), 'Pedra'), WIND_BONUS);
    assert.equal(getWindBonus(card('Golem Boa-Praça'), 'Fogo'), 0);
    assert.equal(getWindBonus(card('Golem Boa-Praça'), null), 0);
});

test('the wind can change who wins, and the loser chooses where it goes', () => {
    const hands = [['Yeti Mão-na-Massa', 'Cão Chamuscado'], ['Golem Boa-Praça', 'Grifo Zonzo']];
    // Strength 67 × 1.5 = 100 against Armor 97.
    assert.equal(duel(setUp(...hands, 'Fogo'), 'Yeti Mão-na-Massa', 'Strength', 'Golem Boa-Praça').winner, 'you');

    const game = setUp(...hands, 'Pedra');
    const result = duel(game, 'Yeti Mão-na-Massa', 'Strength', 'Golem Boa-Praça');
    assert.equal(result.winner, 'opponent');
    assert.equal(result.battles.opponent.value, 97 + WIND_BONUS);
    assert.equal(result.battles.opponent.windBonus, WIND_BONUS);
    assert.equal(result.wind, 'Pedra');
    assert.equal(game.windTurner, 'you');

    game.turnWind('Fogo');
    assert.equal(game.wind, 'Pedra', 'two steps away');
    game.turnWind('Mata');
    assert.equal(game.wind, 'Mata');
    assert.equal(game.windTurner, null);
    game.turnWind('Gelo');
    assert.equal(game.wind, 'Mata', 'it turns only once');
});

test('on a tie the wind moves by itself', () => {
    // Magic 84 against Will 84.
    const game = setUp(['Fantasma Remendado', 'Cão Chamuscado'], ['Corvo Fofoqueiro', 'Grifo Zonzo'], 'Fogo');
    game.hands.opponent[0] = creature('Twin', 'Sombra', { will: 84 });
    game.declareAttack(card('Fantasma Remendado'), 'Magic');
    assert.equal(game.answerAttack(game.hands.opponent[0]).winner, null);
    assert.equal(game.wind, 'Gelo');
    assert.equal(game.windTurner, null);
});

test('nobody turns the wind after the last duel', () => {
    const game = setUp(['Yeti Mão-na-Massa'], ['Golem Boa-Praça'], 'Fogo');
    duel(game, 'Yeti Mão-na-Massa', 'Strength', 'Golem Boa-Praça');
    assert.ok(game.isOver);
    assert.equal(game.windTurner, null);
});

test('only the wind mode has wind', () => {
    const [classic, windy] = [new Game(), new Game({ mode: 'wind' })];
    [classic, windy].forEach(game => game.deal());
    assert.equal(classic.wind, null);
    assert.ok(elementCircle.includes(windy.wind));
});

test('a saved game keeps the wind and who has to turn it', () => {
    const game = new Game({ mode: 'wind' });
    game.deal();
    game.declareAttack(game.hands.you[0], 'Health');
    game.answerAttack(game.hands.opponent[0]);
    game.windTurner = 'you';
    const saved = JSON.parse(JSON.stringify(game.toSavedGame()));
    const resumed = Game.fromSavedGame(saved);
    assert.deepEqual(resumed.toSavedGame(), saved);
    assert.equal(resumed.mode, 'wind');
    assert.equal(resumed.windTurner, 'you');

    for (const wrong of [{ mode: 'x' }, { wind: 'Vapor' }, { wind: null }, { windTurner: 'x' }, { mode: 'classic' }]) {
        assert.ok(!isValidSavedGame({ ...saved, ...wrong }), JSON.stringify(wrong));
    }
});

test('games saved before there were modes are still valid', () => {
    const game = new Game();
    game.deal();
    const { mode, wind, windTurner, ...old } = game.toSavedGame();
    const resumed = Game.fromSavedGame(old);
    assert.equal(resumed.mode, 'classic');
    assert.equal(resumed.wind, null);
});

test('hard attacks with the creature the wind helps', () => {
    const [still, windy] = [creature('Still', 'Pedra', { health: 60 }), creature('Windy', 'Fogo', { health: 60 })];
    const others = [creature('A', 'Pedra', { health: 70 }), creature('B', 'Pedra', { health: 70 })];
    assert.equal(chooseAttack(createView([still, windy], others, { wind: 'Fogo' })).card, windy);
});

test('hard turns the wind to its hand, and easy to any side', () => {
    const hand = [creature('A', 'Gelo'), creature('B', 'Gelo')];
    const others = bestiaryPack.filter(({ type }) => type !== 'Gelo');
    assert.equal(chooseWind(createView(hand, others, { wind: 'Fogo' })), 'Gelo');
    const chosen = [0, 0.4, 0.9].map(value => chooseWind(createView(hand, others, { wind: 'Fogo', difficulty: 'easy', random: () => value })));
    assert.deepEqual(chosen, ['Sombra', 'Fogo', 'Gelo']);
});
