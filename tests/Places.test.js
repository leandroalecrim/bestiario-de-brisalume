import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { DUELS_PER_PLACE, PLACE_BONUS, completeRoute, getHinderedElement, getPlaceBonus, isValidRoute, places } from '../js/Places.js';
import { Game, isValidSavedGame, getRival } from '../js/GameEngine.js';
import { chooseAnswer, chooseAttack } from '../js/OpponentAI.js';
import { cardCatalog } from '../js/CardData.js';
import { CreatureCard } from '../js/CreatureCard.js';
import { getStop, getStopCard } from '../js/Journey.js';
import { calculateBattleValue, stats } from '../js/Stat.js';
import { calculateTypeMultiplier, elementCircle } from '../js/Type.js';
import { songs } from '../js/audio/songs.js';

const card = name => cardCatalog.get(name);
const creature = (name, type, values = {}) =>
    new CreatureCard(name, type, { health: 50, agility: 50, strength: 50, armor: 50, magic: 50, will: 50, ...values });

const createView = (hand, others, rest) => ({
    hand, hiddenCards: others, pack: [...hand, ...others], player: 'opponent', goal: 4, difficulty: 'hard', defenseBonuses: {},
    keepsakes: {}, lanterns: Object.fromEntries(stats.map(stat => [stat, null])), ...rest
});

function deal() {
    const game = new Game({ mode: 'stroll' });
    game.deal();
    return game;
}

function playDuel(game) {
    game.declareAttack(game.hands[game.attacker][0], 'Health');
    return game.answerAttack(game.hands[getRival(game.attacker)][0]);
}

test('each element is helped in one place and hindered in another, by one it is even with', () => {
    assert.deepEqual(places.map(({ element }) => element).sort(), [...elementCircle].sort());
    assert.deepEqual(places.map(getHinderedElement).sort(), [...elementCircle].sort());
    places.forEach(place => assert.equal(calculateTypeMultiplier(place.element, getHinderedElement(place)), 1, place.id));
});

test('each place has its picture, its song and the element of the rival who lives there', () => {
    places.forEach(({ id, element }) => {
        assert.ok(existsSync(new URL(`../img/lugares/${id}.png`, import.meta.url)), id);
        assert.ok(songs[id], id);
        assert.equal(getStopCard(getStop(id)).type, element);
    });
});

test('a game can start with a route of its own, which goes on through the other places', () => {
    const start = ['sotao', 'ponte', 'padaria'];
    const game = new Game({ mode: 'stroll', route: start });
    game.deal();
    assert.deepEqual(game.route.slice(0, 3), start);
    assert.ok(isValidRoute(game.route) && isValidRoute(completeRoute([])));
    assert.deepEqual(Game.fromSavedGame(game.toSavedGame()).route, game.route);
});

test('a place adds to one element, takes from another and leaves the rest', () => {
    assert.equal(getPlaceBonus(card('Golem Boa-Praça'), 'ponte'), PLACE_BONUS);
    assert.equal(getPlaceBonus(card('Dragão Friorento'), 'ponte'), -PLACE_BONUS);
    assert.equal(getPlaceBonus(card('Grifo Zonzo'), 'ponte'), 0);
    assert.equal(getPlaceBonus(card('Golem Boa-Praça'), null), 0);
});

test('the place counts in a duel, and only a creature it helps gets credit for it', () => {
    const game = deal();
    game.route = places.map(({ id }) => id);
    game.hands = { you: [card('Golem Boa-Praça'), card('Grifo Zonzo')], opponent: [card('Dragão Friorento'), card('Yeti Mão-na-Massa')] };
    game.declareAttack(card('Golem Boa-Praça'), 'Health');
    const { battles, winner, boosts } = game.answerAttack(card('Dragão Friorento'));
    assert.equal(battles.you.value, 85 + PLACE_BONUS);
    assert.equal(battles.opponent.value, 83 - PLACE_BONUS);
    assert.equal(winner, 'you');
    assert.deepEqual(boosts, ['place']);
});

test('a value never goes below zero', () => {
    const [weak, strong] = [creature('Weak', 'Fogo', { health: 10 }), creature('Strong', 'Raio')];
    assert.equal(calculateBattleValue(weak, 'Health', strong, true, {}, -PLACE_BONUS).value, 0);
});

test('the game moves to the next place after three duels', () => {
    const game = deal();
    const [first, second, third] = game.route;
    for (let duel = 0; duel < DUELS_PER_PLACE; duel++) {
        assert.equal(game.place, first);
        assert.equal(game.nextPlace, second);
        assert.equal(game.duelsInPlace, DUELS_PER_PLACE - duel);
        playDuel(game);
    }
    assert.equal(game.place, second);
    assert.equal(game.nextPlace, third);
    assert.equal(game.duelsInPlace, DUELS_PER_PLACE);
});

test('only the stroll has places, and its saves keep the route', () => {
    const classic = new Game();
    classic.deal();
    assert.equal(classic.place, null);
    assert.equal(classic.nextPlace, null);

    const game = deal();
    while (!game.isOver) {
        const saved = JSON.parse(JSON.stringify(game.toSavedGame()));
        const resumed = Game.fromSavedGame(saved);
        assert.deepEqual(resumed.toSavedGame(), saved);
        assert.equal(resumed.place, game.place);
        playDuel(game);
    }

    const saved = deal().toSavedGame();
    for (const wrong of [{ route: null }, { route: ['ponte'] }, { route: Array(places.length).fill('ponte') }, { mode: 'classic' }]) {
        assert.ok(!isValidSavedGame({ ...saved, ...wrong }), JSON.stringify(wrong));
    }
    const { route, ...old } = classic.toSavedGame();
    assert.ok(isValidSavedGame(old), 'saved before there were places');
});

test('hard fights with the creature the place helps, attacking and answering', () => {
    const [away, home] = [creature('Away', 'Raio', { health: 60 }), creature('Home', 'Pedra', { health: 120 })];
    // Against Gelo, Home fights with half of its value.
        const others = [creature('A', 'Gelo', { health: 65 }), creature('B', 'Gelo', { health: 65 })];
    const view = createView([away, home], others, { place: 'ponte' });
    assert.equal(chooseAttack(view).card, home);
    const even = [creature('C', 'Raio', { health: 65 })];
    assert.equal(chooseAnswer({ ...createView([away, home], even, { place: 'ponte' }), stat: 'Health', hiddenCardTypes: ['Raio'] }).card, home);
});
