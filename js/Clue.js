// The clue of the week: a note found by the mole detective, and six suspects of having written
// it. No DOM: the page (js/ui/clue.js) and the tests use it.
import { bestiaryPack, cardCatalog } from './CardData.js';
import { createRandom, getDay } from './Daily.js';
import { riddles } from './Riddles.js';
import * as SavedGameStore from './SavedGameStore.js';
import { elementCircle } from './Type.js';

// She brings the note, so she is never one of the suspects.
export const DETECTIVE = cardCatalog.get('Toupeira Detetive');

const WEEK_LENGTH = 7;
// Monday, December 21, 2026, on the calendar of the challenge of the day.
const FIRST_MONDAY = -1;
// Far enough to change the element from one week to the next.
const WEEK_STEP = 23;
// How many the detective crosses off by herself after the first wrong guess.
export const EXTRA_CLUES = 2;

const authors = bestiaryPack.filter(card => card !== DETECTIVE);

// Weeks start on Monday, on the player's own calendar.
export const getWeek = (date = new Date()) => Math.floor((getDay(date) - FIRST_MONDAY) / WEEK_LENGTH) + 1;

export const getDaysToNextClue = (date = new Date()) => getWeek(date) * WEEK_LENGTH + FIRST_MONDAY - getDay(date);

function shuffle(items, random) {
    const rest = [...items];
    return items.map(() => rest.splice(Math.floor(random() * rest.length), 1)[0]);
}

// The clue of a week, the same for everyone: who wrote the note and the suspects, one of each element.
export function getClue(week) {
    const count = authors.length;
    const random = createRandom(`pista:${week}`);
    const answer = authors[(((week * WEEK_STEP) % count) + count) % count];
    const suspects = shuffle(elementCircle, random).map(type => {
        const sameType = authors.filter(card => card.type === type);
        return type === answer.type ? answer : sameType[Math.floor(random() * sameType.length)];
    });
    return { week, answer, suspects, riddle: riddles[answer.name] };
}

// Who is out of the list after some guesses. Fewer suspects are left each day, so who
// comes back always finds the answer before the week ends.
export function getRuledOut({ answer, suspects }, guesses) {
    const wrong = guesses.filter(name => name !== answer.name);
    if (!wrong.length) return [];
    const extra = suspects.map(card => card.name).filter(name => name !== answer.name && name !== wrong[0]).slice(0, EXTRA_CLUES);
    return [...new Set([wrong[0], ...extra, ...wrong])];
}

const isNameList = names => Array.isArray(names) && names.every(name => typeof name === 'string');
const isValidSave = saved => saved?.version === 1 && Number.isInteger(saved.week) && Number.isInteger(saved.lastDay) &&
    isNameList(saved.guesses) && isNameList(saved.found);

export class ClueRecord {
    #storage;
    #key;
    #saved = { week: null, lastDay: null, guesses: [], found: [] };

    constructor(storage, key) {
        this.#storage = storage;
        this.#key = key;
        this.#load();
    }

    // A guess made in another tab counts here too.
    #load() {
        const saved = SavedGameStore.read(this.#storage, this.#key, isValidSave);
        if (!saved) return;
        const found = [...new Set([...this.#saved.found, ...saved.found])].filter(name => cardCatalog.has(name));
        this.#saved = { week: saved.week, lastDay: saved.lastDay, guesses: saved.guesses, found };
    }

    // Whether the player ever discovered this creature.
    hasFound(name) {
        return this.#saved.found.includes(name);
    }

    // The clue of the week with what the player did: { week, answer, suspects, riddle, guesses,
    // ruledOut, isSolved, canGuess }.
    getState(date = new Date()) {
        this.#load();
        const clue = getClue(getWeek(date));
        const { week, lastDay, guesses: saved } = this.#saved;
        const guesses = week === clue.week ? saved.filter(name => clue.suspects.some(card => card.name === name)) : [];
        const isSolved = guesses.includes(clue.answer.name);
        return {
            ...clue, guesses, isSolved, ruledOut: getRuledOut(clue, guesses),
            canGuess: !isSolved && lastDay !== getDay(date)
        };
    }

    // One guess a day. Returns whether it was right, or null when it didn't count.
    guess(name, date = new Date()) {
        const { week, answer, suspects, guesses, ruledOut, canGuess } = this.getState(date);
        if (!canGuess || ruledOut.includes(name) || !suspects.some(card => card.name === name)) return null;
        const isRight = name === answer.name;
        const found = isRight ? [...new Set([...this.#saved.found, name])] : this.#saved.found;
        this.#saved = { week, lastDay: getDay(date), guesses: [...guesses, name], found };
        SavedGameStore.write(this.#storage, this.#key, { version: 1, ...this.#saved });
        return isRight;
    }
}
