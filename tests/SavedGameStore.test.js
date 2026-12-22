import test from 'node:test';
import assert from 'node:assert/strict';
import * as SavedGameStore from '../js/SavedGameStore.js';

function createCard(name) {
    return {
        name,
        baseName: name,
        xp: 0,
        health: 45
    };
}

function createMemoryStorage(initialValue) {
    const values = new Map();
    if (initialValue !== undefined) values.set('game', initialValue);
    return {
        getItem(key) {
            return values.has(key) ? values.get(key) : null;
        },
        setItem(key, value) {
            values.set(key, value);
        },
        removeItem(key) {
            values.delete(key);
        }
    };
}

const validCard = card => card &&
    typeof card.name === 'string' &&
    typeof card.baseName === 'string' &&
    Number.isInteger(card.xp);

const validDeck = deck => Array.isArray(deck) &&
    deck.length > 0 &&
    deck.every(validCard);

const validSavedGame = savedGame => savedGame?.version === 1 &&
    typeof savedGame.yourTurn === 'boolean' &&
    typeof savedGame.evolutionMode === 'boolean' &&
    validDeck(savedGame.yourDeck) &&
    validDeck(savedGame.opponentDeck);

test('captures cards currently in play and restores them together', () => {
    const state = SavedGameStore.createSavedGame({
        yourDeck: [createCard('Gosma de Poço')],
        opponentDeck: [createCard('Cão de Forja')],
        yourTurn: true,
        evolutionMode: false,
        yourCard: createCard('Yeti Padeiro'),
        opponentCard: createCard('Grifo Cata-Vento'),
        roundPhase: 'idle'
    });

    assert.deepEqual(state.yourCard, {
        name: 'Yeti Padeiro',
        baseName: 'Yeti Padeiro',
        xp: 0
    });
    assert.deepEqual(state.opponentCard, {
        name: 'Grifo Cata-Vento',
        baseName: 'Grifo Cata-Vento',
        xp: 0
    });
    assert.equal(state.roundPhase, 'idle');
});

test('reads a mid-round save through storage', () => {
    const state = SavedGameStore.createSavedGame({
        yourDeck: [createCard('Gosma de Poço')],
        opponentDeck: [createCard('Cão de Forja')],
        yourTurn: false,
        evolutionMode: false,
        yourCard: createCard('Yeti Padeiro'),
        opponentCard: createCard('Grifo Cata-Vento'),
        roundPhase: 'revealing'
    });
    const storage = createMemoryStorage(JSON.stringify(state));

    const restored = SavedGameStore.read(storage, 'game', savedGame => {
        if (!validSavedGame(savedGame)) return false;
        if (savedGame.roundPhase === 'revealing') {
            return savedGame.yourCard !== null && savedGame.opponentCard !== null;
        }
        return true;
    });

    assert.equal(restored.yourCard.name, 'Yeti Padeiro');
    assert.equal(restored.opponentCard.name, 'Grifo Cata-Vento');
    assert.equal(restored.roundPhase, 'revealing');
});

test('accepts the legacy save format without cards in play', () => {
    const legacyState = {
        version: 1,
        yourDeck: [createCard('Gosma de Poço')],
        opponentDeck: [createCard('Cão de Forja')],
        yourTurn: true,
        evolutionMode: false
    };
    const storage = createMemoryStorage(JSON.stringify(legacyState));

    const restored = SavedGameStore.read(storage, 'game', validSavedGame);

    assert.ok(restored);
    assert.equal(restored.yourCard, undefined);
    assert.equal(restored.opponentCard, undefined);
});

test('rejects malformed JSON and invalid storage shapes', () => {
    const malformed = createMemoryStorage('{bad json');
    assert.equal(SavedGameStore.read(malformed, 'game', validSavedGame), null);

    const invalid = createMemoryStorage(JSON.stringify({
        version: 1,
        yourTurn: 'not a boolean',
        evolutionMode: false,
        yourDeck: [],
        opponentDeck: []
    }));
    assert.equal(SavedGameStore.read(invalid, 'game', validSavedGame), null);
});

test('rejects saves that contain only one card in play', () => {
    const invalid = createMemoryStorage(JSON.stringify({
        version: 1,
        yourDeck: [createCard('Gosma de Poço')],
        opponentDeck: [createCard('Cão de Forja')],
        yourTurn: true,
        evolutionMode: false,
        yourCard: createCard('Yeti Padeiro'),
        opponentCard: null
    }));
    const validatePair = savedGame => {
        if (!validSavedGame(savedGame)) return false;
        const hasYourCard = savedGame.yourCard != null;
        const hasOpponentCard = savedGame.opponentCard != null;
        return hasYourCard === hasOpponentCard;
    };

    assert.equal(SavedGameStore.read(invalid, 'game', validatePair), null);
});

test('writes and removes game state safely', () => {
    const storage = createMemoryStorage();
    const state = SavedGameStore.createSavedGame({
        yourDeck: [createCard('Gosma de Poço')],
        opponentDeck: [createCard('Cão de Forja')],
        yourTurn: true,
        evolutionMode: false,
        yourCard: null,
        opponentCard: null,
        roundPhase: 'idle'
    });

    assert.equal(SavedGameStore.write(storage, 'game', state), true);
    assert.equal(SavedGameStore.read(storage, 'game', validSavedGame).version, 1);
    assert.equal(SavedGameStore.remove(storage, 'game'), true);
    assert.equal(storage.getItem('game'), null);
});

test('createSavedGame keeps the opponent difficulty', () => {
    const savedGame = SavedGameStore.createSavedGame({
        yourDeck: [createCard('Grifo Cata-Vento')],
        opponentDeck: [createCard('Goblin de Cartola')],
        yourTurn: true,
        evolutionMode: false,
        difficulty: 'hard'
    });
    assert.equal(savedGame.difficulty, 'hard');
});
