const typeChart = {
    'Normal': { 'Normal': 1.0, 'Fire': 1.0, 'Water': 1.0, 'Grass': 1.0, 'Electric': 1.0, 'Ice': 1.0, 'Fighting': 1.0, 'Poison': 1.0, 'Ground': 1.0, 'Flying': 1.0, 'Psychic': 1.0, 'Bug': 1.0, 'Rock': 0.5, 'Ghost': 0.0, 'Dragon': 1.0, 'Dark': 1.0, 'Steel': 0.5, 'Fairy': 1.0 },
    'Fire': { 'Normal': 1.0, 'Fire': 0.5, 'Water': 0.5, 'Grass': 2.0, 'Electric': 1.0, 'Ice': 2.0, 'Fighting': 1.0, 'Poison': 1.0, 'Ground': 1.0, 'Flying': 1.0, 'Psychic': 1.0, 'Bug': 2.0, 'Rock': 0.5, 'Ghost': 1.0, 'Dragon': 0.5, 'Dark': 1.0, 'Steel': 2.0, 'Fairy': 1.0 },
    'Water': { 'Normal': 1.0, 'Fire': 2.0, 'Water': 0.5, 'Grass': 0.5, 'Electric': 1.0, 'Ice': 1.0, 'Fighting': 1.0, 'Poison': 1.0, 'Ground': 2.0, 'Flying': 1.0, 'Psychic': 1.0, 'Bug': 1.0, 'Rock': 2.0, 'Ghost': 1.0, 'Dragon': 0.5, 'Dark': 1.0, 'Steel': 1.0, 'Fairy': 1.0 },
    'Grass': { 'Normal': 1.0, 'Fire': 0.5, 'Water': 2.0, 'Grass': 0.5, 'Electric': 1.0, 'Ice': 1.0, 'Fighting': 1.0, 'Poison': 0.5, 'Ground': 2.0, 'Flying': 0.5, 'Psychic': 1.0, 'Bug': 0.5, 'Rock': 2.0, 'Ghost': 1.0, 'Dragon': 0.5, 'Dark': 1.0, 'Steel': 0.5, 'Fairy': 1.0 },
    'Electric': { 'Normal': 1.0, 'Fire': 1.0, 'Water': 2.0, 'Grass': 0.5, 'Electric': 0.5, 'Ice': 1.0, 'Fighting': 1.0, 'Poison': 1.0, 'Ground': 0.0, 'Flying': 2.0, 'Psychic': 1.0, 'Bug': 1.0, 'Rock': 1.0, 'Ghost': 1.0, 'Dragon': 0.5, 'Dark': 1.0, 'Steel': 1.0, 'Fairy': 1.0 },
    'Ice': { 'Normal': 1.0, 'Fire': 0.5, 'Water': 0.5, 'Grass': 2.0, 'Electric': 1.0, 'Ice': 0.5, 'Fighting': 1.0, 'Poison': 1.0, 'Ground': 2.0, 'Flying': 2.0, 'Psychic': 1.0, 'Bug': 1.0, 'Rock': 1.0, 'Ghost': 1.0, 'Dragon': 2.0, 'Dark': 1.0, 'Steel': 0.5, 'Fairy': 1.0 },
    'Fighting': { 'Normal': 2.0, 'Fire': 1.0, 'Water': 1.0, 'Grass': 1.0, 'Electric': 1.0, 'Ice': 2.0, 'Fighting': 1.0, 'Poison': 0.5, 'Ground': 1.0, 'Flying': 0.5, 'Psychic': 0.5, 'Bug': 0.5, 'Rock': 2.0, 'Ghost': 0.0, 'Dragon': 1.0, 'Dark': 2.0, 'Steel': 2.0, 'Fairy': 0.5 },
    'Poison': { 'Normal': 1.0, 'Fire': 1.0, 'Water': 1.0, 'Grass': 2.0, 'Electric': 1.0, 'Ice': 1.0, 'Fighting': 1.0, 'Poison': 0.5, 'Ground': 0.5, 'Flying': 1.0, 'Psychic': 1.0, 'Bug': 1.0, 'Rock': 0.5, 'Ghost': 0.5, 'Dragon': 1.0, 'Dark': 1.0, 'Steel': 0.0, 'Fairy': 2.0 },
    'Ground': { 'Normal': 1.0, 'Fire': 2.0, 'Water': 1.0, 'Grass': 0.5, 'Electric': 2.0, 'Ice': 1.0, 'Fighting': 1.0, 'Poison': 2.0, 'Ground': 1.0, 'Flying': 0.0, 'Psychic': 1.0, 'Bug': 0.5, 'Rock': 2.0, 'Ghost': 1.0, 'Dragon': 1.0, 'Dark': 1.0, 'Steel': 2.0, 'Fairy': 1.0 },
    'Flying': { 'Normal': 1.0, 'Fire': 1.0, 'Water': 1.0, 'Grass': 2.0, 'Electric': 0.5, 'Ice': 1.0, 'Fighting': 2.0, 'Poison': 1.0, 'Ground': 1.0, 'Flying': 1.0, 'Psychic': 1.0, 'Bug': 2.0, 'Rock': 0.5, 'Ghost': 1.0, 'Dragon': 1.0, 'Dark': 1.0, 'Steel': 0.5, 'Fairy': 1.0 },
    'Psychic': { 'Normal': 1.0, 'Fire': 1.0, 'Water': 1.0, 'Grass': 1.0, 'Electric': 1.0, 'Ice': 1.0, 'Fighting': 2.0, 'Poison': 2.0, 'Ground': 1.0, 'Flying': 1.0, 'Psychic': 0.5, 'Bug': 1.0, 'Rock': 1.0, 'Ghost': 1.0, 'Dragon': 1.0, 'Dark': 0.0, 'Steel': 0.5, 'Fairy': 1.0 },
    'Bug': { 'Normal': 1.0, 'Fire': 0.5, 'Water': 1.0, 'Grass': 2.0, 'Electric': 1.0, 'Ice': 1.0, 'Fighting': 0.5, 'Poison': 0.5, 'Ground': 1.0, 'Flying': 0.5, 'Psychic': 2.0, 'Bug': 1.0, 'Rock': 1.0, 'Ghost': 0.5, 'Dragon': 1.0, 'Dark': 2.0, 'Steel': 0.5, 'Fairy': 0.5 },
    'Rock': { 'Normal': 1.0, 'Fire': 2.0, 'Water': 1.0, 'Grass': 1.0, 'Electric': 1.0, 'Ice': 2.0, 'Fighting': 0.5, 'Poison': 1.0, 'Ground': 0.5, 'Flying': 2.0, 'Psychic': 1.0, 'Bug': 2.0, 'Rock': 1.0, 'Ghost': 1.0, 'Dragon': 1.0, 'Dark': 1.0, 'Steel': 0.5, 'Fairy': 1.0 },
    'Ghost': { 'Normal': 0.0, 'Fire': 1.0, 'Water': 1.0, 'Grass': 1.0, 'Electric': 1.0, 'Ice': 1.0, 'Fighting': 1.0, 'Poison': 1.0, 'Ground': 1.0, 'Flying': 1.0, 'Psychic': 2.0, 'Bug': 1.0, 'Rock': 1.0, 'Ghost': 2.0, 'Dragon': 1.0, 'Dark': 0.5, 'Steel': 1.0, 'Fairy': 1.0 },
    'Dragon': { 'Normal': 1.0, 'Fire': 1.0, 'Water': 1.0, 'Grass': 1.0, 'Electric': 1.0, 'Ice': 1.0, 'Fighting': 1.0, 'Poison': 1.0, 'Ground': 1.0, 'Flying': 1.0, 'Psychic': 1.0, 'Bug': 1.0, 'Rock': 1.0, 'Ghost': 1.0, 'Dragon': 2.0, 'Dark': 1.0, 'Steel': 0.5, 'Fairy': 0.0 },
    'Dark': { 'Normal': 1.0, 'Fire': 1.0, 'Water': 1.0, 'Grass': 1.0, 'Electric': 1.0, 'Ice': 1.0, 'Fighting': 0.5, 'Poison': 1.0, 'Ground': 1.0, 'Flying': 1.0, 'Psychic': 2.0, 'Bug': 1.0, 'Rock': 1.0, 'Ghost': 2.0, 'Dragon': 1.0, 'Dark': 0.5, 'Steel': 1.0, 'Fairy': 0.5 },
    'Steel': { 'Normal': 1.0, 'Fire': 0.5, 'Water': 0.5, 'Grass': 1.0, 'Electric': 0.5, 'Ice': 2.0, 'Fighting': 1.0, 'Poison': 1.0, 'Ground': 1.0, 'Flying': 1.0, 'Psychic': 1.0, 'Bug': 1.0, 'Rock': 2.0, 'Ghost': 1.0, 'Dragon': 1.0, 'Dark': 1.0, 'Steel': 0.5, 'Fairy': 2.0 },
    'Fairy': { 'Normal': 1.0, 'Fire': 0.5, 'Water': 1.0, 'Grass': 1.0, 'Electric': 1.0, 'Ice': 1.0, 'Fighting': 2.0, 'Poison': 0.5, 'Ground': 1.0, 'Flying': 1.0, 'Psychic': 1.0, 'Bug': 1.0, 'Rock': 1.0, 'Ghost': 1.0, 'Dragon': 2.0, 'Dark': 2.0, 'Steel': 0.5, 'Fairy': 1.0 },
};

// Each side can be one type or an array of two. Against two defending types the
// multipliers stack (2 × 2 = 4, 2 × 0.5 = 1). An attacker with two types uses the
// better of them, like picking its strongest move.
function calculateTypeMultiplier(offensiveTypes, defensiveTypes) {
    const attackers = [].concat(offensiveTypes ?? []).filter(Boolean);
    const defenders = [].concat(defensiveTypes ?? []).filter(Boolean);
    if (!attackers.length || !defenders.length) {
        const missingType = !attackers.length ? 'offensiveType' : 'defensiveType';
        console.error(`Missing ${missingType}`);
        return 1;
    }

    return Math.max(...attackers.map(attacker =>
        defenders.reduce((product, defender) => product * (typeChart[attacker]?.[defender] ?? 1), 1)
    ));
}


// Each group only holds types that are hit, and hit others, in nearly the same way,
// so the hint never mixes a type that a stat choice beats with one that beats it back.
const typeHintGroups = [
    ['Normal', 'Ice', 'Steel'],
    ['Fire', 'Poison', 'Ghost'],
    ['Water', 'Fighting', 'Ground'],
    ['Grass', 'Psychic', 'Dragon'],
    ['Electric', 'Rock', 'Dark'],
    ['Flying', 'Bug', 'Fairy'],
];

function getHintByType(type) {
    return typeHintGroups.find(group => group.includes(type)) || [];
}

// Hint for a hidden card: one group per type, e.g. "Fire, Poison or Ghost + Flying, Bug or Fairy".
function getTypeHint(types) {
    const groups = [...new Set([].concat(types).map(type => getHintByType(type)))];
    return groups
        .map(group => group.length > 1 ? `${group.slice(0, -1).join(', ')} or ${group.at(-1)}` : group.join(''))
        .join(' + ');
}

function formatTypes(types) {
    return [].concat(types).join(' / ');
}

const attackingTypePicker = document.getElementById('attacking-type');
for (const type of Object.keys(typeChart)) {
    attackingTypePicker.add(new Option(type, type));
}

function renderTypeMatchups() {
    const chart = document.getElementById('type-chart');
    chart.replaceChildren();
    for (const [defender, multiplier] of Object.entries(typeChart[attackingTypePicker.value])) {
        const entry = document.createElement('div');
        const name = document.createElement('dt');
        const value = document.createElement('dd');
        name.textContent = defender;
        value.textContent = multiplier + '×';
        entry.append(name, value);
        chart.append(entry);
    }
}

attackingTypePicker.addEventListener('change', renderTypeMatchups);
renderTypeMatchups();
