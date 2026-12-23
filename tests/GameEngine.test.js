import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, DECK_SIZE, HAND_SIZE, LANTERN_GOAL, isValidSavedGame, players } from '../js/GameEngine.js';
import { gameModes, journeyModes } from '../js/Modes.js';
import { getKeepsakeHeirs } from '../js/Keepsake.js';
import { bestiaryPack, cardCatalog } from '../js/CardData.js';
import { stats } from '../js/Stat.js';

const card = name => cardCatalog.get(name);
const getNames = cards => cards.map(({ name }) => name);

// A repeatable random source.
function createRandom(seed) {
    return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

// A game with chosen hands and decks.
function setUp({ you, opponent, decks = {}, attacker = 'you', lanterns = {} }) {
    const game = new Game();
    game.hands = { you: you.map(card), opponent: opponent.map(card) };
    game.decks = { you: (decks.you ?? []).map(card), opponent: (decks.opponent ?? []).map(card) };
    game.attacker = attacker;
    Object.entries(lanterns).forEach(([stat, owner], i) => {
        game.lanterns[stat] = { owner, card: bestiaryPack[i], duel: 0 };
    });
    return game;
}

function duel(game, attackCard, stat, answer) {
    game.declareAttack(card(attackCard), stat);
    return game.answerAttack(card(answer));
}

// Plays with the opponent's own choices on both sides.
function playOut(game) {
    let duels = 0;
    while (!game.isOver) {
        if (game.attacker === 'opponent') {
            const { card, stat } = game.pickOpponentAttack();
            game.declareAttack(card, stat);
            game.answerAttack(game.hands.you[0]);
        } else {
            game.declareAttack(game.hands.you[0], stats[duels % stats.length]);
            { const { card, helper } = game.pickOpponentAnswer(); game.answerAttack(card, helper); }
        }
        duels += 1;
    }
    return duels;
}

test('deal gives each player different cards, some of them in the hand', () => {
    const game = new Game();
    game.deal();
    players.forEach(player => {
        assert.equal(game.hands[player].length, HAND_SIZE);
        assert.equal(game.countCards(player), DECK_SIZE);
    });
    const names = getNames([...game.hands.you, ...game.decks.you, ...game.hands.opponent, ...game.decks.opponent]);
    assert.equal(new Set(names).size, DECK_SIZE * 2);
    assert.equal(game.attacker, 'you');
});

test('the attacker lights the lantern of the stat it announced', () => {
    // Golem Boa-Praça has Armor 97 and Mago Descabelado has Strength 14.
    const game = setUp({ you: ['Golem Boa-Praça', 'Yeti Mão-na-Massa'], opponent: ['Mago Descabelado', 'Cão Chamuscado'] });
    const result = duel(game, 'Golem Boa-Praça', 'Armor', 'Mago Descabelado');
    assert.equal(result.winner, 'you');
    assert.deepEqual(result.stats, { you: 'Armor', opponent: 'Strength' });
    assert.equal(result.lantern, 'Armor');
    assert.equal(result.stolen, false);
    assert.equal(game.lanterns.Armor.owner, 'you');
    assert.equal(game.lanterns.Armor.card.name, 'Golem Boa-Praça');
    assert.equal(game.attacker, 'you');
});

test('a defender that wins lights the lantern of its own stat and attacks next', () => {
    const game = setUp({ you: ['Mago Descabelado', 'Yeti Mão-na-Massa'], opponent: ['Golem Boa-Praça', 'Cão Chamuscado'] });
    const result = duel(game, 'Mago Descabelado', 'Strength', 'Golem Boa-Praça');
    assert.equal(result.winner, 'opponent');
    assert.equal(result.lantern, 'Armor');
    assert.equal(game.lanterns.Armor.owner, 'opponent');
    assert.equal(game.lanterns.Strength, null);
    assert.equal(game.attacker, 'opponent');
});

test('winning with the stat of a rival lantern takes it', () => {
    const game = setUp({ you: ['Golem Boa-Praça', 'Yeti Mão-na-Massa'], opponent: ['Mago Descabelado', 'Cão Chamuscado'], lanterns: { Armor: 'opponent' } });
    const result = duel(game, 'Golem Boa-Praça', 'Armor', 'Mago Descabelado');
    assert.ok(result.stolen);
    assert.equal(result.lantern, 'Armor');
    assert.equal(game.countLanterns('you'), 1);
    assert.equal(game.countLanterns('opponent'), 0);
});

test('winning with a lantern you already have changes nothing', () => {
    const game = setUp({ you: ['Golem Boa-Praça', 'Yeti Mão-na-Massa'], opponent: ['Mago Descabelado', 'Cão Chamuscado'], lanterns: { Armor: 'you' } });
    const before = game.lanterns.Armor;
    const result = duel(game, 'Golem Boa-Praça', 'Armor', 'Mago Descabelado');
    assert.equal(result.winner, 'you');
    assert.equal(result.lantern, null);
    assert.equal(result.stolen, false);
    assert.equal(game.lanterns.Armor, before);
});

test('a tie lights nothing and passes the attack', () => {
    const game = setUp({ you: ['Goblin Endividado', 'Yeti Mão-na-Massa'], opponent: ['Diabrete Apimentado', 'Cão Chamuscado'] });
    game.declareAttack(card('Goblin Endividado'), 'Agility');
    const result = game.answerAttack(card('Goblin Endividado'));
    assert.equal(result.winner, null);
    assert.equal(result.lantern, null);
    assert.ok(stats.every(stat => game.lanterns[stat] === null));
    assert.equal(game.attacker, 'opponent');
});

test('both cards leave and new ones take their places in the hands', () => {
    const game = setUp({
        you: ['Yeti Mão-na-Massa', 'Golem Boa-Praça', 'Cogumelo Sem Sossego'], opponent: ['Mago Descabelado', 'Cão Chamuscado', 'Vampiro Bocejador'],
        decks: { you: ['Gosma Enxerida'], opponent: ['Troll Distraído'] }
    });
    duel(game, 'Golem Boa-Praça', 'Armor', 'Mago Descabelado');
    assert.deepEqual(getNames(game.hands.you), ['Yeti Mão-na-Massa', 'Gosma Enxerida', 'Cogumelo Sem Sossego']);
    assert.deepEqual(getNames(game.hands.opponent), ['Troll Distraído', 'Cão Chamuscado', 'Vampiro Bocejador']);
    assert.deepEqual(getNames(game.played), ['Golem Boa-Praça', 'Mago Descabelado']);
    duel(game, 'Yeti Mão-na-Massa', 'Health', 'Cão Chamuscado');
    assert.equal(game.hands.you.length, 2);
});

test('the game ends as soon as a player reaches the goal', () => {
    const game = setUp({
        you: ['Golem Boa-Praça', 'Yeti Mão-na-Massa'], opponent: ['Mago Descabelado', 'Cão Chamuscado'],
        lanterns: { Health: 'you', Agility: 'you', Magic: 'you', Will: 'opponent' }
    });
    assert.equal(game.isOver, false);
    assert.equal(game.outcome, null);
    duel(game, 'Golem Boa-Praça', 'Armor', 'Mago Descabelado');
    assert.equal(game.countLanterns('you'), LANTERN_GOAL);
    assert.ok(game.isOver);
    assert.equal(game.outcome, 'win');
    assert.equal(game.getLighters('you')[0].name, 'Golem Boa-Praça');
});

test('without cards the player with more lanterns wins', () => {
    const game = setUp({ you: ['Golem Boa-Praça'], opponent: ['Mago Descabelado'], lanterns: { Health: 'opponent', Agility: 'opponent' } });
    duel(game, 'Golem Boa-Praça', 'Armor', 'Mago Descabelado');
    assert.equal(game.outcome, 'loss');
});

test('without cards and with the same lanterns, whoever lit the last one wins', () => {
    const game = setUp({ you: ['Golem Boa-Praça'], opponent: ['Mago Descabelado'], lanterns: { Health: 'opponent' } });
    duel(game, 'Golem Boa-Praça', 'Armor', 'Mago Descabelado');
    assert.equal(game.outcome, 'win');
});

test('a game with no lantern lit is a draw', () => {
    assert.equal(setUp({ you: [], opponent: [] }).outcome, 'draw');
});

test('every level finishes whole games within one duel for each card', () => {
    for (const difficulty of ['easy', 'normal', 'hard']) {
        for (let seed = 1; seed <= 25; seed++) {
            const game = new Game({ difficulty, random: createRandom(seed * 7919) });
            game.deal();
            const duels = playOut(game);
            assert.ok(duels >= LANTERN_GOAL && duels <= DECK_SIZE, `${duels} duels`);
            assert.ok(['win', 'loss'].includes(game.outcome));
        }
    }
});

for (const { id: mode } of [...gameModes, ...journeyModes]) test(`a saved game continues exactly where it was, at every step (${mode})`, () => {
    const game = new Game({ mode, difficulty: 'hard', random: createRandom(5) });
    game.deal();
    const check = () => {
        const saved = JSON.parse(JSON.stringify(game.toSavedGame()));
        assert.ok(isValidSavedGame(saved));
        const restored = Game.fromSavedGame(saved);
        assert.deepEqual(restored.toSavedGame(), game.toSavedGame());
        assert.deepEqual(restored.defenseBonuses, game.defenseBonuses);
    };
    while (!game.isOver) {
        check();
        const attack = game.attacker === 'opponent' ? game.pickOpponentAttack() : { card: game.hands.you[0], stat: 'Magic' };
        game.declareAttack(attack.card, attack.stat, attack.helper);
        check();
        const answer = game.attacker === 'opponent' ? { card: game.hands.you[0] } : game.pickOpponentAnswer();
        game.answerAttack(answer.card, answer.helper);
        if (!game.isOver) check();
        if (game.windTurner) game.turnWind(game.wind);
        if (game.pendingKeepsake) {
            const { player } = game.pendingKeepsake;
            game.giveKeepsake(player === 'opponent' ? game.pickOpponentHeir() : getKeepsakeHeirs(game.hands.you, game.keepsakes)[0]);
        }
    }
});

test('invalid saved games are rejected', () => {
    const game = new Game({ random: createRandom(9) });
    game.deal();
    game.declareAttack(game.hands.you[0], 'Health');
    game.answerAttack(game.hands.opponent[0]);
    const valid = game.toSavedGame();
    assert.ok(isValidSavedGame(valid));
    const [first, second] = valid.hands.you;
    const lit = (owner, name) => ({ owner, card: name, duel: 1 });
    const broken = [
        null,
        { ...valid, version: 1 },
        { ...valid, attacker: 'nobody' },
        { ...valid, difficulty: 'impossible' },
        { ...valid, duels: 4 },
        { ...valid, hands: { ...valid.hands, you: ['Ninguém', first, second] } },
        // the same card twice
        { ...valid, hands: { ...valid.hands, you: [first, first, second] } },
        // hands or decks of different sizes
        { ...valid, hands: { ...valid.hands, you: [first, second] } },
        { ...valid, decks: { ...valid.decks, you: valid.decks.you.slice(1) } },
        // a lantern lit by a card that hasn't fought, and a game that is already won
        { ...valid, lanterns: { ...valid.lanterns, Will: lit('you', first) } },
        { ...valid, lanterns: Object.fromEntries(stats.map(stat => [stat, lit('you', valid.played[0])])) },
        { ...valid, lanterns: {} },
        // an attack with a card that isn't in the hand
        { ...valid, attack: { card: valid.played[0], stat: 'Health' } },
        { ...valid, attack: { card: valid.hands[valid.attacker][0], stat: 'Luck' } }
    ];
    for (const saved of broken) {
        assert.equal(isValidSavedGame(saved), false, JSON.stringify(saved)?.slice(0, 90));
        assert.equal(Game.fromSavedGame(saved), null);
    }
});

test('the festival mode has wind, keepsakes and helpers, and its saves are valid all along', () => {
    for (let round = 0; round < 60; round++) {
        const game = new Game({ mode: 'festival', difficulty: 'hard' });
        game.deal();
        assert.ok(game.wind);
        assert.deepEqual(game.calls, { you: 2, opponent: 2 });
        while (!game.isOver) {
            assert.ok(isValidSavedGame(JSON.parse(JSON.stringify(game.toSavedGame()))));
            if (game.windTurner) {
                game.turnWind(game.wind);
                assert.ok(isValidSavedGame(game.toSavedGame()));
            }
            if (game.pendingKeepsake) {
                const { player } = game.pendingKeepsake;
                game.giveKeepsake(game.hands[player].find(card => !game.keepsakes[card.name]));
                assert.equal(game.pendingKeepsake, null);
            }
            const rival = game.attacker === 'you' ? 'opponent' : 'you';
            const [card, helper] = game.hands[game.attacker];
            game.declareAttack(card, 'Magic', game.canCallHelper(game.attacker) ? helper : null);
            assert.ok(isValidSavedGame(JSON.parse(JSON.stringify(game.toSavedGame()))));
            game.answerAttack(game.hands[rival][0]);
        }
    }
});
