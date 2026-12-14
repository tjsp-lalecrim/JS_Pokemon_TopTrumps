const stats = ['HP', 'Attack', 'Defense', 'SpecialAttack', 'SpecialDefense', 'Speed'];

function getStatValue(card, stat) {
    const statProperty = {
        'HP': 'hp',
        'Attack': 'attack',
        'Defense': 'defense',
        'SpecialAttack': 'specialAttack',
        'SpecialDefense': 'specialDefense',
        'Speed': 'speed'
    };

    if (statProperty.hasOwnProperty(stat)) {
        return card[statProperty[stat]];
    }

    console.error('Invalid stat or card');
    return null;
}

const offensiveStats = ['Attack', 'SpecialAttack'];
const defensiveStatCounters = {
    'Defense': 'Attack',
    'SpecialDefense': 'SpecialAttack'
};
const directStats = ['HP', 'Speed'];

// Defense and Special Defense face the opponent's (type-boosted) attack stats.
// In stronger packs the attack stats are usually higher than the defensive
// ones, so picking a defensive stat would almost always lose. The bonus is the
// multiplier, in steps of 0.05, that makes the defensive stat win about as often
// as the attack stat it faces, over every pair of cards in play.
function calculateDefenseBonuses(cards) {
    const bonuses = {};
    for (const [defensiveStat, offensiveStat] of Object.entries(defensiveStatCounters)) {
        const matchups = [];
        for (const attacker of cards) {
            for (const defender of cards) {
                if (attacker === defender) continue;
                const multiplier = calculateTypeMultiplier(attacker.types, defender.types);
                matchups.push([
                    Math.trunc(getStatValue(attacker, offensiveStat) * multiplier),
                    getStatValue(defender, defensiveStat)
                ]);
            }
        }

        let bestBonus = 1;
        let bestGap = Infinity;
        for (let step = 10; step <= 40; step++) {
            const bonus = step / 20;
            let gap = 0;
            for (const [attack, defense] of matchups) {
                gap += Math.sign(applyMultiplier(defense, bonus) - attack);
            }
            // Prefer the bonus closest to 1 when two are equally fair.
            if (Math.abs(gap) < bestGap || (Math.abs(gap) === bestGap && Math.abs(bonus - 1) < Math.abs(bestBonus - 1))) {
                bestGap = Math.abs(gap);
                bestBonus = bonus;
            }
        }
        bonuses[defensiveStat] = bestBonus;
    }
    return bonuses;
}

// Rounding first keeps float noise (60 * 1.15 = 68.999…) from costing a point.
function applyMultiplier(value, multiplier) {
    return Math.trunc(Math.round(value * multiplier * 100) / 100);
}

// Returns the value a card uses in a round and the multiplier applied to it.
// - Attack and Special Attack always get the type multiplier.
// - HP and Speed get the type multiplier only when the card's owner chose the stat.
// - Defense and Special Defense get the pack's defense bonus.
function calculateBattleValue(card, stat, opponentCard, isChooser, defenseBonuses = {}) {
    const baseValue = getStatValue(card, stat);
    let multiplier = 1;
    let source = null;

    if (offensiveStats.includes(stat) || (isChooser && directStats.includes(stat))) {
        multiplier = calculateTypeMultiplier(card.types, opponentCard.types);
        source = 'type';
    } else if (defensiveStatCounters[stat]) {
        multiplier = defenseBonuses[stat] ?? 1;
        source = 'defense';
    }

    return {
        baseValue,
        multiplier,
        source: multiplier === 1 ? null : source,
        value: applyMultiplier(baseValue, multiplier)
    };
}


function getOpponentStat(selectedStat) {
    const opponentStat = {
        'HP': 'HP',
        'Attack': 'Defense',
        'Defense': 'Attack',
        'SpecialAttack': 'SpecialDefense',
        'SpecialDefense': 'SpecialAttack',
        'Speed': 'Speed'
    };

    return opponentStat[selectedStat] || '';
}


function getHighestStat(card) {
    const stats = {
        hp: 'HP',
        attack: 'Attack',
        defense: 'Defense',
        specialAttack: 'SpecialAttack',
        specialDefense: 'SpecialDefense',
        speed: 'Speed'
    };

    let highestStat = '';
    let highestValue = -Infinity;

    for (const [stat, value] of Object.entries(card)) {
        if (value > highestValue) {
            highestValue = value;
            highestStat = stats[stat];
        }
    }

    return highestStat;
}
