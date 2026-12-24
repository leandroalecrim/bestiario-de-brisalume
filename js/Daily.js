// The challenge of the day: one game with the same cards for everyone, which can
// be played once. No DOM: the page (js/ui/daily.js) and the tests use it.
import { t } from './i18n/language.js';
import { Game, isValidSavedGame, players } from './GameEngine.js';
import { gameModes, getMode, prizeModes } from './Modes.js';
import * as SavedGameStore from './SavedGameStore.js';

export const DAILY_DIFFICULTY = 'normal';
export const GAME_URL = 'https://leandroalecrim.github.io/bestiario-de-brisalume/';

const DAY_LENGTH = 24 * 60 * 60 * 1000;
// Challenge number 1.
const FIRST_DAY = Date.UTC(2026, 11, 23);

// The prizes of the journey stay out, or the challenge would show them too early.
const dailyModes = gameModes.map(mode => mode.id).filter(id => !prizeModes.includes(id));

// The number of the challenge on the player's own calendar, so it changes at
// midnight wherever they are and everyone gets the same one on the same date.
export const getDay = (date = new Date()) =>
    Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - FIRST_DAY) / DAY_LENGTH) + 1;

export const getTimeToNextDay = (date = new Date()) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1) - date;

// One mode a day, in the order of the menu.
export const getDailyMode = day =>
    dailyModes[(((day - 1) % dailyModes.length) + dailyModes.length) % dailyModes.length];

// Numbers from 0 to 1 that are always the same for the same text: the FNV-1a hash
// of the text starts a mulberry32 generator.
export function createRandom(text) {
    let state = 0x811c9dc5;
    for (const char of text) state = Math.imul(state ^ char.codePointAt(0), 0x01000193);
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let value = Math.imul(state ^ (state >>> 15), 1 | state);
        value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
        return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
    };
}

// Everything left to chance comes from the day and the duel, so the same choices
// lead to the same game, even when it is closed and continued later.
export class DailyGame extends Game {
    constructor({ day, ...options }) {
        super({ ...options, mode: getDailyMode(day), difficulty: DAILY_DIFFICULTY });
        this.day = day;
    }

    static isValidSave(saved, day) {
        return saved?.day === day && saved.mode === getDailyMode(day) && saved.difficulty === DAILY_DIFFICULTY &&
            Array.isArray(saved.history) && isValidSavedGame(saved);
    }

    #setChance(moment) {
        this.random = createRandom(`${this.day}:${this.duels}:${moment}`);
    }

    deal() {
        this.#setChance('deal');
        super.deal();
    }

    pickOpponentAttack() {
        this.#setChance('attack');
        return super.pickOpponentAttack();
    }

    pickOpponentAnswer() {
        this.#setChance('answer');
        return super.pickOpponentAnswer();
    }

    pickOpponentWind() {
        this.#setChance('wind');
        return super.pickOpponentWind();
    }

    pickOpponentHeir() {
        this.#setChance('heir');
        return super.pickOpponentHeir();
    }

    toSavedGame() {
        return { ...super.toSavedGame(), day: this.day };
    }
}

// Who lit a lantern in each duel, or null: what the result shows without telling
// which cards or stats were used.
const getMarks = game => game.history.map(({ winner, lantern }) => lantern ? winner : null);

const isCount = value => Number.isInteger(value) && value >= 0;
const isValidResult = result => Number.isInteger(result?.day) && ['win', 'loss', 'draw'].includes(result.outcome) &&
    players.every(player => isCount(result.lanterns?.[player])) &&
    Array.isArray(result.marks) && result.marks.every(mark => mark === null || players.includes(mark));
const isValidRecord = saved => saved?.version === 1 && isValidResult(saved.last) &&
    [saved.played, saved.wins, saved.streak, saved.best].every(isCount);

export class DailyRecord {
    #storage;
    #key;
    #saved = { last: null, played: 0, wins: 0, streak: 0, best: 0 };

    constructor(storage, key) {
        this.#storage = storage;
        this.#key = key;
        this.#load();
    }

    // A challenge finished in another tab counts here too.
    #load() {
        const saved = SavedGameStore.read(this.#storage, this.#key, isValidRecord);
        if (saved && saved.played >= this.#saved.played) this.#saved = saved;
    }

    get played() {
        return this.#saved.played;
    }

    get wins() {
        return this.#saved.wins;
    }

    get best() {
        return this.#saved.best;
    }

    // Days played in a row. It is lost when a whole day goes by without a challenge.
    getStreak(day) {
        const { last, streak } = this.#saved;
        return last && day - last.day <= 1 ? streak : 0;
    }

    // { day, outcome, lanterns, marks } of the challenge of the day, or null while
    // it wasn't finished. Traveling west can bring a day back: it was already played.
    getResult(day) {
        this.#load();
        const { last } = this.#saved;
        return last && (last.day === day || last.day === day + 1) ? last : null;
    }

    // Keeps the result of a finished game. Each day counts once: returns whether it did.
    finish(game) {
        if (this.getResult(game.day)) return false;
        const streak = this.#saved.last?.day === game.day - 1 ? this.#saved.streak + 1 : 1;
        this.#saved = {
            last: {
                day: game.day, outcome: game.outcome, marks: getMarks(game),
                lanterns: Object.fromEntries(players.map(player => [player, game.countLanterns(player)]))
            },
            played: this.played + 1,
            wins: this.wins + (game.outcome === 'win' ? 1 : 0),
            streak,
            best: Math.max(this.best, streak)
        };
        SavedGameStore.write(this.#storage, this.#key, { version: 1, ...this.#saved });
        return true;
    }
}

const outcomeLabels = { win: t('Vitória'), loss: t('Derrota'), draw: t('Empate') };
// Different shapes too, for who can't tell the colors apart.
const markSymbols = { you: '🟩', opponent: '🔴', none: '➖' };

// "Vitória por 4 a 2 em 8 duelos"
export function describeResult({ outcome, lanterns, marks, duels = marks.length }) {
    const { you, opponent } = lanterns;
    return t('{outcome} por {most} a {fewest} em {duels} duelos', {
        outcome: outcomeLabels[outcome], most: Math.max(you, opponent), fewest: Math.min(you, opponent), duels
    });
}

// What the player sends to friends. It gives nothing away about the cards.
export function getShareText(result, streak = 0) {
    return [
        t('Bestiário de Brisalume · Desafio nº {day}', { day: result.day }),
        `${getMode(getDailyMode(result.day)).name} · ${describeResult(result)}`,
        result.marks.map(mark => markSymbols[mark ?? 'none']).join(''),
        ...(streak > 1 ? [t('{streak} dias seguidos', { streak })] : []),
        GAME_URL
    ].join('\n');
}
