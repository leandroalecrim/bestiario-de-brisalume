import test from 'node:test';
import assert from 'node:assert/strict';
import { TutorialGame, lessons, GUIDE } from '../js/Tutorial.js';
import { DECK_SIZE, players } from '../js/GameEngine.js';
import { cardCatalog } from '../js/CardData.js';
import { stats, getOpponentStat, getStatValue } from '../js/Stat.js';
import { getTypeHint } from '../js/Type.js';

const answers = ['Javali Dorminhoco', 'Cogumelo Sem Sossego', 'Fantasma Remendado', 'Esqueleto Jardineiro'];
const attackStats = ['Strength', 'Magic', null, 'Will'];

function start(random) {
    const game = new TutorialGame({ random });
    game.deal();
    return game;
}

const getStrongest = (hand, stat) => hand.reduce((best, card) => getStatValue(card, stat) > getStatValue(best, stat) ? card : best);

// Plays one duel with your card and, when you attack, a stat. Without a card to
// answer with, the highest number answers.
function playDuel(game, card, stat) {
    if (game.attacker === 'you') {
        game.declareAttack(card, stat);
        return game.answerAttack(game.pickOpponentAnswer().card);
    }
    const attack = game.pickOpponentAttack();
    game.declareAttack(attack.card, attack.stat);
    return game.answerAttack(card ?? getStrongest(game.hands.you, getOpponentStat(attack.stat)));
}

function playLessons(game) {
    return answers.map((name, i) => playDuel(game, cardCatalog.get(name), attackStats[i]));
}

test('the tutorial deals two full decks without repeated cards or the guide', () => {
    const game = start();
    const cards = players.flatMap(player => [...game.hands[player], ...game.decks[player]]);
    assert.equal(cards.length, DECK_SIZE * 2);
    assert.ok(cards.every(Boolean));
    assert.equal(new Set(cards).size, cards.length);
    assert.ok(!cards.some(card => card.name === GUIDE));
});

test('the lessons light, lose, answer and take a lantern', () => {
    const game = start();
    const results = playLessons(game);
    assert.deepEqual(results.map(({ winner, lantern, stolen }) => [winner, lantern, stolen]), [
        ['you', 'Strength', false], ['opponent', 'Will', false], ['you', 'Armor', false], ['you', 'Will', true]
    ]);
    assert.equal(game.countLanterns('you'), 3);
    assert.equal(game.attacker, 'you');
    assert.ok(!game.isOver);
});

test('every card of a lesson is in the hand when it is needed', () => {
    const game = start();
    answers.forEach((name, i) => {
        const { prompt, rival } = lessons[i];
        assert.ok(game.hands.you.includes(cardCatalog.get(name)), name);
        assert.ok(game.hands.opponent.includes(cardCatalog.get(rival.card)), rival.card);
        assert.equal(game.attacker === 'opponent', !!rival.stat);
        if (prompt.focus.card) assert.deepEqual(prompt.focus, { card: name, stat: attackStats[i] });
        playDuel(game, cardCatalog.get(name), attackStats[i]);
    });
});

// The guide never blocks a choice that works, nor lets through one that breaks the script.
test('the guide only accepts the choices that keep the lesson', () => {
    const game = start();
    const expected = [['you', 'Strength'], ['opponent', 'Will'], ['you', 'Armor'], ['you', 'Will']];
    answers.forEach((name, i) => {
        const options = game.attacker === 'you' ? game.hands.you.flatMap(card => stats.map(stat => [card, stat]))
            : game.hands.you.map(card => [card, getOpponentStat(lessons[i].rival.stat)]);
        const accepted = options.filter(([card, stat]) => !game.getCorrection(card, stat));
        assert.ok(accepted.some(([card]) => card.name === name));
        accepted.forEach(([card, stat]) => {
            const trial = start();
            answers.slice(0, i).forEach((played, j) => playDuel(trial, cardCatalog.get(played), attackStats[j]));
            const { winner, lantern } = playDuel(trial, card, stat);
            assert.deepEqual([winner, lantern], expected[i], `${card.name} ${stat}`);
        });
        playDuel(game, cardCatalog.get(name), attackStats[i]);
    });
});

test('what the guide says matches the cards', () => {
    const game = start();
    const comments = answers.map((name, i) => game.getComment(playDuel(game, cardCatalog.get(name), attackStats[i])));
    assert.match(comments[0], /Força 94 contra Armadura 30/);
    assert.match(comments[1], /Magia 82 virou 41.*Vontade 52/);
    assert.match(comments[2], /Força 79 do Mamute virou 39/);
    assert.equal(cardCatalog.get('Cogumelo Sem Sossego').magic, 82);
    assert.equal(cardCatalog.get('Árvore Resmungona').armor, 91);
    assert.equal(cardCatalog.get('Harpia Desafinada').armor, 37);
    assert.equal(cardCatalog.get('Esqueleto Jardineiro').will, 78);
    assert.equal(getTypeHint(cardCatalog.get('Mamute Esquecido').types), 'Fogo ou Gelo');
});

test('after the lessons the game is free and always reaches an end', () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pick = list => list[Math.floor(random() * list.length)];
    let wins = 0;
    for (let i = 0; i < 300; i++) {
        const game = start(random);
        playLessons(game);
        while (!game.isOver) {
            const card = game.attacker === 'you' ? pick(game.hands.you) : null;
            const unlit = stats.filter(stat => game.lanterns[stat]?.owner !== 'you');
            assert.equal(game.getCorrection(game.hands.you[0], 'Health'), null);
            assert.ok(game.prompt.text);
            assert.ok(game.getComment(playDuel(game, card, pick(unlit))));
        }
        if (game.outcome === 'win') wins += 1;
    }
    // Going for any lantern that isn't yours yet should be enough to win.
    assert.ok(wins >= 285, `${wins} wins in 300`);
});
