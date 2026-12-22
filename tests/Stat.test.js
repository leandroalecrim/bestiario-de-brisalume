import test from 'node:test';
import assert from 'node:assert/strict';
import { CreatureCard } from '../js/CreatureCard.js';
import { bestiaryPack } from '../js/CardData.js';
import { stats, statLabels, getOpponentStat, getHighestStat, calculateBattleValue, calculateDefenseBonuses } from '../js/Stat.js';

function card(type, values = {}) {
    return new CreatureCard('Test', type, { health: 50, agility: 50, strength: 50, armor: 50, magic: 50, will: 50, ...values });
}

test('every stat has a label and faces a stat that faces it back', () => {
    for (const stat of stats) {
        assert.ok(statLabels[stat]);
        assert.equal(getOpponentStat(getOpponentStat(stat)), stat);
    }
});

test('Strength and Magic always get the element multiplier', () => {
    const fire = card('Fogo', { strength: 60 });
    const ice = card('Gelo');
    assert.deepEqual(calculateBattleValue(fire, 'Strength', ice, true),
        { baseValue: 60, multiplier: 1.5, source: 'type', value: 90 });
    assert.equal(calculateBattleValue(fire, 'Strength', ice, false).value, 90);
    assert.equal(calculateBattleValue(ice, 'Magic', fire, false).value, 25);
});

test('Health and Agility get the element multiplier only for the player who chose them', () => {
    const fire = card('Fogo', { health: 80 });
    assert.equal(calculateBattleValue(fire, 'Health', card('Raio'), true).value, 40);
    assert.equal(calculateBattleValue(fire, 'Health', card('Raio'), false).value, 80);
});

test('defensive stats get the defense bonus without float rounding losses', () => {
    const stone = card('Pedra', { armor: 60 });
    assert.deepEqual(calculateBattleValue(stone, 'Armor', card('Fogo'), true, { Armor: 1.15 }),
        { baseValue: 60, multiplier: 1.15, source: 'defense', value: 69 });
    assert.equal(calculateBattleValue(stone, 'Armor', card('Fogo'), true).source, null);
});

test('defense bonuses are 1 when both sides are already even', () => {
    const cards = [card('Mata', { strength: 40, armor: 40 }), card('Mata', { strength: 60, armor: 60 })];
    assert.deepEqual(calculateDefenseBonuses(cards), { Armor: 1, Will: 1 });
});

test('the bestiary needs no defense bonus', () => {
    assert.deepEqual(calculateDefenseBonuses(bestiaryPack), { Armor: 1, Will: 1 });
});

test('the highest stat of a card is found', () => {
    assert.equal(getHighestStat(card('Mata', { will: 70 })), 'Will');
});

test('every stat wins between 40% and 60% of the time', () => {
    const bonuses = calculateDefenseBonuses(bestiaryPack);
    for (const stat of stats) {
        let wins = 0, total = 0;
        for (const a of bestiaryPack) for (const b of bestiaryPack) {
            if (a === b) continue;
            total++;
            const mine = calculateBattleValue(a, stat, b, true, bonuses).value;
            const theirs = calculateBattleValue(b, getOpponentStat(stat), a, false, bonuses).value;
            if (mine > theirs) wins++;
        }
        const rate = wins / total;
        assert.ok(rate >= 0.4 && rate <= 0.6, `${stat} wins ${(rate * 100).toFixed(0)}%`);
    }
});
