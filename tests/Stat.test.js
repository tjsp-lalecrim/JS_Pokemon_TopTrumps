import test from 'node:test';
import assert from 'node:assert/strict';
import { PokemonCard } from '../js/PokemonCard.js';
import * as cardData from '../js/CardData.js';
import { stats, getOpponentStat, calculateBattleValue, calculateDefenseBonuses } from '../js/Stat.js';

function card(type, values = {}) {
    const v = { hp: 50, attack: 50, defense: 50, specialAttack: 50, specialDefense: 50, speed: 50, ...values };
    return new PokemonCard('Test', type, v.hp, v.attack, v.defense, v.specialAttack, v.specialDefense, v.speed);
}

test('attack stats always get the type multiplier', () => {
    const fire = card('Fire', { attack: 60 });
    const grass = card('Grass');
    assert.deepEqual(calculateBattleValue(fire, 'Attack', grass, true),
        { baseValue: 60, multiplier: 2, source: 'type', value: 120 });
    assert.equal(calculateBattleValue(fire, 'Attack', grass, false).value, 120);
});

test('HP and Speed get the type multiplier only for the player who chose them', () => {
    const normal = card('Normal', { hp: 250 });
    const ghost = card('Ghost');
    assert.equal(calculateBattleValue(normal, 'HP', ghost, true).value, 0);
    assert.equal(calculateBattleValue(normal, 'HP', ghost, false).value, 250);
});

test('defensive stats get the defense bonus without float rounding losses', () => {
    const water = card('Water', { defense: 60 });
    const result = calculateBattleValue(water, 'Defense', card('Fire'), true, { Defense: 1.15 });
    assert.deepEqual(result, { baseValue: 60, multiplier: 1.15, source: 'defense', value: 69 });
    assert.equal(calculateBattleValue(water, 'Defense', card('Fire'), true).source, null);
});

test('defense bonuses are 1 when attack and defense are already even', () => {
    const cards = [card('Normal', { attack: 40, defense: 40 }), card('Normal', { attack: 60, defense: 60 })];
    assert.deepEqual(calculateDefenseBonuses(cards), { Defense: 1, SpecialDefense: 1 });
});

for (const packName of ['firstStagePack', 'midStagePack', 'lastStagePack']) {
    test(`every stat wins between 40% and 60% of the time in ${packName}`, () => {
        const pack = cardData[packName];
        const bonuses = calculateDefenseBonuses(pack);
        for (const stat of stats) {
            let wins = 0, total = 0;
            for (const a of pack) for (const b of pack) {
                if (a === b) continue;
                total++;
                const mine = calculateBattleValue(a, stat, b, true, bonuses).value;
                const theirs = calculateBattleValue(b, getOpponentStat(stat), a, false, bonuses).value;
                if (mine > theirs) wins++;
            }
            const rate = wins / total;
            assert.ok(rate >= 0.4 && rate <= 0.6, `${stat} wins ${(rate * 100).toFixed(0)}%`);
        }
    });
}
