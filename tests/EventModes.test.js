import test from 'node:test';
import assert from 'node:assert/strict';
import { bestiaryPack } from '../js/CardData.js';
import { CreatureCard } from '../js/CreatureCard.js';
import { getCountdown, getPairedStat } from '../js/Countdown.js';
import { getDuelsToCostumes } from '../js/Costumes.js';
import { getEvent, getEventCards, getEventPack, villageEvents } from '../js/Events.js';
import { Game, LANTERN_GOAL, getRival, isValidSavedGame, players } from '../js/GameEngine.js';
import { DUELS_PER_SWAP, GIFT_BONUS, getGiftOptions } from '../js/Gifts.js';
import { stats } from '../js/Stat.js';
import { getHintMatchup } from '../js/Type.js';

const [christmas, newYear] = villageEvents;
const carnival = getEvent('carnaval');
const save = game => JSON.parse(JSON.stringify(game.toSavedGame()));

function deal(event, difficulty = 'hard') {
    const game = new Game({ pack: getEventPack(event), mode: event.mode, difficulty });
    game.deal(getEventCards(event, new Set()));
    return game;
}

function playDuel(game) {
    if (game.giftTime) game.swapGifts({ you: getGiftOptions(game.hands.you, game.gifts)[0], opponent: game.pickOpponentGift() });
    if (game.attacker === 'you') {
        game.declareAttack(game.hands.you[0], stats[game.duels % stats.length]);
        return game.answerAttack(game.pickOpponentAnswer().card);
    }
    const { card, stat } = game.pickOpponentAttack();
    game.declareAttack(card, stat);
    return game.answerAttack(game.hands.you[0]);
}

const createCard = (name, value) => new CreatureCard(name, 'Fogo', Object.fromEntries(['health', 'agility', 'strength', 'armor', 'magic', 'will'].map(property => [property, value])));

// Leaves a game after some duels, with a creature in your hand that always wins.
function setUpWin(game, duels) {
    game.duels = duels;
    game.attacker = 'you';
    game.hands = { you: [createCard('Forte', 99)], opponent: [createCard('Fraca', 1)] };
}

function win(game, stat) {
    game.declareAttack(game.hands.you[0], stat);
    return game.answerAttack(game.hands.opponent[0]);
}

test('every two duels the players swap a creature of the hand, which gets a bonus', () => {
    const game = deal(christmas);
    for (let duel = 1; duel <= DUELS_PER_SWAP; duel++) {
        assert.equal(game.giftTime, false);
        assert.equal(game.duelsToSwap, DUELS_PER_SWAP - duel + 1);
        playDuel(game);
    }
    assert.equal(game.giftTime, true);
    const [you, opponent] = [game.hands.you[1], game.hands.opponent[2]];
    game.swapGifts({ you, opponent });
    assert.equal(game.hands.you[1], opponent);
    assert.equal(game.hands.opponent[2], you);
    assert.equal(game.giftTime, false);
    assert.equal(game.getElementBonus(opponent), GIFT_BONUS);
    assert.equal(game.getElementBonus(game.hands.you[0]), 0);
    // The attack doesn't show it, or it would tell which card is face down.
    assert.equal(game.getShownBonus(opponent, 'Magic'), 0);
});

test('a gift can\'t be given again, and a wrong gift changes nothing', () => {
    const game = deal(christmas);
    while (!game.giftTime) playDuel(game);
    const before = save(game);
    game.swapGifts({ you: game.hands.opponent[0], opponent: game.hands.opponent[1] });
    assert.deepEqual(save(game), before);
    game.gifts = [game.hands.you[0].name];
    game.swapGifts({ you: game.hands.you[0], opponent: game.hands.opponent[0] });
    assert.equal(game.giftTime, true);
    assert.ok(!getGiftOptions(game.hands.you, game.gifts).includes(game.hands.you[0]));
});

test('the opponent gives a creature it can give, at every level', () => {
    for (const difficulty of ['easy', 'normal', 'hard']) {
        for (let i = 0; i < 20; i++) {
            const game = deal(christmas, difficulty);
            while (!game.isOver && !game.giftTime) playDuel(game);
            if (game.giftTime) assert.ok(getGiftOptions(game.hands.opponent, game.gifts).includes(game.pickOpponentGift()));
        }
    }
});

test('the fireworks come after three duels', () => {
    assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map(getCountdown), [3, 2, 1, 0, 3, 2, 1, 0, 3]);
    stats.forEach(stat => assert.equal(getPairedStat(getPairedStat(stat)), stat));
    assert.equal(getPairedStat('Health'), 'Agility');
    assert.equal(new Game().countdown, null);
});

test('with fireworks, the winner lights the paired lantern too', () => {
    const game = deal(newYear);
    setUpWin(game, 3);
    const result = win(game, 'Strength');
    assert.equal(result.winner, 'you');
    assert.equal(result.fireworks, true);
    assert.deepEqual([result.lantern, result.second], ['Strength', { lantern: 'Armor', stolen: false }]);
    assert.equal(game.countLanterns('you'), 2);
});

test('the fireworks can take the paired lantern, even when the first was already yours', () => {
    const game = deal(newYear);
    setUpWin(game, 7);
    const [mine, theirs] = [bestiaryPack[20], bestiaryPack[21]];
    game.lanterns.Magic = { owner: 'you', card: mine, duel: 1 };
    game.lanterns.Will = { owner: 'opponent', card: theirs, duel: 2 };
    const result = win(game, 'Magic');
    assert.deepEqual([result.lantern, result.stolen, result.second], [null, false, { lantern: 'Will', stolen: true }]);
    assert.equal(game.lanterns.Magic.card, mine);
    assert.equal(game.lanterns.Will.owner, 'you');
});

test('without fireworks, a duel lights one lantern', () => {
    const game = deal(newYear);
    setUpWin(game, 2);
    const result = win(game, 'Strength');
    assert.deepEqual([result.lantern, result.second, result.fireworks], ['Strength', null, false]);
    assert.equal(game.countLanterns('you'), 1);
});

test('the costumes are traded after two duels', () => {
    assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(getDuelsToCostumes), [2, 1, 0, 2, 1, 0, 2]);
    assert.equal(new Game().duelsToCostumes, null);
});

test('with the costumes traded, each creature fights with the element of the other', () => {
    const [fire, ice] = ['Fogo', 'Gelo'].map(type => new CreatureCard(type, type, Object.fromEntries(['health', 'agility', 'strength', 'armor', 'magic', 'will'].map(property => [property, 60]))));
    const fight = duels => {
        const game = deal(carnival);
        Object.assign(game, { duels, attacker: 'you', hands: { you: [fire], opponent: [ice] } });
        return win(game, 'Strength');
    };
    const usual = fight(1);
    assert.deepEqual([usual.winner, usual.costumes, usual.battles.you.value], ['you', false, 90]);
    assert.deepEqual(usual.elements, { you: 'Fogo', opponent: 'Gelo' });
    const traded = fight(2);
    assert.deepEqual([traded.winner, traded.costumes, traded.battles.you.value], ['opponent', true, 30]);
    assert.deepEqual(traded.elements, { you: 'Gelo', opponent: 'Fogo' });
});

test('the marks of the hand and the hard opponent take the trade into account', () => {
    assert.deepEqual([getHintMatchup(['Fogo'], ['Mata']), getHintMatchup(['Fogo'], ['Mata'], true)], ['strong', 'weak']);
    assert.deepEqual([getHintMatchup(['Sombra'], ['Fogo']), getHintMatchup(['Sombra'], ['Fogo'], true)], ['strong', 'weak']);
    const creature = (name, type) => new CreatureCard(name, type, Object.fromEntries(['health', 'agility', 'strength', 'armor', 'magic', 'will'].map(property => [property, 60])));
    // Against Fogo ou Gelo, Sombra beats both and Mata loses to both.
    for (const [duels, expected] of [[1, 'Sombra'], [2, 'Mata']]) {
        const game = deal(carnival);
        Object.assign(game, { duels, attacker: 'you' });
        game.hands.opponent = [creature('a', 'Sombra'), creature('b', 'Mata')];
        game.pack = [...game.pack, ...game.hands.opponent];
        game.declareAttack(bestiaryPack.find(card => card.type === 'Fogo'), 'Agility');
        assert.equal(game.pickOpponentAnswer().card.type, expected);
    }
});

for (const event of [...villageEvents, carnival]) {
    test(`whole games of ${event.id} can be saved after every duel and end with a winner`, () => {
        for (let i = 0; i < 30; i++) {
            let game = deal(event, ['easy', 'normal', 'hard'][i % 3]);
            while (!game.isOver) {
                playDuel(game);
                if (game.isOver) break;
                const saved = save(game);
                assert.ok(isValidSavedGame(saved));
                game = Game.fromSavedGame(saved, { pack: getEventPack(event) });
                assert.deepEqual(save(game), saved);
            }
            assert.ok(['win', 'loss', 'draw'].includes(game.outcome));
            // The history, with the second lanterns, tells who has each one.
            const owners = Object.fromEntries(stats.map(stat => [stat, null]));
            game.history.forEach(({ winner, lantern, stolen, second }) => {
                [{ lantern, stolen }, second].filter(lit => lit?.lantern).forEach(lit => {
                    assert.equal(lit.stolen, owners[lit.lantern] === getRival(winner));
                    owners[lit.lantern] = winner;
                });
            });
            stats.forEach(stat => assert.equal(owners[stat], game.lanterns[stat]?.owner ?? null));
            assert.ok(players.every(player => game.countLanterns(player) <= LANTERN_GOAL + 1));
        }
    });
}

test('a damaged save of an event is refused', () => {
    const game = deal(christmas);
    while (!game.giftTime) playDuel(game);
    const saved = save(game);
    assert.ok(isValidSavedGame(saved));
    assert.ok(!isValidSavedGame({ ...saved, gifts: ['Outra'] }));
    assert.ok(!isValidSavedGame({ ...saved, giftTime: 'sim' }));
    assert.ok(!isValidSavedGame({ ...saved, gifts: saved.hands.you }));
    assert.ok(!isValidSavedGame({ ...saved, mode: 'classic' }));
});
