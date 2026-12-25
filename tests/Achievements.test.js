import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { Achievements, achievementChapters, achievements } from '../js/Achievements.js';
import { bestiaryPack } from '../js/CardData.js';
import { Collection } from '../js/Collection.js';
import { Game, getRival } from '../js/GameEngine.js';
import { journeyChapters, journeyStops } from '../js/Journey.js';

const KEY = 'conquistas';
const names = bestiaryPack.map(card => card.name);
const seals = new URL('../img/selos/', import.meta.url);

function memoryStorage(initial = {}) {
    const items = new Map(Object.entries(initial));
    return {
        getItem: key => items.get(key) ?? null,
        setItem: (key, value) => items.set(key, value)
    };
}

const setOf = (...items) => ({ size: items.length, hasWonPages: items.length > 0, has: item => items.includes(item) });
const create = ({ storage = memoryStorage(), pages = [], won = [] } = {}) => new Achievements(storage, KEY, setOf(...pages), setOf(...won));

// Each duel as 'you' or 'opponent', with what happened: '+' lights a lantern and
// '*' takes one from the other player. The rest is what added to the value.
const readHistory = text => text.split(' ').filter(Boolean).map(duel => {
    const [, winner, mark, boost] = duel.match(/^(you|opponent)([+*]?)(\w*)$/);
    return { winner, lantern: mark ? 'Magic' : null, stolen: mark === '*', boosts: boost ? [boost] : [] };
});
const endGame = ({ outcome = 'win', mode = 'classic', difficulty = 'normal', history = 'opponent+ you* you+ you+ opponent* you* you+' } = {}) =>
    ({ outcome, mode, difficulty, history: history === null ? null : readHistory(history) });
const award = (game, context = {}) => create(context).award({ game: endGame(game), ...context }).map(({ id }) => id);

test('every achievement has its texts, a chapter and a seal, and no seal is left over', () => {
    const ids = achievements.map(({ id }) => id);
    assert.equal(new Set(ids).size, ids.length);
    achievements.forEach(({ id, name, goal, phrase, chapter, isEarned, getProgress }) => {
        assert.ok(name && existsSync(new URL(`${id}.png`, seals)), id);
        [goal, phrase].forEach(text => assert.match(text, /^[^.!?]+\.$/, id));
        assert.ok(achievementChapters.some(({ id: known }) => known === chapter), id);
        assert.equal(typeof (isEarned ?? getProgress), 'function', id);
    });
    assert.deepEqual(readdirSync(seals).sort(), ids.map(id => `${id}.png`).sort());
});

test('a new player has no seals, and a loss or a draw gives none', () => {
    assert.deepEqual(create().award(), []);
    const history = 'you+ you* you* you+wind you+wind you+wind';
    ['loss', 'draw'].forEach(outcome => assert.deepEqual(award({ outcome, history, mode: 'festival', difficulty: 'hard' }, { ownCards: names.slice(0, 12) }), []));
});

test('a page that the clue of the week opened is not a win', () => {
    const collection = new Collection(memoryStorage(), 'colecao');
    collection.openPage(names[0]);
    assert.deepEqual(new Achievements(memoryStorage(), KEY, collection, setOf()).award(), []);
});

test('the first win gives the first seal, only once', () => {
    const earned = create();
    assert.deepEqual(earned.award({ game: endGame() }).map(({ id }) => id), ['primeiro-fosforo']);
    assert.deepEqual(earned.award({ game: endGame() }), []);
    assert.equal(earned.size, 1);
});

test('winning without losing a lantern is not the same as leaving the opponent without any', () => {
    const untouched = award({ history: 'opponent+ you+ you+ you+ you+' });
    assert.ok(untouched.includes('nem-um-sopro') && !untouched.includes('so-a-minha-janela'));
    const alone = award({ history: 'you+ you+ opponent you+ you+' });
    assert.ok(alone.includes('nem-um-sopro') && alone.includes('so-a-minha-janela'));
    assert.ok(!award({ history: 'you+ opponent* you* you+ you+ you+' }).includes('nem-um-sopro'));
});

test('a game saved before the history existed does not give the seals that need it', () => {
    assert.deepEqual(award({ history: null }), ['primeiro-fosforo']);
});

test('taking three lanterns and coming back from behind have their seals', () => {
    assert.ok(award({ history: 'opponent+ opponent+ you* you* opponent+ you* you+' }).includes('mao-leve'));
    assert.ok(!award({ history: 'opponent+ opponent+ you* you* you+ you+' }).includes('mao-leve'));
    assert.ok(award({ history: 'you+ opponent+ opponent+ opponent+ you* you+ you+' }).includes('virada-de-panqueca'));
    assert.ok(award({ history: 'you+ you+ opponent* opponent+ opponent+ you* you+ you+' }).includes('virada-de-panqueca'));
    assert.ok(!award({ history: 'you+ you+ opponent+ opponent+ opponent+ you* you+' }).includes('virada-de-panqueca'));
});

test('each mode has a seal for using its rule, also in the festival', () => {
    for (const [mode, boost, count, id] of [['wind', 'wind', 3, 'vento-nas-costas'], ['keepsake', 'keepsake', 2, 'heranca-de-familia'], ['helpers', 'helper', 2, 'muitas-patas']]) {
        const history = times => `${`you+${boost} `.repeat(times)}opponent+${boost} you+`;
        assert.ok(award({ mode, history: history(count) }).includes(id), id);
        assert.ok(award({ mode: 'festival', history: history(count) }).includes(id), id);
        assert.ok(!award({ mode, history: history(count - 1) }).includes(id), id);
    }
});

test('a win in each mode adds up, over visits and with the journey', () => {
    const storage = memoryStorage();
    const four = ({ id }) => id === 'trevo-de-quatro-modos';
    const progress = achievementsNow => achievementsNow.getProgress(achievements.find(four));
    ['classic', 'classic', 'wind', 'festival'].forEach(mode => create({ storage }).award({ game: endGame({ mode }) }));
    assert.deepEqual(progress(create({ storage })), [2, 4]);
    // The clearing is played in the helpers mode.
    assert.deepEqual(progress(create({ storage, won: ['mata'] })), [3, 4]);
    assert.ok(create({ storage, won: ['mata'] }).award({ game: endGame({ mode: 'keepsake' }) }).some(four));
});

test('what was done before the achievements existed counts', () => {
    const won = journeyChapters[0].stops.map(stop => stop.id);
    assert.deepEqual(create({ pages: names, won }).award().map(({ id }) => id), [
        'primeiro-fosforo', 'osso-duro', 'trevo-de-quatro-modos', 'meia-sola', 'lugar-na-fogueira', 'traca-letrada', 'retrato-de-familia', 'ponto-final'
    ]);
    assert.deepEqual(create({ pages: names.slice(0, 2) }).award().map(({ id }) => id), ['primeiro-fosforo']);
});

test('each chapter of the journey has a seal of its own', () => {
    const [first, second] = journeyChapters.map(({ stops }) => stops.map(({ id }) => id));
    const getSeals = won => create({ won }).award().map(({ id }) => id);
    assert.ok(!getSeals([...first, ...second.slice(0, 5)]).includes('bom-de-rumo'));
    assert.ok(getSeals([...first, ...second]).includes('bom-de-rumo'));
    assert.deepEqual(create({ won: [...first, second[0]] }).getProgress(achievements.find(({ id }) => id === 'bom-de-rumo')), [1, 6]);
    assert.ok(award({ mode: 'parade' }).includes('abre-alas'));
    assert.ok(!award({ mode: 'parade' }, { stop: journeyStops.at(-1) }).includes('abre-alas'));
    assert.ok(award({ mode: 'serenade' }).includes('canja'));
    assert.ok(!award({ mode: 'serenade' }, { stop: journeyStops.at(-1) }).includes('canja'));
});

test('the festival seal asks for a win from the menu, not at the last stop', () => {
    assert.ok(award({ mode: 'festival' }).includes('arroz-de-festa'));
    assert.ok(!award({ mode: 'festival' }, { stop: journeyChapters[0].stops.at(-1) }).includes('arroz-de-festa'));
});

test('the deck seals ask for twelve chosen creatures', () => {
    const mixed = bestiaryPack.filter((card, i) => i % 3 === 0).slice(0, 12).map(card => card.name);
    assert.ok(!award({}, { ownCards: names.slice(0, 11) }).includes('feito-em-casa'));
    assert.ok(award({}, { ownCards: mixed }).includes('feito-em-casa'));
    assert.ok(!award({}, { ownCards: mixed }).includes('panelinha'));
    assert.ok(award({}, { ownCards: names.slice(0, 12) }).includes('panelinha'));
});

test('the pages of one element complete its portrait', () => {
    const ofType = type => bestiaryPack.filter(card => card.type === type).map(card => card.name);
    const portrait = achievements.find(({ id }) => id === 'retrato-de-familia');
    assert.deepEqual(create({ pages: [...ofType('Mata').slice(1), ...ofType('Fogo').slice(3)] }).getProgress(portrait), [10, 11]);
    assert.ok(create({ pages: ofType('Mata') }).award().includes(portrait));
});

test('seals are kept for the next visit, with the ones from another tab', () => {
    const storage = memoryStorage();
    const [one, other] = [create({ storage }), create({ storage })];
    one.award({ game: endGame() });
    other.award({ game: endGame({ difficulty: 'hard' }) });
    const nextVisit = create({ storage });
    assert.ok(nextVisit.has('primeiro-fosforo') && nextVisit.has('osso-duro'));
    assert.equal(nextVisit.size, 2);
});

test('a damaged save starts again and unknown seals are ignored', t => {
    t.mock.method(console, 'warn', () => {});
    ['{', '{"version":1}', '{"version":1,"earned":["outro"],"wonModes":["outro"]}'].forEach(saved => {
        assert.equal(create({ storage: memoryStorage({ [KEY]: saved }) }).size, 0);
    });
});

test('the history of a real game matches its lanterns and survives a save', () => {
    for (const mode of ['classic', 'festival', 'serenade']) {
        let game = new Game({ mode });
        game.deal();
        while (!game.isOver) {
            if (game.windTurner) game.turnWind(game.wind);
            if (game.pendingKeepsake) game.giveKeepsake(game.hands[game.pendingKeepsake.player].find(card => !game.keepsakes[card.name]));
            game = Game.fromSavedGame(JSON.parse(JSON.stringify(game.toSavedGame())));
            game.declareAttack(game.hands[game.attacker][0], 'Health');
            const { winner, lantern, stolen, second, secured, boosts, creatures } = game.answerAttack(game.hands[getRival(game.attacker)][0]);
            assert.deepEqual(game.history.at(-1), { winner, lantern, stolen, second, secured, boosts, creatures });
        }
        assert.equal(game.history.length, game.duels);
        ['you', 'opponent'].forEach(player => {
            const balance = game.history.reduce((sum, duel) => sum + (duel.lantern ? (duel.winner === player ? 1 : duel.stolen ? -1 : 0) : 0), 0);
            assert.equal(game.countLanterns(player), balance);
        });
    }
});

test('the second lantern of the fireworks counts as any other', () => {
    const light = (winner, stolen = false) => ({ winner, lantern: null, stolen: false, second: { lantern: 'Will', stolen }, boosts: [] });
    const award = history => create().award({ game: { outcome: 'win', mode: 'countdown', difficulty: 'normal', history } }).map(({ id }) => id);
    assert.ok(award([light('you')]).includes('so-a-minha-janela'));
    assert.ok(!award([light('opponent')]).includes('so-a-minha-janela'));
    assert.ok(award([light('opponent')]).includes('nem-um-sopro'));
    assert.ok(!award([light('opponent', true)]).includes('nem-um-sopro'));
    assert.ok(award([light('you', true), light('you', true), light('you', true)]).includes('mao-leve'));
});

test('a save without a history is valid, and one with a wrong history is not', () => {
    const game = new Game();
    game.deal();
    const { history, ...old } = game.toSavedGame();
    assert.deepEqual(history, []);
    assert.equal(Game.fromSavedGame(old).history, null);
    assert.equal(Game.fromSavedGame({ ...old, history: [{ winner: 'you' }] }), null);
});
