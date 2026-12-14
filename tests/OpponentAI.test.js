const test = require('node:test');
const assert = require('node:assert/strict');
const { loadRules } = require('./helpers/loadRules');

const { PokemonCard, chooseOpponentStat, getTypeHintKey, scoreStats } = loadRules();

function card(name, type, values = {}) {
    const v = { hp: 50, attack: 50, defense: 50, specialAttack: 50, specialDefense: 50, speed: 50, ...values };
    return new PokemonCard(name, type, v.hp, v.attack, v.defense, v.specialAttack, v.specialDefense, v.speed);
}

test('easy keeps the old choice: the highest raw stat', () => {
    const mine = card('Mine', 'Normal', { hp: 90, attack: 80 });
    const others = [card('Other', 'Ghost')];
    assert.equal(chooseOpponentStat(mine, { difficulty: 'easy', cardsInGame: others }), 'HP');
});

test('normal avoids a high stat that types make useless', () => {
    // Normal-type HP is worth 0 against Ghost, so the highest stat always loses.
    const mine = card('Mine', 'Normal', { hp: 120, specialDefense: 70 });
    const ghosts = [card('Ghost A', 'Ghost'), card('Ghost B', 'Ghost')];
    const choice = chooseOpponentStat(mine, { difficulty: 'normal', cardsInGame: [mine, ...ghosts] });
    assert.notEqual(choice, 'HP');
    assert.equal(scoreStats(mine, ghosts)[choice], 1);
});

test('hard narrows the guess to cards matching the type hint', () => {
    const mine = card('Mine', 'Electric', { attack: 60, specialAttack: 60, defense: 80 });
    const water = card('Water', 'Water');
    const ground = card('Ground', 'Ground', { attack: 100 });
    const rock = card('Rock', 'Rock', { defense: 90, specialDefense: 90 });
    const cardsInGame = [mine, water, ground, rock, card('Rock 2', 'Rock', { defense: 90, specialDefense: 90 })];

    // Water, Fighting and Ground share a hint, so Water and Ground both remain.
    const vsWaterHint = chooseOpponentStat(mine, { difficulty: 'hard', hiddenCardTypes: ['Water'], cardsInGame });
    const vsRockHint = chooseOpponentStat(mine, { difficulty: 'hard', hiddenCardTypes: ['Rock'], cardsInGame });
    assert.equal(vsRockHint, 'Defense');
    assert.notEqual(vsWaterHint, vsRockHint);
});

test('hard only uses the hint, never the hidden card itself', () => {
    const mine = card('Mine', 'Fire', { attack: 70 });
    const cardsInGame = [mine, card('A', 'Water'), card('B', 'Ground', { defense: 120 }), card('C', 'Grass')];
    const asWater = chooseOpponentStat(mine, { difficulty: 'hard', hiddenCardTypes: ['Water'], cardsInGame });
    const asFighting = chooseOpponentStat(mine, { difficulty: 'hard', hiddenCardTypes: ['Fighting'], cardsInGame });
    assert.equal(asWater, asFighting);
});

test('the hint key ignores type order and repeated groups', () => {
    assert.equal(getTypeHintKey(['Normal', 'Flying']), getTypeHintKey(['Flying', 'Normal']));
    assert.equal(getTypeHintKey(['Ghost', 'Poison']), getTypeHintKey('Fire'));
});

test('a tie counts as half a win', () => {
    const mine = card('Mine', 'Normal');
    const scores = scoreStats(mine, [card('Same', 'Normal')]);
    assert.equal(scores.Speed, 0.5);
});
