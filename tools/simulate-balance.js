#!/usr/bin/env node
// Balance report for the battle rules: how often each stat wins when chosen,
// which cards almost never lose, and how long games last.
// Usage: node tools/simulate-balance.js [games-per-matchup]
import { firstStagePack, midStagePack, lastStagePack } from '../js/CardData.js';
import { stats, getOpponentStat, calculateBattleValue, calculateDefenseBonuses } from '../js/Stat.js';
import { chooseOpponentStat, opponentDifficulties, getTypeHintKey } from '../js/OpponentAI.js';
const GAMES = Number(process.argv[2]) || 2000;
const HAND_SIZE = 15; // same as js/script.js

// 1 when the chooser wins, -1 when they lose, 0 on a tie.
function resolveRound(chooser, stat, other, bonuses) {
    const mine = calculateBattleValue(chooser, stat, other, true, bonuses).value;
    const theirs = calculateBattleValue(other, getOpponentStat(stat), chooser, false, bonuses).value;
    return Math.sign(mine - theirs);
}

function statWinRates(pack, bonuses) {
    const rates = {};
    for (const stat of stats) {
        let wins = 0, total = 0;
        for (const a of pack) for (const b of pack) {
            if (a === b) continue;
            total++;
            if (resolveRound(a, stat, b, bonuses) > 0) wins++;
        }
        rates[stat] = Math.round(100 * wins / total);
    }
    return rates;
}

function bestStatAgainstPack(card, pack, bonuses) {
    let best = null, bestScore = -Infinity;
    for (const stat of stats) {
        let score = 0;
        for (const other of pack) if (other !== card) score += resolveRound(card, stat, other, bonuses);
        if (score > bestScore) { bestScore = score; best = stat; }
    }
    return best;
}

function dominantCards(pack, bonuses) {
    return pack.map(card => {
        const stat = bestStatAgainstPack(card, pack, bonuses);
        let wins = 0;
        for (const other of pack) if (other !== card && resolveRound(card, stat, other, bonuses) > 0) wins++;
        return { name: card.name, stat, rate: Math.round(100 * wins / (pack.length - 1)) };
    }).filter(entry => entry.rate >= 95).sort((a, b) => b.rate - a.rate);
}

// Strategies get the chooser's card, the hidden card (only its types may be
// used, as the hint shows them) and the cards in the game.
function playGame(pack, bonuses, yourStrategy, opponentStrategy) {
    const deck = pack.slice();
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const half = Math.min(HAND_SIZE, Math.floor(deck.length / 2));
    const you = deck.slice(0, half), opponent = deck.slice(half, half * 2);
    const cardsInGame = pack; // as in the game, the AI considers the whole pack
    let yourTurn = true, rounds = 0;
    // Knockout rules: the losing card leaves the game, the winner keeps theirs;
    // on a tie both cards leave.
    while (you.length && opponent.length) {
        rounds++;
        const a = you.pop(), b = opponent.pop();
        const outcome = yourTurn
            ? resolveRound(a, yourStrategy(a, b.types, cardsInGame), b, bonuses)
            : -resolveRound(b, opponentStrategy(b, a.types, cardsInGame), a, bonuses);
        if (outcome > 0) { you.unshift(a); yourTurn = true; }
        else if (outcome < 0) { opponent.unshift(b); yourTurn = false; }
    }
    return { winner: Math.sign(you.length - opponent.length), rounds };
}

function matchup(pack, bonuses, yourStrategy, opponentStrategy) {
    let wins = 0, draws = 0;
    const rounds = [];
    for (let i = 0; i < GAMES; i++) {
        const game = playGame(pack, bonuses, yourStrategy, opponentStrategy);
        if (game.winner > 0) wins++;
        if (game.winner === 0) draws++;
        rounds.push(game.rounds);
    }
    rounds.sort((a, b) => a - b);
    return {
        win: Math.round(1000 * wins / GAMES) / 10,
        draws: Math.round(1000 * draws / GAMES) / 10,
        medianRounds: rounds[rounds.length >> 1],
        p90Rounds: rounds[Math.floor(rounds.length * 0.9)]
    };
}

// The player's side uses the same levels as the opponent: "easy" is a player who
// always takes the highest number, "hard" one who reads the type hint.
// Choices are cached: the cards in a pack are fixed, so the answer only depends
// on the chooser's card and the hint.
function levelStrategy(difficulty, bonuses) {
    const cache = new Map();
    return (card, hiddenCardTypes, cardsInGame) => {
        const key = `${card.name}|${difficulty === 'hard' ? getTypeHintKey(hiddenCardTypes) : ''}`;
        if (!cache.has(key)) {
            cache.set(key, chooseOpponentStat(card, { difficulty, hiddenCardTypes, cardsInGame, defenseBonuses: bonuses }));
        }
        return cache.get(key);
    };
}

const packs = { First: firstStagePack, Mid: midStagePack, Last: lastStagePack };
for (const [name, pack] of Object.entries(packs)) {
    const bonuses = calculateDefenseBonuses(pack);
    console.log(`\n== ${name} Stage (${pack.length} cards) · defense bonus ${JSON.stringify(bonuses)}`);
    console.log('Chooser win rate by stat (%):', JSON.stringify(statWinRates(pack, bonuses)));
    const dominant = dominantCards(pack, bonuses);
    console.log(`Cards winning ≥95% with their best stat (${dominant.length}):`,
        dominant.map(entry => `${entry.name} ${entry.stat} ${entry.rate}%`).join(', ') || 'none');
    console.log('Player win rate (%) · rows: player plays like · columns: opponent level');
    for (const player of opponentDifficulties) {
        const row = opponentDifficulties.map(level => {
            const result = matchup(pack, bonuses, levelStrategy(player, bonuses), levelStrategy(level, bonuses));
            return `${level} ${result.win} (draws ${result.draws}%, median ${result.medianRounds} rounds, p90 ${result.p90Rounds})`;
        });
        console.log(`  ${player.padEnd(6)} → ${row.join(' · ')}`);
    }
}
