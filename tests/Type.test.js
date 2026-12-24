import test from 'node:test';
import assert from 'node:assert/strict';
import { elementCircle, typeChart, typeHintGroups, calculateTypeMultiplier, getTypeHint, getHintMatchup, getTypeMatchups, describeAction, typeActions } from '../js/Type.js';

test('each element beats two others and loses to two others', () => {
    for (const element of elementCircle) {
        const values = Object.values(typeChart[element]);
        assert.equal(values.filter(value => value > 1).length, 2, element);
        assert.equal(values.filter(value => value < 1).length, 2, element);
        for (const other of elementCircle) {
            assert.equal(typeChart[element][other] > 1, typeChart[other][element] < 1, `${element} and ${other}`);
        }
    }
});

test('a hint never mixes an element you beat with one that beats you', () => {
    assert.deepEqual(typeHintGroups.flat().sort(), [...elementCircle].sort());
    for (const element of elementCircle) {
        for (const group of typeHintGroups) {
            const values = group.map(other => typeChart[element][other]);
            assert.ok(!(values.some(v => v > 1) && values.some(v => v < 1)), `${element} against ${group}`);
        }
    }
});

test('the hint names both elements of the group', () => {
    assert.equal(getTypeHint(['Gelo']), 'Fogo ou Gelo');
});

test('two elements stack when defending and use the better one when attacking', () => {
    assert.equal(calculateTypeMultiplier('Fogo', ['Gelo', 'Mata']), 2.25);
    assert.equal(calculateTypeMultiplier(['Fogo', 'Raio'], 'Gelo'), 1.5);
});

test('the matchups of an element follow the circle, also around its end', () => {
    assert.deepEqual(getTypeMatchups('Fogo'), { strong: ['Gelo', 'Mata'], weak: ['Raio', 'Sombra'] });
    assert.deepEqual(getTypeMatchups('Raio'), { strong: ['Sombra', 'Fogo'], weak: ['Mata', 'Pedra'] });
});

test('against a hint, every element is either strong or weak', () => {
    for (const hidden of elementCircle) {
        for (const element of elementCircle) {
            const values = typeHintGroups.find(group => group.includes(hidden)).map(other => typeChart[element][other]);
            const expected = values.some(value => value > 1) ? 'strong' : 'weak';
            assert.equal(getHintMatchup([element], [hidden]), expected, `${element} against ${hidden}`);
        }
    }
    assert.equal(getHintMatchup(['Sombra'], ['Gelo']), 'strong');
    assert.equal(getHintMatchup(['Mata'], ['Gelo']), 'weak');
});

test('each element says what it does to the two it beats, and only to them', () => {
    for (const element of elementCircle) {
        assert.deepEqual(Object.keys(typeActions[element]).sort(), getTypeMatchups(element).strong.sort(), element);
        assert.ok(Object.values(typeActions[element]).every(({ verb, reason }) => verb && reason));
    }
    assert.equal(describeAction('Fogo', 'Gelo'), 'Fogo derrete Gelo');
});
