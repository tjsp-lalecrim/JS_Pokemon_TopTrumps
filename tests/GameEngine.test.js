import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, HAND_SIZE, EVOLUTION_XP, createPlayableCard, isValidSavedGame } from '../js/GameEngine.js';
import { firstStagePack, midStagePack, evolutionPack, cardCatalog } from '../js/CardData.js';

const noBonuses = { Defense: 1, SpecialDefense: 1 };
const card = name => createPlayableCard(cardCatalog.get(name));

// A game with chosen cards on the table and in each deck.
function setUp({ you, opponent, yourDeck = [], opponentDeck = [], yourTurn = true, evolutionMode = false }) {
    const game = new Game({ pack: evolutionMode ? evolutionPack : firstStagePack, evolutionMode, defenseBonuses: noBonuses });
    game.yourDeck = [...yourDeck.map(card), card(you)];
    game.opponentDeck = [...opponentDeck.map(card), card(opponent)];
    game.yourTurn = yourTurn;
    game.drawCards();
    return game;
}

test('deal gives each player HAND_SIZE different cards from the pack', () => {
    const game = new Game({ pack: firstStagePack, defenseBonuses: noBonuses });
    game.deal();
    assert.equal(game.yourDeck.length, HAND_SIZE);
    assert.equal(game.opponentDeck.length, HAND_SIZE);
    const names = [...game.yourDeck, ...game.opponentDeck].map(c => c.name);
    assert.equal(new Set(names).size, HAND_SIZE * 2);
    assert.ok(names.every(name => firstStagePack.some(c => c.name === name)));
    assert.ok(game.yourTurn);
});

test('a small pack is split in half', () => {
    const game = new Game({ pack: firstStagePack.slice(0, 7), defenseBonuses: noBonuses });
    game.deal();
    assert.equal(game.yourDeck.length, 3);
    assert.equal(game.opponentDeck.length, 3);
});

test('the losing card is knocked out and the winner goes to the bottom of its deck', () => {
    // Onix (Defense 160) faces Abra's Attack 20.
    const game = setUp({ you: 'Onix', opponent: 'Abra', yourDeck: ['Pidgey'], opponentDeck: ['Rattata'] });
    game.chooseStat('Defense');
    assert.equal(game.opponentStat, 'Attack');
    const round = game.resolveRound();
    assert.equal(round.winner, 'you');
    assert.deepEqual(round.knockedOut.map(c => c.name), ['Abra']);
    assert.deepEqual(game.yourDeck.map(c => c.name), ['Onix', 'Pidgey']);
    assert.deepEqual(game.opponentDeck.map(c => c.name), ['Rattata']);
    assert.equal(game.yourCard, null);
    assert.ok(game.yourTurn);
});

test('the winner of a round chooses next', () => {
    const game = setUp({ you: 'Abra', opponent: 'Onix', yourDeck: ['Pidgey'], opponentDeck: ['Rattata'] });
    game.chooseStat('Attack');
    assert.equal(game.resolveRound().winner, 'opponent');
    assert.equal(game.yourTurn, false);
    assert.deepEqual(game.opponentDeck.map(c => c.name), ['Onix', 'Rattata']);
});

test('on the opponent turn the chosen stat is the opponent stat', () => {
    const game = setUp({ you: 'Abra', opponent: 'Onix', yourTurn: false, yourDeck: ['Pidgey'], opponentDeck: ['Rattata'] });
    game.chooseStat('Defense');
    assert.equal(game.opponentStat, 'Defense');
    assert.equal(game.yourStat, 'Attack');
});

test('a tie knocks out both cards, and tied last cards draw the game', () => {
    const game = setUp({ you: 'Pidgey', opponent: 'Pidgey' });
    game.chooseStat('Speed');
    const round = game.resolveRound();
    assert.equal(round.winner, null);
    assert.equal(round.knockedOut.length, 2);
    assert.ok(game.isOver);
    assert.equal(game.outcome, 'draw');
    assert.equal(game.drawCards(), false);
});

test('the game is won when the opponent has no cards left', () => {
    const game = setUp({ you: 'Onix', opponent: 'Abra' });
    assert.equal(game.isOver, false);
    game.chooseStat('Defense');
    game.resolveRound();
    assert.equal(game.outcome, 'win');
});

test('in Evolution Mode a winning card gains XP and evolves at EVOLUTION_XP', () => {
    const game = setUp({ you: 'Geodude', opponent: 'Abra', yourDeck: ['Pidgey'], opponentDeck: ['Oddish', 'Rattata'], evolutionMode: true });
    game.chooseStat('Defense');
    const first = game.resolveRound();
    assert.equal(first.evolution.card.xp, 1);
    assert.equal(first.evolution.evolvedFrom, null);

    // Put Geodude back on the table for a second win, against Rattata (Normal attacks Rock at ×0.5).
    game.yourDeck.push(game.yourDeck.shift());
    game.yourTurn = true;
    game.drawCards();
    game.chooseStat('Defense');
    const second = game.resolveRound();
    assert.equal(EVOLUTION_XP, 2);
    assert.equal(second.evolution.evolvedFrom, 'Geodude');
    assert.equal(second.yourCard.name, 'Graveler');
    assert.equal(second.yourCard.baseName, 'Geodude');
    assert.equal(second.yourCard.xp, 0);
    assert.ok(second.yourCard.hasEvolved);
});

test('outside Evolution Mode cards never gain XP', () => {
    const game = setUp({ you: 'Onix', opponent: 'Abra', yourDeck: ['Pidgey'] });
    game.chooseStat('Defense');
    const round = game.resolveRound();
    assert.equal(round.evolution, null);
    assert.equal(round.yourCard.xp, 0);
});

test('a saved game restores the same decks, cards, turn and pack', () => {
    const game = new Game({ pack: midStagePack, difficulty: 'hard' });
    game.deal();
    game.drawCards();
    const saved = JSON.parse(JSON.stringify(game.toSavedGame()));
    assert.ok(isValidSavedGame(saved));

    const restored = Game.fromSavedGame(saved);
    const names = deck => deck.map(c => c.name);
    assert.deepEqual(names(restored.yourDeck), names(game.yourDeck));
    assert.deepEqual(names(restored.opponentDeck), names(game.opponentDeck));
    assert.equal(restored.yourCard.name, game.yourCard.name);
    assert.equal(restored.opponentCard.name, game.opponentCard.name);
    assert.equal(restored.yourTurn, game.yourTurn);
    assert.equal(restored.difficulty, 'hard');
    assert.deepEqual(names(restored.pack), names(midStagePack));
    assert.deepEqual({ ...restored.defenseBonuses }, { ...game.defenseBonuses });
});

test('an evolved card is restored with its base card and XP', () => {
    const game = setUp({ you: 'Geodude', opponent: 'Abra', yourDeck: ['Pidgey'], opponentDeck: ['Rattata'], evolutionMode: true });
    game.chooseStat('Defense');
    game.resolveRound();
    const restored = Game.fromSavedGame(JSON.parse(JSON.stringify(game.toSavedGame())));
    const geodude = restored.yourDeck.find(c => c.name === 'Geodude');
    assert.equal(geodude.xp, 1);
    assert.ok(restored.evolutionMode);
});

test('invalid saved games are rejected', () => {
    const game = new Game({ pack: firstStagePack, defenseBonuses: noBonuses });
    game.deal();
    const valid = game.toSavedGame();
    const broken = [
        null,
        { ...valid, version: 2 },
        { ...valid, yourTurn: 'yes' },
        { ...valid, difficulty: 'impossible' },
        { ...valid, roundPhase: 'flying' },
        { ...valid, yourDeck: [{ name: 'Missingno', baseName: 'Missingno', xp: 0 }] },
        // XP only exists in Evolution Mode
        { ...valid, yourDeck: [{ ...valid.yourDeck[0], xp: 1 }] },
        // one card on the table without the other
        { ...valid, yourCard: valid.yourDeck[0] },
        // no cards left and none on the table
        { ...valid, yourDeck: [] }
    ];
    for (const saved of broken) {
        assert.equal(isValidSavedGame(saved), false, JSON.stringify(saved)?.slice(0, 80));
        assert.equal(Game.fromSavedGame(saved), null);
    }
});
