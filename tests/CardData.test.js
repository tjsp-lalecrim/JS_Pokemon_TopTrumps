const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadRules } = require('./helpers/loadRules');

const repoRoot = path.join(__dirname, '..');
const { firstStagePack, midStagePack, lastStagePack, allCards, evolutionMap, getEvolutions, typeChart, cardCatalog, evolutionPack } = loadRules();
const statProperties = ['hp', 'attack', 'defense', 'specialAttack', 'specialDefense', 'speed'];
const names = new Set(allCards.map(card => card.name));

test('every Pokémon is in exactly one pack', () => {
    const seen = new Map();
    for (const [packName, pack] of Object.entries({ firstStagePack, midStagePack, lastStagePack })) {
        for (const card of pack) {
            assert.ok(!seen.has(card.name), `${card.name} is in ${seen.get(card.name)} and ${packName}`);
            seen.set(card.name, packName);
        }
    }
    assert.equal(allCards.length, seen.size);
    assert.equal(cardCatalog.size, seen.size);
});

test('every card has valid stats and one or two known types', () => {
    for (const card of allCards) {
        for (const property of statProperties) {
            assert.ok(Number.isInteger(card[property]) && card[property] > 0, `${card.name}.${property} = ${card[property]}`);
        }
        assert.ok(card.types.length >= 1 && card.types.length <= 2, `${card.name} has ${card.types.length} types`);
        assert.equal(new Set(card.types).size, card.types.length, `${card.name} repeats a type`);
        for (const type of card.types) {
            assert.ok(type in typeChart, `${card.name} has unknown type ${type}`);
        }
        assert.equal(card.type, card.types[0]);
    }
});

test('every evolution points from and to a card in the game', () => {
    for (const [from, to] of Object.entries(evolutionMap)) {
        assert.ok(names.has(from), `evolutionMap key ${from} is not a card`);
        for (const next of [].concat(to)) {
            assert.ok(names.has(next), `${from} evolves into ${next}, which is not a card`);
            assert.notEqual(next, from);
        }
    }
});

test('no Pokémon evolves from two different Pokémon', () => {
    const parents = new Map();
    for (const [from, to] of Object.entries(evolutionMap)) {
        for (const next of [].concat(to)) {
            assert.ok(!parents.has(next), `${next} evolves from ${parents.get(next)} and ${from}`);
            parents.set(next, from);
        }
    }
});

test('the evolution pack only has first-stage cards that can evolve', () => {
    assert.ok(evolutionPack.length > 0);
    for (const card of evolutionPack) {
        assert.ok(firstStagePack.includes(card), `${card.name} is not in the first-stage pack`);
        assert.ok(getEvolutions(card.name).length > 0, `${card.name} cannot evolve`);
    }
});

test('every card and type has an image', () => {
    for (const card of allCards) {
        const image = path.join(repoRoot, 'img', 'pokemons', `${card.name}.png`);
        assert.ok(fs.existsSync(image), `missing ${path.relative(repoRoot, image)}`);
    }
    for (const type of new Set(allCards.flatMap(card => card.types))) {
        const image = path.join(repoRoot, 'img', 'types', `${type.toLowerCase()}.png`);
        assert.ok(fs.existsSync(image), `missing ${path.relative(repoRoot, image)}`);
    }
});
