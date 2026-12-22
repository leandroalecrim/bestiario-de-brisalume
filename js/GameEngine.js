// The rules of a game, with no DOM: dealing, rounds, knockouts, evolution and
// saved games. The page (script.js), the tests and the balance simulator all
// play through this class, so they always follow the same rules.
import { CreatureCard } from './CreatureCard.js';
import { bestiaryPack, allCards, evolutionMap, getEvolutions, canEvolveInto, cardCatalog, getEvolutionPack } from './CardData.js';
import { calculateDefenseBonuses, calculateBattleValue, getOpponentStat } from './Stat.js';
import { opponentDifficulties, DEFAULT_OPPONENT_DIFFICULTY, chooseOpponentStat } from './OpponentAI.js';
import * as SavedGameStore from './SavedGameStore.js';

// Wins a card needs to evolve in Evolution Mode.
export const EVOLUTION_XP = 2;
// Cards dealt to each player, so a game fits a short session on a phone.
export const HAND_SIZE = 12;
const ROUND_PHASES = ['idle', 'revealing', 'resolved'];

function copyCardStats(target, source) {
    ['name', 'type', 'types', 'health', 'agility', 'strength', 'armor', 'magic', 'will']
        .forEach(property => target[property] = source[property]);
}

// A copy of a catalog card that can gain XP and evolve during a game.
export function createPlayableCard(card) {
    const playableCard = new CreatureCard(card.name, card.types, card);
    playableCard.baseName = card.name;
    playableCard.xp = 0;
    playableCard.hasEvolved = false;
    return playableCard;
}

function restoreCard(savedCard) {
    const card = createPlayableCard(cardCatalog.get(savedCard.name));
    card.baseName = savedCard.baseName;
    card.xp = savedCard.xp;
    card.hasEvolved = card.name !== card.baseName;
    return card;
}

function isValidSavedCard(card, inEvolutionMode) {
    if (!card || !cardCatalog.has(card.name) || !cardCatalog.has(card.baseName) ||
        !Number.isInteger(card.xp) || card.xp < 0 || card.xp >= EVOLUTION_XP) return false;

    if (!inEvolutionMode) return card.name === card.baseName && card.xp === 0;
    if (!getEvolutionPack().some(base => base.name === card.baseName)) return false;
    if (card.xp > 0 && !evolutionMap[card.name]) return false;

    return canEvolveInto(card.baseName, card.name);
}

export function isValidSavedGame(savedGame) {
    // A deck may be empty while its owner's last card is on the table.
    const isValidDeck = deck => Array.isArray(deck) &&
        deck.every(card => isValidSavedCard(card, savedGame.evolutionMode));

    if (!(savedGame?.version === 1 &&
        typeof savedGame.yourTurn === 'boolean' &&
        typeof savedGame.evolutionMode === 'boolean' &&
        isValidDeck(savedGame.yourDeck) &&
        isValidDeck(savedGame.opponentDeck))) {
        return false;
    }

    if (savedGame.roundPhase !== undefined && !ROUND_PHASES.includes(savedGame.roundPhase)) {
        return false;
    }

    if (savedGame.difficulty !== undefined && !opponentDifficulties.includes(savedGame.difficulty)) {
        return false;
    }

    const hasYourCard = savedGame.yourCard != null;
    const hasOpponentCard = savedGame.opponentCard != null;
    if (hasYourCard !== hasOpponentCard) return false;
    if (!hasYourCard) return savedGame.yourDeck.length > 0 && savedGame.opponentDeck.length > 0;

    return isValidSavedCard(savedGame.yourCard, savedGame.evolutionMode) &&
        isValidSavedCard(savedGame.opponentCard, savedGame.evolutionMode);
}

export class Game {
    // pack: the cards to deal from. defenseBonuses can be passed in when many
    // games share a pack (the simulator), since computing them is slow.
    constructor({ pack, evolutionMode = false, difficulty = DEFAULT_OPPONENT_DIFFICULTY, defenseBonuses = null, random = Math.random }) {
        this.pack = [...pack];
        this.evolutionMode = evolutionMode;
        this.difficulty = difficulty;
        this.random = random;
        this.yourDeck = [];
        this.opponentDeck = [];
        this.yourCard = null;
        this.opponentCard = null;
        this.yourStat = '';
        this.opponentStat = '';
        this.yourTurn = true;
        this.roundPhase = 'idle';
        // Defense bonuses depend on the cards in the pack. In Evolution Mode the
        // cards change stage during play, so the whole catalog is used instead.
        this.defenseBonuses = defenseBonuses ?? calculateDefenseBonuses(evolutionMode ? allCards : this.pack);
    }

    // A game from a saved game, or null when the save is not valid.
    static fromSavedGame(savedGame, options = {}) {
        if (!isValidSavedGame(savedGame)) return null;

        const yourDeck = savedGame.yourDeck.map(restoreCard);
        const opponentDeck = savedGame.opponentDeck.map(restoreCard);
        const yourCard = savedGame.yourCard != null ? restoreCard(savedGame.yourCard) : null;
        const opponentCard = savedGame.opponentCard != null ? restoreCard(savedGame.opponentCard) : null;

        const game = new Game({
            ...options,
            pack: savedGame.evolutionMode ? getEvolutionPack() : bestiaryPack,
            evolutionMode: savedGame.evolutionMode,
            // Games saved before difficulty levels existed keep the level passed in.
            difficulty: savedGame.difficulty ?? options.difficulty
        });
        Object.assign(game, { yourDeck, opponentDeck, yourCard, opponentCard, yourTurn: savedGame.yourTurn });
        return game;
    }

    toSavedGame() {
        return SavedGameStore.createSavedGame({
            yourDeck: this.yourDeck,
            opponentDeck: this.opponentDeck,
            yourTurn: this.yourTurn,
            evolutionMode: this.evolutionMode,
            yourCard: this.yourCard,
            opponentCard: this.opponentCard,
            roundPhase: this.roundPhase,
            difficulty: this.difficulty
        });
    }

    // Shuffles the pack and deals up to HAND_SIZE cards to each player.
    deal() {
        const cards = this.pack.map(createPlayableCard);
        for (let i = cards.length - 1; i > 0; i--) {
            const j = Math.floor(this.random() * (i + 1));
            [cards[i], cards[j]] = [cards[j], cards[i]];
        }

        const deckLength = Math.min(HAND_SIZE, Math.floor(cards.length / 2));
        this.yourDeck = cards.slice(0, deckLength);
        this.opponentDeck = cards.slice(deckLength, deckLength * 2);
        this.yourCard = null;
        this.opponentCard = null;
        this.yourTurn = true;
        this.roundPhase = 'idle';
    }

    get isOver() {
        return !this.yourCard && (this.yourDeck.length === 0 || this.opponentDeck.length === 0);
    }

    // 'win', 'loss' or 'draw' (the last cards tied) once the game is over.
    get outcome() {
        if (!this.isOver) return null;
        return this.yourDeck.length > 0 ? 'win' : this.opponentDeck.length > 0 ? 'loss' : 'draw';
    }

    // Cards still held by either player. Lost cards leave the game.
    getRemainingCards() {
        return [...this.yourDeck, ...this.opponentDeck, this.yourCard, this.opponentCard].filter(Boolean);
    }

    // Cards the opponent may expect to face. Cards keep their pack balance and the
    // AI keeps its knowledge for the whole game, even as cards are knocked out.
    // In Evolution Mode cards change stage during play, so what remains is used.
    getCardsInGame() {
        return this.evolutionMode ? this.getRemainingCards() : this.pack;
    }

    // Puts the top card of each deck on the table. False when the game is over.
    drawCards() {
        if (this.isOver) return false;
        this.yourCard = this.yourDeck.pop();
        this.opponentCard = this.opponentDeck.pop();
        this.yourStat = '';
        this.opponentStat = '';
        this.roundPhase = 'idle';
        return true;
    }

    // The player whose turn it is picks a stat; the other card answers with the
    // stat it faces (e.g. Strength against Armor).
    chooseStat(stat) {
        if (this.yourTurn) {
            this.yourStat = stat;
            this.opponentStat = getOpponentStat(stat);
        } else {
            this.opponentStat = stat;
            this.yourStat = getOpponentStat(stat);
        }
        this.roundPhase = 'revealing';
    }

    // The opponent's pick at its level. It only sees your card's types, the
    // same hint you see of its card.
    pickOpponentStat() {
        return chooseOpponentStat(this.opponentCard, {
            difficulty: this.difficulty,
            hiddenCardTypes: this.yourCard.types,
            cardsInGame: this.getCardsInGame(),
            defenseBonuses: this.defenseBonuses
        });
    }

    // Compares the chosen stats and applies the outcome. Knockout: the losing
    // card leaves the game and the winning card goes back to the bottom of its
    // owner's deck. On a tie both cards leave, so the game always ends within
    // one round per card. Returns what happened, for the page to show.
    resolveRound() {
        const { yourCard, opponentCard, yourStat, opponentStat } = this;
        const yourBattle = calculateBattleValue(yourCard, yourStat, opponentCard, this.yourTurn, this.defenseBonuses);
        const opponentBattle = calculateBattleValue(opponentCard, opponentStat, yourCard, !this.yourTurn, this.defenseBonuses);
        const winner = yourBattle.value > opponentBattle.value ? 'you'
            : yourBattle.value < opponentBattle.value ? 'opponent' : null;

        let evolution = null;
        if (winner === 'you') {
            evolution = this.#gainExperience(yourCard);
            this.yourDeck.unshift(yourCard);
            this.yourTurn = true;
        } else if (winner === 'opponent') {
            evolution = this.#gainExperience(opponentCard);
            this.opponentDeck.unshift(opponentCard);
            this.yourTurn = false;
        }

        this.yourCard = null;
        this.opponentCard = null;
        this.roundPhase = 'idle';

        return {
            winner,
            yourCard, opponentCard, yourStat, opponentStat,
            yourBattle, opponentBattle,
            knockedOut: winner === 'you' ? [opponentCard] : winner === 'opponent' ? [yourCard] : [yourCard, opponentCard],
            evolution
        };
    }

    // In Evolution Mode a winning card that can still evolve gains XP, and
    // evolves (at random when there are several options) at EVOLUTION_XP.
    #gainExperience(card) {
        if (!this.evolutionMode) return null;
        const evolutions = getEvolutions(card.name);
        if (!evolutions.length) return null;

        card.xp += 1;
        if (card.xp < EVOLUTION_XP) return { card, evolvedFrom: null };

        const evolvedCard = cardCatalog.get(evolutions[Math.floor(this.random() * evolutions.length)]);
        const evolvedFrom = card.name;
        copyCardStats(card, evolvedCard);
        card.xp = 0;
        card.hasEvolved = true;
        return { card, evolvedFrom };
    }
}
