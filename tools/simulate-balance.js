#!/usr/bin/env node
// Balance report for the rules: how often each stat and each creature win, how
// the opponent levels compare and how long games last.
// Usage: node tools/simulate-balance.js [games-per-matchup] [mode]
//        node tools/simulate-balance.js [games-per-matchup] journey
// BASIC=1 plays with the four powers of who is new.
import { bestiaryPack } from '../js/CardData.js';
import { getEventCards, getEventPack, regions, villageEvents } from '../js/Events.js';
import { stats, calculateDefenseBonuses } from '../js/Stat.js';
import { opponentDifficulties, getDuelScore, chooseAttack, chooseAnswer, chooseWind, chooseKeepsakeHeir, chooseGift } from '../js/OpponentAI.js';
import { Game, getRival, players } from '../js/GameEngine.js';
import { elementCircle } from '../js/Type.js';
import { getChosenCards, getStopPlace, journeyStops } from '../js/Journey.js';
import { DEFAULT_GAME_MODE, eventModes, gameModes, isGameMode } from '../js/Modes.js';
const basic = !!process.env.BASIC;
const GAMES = Number(process.argv[2]) || 1000;
const mode = process.argv[3] ?? DEFAULT_GAME_MODE;
if (mode !== 'journey' && !isGameMode(mode)) throw new Error(`Unknown mode. Use journey or one of: ${[...gameModes, ...eventModes].map(({ id }) => id).join(', ')}`);

const percent = (part, total) => Math.round(100 * part / total);
// The mode of an event is played with its visitors.
const event = [...villageEvents, ...regions.flatMap(region => region.events)].find(other => other.mode === mode);
const pack = event ? getEventPack(event) : bestiaryPack;
const bonuses = calculateDefenseBonuses(pack);

// What a player knows, as Game shows it to the opponent.
function getView(game, player, difficulty) {
    return {
        hand: game.hands[player], player, goal: game.goal, powers: game.powers, difficulty, pack: game.pack, defenseBonuses: bonuses, wind: game.wind, place: game.place,
        song: game.song, safe: game.powers.filter(stat => game.lanterns[stat]?.safe),
        gifts: game.gifts, fireworks: game.countdown === 0, costumes: game.duelsToCostumes === 0, keepsakes: game.keepsakes, calls: game.calls[player], sparks: game.sparks[player],
        lanterns: Object.fromEntries(game.powers.map(stat => [stat, game.lanterns[stat]?.owner ?? null])),
        hiddenCards: game.pack.filter(card => card !== game.attack?.helper && !game.played.includes(card) && !game.hands[player].includes(card))
    };
}

// Plays a whole game with a level for each player, through the page's engine.
// chosen: cards that are sure to be in a player's deck.
function playGame(levels, onDuel = () => {}, { gameMode = mode, chosen, route } = {}) {
    const game = new Game({ pack, mode: gameMode, route, basic });
    game.deal(chosen ?? (event && getEventCards(event, new Set(event.visitors))));
    while (!game.isOver) {
        const { windTurner } = game;
        if (windTurner) game.turnWind(chooseWind(getView(game, windTurner, levels[windTurner])));
        const gift = game.pendingKeepsake;
        if (gift) game.giveKeepsake(chooseKeepsakeHeir(getView(game, gift.player, levels[gift.player]), gift.stat));
        if (game.giftTime) game.swapGifts(Object.fromEntries(players.map(player => [player, chooseGift(getView(game, player, levels[player]))])));
        const { attacker } = game;
        const defender = getRival(attacker);
        const { card, stat, helper, sparks } = chooseAttack(getView(game, attacker, levels[attacker]));
        game.declareAttack(card, stat, helper, sparks);
        const answer = chooseAnswer({ ...getView(game, defender, levels[defender]), stat, hiddenCardTypes: card.types,
            attackBonus: game.getShownBonus(card, stat, helper, sparks) });
        onDuel(game.answerAttack(answer.card, answer.helper, answer.sparks));
    }
    return game;
}

if (mode === 'journey') {
    console.log('Player win rate (%) at each stop · player plays like easy · normal · hard');
    for (const stop of journeyStops) {
        const rates = opponentDifficulties.map(you => percent(Array.from({ length: GAMES }, () =>
            playGame({ you, opponent: stop.difficulty }, undefined, { gameMode: stop.mode, chosen: getChosenCards(stop), route: stop.route }))
            .filter(game => game.outcome === 'win').length, GAMES));
        console.log(`  ${stop.rival}, ${getStopPlace(stop)} (${stop.mode}, ${stop.difficulty}): ${rates.join(' · ')}`);
    }
    process.exit();
}

console.log(`${mode} · ${pack.length} cards · defense bonus ${JSON.stringify(bonuses)}`);
console.log('Attacker win rate by stat, over every pair of cards (%):', stats.map(stat => {
    let score = 0;
    for (const a of pack) for (const b of pack) if (a !== b) score += getDuelScore(a, stat, b, bonuses);
    return `${stat} ${percent(score, pack.length * (pack.length - 1))}`;
}).join(' · '));

console.log('\nPlayer win rate (%) · rows: player plays like · columns: opponent level');
for (const you of opponentDifficulties) {
    console.log(`  ${you.padEnd(6)} → ${opponentDifficulties.map(opponent => {
        const games = Array.from({ length: GAMES }, () => playGame({ you, opponent }));
        const duels = games.map(game => game.duels).sort((a, b) => a - b);
        const at = share => duels[Math.floor(GAMES * share)];
        return `${opponent} ${percent(games.filter(game => game.outcome === 'win').length, GAMES)} (duels: median ${at(0.5)}, p10 ${at(0.1)}, p90 ${at(0.9)})`;
    }).join(' · ')}`);
}

const records = new Map(pack.map(card => [card, { wins: 0, duels: 0 }]));
const attacks = Object.fromEntries(stats.map(stat => [stat, 0]));
let duels = 0;
for (let i = 0; i < GAMES * 2; i++) {
    playGame({ you: 'hard', opponent: 'hard' }, ({ winner, attacker, cards, stats: used }) => {
        duels += 1;
        attacks[used[attacker]] += 1;
        players.forEach(player => {
            const record = records.get(cards[player]);
            record.duels += 1;
            if (winner === player) record.wins += 1;
        });
    });
}
const getRate = cards => {
    const played = cards.map(card => records.get(card));
    return percent(played.reduce((sum, { wins }) => sum + wins, 0), played.reduce((sum, record) => sum + record.duels, 0));
};
console.log('\nBetween two hard players');
console.log('Attacks by stat (%):', stats.map(stat => `${stat} ${percent(attacks[stat], duels)}`).join(' · '));
console.log('Duels won by element (%):', elementCircle.map(type => `${type} ${getRate(pack.filter(card => card.type === type))}`).join(' · '));
console.log('Duels won by creature (%):', pack.map(card => [card.name, getRate([card])])
    .sort((a, b) => b[1] - a[1]).map(entry => entry.join(' ')).join(', '));
