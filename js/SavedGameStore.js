(function (root, factory) {
    const api = factory();
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    } else {
        root.SavedGameStore = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    function serializeCard(card) {
        if (!card) return null;
        return {
            name: card.name,
            baseName: card.baseName,
            xp: card.xp
        };
    }

    function createSavedGame(state) {
        return {
            version: 1,
            yourDeck: state.yourDeck.map(serializeCard),
            opponentDeck: state.opponentDeck.map(serializeCard),
            yourTurn: state.yourTurn,
            evolutionMode: state.evolutionMode,
            yourCard: serializeCard(state.yourCard),
            opponentCard: serializeCard(state.opponentCard),
            roundPhase: state.roundPhase || 'idle',
            difficulty: state.difficulty
        };
    }

    function read(storage, key, validate) {
        try {
            const raw = storage.getItem(key);
            if (raw === null) return null;
            const savedGame = JSON.parse(raw);
            return typeof validate === 'function' && !validate(savedGame) ? null : savedGame;
        } catch (error) {
            console.warn('The saved game could not be read.', error);
            return null;
        }
    }

    function write(storage, key, state) {
        try {
            storage.setItem(key, JSON.stringify(state));
            return true;
        } catch (error) {
            console.warn('The game could not be saved.', error);
            return false;
        }
    }

    function remove(storage, key) {
        try {
            storage.removeItem(key);
            return true;
        } catch (error) {
            console.warn('The game could not be removed.', error);
            return false;
        }
    }

    return { serializeCard, createSavedGame, read, write, remove };
});
