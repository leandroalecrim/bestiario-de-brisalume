import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { cardCatalog } from '../js/CardData.js';
import { Game, isValidSavedGame } from '../js/GameEngine.js';
import { SNACK_BONUS, neighbors } from '../js/Neighbors.js';
import { gameModes } from '../js/Modes.js';

const card = name => cardCatalog.get(name);
const names = cards => cards.map(({ name }) => name);

// A game with these hands and decks. The first card of a deck is the last to be drawn.
function setUp(neighbor, { you = ['Yeti Mão-na-Massa', 'Troll Distraído', 'Grifo Zonzo'], opponent = ['Golem Boa-Praça', 'Gárgula Espirrenta', 'Lobisomem Rouco'], deck = ['Cão Chamuscado', 'Mago Descabelado', 'Múmia Enrolada', 'Corvo Fofoqueiro'], mode } = {}) {
    const game = new Game({ neighbor, mode });
    game.hands = { you: you.map(card), opponent: opponent.map(card) };
    game.decks = { you: deck.map(card), opponent: ['Kraken Carente', 'Mímico Guloso', 'Fênix Atrasada', 'Minotauro Perdido'].map(card) };
    return game;
}

const reload = game => {
    const saved = JSON.parse(JSON.stringify(game.toSavedGame()));
    assert.ok(isValidSavedGame(saved));
    return Game.fromSavedGame(saved);
};

test('every neighbour has a portrait', () => {
    assert.equal(neighbors.length, 4);
    neighbors.forEach(({ id }) => assert.ok(existsSync(new URL(`../img/moradores/${id}.png`, import.meta.url)), id));
});

test('the snack adds to your creature, in one duel only', () => {
    let game = setUp('snack');
    game.askNeighbor();
    game = reload(game);
    assert.ok(!game.canAskNeighbor);
    game.declareAttack(card('Troll Distraído'), 'Health');
    const { battles, snacked } = game.answerAttack(card('Golem Boa-Praça'));
    assert.equal(battles.you.bonus, SNACK_BONUS);
    assert.equal(battles.opponent.bonus, 0);
    assert.ok(snacked);
    assert.ok(!game.isNeighborHelping('snack'));
    assert.ok(!game.canAskNeighbor, 'once in the game');
    assert.equal(game.getShownBonus(game.hands.you[0], 'Health'), 0);
});

test('the mail brings the next cards of the deck and takes the hand to the bottom', () => {
    let game = setUp('mail');
    game.askNeighbor();
    game = reload(game);
    assert.deepEqual(names(game.hands.you), ['Mago Descabelado', 'Múmia Enrolada', 'Corvo Fofoqueiro']);
    assert.deepEqual(names(game.decks.you), ['Yeti Mão-na-Massa', 'Troll Distraído', 'Grifo Zonzo', 'Cão Chamuscado']);
});

test('the mail works with a short deck and not without one', () => {
    const game = setUp('mail', { deck: ['Cão Chamuscado'] });
    game.askNeighbor();
    assert.equal(game.hands.you.length, 3);
    assert.ok(game.hands.you.includes(card('Cão Chamuscado')));
    assert.ok(!setUp('mail', { deck: [] }).canAskNeighbor);
});

test('a keepsake waits in the deck with its creature', () => {
    const game = setUp('mail', { mode: 'keepsake' });
    game.keepsakes = { 'Grifo Zonzo': 'Magic' };
    game.askNeighbor();
    assert.deepEqual(reload(game).keepsakes, { 'Grifo Zonzo': 'Magic' });
});

test('the spyglass needs a face-down card of the opponent', () => {
    const game = setUp('spyglass');
    assert.ok(!game.canAskNeighbor, 'before your attack');
    game.attacker = 'opponent';
    assert.ok(!game.canAskNeighbor, 'before the attack of the opponent');
    game.declareAttack(card('Lobisomem Rouco'), 'Strength');
    assert.ok(game.canAskNeighbor);
    game.askNeighbor();
    assert.ok(reload(game).isNeighborHelping('spyglass'));
});

test('under the umbrella, a lost duel changes no lantern, also with fireworks and music', () => {
    for (const mode of ['classic', 'countdown', 'band']) {
        const game = setUp('umbrella', { mode });
        const last = { classic: 0, countdown: 3, band: 0 }[mode];
        game.duels = last;
        if (mode === 'band') game.songs = ['Strength', 'Armor', 'Magic', 'Will', 'Health', 'Agility'];
        game.lanterns.Strength = { owner: 'you', card: card('Fada Míope'), duel: 0 };
        game.attacker = 'opponent';
        game.declareAttack(card('Lobisomem Rouco'), 'Strength');
        game.askNeighbor();
        const { winner, lantern, second, secured, covered } = game.answerAttack(card('Grifo Zonzo'));
        assert.deepEqual({ winner, lantern, second, secured, covered }, { winner: 'opponent', lantern: null, second: null, secured: false, covered: true }, mode);
        assert.equal(game.lanterns.Strength.owner, 'you');
        assert.equal(game.countLanterns('opponent'), 0);
        assert.equal(game.attacker, 'opponent', 'it still attacks next');
    }
});

test('under the umbrella, a win lights your lantern as always', () => {
    const game = setUp('umbrella');
    game.askNeighbor();
    game.declareAttack(card('Yeti Mão-na-Massa'), 'Strength');
    const { winner, lantern, covered } = game.answerAttack(card('Golem Boa-Praça'));
    assert.deepEqual({ winner, lantern, covered }, { winner: 'you', lantern: 'Strength', covered: false });
});

test('without a neighbour nobody can be asked, and wrong saves are rejected', () => {
    const game = setUp(null);
    assert.ok(!game.canAskNeighbor);
    game.askNeighbor();
    assert.equal(game.neighborDuel, null);
    const saved = game.toSavedGame();
    assert.ok(isValidSavedGame(saved));
    for (const wrong of [{ neighbor: 'dragon' }, { neighborDuel: 0 }, { neighbor: 'mail', neighborDuel: 1 }, { neighbor: 'mail', neighborDuel: -1 }]) {
        assert.ok(!isValidSavedGame({ ...saved, ...wrong }), JSON.stringify(wrong));
    }
    const { neighbor, neighborDuel, ...old } = saved;
    assert.ok(isValidSavedGame(old), 'games saved before the neighbours');
    assert.equal(Game.fromSavedGame(old).neighbor, null);
});

test('whole games in every mode can be saved at any point, whoever helps', () => {
    for (const { id: mode } of gameModes) {
        for (const { id: neighbor } of neighbors) {
            let game = new Game({ mode, neighbor });
            game.deal();
            while (!game.isOver) {
                if (game.windTurner) game.turnWind(game.wind);
                if (game.pendingKeepsake) game.giveKeepsake(game.pendingKeepsake.player === 'you' ? game.hands.you.find(({ name }) => !game.keepsakes[name]) : game.pickOpponentHeir());
                if (game.duels >= 1 && game.attacker === 'you') game.askNeighbor();
                if (game.attacker === 'you') game.declareAttack(game.hands.you[0], 'Agility');
                else {
                    const { card: attacker, stat, helper } = game.pickOpponentAttack();
                    game.declareAttack(attacker, stat, helper);
                    if (game.duels >= 1) game.askNeighbor();
                }
                game = reload(game);
                if (game.attacker === 'you') {
                    const { card: answer, helper } = game.pickOpponentAnswer();
                    game.answerAttack(answer, helper);
                } else game.answerAttack(game.hands.you[0]);
                if (!game.isOver) game = reload(game);
            }
        }
    }
});
