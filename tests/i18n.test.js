import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

// The game modules read the language when they load, so this file runs all of them in English.
globalThis.document = { documentElement: { lang: 'en' } };
const { language, languages, t } = await import('../js/i18n/language.js');
const { findCountry } = await import('../js/i18n/country.js');
const { bestiaryPack, visitors, cardCatalog } = await import('../js/CardData.js');
const { elementCircle, describeAction, getTypeHint } = await import('../js/Type.js');
const { formatEventDates, formatEventEnd, villageEvents } = await import('../js/Events.js');
const { describeResult, getShareText } = await import('../js/Daily.js');
const { journeyChapters } = await import('../js/Journey.js');
const { DailyGame } = await import('../js/Daily.js');
const { lore } = await import('../js/Lore.js');
const { riddles } = await import('../js/Riddles.js');

// Texts that are the same in every language.
const NEUTRAL = ['VS', 'Brisalume', '−', '+'];
const LITERAL = /(?<![\w.])t\('((?:\\.|[^'\\])*)'/g;

function getCodeTexts() {
    const files = readdirSync(new URL('../js/', import.meta.url), { recursive: true })
        .map(file => file.replaceAll('\\', '/')).filter(file => file.endsWith('.js') && !file.startsWith('i18n/'));
    return files.flatMap(file => [...read(`js/${file}`).matchAll(LITERAL)].map(([, text]) => text.replaceAll('\\u00a0', '\u00a0')));
}

function getPageTexts() {
    const page = read('index.html').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '');
    return [
        ...[...page.matchAll(/>([^<]+)</g)].map(([, text]) => text.trim()),
        ...[...page.matchAll(/(?:aria-label|title|name="description" content)="([^"]+)"/g)].map(([, text]) => text)
    ].filter(text => text && !NEUTRAL.includes(text));
}

const texts = new Set([
    ...getCodeTexts(), ...getPageTexts(), ...elementCircle, ...[...bestiaryPack, ...visitors].map(card => card.name)
]);
const getValues = text => [...new Set(text.match(/\{\w+\}/g))].sort();

for (const [id, { texts: dictionary }] of Object.entries(languages).filter(([, { texts }]) => texts)) {
    test(`${id} has every text of the game, and nothing else`, () => {
        assert.deepEqual([...texts].filter(text => !dictionary[text]), [], 'missing');
        assert.deepEqual(Object.keys(dictionary).filter(text => !texts.has(text)), [], 'left over');
    });

    test(`the texts in ${id} keep the values of the Portuguese ones`, () => {
        Object.entries(dictionary).forEach(([text, translation]) => assert.deepEqual(getValues(translation), getValues(text), text));
    });

    test(`every creature has its own name in ${id}`, () => {
        const names = [...cardCatalog.keys()].map(name => dictionary[name]);
        assert.equal(new Set(names).size, names.length);
    });
}

test('the words of a country replace texts that exist, in a country the game knows', () => {
    Object.values(languages).filter(({ byCountry }) => byCountry).forEach(({ texts, byCountry }) => {
        Object.entries(byCountry).forEach(([country, words]) => {
            assert.equal(findCountry('UTC', `es-${country}`), country);
            Object.keys(words).forEach(text => assert.ok(texts[text], text));
        });
    });
});

// "El {opponent}" and "Le {opponent}" are followed by these names.
test('the names of the rivals go after the articles of the sentences', () => {
    const names = ['oponente', ...journeyChapters.flatMap(({ stops }) => stops.map(({ rival }) => rival.split(' ')[0]))];
    const { fr } = languages;
    names.map(name => fr.texts[name]).forEach(name => assert.doesNotMatch(name, /^[aeiouhàâéèêîôœ]/i, name));
});

test('a line never breaks before a French punctuation mark', () => {
    Object.values(languages.fr.texts).forEach(text => assert.doesNotMatch(text, / [!?:;»]|[^\s\u00a0!?.}][!?;]/, text));
});

test('every Spanish question and exclamation has both marks', () => {
    const count = (text, mark) => text.split(mark).length;
    Object.values(languages.es.texts).forEach(text => ['¿?', '¡!'].forEach(([open, close]) => assert.equal(count(text, open), count(text, close), text)));
});

// The player chooses among the names, so a word of the name would give the answer away.
test('no riddle of the clue of the week uses a word of the name of the creature', () => {
    const getWords = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z]+/g).filter(word => word.length > 3 && word !== 'dans');
    const portuguese = Object.fromEntries([...cardCatalog.keys(), ...Object.keys(languages.en.texts)].map(text => [text, text]));
    const riddleOf = name => Object.keys(languages.en.texts).find(text => languages.en.texts[text] === riddles[name]);
    [portuguese, ...Object.values(languages).map(({ texts }) => texts).filter(Boolean)].forEach(texts => Object.keys(riddles).forEach(name => {
        const words = getWords(texts[riddleOf(name)]);
        getWords(texts[name]).forEach(word => assert.ok(!words.some(other => other.startsWith(word.slice(0, 5))), `${texts[name]}: ${word}`));
    }));
});

test('the page knows every language', () => {
    const [, list] = read('index.html').match(/const languages = \[(.+)\];/);
    assert.deepEqual(list.split(', ').map(code => code.slice(1, -1)), Object.keys(languages));
});

test('the texts come in the language of the page', () => {
    assert.equal(language, 'en');
    assert.equal(t('{amount} duelos', { amount: 3 }), '3 duels');
    assert.equal(cardCatalog.get('Dragão Friorento').label, 'Chilly Dragon');
    assert.equal(describeAction('Fogo', 'Gelo'), 'Fire melts Ice');
    assert.equal(getTypeHint('Raio'), 'Storm or Shadow');
    assert.equal(formatEventEnd(villageEvents[0]), 'December 28');
    assert.equal(formatEventDates(villageEvents[0]), 'December 18 to 28');
    assert.equal(formatEventDates(villageEvents[1]), 'December 29 to January 6');
    const result = { day: 3, outcome: 'win', lanterns: { you: 4, opponent: 2 }, marks: ['you', null] };
    assert.equal(describeResult(result), 'Victory 4–2 in 2 duels');
    assert.match(getShareText(result), /^Bestiary of Brisalume · Challenge #3\nKeepsake · /);
});

test('the names that saved games, images and the challenge of the day use stay the same', () => {
    const card = cardCatalog.get('Dragão Friorento');
    assert.equal(card.slug, 'dragao-friorento');
    assert.equal(card.type, 'Fogo');
    assert.ok(lore[card.name].startsWith('Lives in'));
    const game = new DailyGame({ day: 1 });
    game.deal();
    const saved = game.toSavedGame();
    assert.ok(saved.hands.you.every(name => cardCatalog.has(name)));
    assert.ok(DailyGame.isValidSave(saved, 1));
});
