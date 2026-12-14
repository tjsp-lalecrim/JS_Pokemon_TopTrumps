const test = require('node:test');
const assert = require('node:assert/strict');
const SavedGameStore = require('../js/SavedGameStore.js');

function createCard(name) {
    return {
        name,
        baseName: name,
        xp: 0,
        hp: 45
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
        yourDeck: [createCard('Bulbasaur')],
        opponentDeck: [createCard('Charmander')],
        yourTurn: true,
        evolutionMode: false,
        yourCard: createCard('Squirtle'),
        opponentCard: createCard('Pikachu'),
        roundPhase: 'idle'
    });

    assert.deepEqual(state.yourCard, {
        name: 'Squirtle',
        baseName: 'Squirtle',
        xp: 0
    });
    assert.deepEqual(state.opponentCard, {
        name: 'Pikachu',
        baseName: 'Pikachu',
        xp: 0
    });
    assert.equal(state.roundPhase, 'idle');
});

test('reads a mid-round save through storage', () => {
    const state = SavedGameStore.createSavedGame({
        yourDeck: [createCard('Bulbasaur')],
        opponentDeck: [createCard('Charmander')],
        yourTurn: false,
        evolutionMode: false,
        yourCard: createCard('Squirtle'),
        opponentCard: createCard('Pikachu'),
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

    assert.equal(restored.yourCard.name, 'Squirtle');
    assert.equal(restored.opponentCard.name, 'Pikachu');
    assert.equal(restored.roundPhase, 'revealing');
});

test('accepts the legacy save format without cards in play', () => {
    const legacyState = {
        version: 1,
        yourDeck: [createCard('Bulbasaur')],
        opponentDeck: [createCard('Charmander')],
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
        yourDeck: [createCard('Bulbasaur')],
        opponentDeck: [createCard('Charmander')],
        yourTurn: true,
        evolutionMode: false,
        yourCard: createCard('Squirtle'),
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
        yourDeck: [createCard('Bulbasaur')],
        opponentDeck: [createCard('Charmander')],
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
        yourDeck: [createCard('Pikachu')],
        opponentDeck: [createCard('Eevee')],
        yourTurn: true,
        evolutionMode: false,
        difficulty: 'hard'
    });
    assert.equal(savedGame.difficulty, 'hard');
});
