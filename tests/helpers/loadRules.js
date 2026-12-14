// Loads the browser scripts that hold the card data and battle rules into a
// sandbox, so tests and simulations can use them without a DOM.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RULE_FILES = ['PokemonCard.js', 'CardData.js', 'Type.js', 'Stat.js', 'OpponentAI.js'];

function loadRules(repoRoot = path.join(__dirname, '..', '..')) {
    const element = {
        add() {}, addEventListener() {}, replaceChildren() {}, append() {}, value: 'Normal'
    };
    const context = {
        console,
        Option: function Option() {},
        document: {
            getElementById: () => element,
            createElement: () => ({ append() {} })
        }
    };
    vm.createContext(context);

    let source = RULE_FILES
        .map(file => fs.readFileSync(path.join(repoRoot, 'js', file), 'utf8'))
        .join('\n');
    const names = [...source.matchAll(/^(?:const|let|class|function)\s+([A-Za-z_$][\w$]*)/gm)]
        .map(match => match[1]);
    source += `\n;globalThis.__rules = { ${[...new Set(names)].join(', ')} };`;
    vm.runInContext(source, context);
    return context.__rules;
}

module.exports = { loadRules };
