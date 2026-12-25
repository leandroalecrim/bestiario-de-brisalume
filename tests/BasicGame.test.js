import test from 'node:test';
import assert from 'node:assert/strict';
import { BASIC_LANTERN_GOAL, Game, LANTERN_GOAL, isValidSavedGame, players } from '../js/GameEngine.js';
import { basicStats, stats, getOpponentStat } from '../js/Stat.js';
import { eventModes, gameModes, getModeDescription, journeyModes } from '../js/Modes.js';
import { opponentDifficulties } from '../js/OpponentAI.js';
import { areValidSongs } from '../js/Music.js';

function start(options) {
    const game = new Game({ basic: true, ...options });
    game.deal();
    return game;
}

// The opponent's own choices also play for you, with your hand in its place.
function playDuel(game) {
    if (game.windTurner) game.turnWind(game.pickOpponentWind());
    if (game.pendingKeepsake) {
        const { player } = game.pendingKeepsake;
        game.giveKeepsake(player === 'opponent' ? game.pickOpponentHeir() : game.hands.you.find(({ name }) => !game.keepsakes[name]));
    }
    if (game.giftTime) {
        game.swapGifts({ you: game.hands.you.find(({ name }) => !game.gifts.includes(name)), opponent: game.pickOpponentGift() });
    }
    if (game.attacker === 'you') {
        game.declareAttack(game.hands.you[0], basicStats[game.duels % basicStats.length]);
        const { card, helper, sparks } = game.pickOpponentAnswer();
        return game.answerAttack(card, helper, sparks);
    }
    const { card, stat, helper, sparks } = game.pickOpponentAttack();
    assert.ok(basicStats.includes(stat));
    game.declareAttack(card, stat, helper, sparks);
    return game.answerAttack(game.hands.you[0]);
}

test('a basic game has four powers that face each other and asks for one lantern less', () => {
    const game = start();
    assert.deepEqual(Object.keys(game.lanterns), basicStats);
    assert.ok(basicStats.every(stat => basicStats.includes(getOpponentStat(stat))));
    assert.equal(game.goal, BASIC_LANTERN_GOAL);
    assert.equal(new Game().goal, LANTERN_GOAL);
    assert.deepEqual(new Game().powers, stats);
});

test('every mode and level reaches the end with four powers, and can be saved at any duel', () => {
    for (const { id } of [...gameModes, ...journeyModes, ...eventModes]) {
        for (const difficulty of opponentDifficulties) {
            const game = start({ mode: id, difficulty });
            if (game.songs) assert.ok(areValidSongs(game.songs, basicStats));
            while (!game.isOver) {
                const saved = JSON.parse(JSON.stringify(game.toSavedGame()));
                assert.ok(isValidSavedGame(saved), id);
                assert.deepEqual(Game.fromSavedGame(saved).toSavedGame(), game.toSavedGame());
                playDuel(game);
            }
            assert.ok(players.some(player => game.countLanterns(player) >= BASIC_LANTERN_GOAL || !game.hands[player].length));
        }
    }
});

test('a saved game goes on with the powers it had', () => {
    const saved = start().toSavedGame();
    assert.equal(Game.fromSavedGame(saved).basic, true);
    // Saved before there were basic games.
    const { basic, ...old } = start({ basic: false }).toSavedGame();
    assert.equal(basic, false);
    assert.deepEqual(Game.fromSavedGame(old).powers, stats);
    [{ basic: 1 }, { basic: false }, { attack: { card: saved.hands.you[0], stat: 'Health', helper: null, sparks: 0 } }]
        .forEach(change => assert.equal(isValidSavedGame({ ...saved, ...change }), false));
});

test('the fireworks only name the powers the player has', () => {
    assert.doesNotMatch(getModeDescription('countdown', true), /Vida/);
    assert.match(getModeDescription('countdown'), /Vida/);
    assert.equal(getModeDescription('wind', true), getModeDescription('wind'));
});
