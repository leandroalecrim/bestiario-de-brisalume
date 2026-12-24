import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { DUELS_PER_SONG, areValidSongs } from '../js/Music.js';
import { Game, isValidSavedGame } from '../js/GameEngine.js';
import { bestiaryPack } from '../js/CardData.js';
import { CreatureCard } from '../js/CreatureCard.js';
import { chooseAttack } from '../js/OpponentAI.js';
import { stats } from '../js/Stat.js';
import { songs } from '../js/audio/songs.js';

const creature = (name, value) => new CreatureCard(name, 'Fogo',
    { health: value, agility: value, strength: value, armor: value, magic: value, will: value });
const copy = saved => JSON.parse(JSON.stringify(saved));

function deal(mode = 'band') {
    const game = new Game({ mode });
    game.deal();
    return game;
}

// A duel that a player wins, attacking with a stat.
function win(game, player, stat) {
    const rival = player === 'you' ? 'opponent' : 'you';
    game.attacker = player;
    const [strong, weak] = [creature('Forte', 90), creature('Fraco', 10)];
    game.hands[player][0] = strong;
    game.hands[rival][0] = weak;
    game.declareAttack(strong, stat);
    return game.answerAttack(weak);
}

test('the band plays every power once, two duels each', () => {
    const game = deal();
    assert.ok(areValidSongs(game.songs));
    const played = Array.from({ length: stats.length * DUELS_PER_SONG }, (_, i) => {
        game.duels = i;
        assert.equal(game.duelsInSong, i % 2 ? 1 : 2);
        return game.song;
    });
    assert.deepEqual(played, game.songs.flatMap(stat => [stat, stat]));
    assert.equal(game.nextSong, null);
    const other = deal('classic');
    assert.deepEqual([other.songs, other.song, other.nextSong], [null, null, null]);
});

test('who wins with the power of the song keeps its lantern until the end', () => {
    const game = deal();
    game.songs = [...stats];
    const first = win(game, 'you', 'Health');
    assert.deepEqual([first.lantern, first.secured], ['Health', true]);
    const second = win(game, 'opponent', 'Health');
    assert.deepEqual([second.winner, second.lantern, second.stolen, second.secured], ['opponent', null, false, false]);
    assert.equal(game.lanterns.Health.owner, 'you');
});

test('a lantern lit out of its song can be taken, and its owner can still make it safe', () => {
    const game = deal();
    game.songs = ['Health', 'Agility', 'Strength', 'Armor', 'Magic', 'Will'];
    assert.equal(win(game, 'you', 'Agility').secured, false);
    const stolen = win(game, 'opponent', 'Agility');
    assert.deepEqual([stolen.lantern, stolen.stolen, stolen.secured], ['Agility', true, false]);
    const kept = win(game, 'opponent', 'Agility');
    assert.deepEqual([kept.lantern, kept.secured], [null, true]);
    assert.equal(win(game, 'opponent', 'Agility').secured, false);
});

test('without music no lantern is safe', () => {
    const game = deal('classic');
    assert.equal(win(game, 'you', 'Health').secured, false);
    assert.equal(game.lanterns.Health.safe, undefined);
});

test('a save with broken songs or a safe lantern out of these modes is rejected', () => {
    const game = deal();
    game.declareAttack(game.hands.you[0], 'Health');
    game.answerAttack(game.hands.opponent[0]);
    const saved = copy(game.toSavedGame());
    assert.ok(isValidSavedGame(saved));
    assert.deepEqual(Game.fromSavedGame(saved).songs, game.songs);
    [null, [], stats.slice(1), [...stats.slice(1), 'Luck'], stats.map(() => 'Health')].forEach(songs =>
        assert.ok(!isValidSavedGame({ ...saved, songs }), JSON.stringify(songs)));
    const lantern = { owner: 'you', card: saved.played[0], duel: 1 };
    const withLantern = (save, safe) => ({ ...save, lanterns: { ...save.lanterns, Will: { ...lantern, safe } } });
    assert.ok(isValidSavedGame(withLantern(saved, true)));
    assert.ok(!isValidSavedGame(withLantern(saved, 'yes')));
    assert.ok(!isValidSavedGame(withLantern({ ...saved, mode: 'classic', songs: null }, true)));
});

test('a planner prefers the song and gives up on a safe lantern', () => {
    const view = {
        hand: [creature('Igual', 50)], hiddenCards: bestiaryPack.slice(0, 1), pack: [creature('Igual', 50), ...bestiaryPack],
        player: 'opponent', goal: 4, difficulty: 'hard', defenseBonuses: {}, keepsakes: {},
        lanterns: Object.fromEntries(stats.map(stat => [stat, null]))
    };
    view.pack[0] = view.hand[0];
    // Against a weaker creature of the same element, Health and Agility are as good as each other.
    view.hiddenCards = [creature('Menor', 20)];
    ['Health', 'Agility'].forEach(song => assert.equal(chooseAttack({ ...view, song, safe: [] }).stat, song));
    const lanterns = { ...view.lanterns, Health: 'you' };
    assert.equal(chooseAttack({ ...view, lanterns, safe: [] }).stat, 'Health');
    assert.notEqual(chooseAttack({ ...view, lanterns, safe: ['Health'] }).stat, 'Health');
});

test('the band has its picture and its song', () => {
    assert.ok(existsSync(new URL('../img/lugares/coreto.png', import.meta.url)));
    assert.ok(songs.band && songs.lullaby);
});
