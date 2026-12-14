// DOM Elements
const getElement = (id) => document.getElementById(id);
const getQuerySelector = (selector) => document.querySelector(selector);

const elements = {
    appShell: getQuerySelector('.app-shell'),
    header: getQuerySelector('header'),
    gameLog: getElement('game-log'),
    yourPoints: getQuerySelector('#your-points'),
    opponentPoints: getQuerySelector('#opponent-points'),
    yourCards: getQuerySelector('#your-cards'),
    opponentCards: getQuerySelector('#opponent-cards'),
    yourXp: getElement('your-xp'),
    opponentXp: getElement('opponent-xp'),
    yourName: getQuerySelector('#your-label'),
    opponentName: getQuerySelector('#opponent-label'),
    yourType: getQuerySelector('#your-type'),
    yourTypeName: getQuerySelector('#your-type-name'),
    opponentType: getQuerySelector('#opponent-type'),
    opponentTypeName: getQuerySelector('#opponent-type-name'),
    yourImg: getElement('your-img'),
    opponentImg: getElement('opponent-img'),
    yourOptions: getQuerySelector('#your-options'),
    opponentOptions: getQuerySelector('#opponent-options'),
    yourEvolutionBanner: getElement('your-evolution-banner'),
    opponentEvolutionBanner: getElement('opponent-evolution-banner'),
    selectedStat: getQuerySelector('#selected-stat'),
    yourStatValue: getQuerySelector('#your-stat-value'),
    opponentStatValue: getQuerySelector('#opponent-stat-value'),
    typeMultiplier: getQuerySelector('#type-multiplier'),
    result: getQuerySelector('#result'),
    continueButton: getElement('next-turn'),
    resumeButton: getElement('resume-game'),
    turnMessage: getElement('turn-message'),
    orientationPrompt: getElement('orientation-prompt'),
    orientationStatus: getElement('orientation-status'),
    enterLandscapeButton: getElement('enter-landscape'),
    continuePortraitButton: getElement('continue-portrait')
};

const portraitScreen = window.matchMedia('(max-width: 768px) and (orientation: portrait)');
let orientationDismissed = false;

function focusAvailableGameControl() {
    if (!elements.continueButton.hidden) {
        elements.continueButton.focus();
    } else if (!getElement('menu').hidden) {
        getElement('first-stage-pack').focus();
    } else {
        elements.header.focus();
    }
}

function syncOrientationPrompt() {
    const dialog = elements.orientationPrompt;
    if (portraitScreen.matches && !orientationDismissed) {
        if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
        dialog.close();
        if (document.activeElement === document.body) focusAvailableGameControl();
    }
}

function dismissOrientationPrompt() {
    orientationDismissed = true;
    syncOrientationPrompt();
}

function containOrientationPromptFocus(event) {
    if (!elements.orientationPrompt.open) return;

    if (event.key === 'Escape') {
        event.preventDefault();
        dismissOrientationPrompt();
        return;
    }

    if (event.key !== 'Tab') return;
    const buttons = Array.from(elements.orientationPrompt.querySelectorAll('button:not(:disabled)'));
    if (!buttons.length) {
        event.preventDefault();
        return;
    }
    const firstButton = buttons[0];
    const lastButton = buttons[buttons.length - 1];

    if (!buttons.includes(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? lastButton : firstButton).focus();
    } else if (event.shiftKey && document.activeElement === firstButton) {
        event.preventDefault();
        lastButton.focus();
    } else if (!event.shiftKey && document.activeElement === lastButton) {
        event.preventDefault();
        firstButton.focus();
    }
}

async function requestLandscapeMode() {
    elements.enterLandscapeButton.disabled = true;
    elements.orientationStatus.innerText = '';

    try {
        if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
        }

        if (screen.orientation && typeof screen.orientation.lock === 'function') {
            await screen.orientation.lock('landscape');
            dismissOrientationPrompt();
        } else {
            elements.orientationStatus.innerText = 'Gire o aparelho manualmente ou selecione “Continuar assim”.';
        }
    } catch {
        elements.orientationStatus.innerText = 'Não foi possível ativar o modo horizontal. Tente novamente ou selecione “Continuar assim”.';
    } finally {
        elements.enterLandscapeButton.disabled = false;
    }
}

// Global variables
let currentPack = [];
let yourDeck = [];
let opponentDeck = [];
let yourCard = null;
let opponentCard = null;
let yourStat = '';
let opponentStat = '';
let yourValue = 0;
let opponentValue = 0;
let defenseBonuses = {};
let yourValueWithMultiplier = 0;
let opponentValueWithMultiplier = 0;
let yourTurn = true;
let roundResolving = false;
let evolutionMode = false;
let gameTimeoutGeneration = 0;
const pendingGameTimeouts = new Set();
let roundPhase = 'idle';
let opponentDifficulty = DEFAULT_OPPONENT_DIFFICULTY;

const EVOLUTION_XP = 2;
// Cards dealt to each player, so a game fits a short session on a phone.
const HAND_SIZE = 15;
const OPPONENT_THINKING_DELAY = 600;
const SAVED_GAME_KEY = 'pokemon-top-trumps:game:v1';
const DIFFICULTY_KEY = 'pokemon-top-trumps:difficulty';
const difficultyDescriptions = {
    easy: 'Always plays its highest number.',
    normal: 'Plays the stat that wins most often in this pack.',
    hard: 'Also reads the type hint of your card, like you can.'
};
const evolutionMap = {
    Bulbasaur: 'Ivysaur', Charmander: 'Charmeleon', Squirtle: 'Wartortle',
    Ivysaur: 'Venusaur', Charmeleon: 'Charizard', Wartortle: 'Blastoise',
    Pidgey: 'Pidgeotto', Rattata: 'Raticate', Spearow: 'Fearow', Ekans: 'Arbok',
    Pidgeotto: 'Pidgeot',
    Pikachu: 'Raichu', Sandshrew: 'Sandslash', 'Nidoran F': 'Nidorina',
    'Nidoran M': 'Nidorino', Clefairy: 'Clefable', Vulpix: 'Ninetales',
    Nidorina: 'Nidoqueen', Nidorino: 'Nidoking',
    Jigglypuff: 'Wigglytuff', Zubat: 'Golbat', Oddish: 'Gloom', Paras: 'Parasect',
    Gloom: 'Vileplume',
    Venonat: 'Venomoth', Diglett: 'Dugtrio', Meowth: 'Persian', Psyduck: 'Golduck',
    Mankey: 'Primeape', Growlithe: 'Arcanine', Poliwag: 'Poliwhirl', Abra: 'Kadabra',
    Machop: 'Machoke', Bellsprout: 'Weepinbell', Tentacool: 'Tentacruel',
    Poliwhirl: 'Poliwrath', Kadabra: 'Alakazam', Machoke: 'Machamp',
    Weepinbell: 'Victreebel',
    Geodude: 'Graveler', Ponyta: 'Rapidash', Slowpoke: 'Slowbro',
    Magnemite: 'Magneton', Doduo: 'Dodrio', Seel: 'Dewgong', Grimer: 'Muk',
    Shellder: 'Cloyster', Gastly: 'Haunter', Haunter: 'Gengar',
    Graveler: 'Golem', Drowzee: 'Hypno', Krabby: 'Kingler',
    Voltorb: 'Electrode', Exeggcute: 'Exeggutor', Cubone: 'Marowak',
    Koffing: 'Weezing', Rhyhorn: 'Rhydon', Horsea: 'Seadra', Goldeen: 'Seaking',
    Staryu: 'Starmie', Omanyte: 'Omastar', Kabuto: 'Kabutops',
    Dratini: 'Dragonair', Dragonair: 'Dragonite',
    Magikarp: 'Gyarados', Eevee: ['Vaporeon', 'Jolteon', 'Flareon']
};

function getEvolutions(name) {
    return [].concat(evolutionMap[name] ?? []);
}

function canEvolveInto(fromName, toName) {
    return fromName === toName ||
        getEvolutions(fromName).some(next => canEvolveInto(next, toName));
}

function cancelPendingGameTimeouts() {
    gameTimeoutGeneration += 1;
    pendingGameTimeouts.forEach(timeoutId => clearTimeout(timeoutId));
    pendingGameTimeouts.clear();
}

function scheduleGameTimeout(callback, delay) {
    const generation = gameTimeoutGeneration;
    const timeoutId = setTimeout(() => {
        pendingGameTimeouts.delete(timeoutId);
        if (generation !== gameTimeoutGeneration) return;
        callback();
    }, delay);
    pendingGameTimeouts.add(timeoutId);
}

const cardCatalog = new Map(allCards.map(card => [card.name, card]));
const evolutionPack = firstStagePack.filter(card => evolutionMap[card.name]);

function copyCardStats(target, source) {
    ['name', 'type', 'types', 'hp', 'attack', 'defense', 'specialAttack', 'specialDefense', 'speed']
        .forEach(property => target[property] = source[property]);
}

function createPlayableCard(card) {
    const playableCard = new PokemonCard(
        card.name, card.types, card.hp, card.attack, card.defense,
        card.specialAttack, card.specialDefense, card.speed
    );
    playableCard.baseName = card.name;
    playableCard.xp = 0;
    playableCard.hasEvolved = false;
    return playableCard;
}

function serializeCard(card) {
    return SavedGameStore.serializeCard(card);
}

function restoreCard(savedCard) {
    const card = createPlayableCard(cardCatalog.get(savedCard.name));
    card.baseName = savedCard.baseName;
    card.xp = savedCard.xp;
    card.hasEvolved = card.name !== card.baseName;
    return card;
}

function isValidSavedCard(card, inEvolutionMode) {
    if (!card || !cardCatalog.has(card.name) || !cardCatalog.has(card.baseName) ||
        !Number.isInteger(card.xp) || card.xp < 0 || card.xp >= EVOLUTION_XP) return false;

    if (!inEvolutionMode) return card.name === card.baseName && card.xp === 0;
    if (!evolutionPack.some(base => base.name === card.baseName)) return false;
    if (card.xp > 0 && !evolutionMap[card.name]) return false;

    return canEvolveInto(card.baseName, card.name);
}

function isValidSavedGame(savedGame) {
    // A deck may be empty while its owner's last card is on the table.
    const isValidDeck = deck => Array.isArray(deck) &&
        deck.every(card => isValidSavedCard(card, savedGame.evolutionMode));

    if (!(savedGame?.version === 1 &&
        typeof savedGame.yourTurn === 'boolean' &&
        typeof savedGame.evolutionMode === 'boolean' &&
        isValidDeck(savedGame.yourDeck) &&
        isValidDeck(savedGame.opponentDeck))) {
        return false;
    }

    if (savedGame.roundPhase !== undefined &&
        !['idle', 'revealing', 'resolved'].includes(savedGame.roundPhase)) {
        return false;
    }

    if (savedGame.difficulty !== undefined && !opponentDifficulties.includes(savedGame.difficulty)) {
        return false;
    }

    const hasYourCard = savedGame.yourCard != null;
    const hasOpponentCard = savedGame.opponentCard != null;
    if (hasYourCard !== hasOpponentCard) return false;
    if (!hasYourCard) return savedGame.yourDeck.length > 0 && savedGame.opponentDeck.length > 0;

    return isValidSavedCard(savedGame.yourCard, savedGame.evolutionMode) &&
        isValidSavedCard(savedGame.opponentCard, savedGame.evolutionMode);
}

function readSavedGame() {
    return SavedGameStore.read(localStorage, SAVED_GAME_KEY, isValidSavedGame);
}

function updateResumeOption() {
    elements.resumeButton.hidden = !readSavedGame();
}

function saveGame() {
    const savedGame = SavedGameStore.createSavedGame({
        yourDeck: yourDeck.map(serializeCard),
        opponentDeck: opponentDeck.map(serializeCard),
        yourTurn,
        evolutionMode,
        yourCard,
        opponentCard,
        roundPhase,
        difficulty: opponentDifficulty
    });
    SavedGameStore.write(localStorage, SAVED_GAME_KEY, savedGame);
}

function clearSavedGame() {
    SavedGameStore.remove(localStorage, SAVED_GAME_KEY);
    elements.resumeButton.hidden = true;
}

function resumeSavedGame() {
    const savedGame = readSavedGame();
    if (!savedGame) {
        updateResumeOption();
        return;
    }

    yourDeck = savedGame.yourDeck.map(restoreCard);
    opponentDeck = savedGame.opponentDeck.map(restoreCard);
    yourTurn = savedGame.yourTurn;
    evolutionMode = savedGame.evolutionMode;
    yourCard = null;
    opponentCard = null;
    // Games saved before difficulty levels existed keep the level now selected.
    if (savedGame.difficulty) setOpponentDifficulty(savedGame.difficulty);
    roundResolving = false;
    roundPhase = 'idle';

    hideElements('.menu', 'header');
    showElement('table');

    if (savedGame.yourCard != null && savedGame.opponentCard != null) {
        yourCard = restoreCard(savedGame.yourCard);
        opponentCard = restoreCard(savedGame.opponentCard);
    }
    currentPack = evolutionMode ? [...evolutionPack] : findCurrentPack();
    updateDefenseBonuses();

    if (yourCard && opponentCard) {
        mountCurrentRound();
    } else {
        popCards();
    }
}

// Cards still held by either player. Lost cards leave the game.
function getRemainingCards() {
    return [...yourDeck, ...opponentDeck, yourCard, opponentCard].filter(Boolean);
}

// The pack being played. A saved game does not store it, but every Pokémon
// belongs to a single pack, so any remaining card tells which one it is.
function findCurrentPack() {
    const card = getRemainingCards()[0];
    return [firstStagePack, midStagePack, lastStagePack]
        .find(pack => card && pack.some(packCard => packCard.name === card.baseName)) ?? [];
}

// Cards the opponent may expect to face. Cards keep their pack balance and the
// AI keeps its knowledge for the whole game, even as cards are knocked out.
// In Evolution Mode cards change stage during play, so what remains is used.
function getCardsInGame() {
    return evolutionMode ? getRemainingCards() : currentPack;
}

// Defense bonuses depend on the cards in the pack. In Evolution Mode the cards
// change stage during play, so the whole catalog is used instead.
function updateDefenseBonuses() {
    defenseBonuses = calculateDefenseBonuses(evolutionMode ? allCards : currentPack);
}

// Game Initialization
function startGame() {
    cancelPendingGameTimeouts();
    hideElements('.menu','header');
    showElement('table');
    resetVariables();
    mountDecks();
}

function resetVariables() {
    yourDeck = [];
    opponentDeck = [];
    yourCard = null;
    opponentCard = null;
    yourStat = '';
    opponentStat = '';
    yourValue = 0;
    opponentValue = 0;
    yourValueWithMultiplier = 0;
    opponentValueWithMultiplier = 0;
    yourTurn = true;
    roundPhase = 'idle';
}

// Deck Handling
function mountDecks() {
    const shuffledCards = currentPack.map(createPlayableCard);
    for (let i = shuffledCards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledCards[i], shuffledCards[j]] = [shuffledCards[j], shuffledCards[i]];
    }

    const deckLength = Math.min(HAND_SIZE, Math.floor(shuffledCards.length / 2));
    yourDeck = shuffledCards.slice(0, deckLength);
    opponentDeck = shuffledCards.slice(deckLength, deckLength * 2);
    updateDefenseBonuses();

    saveGame();
    popCards();
}

function popCards() {
    cancelPendingGameTimeouts();
    if (yourDeck.length === 0 || opponentDeck.length === 0) {
        return handleGameOver();
    }

    updateDecksLength();
    yourCard = yourDeck.pop();
    opponentCard = opponentDeck.pop();
    mountCurrentRound();
}

function mountCurrentRound() {
    roundResolving = false;
    roundPhase = 'idle';

    hideContinueButton();
    resetLog();
    resetCardsAnimations();
    updateImgs();
    updateNameAndType();
    updateStatsButtons();
    updateXpDisplay();
    updateTurnMessage(yourTurn ? 'human' : 'opponent');
    saveGame();

    if (!yourTurn) {
        scheduleGameTimeout(opponentChooseStat, OPPONENT_THINKING_DELAY);
    }
}

function updateXpDisplay() {
    [elements.yourXp, elements.opponentXp].forEach(element => element.hidden = !evolutionMode);
    if (!evolutionMode) return;

    elements.yourXp.innerText = getXpLabel(yourCard);
    elements.opponentXp.innerText = getXpLabel(opponentCard);
}

function animateXpGain(card) {
    const xpElement = card === yourCard ? elements.yourXp : elements.opponentXp;

    xpElement.innerText = getXpLabel(card);
    xpElement.classList.remove('xp-gained');
    void xpElement.offsetWidth;
    xpElement.classList.add('xp-gained');
    xpElement.addEventListener('animationend', () => {
        xpElement.classList.remove('xp-gained');
    }, { once: true });
}

function getXpLabel(card) {
    return evolutionMap[card.name]
        ? `XP ${card.xp}/${EVOLUTION_XP}`
        : 'FINAL FORM';
}

function hideContinueButton() {
    elements.continueButton.hidden = true;
}

function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function showContinueButton() {
    elements.continueButton.hidden = false;
    updateTurnMessage(yourDeck.length && opponentDeck.length ? 'roundComplete' : 'gameComplete');
}

function updateTurnMessage(state) {
    const messages = {
        human: 'Your turn — choose a stat',
        opponent: 'Opponent is choosing...',
        resolving: 'Resolving round...',
        roundComplete: 'Round complete — continue to the next round',
        gameComplete: 'Game complete — continue to the menu'
    };

    elements.turnMessage.dataset.state = state;
    elements.turnMessage.innerText = messages[state] || '';
}

function resetCardsAnimations() {
    ['your-current-card', 'opponent-current-card'].forEach(id => {
        getElement(id).classList.remove('shake', 'fade', 'card-flipping');
    });
}

function addLog(message, result = '') {
    const logElement = document.createElement('span');
    logElement.classList.add('round-message');
    if (result) {
        logElement.classList.add('round-result', `round-result-${result}`);
    }
    logElement.innerText = message;
    elements.gameLog.append(logElement);
    return logElement;
}

function addXpProgressLog(card) {
    const progress = Math.min((card.xp / EVOLUTION_XP) * 100, 100);
    const progressElement = addLog('', 'xp');
    const nameElement = document.createElement('span');
    const valueElement = document.createElement('span');

    progressElement.style.setProperty('--xp-progress', `${progress}%`);
    progressElement.setAttribute('aria-label', `${card.name} gained 1 XP. ${card.xp} of ${EVOLUTION_XP}.`);

    nameElement.classList.add('xp-progress-name');
    nameElement.innerText = `${card.name} XP`;
    valueElement.classList.add('xp-progress-value');
    valueElement.innerText = `${card.xp}/${EVOLUTION_XP}`;

    progressElement.append(nameElement, valueElement);
}

function resetLog() {
    elements.gameLog.innerHTML = '';
}

function updateDecksLength() {
    elements.yourCards.innerText = yourDeck.length;
    elements.opponentCards.innerText = opponentDeck.length;
}

function updateImgs() {
    const yourCardElement = getElement('your-current-card');
    const opponentCardElement = getElement('opponent-current-card');
    yourCardElement.dataset.type = yourCard.type;
    opponentCardElement.dataset.type = opponentCard.type;

    if (yourTurn) {
        yourCardElement.classList.remove('card-hidden');
        opponentCardElement.classList.add('card-hidden');
        elements.yourImg.src = `img/pokemons/${yourCard.name}.png`;
        elements.opponentImg.src = 'img/pokeball.png';
    } else {
        yourCardElement.classList.add('card-hidden');
        opponentCardElement.classList.remove('card-hidden');
        elements.yourImg.src = 'img/pokeball.png';
        elements.opponentImg.src = `img/pokemons/${opponentCard.name}.png`;
    }
}

function renderTypeIcons(container, card) {
    container.replaceChildren(...card.types.map(type => {
        const icon = document.createElement('img');
        icon.src = `img/types/${type.toLowerCase()}.png`;
        icon.alt = '';
        return icon;
    }));
}

function updateNameAndType() {
    let typeHint;

    renderTypeIcons(elements.yourType, yourCard);
    renderTypeIcons(elements.opponentType, opponentCard);

    if (yourTurn) {
        typeHint = getTypeHint(opponentCard.types);

        elements.yourName.innerText = yourCard.name;
        elements.yourTypeName.innerText = formatTypes(yourCard.types);
        elements.opponentName.innerText = '???';
        elements.opponentTypeName.innerText = typeHint;
    } else {
        typeHint = getTypeHint(yourCard.types);

        elements.yourName.innerText = '???';
        elements.yourTypeName.innerText = typeHint;
        elements.opponentName.innerText = opponentCard.name;
        elements.opponentTypeName.innerText = formatTypes(opponentCard.types);
    }
}

function updateStatsButtons() {
    elements.yourOptions.innerHTML = '';
    elements.opponentOptions.innerHTML = '';

    stats.forEach(stat => {
        const yourStatButton = createStatButton(stat, `${stat}`, yourCard, yourTurn, yourTurn);
        elements.yourOptions.append(yourStatButton);

        const opponentStatButton = createStatButton(stat, `opp-${stat}`, opponentCard, !yourTurn, false);
        elements.opponentOptions.append(opponentStatButton);
    });
}

function createStatButton(stat, id, card, showStatValue, isClickable) {
    const statButton = document.createElement('button');
    statButton.id = id;
    statButton.disabled = !isClickable;

    const statDescription = document.createElement('span');
    statDescription.innerText = stat.replace(/([a-z])([A-Z])/g, '$1 $2');

    const statValue = document.createElement('span');
    statValue.classList.add('stat-value');
    statValue.innerText = showStatValue ? getStatValue(card, stat) : '???';

    statButton.append(statDescription);
    statButton.append(statValue);

    if (isClickable) {
        statButton.addEventListener('click', e => chooseStat(e));
    }

    return statButton;
}

// Gameplay Functions
function chooseStat(e) {
    if (!yourTurn || roundResolving) return;
    roundResolving = true;
    roundPhase = 'revealing';
    yourStat = e.currentTarget.id;
    opponentStat = getOpponentStat(yourStat);
    saveGame();

    disableYourButtons();
    revealCard(() => {
        highlightStats();
        compareStats();
    });
}

function opponentChooseStat() {
    if (yourTurn || roundResolving) return;
    roundResolving = true;
    roundPhase = 'revealing';
    // Only your card's types are passed: the opponent sees the same hint you see.
    opponentStat = chooseOpponentStat(opponentCard, {
        difficulty: opponentDifficulty,
        hiddenCardTypes: yourCard.types,
        cardsInGame: getCardsInGame(),
        defenseBonuses
    });
    yourStat = getOpponentStat(opponentStat);
    saveGame();

    revealCard(() => {
        highlightStats();
        compareStats();
    });
}

function disableYourButtons() {
    const yourButtons = elements.yourOptions.querySelectorAll('button');
    yourButtons.forEach(button => { button.disabled = true; });
}

function revealCard(onRevealed) {
    updateTurnMessage('resolving');
    const hiddenCardElement = getElement(yourTurn ? 'opponent-current-card' : 'your-current-card');
    const halfFlipDuration = prefersReducedMotion() ? 0 : 300;

    hiddenCardElement.classList.add('card-flipping');

    scheduleGameTimeout(() => {
        if (yourTurn) {
            elements.opponentImg.src = `img/pokemons/${opponentCard.name}.png`;
            elements.opponentName.innerText = opponentCard.name;
        } else {
            elements.yourImg.src = `img/pokemons/${yourCard.name}.png`;
            elements.yourName.innerText = yourCard.name;
        }

        hiddenCardElement.classList.remove('card-hidden');
        revealStats();
    }, halfFlipDuration);

    scheduleGameTimeout(() => {
        hiddenCardElement.classList.remove('card-flipping');
        if (typeof onRevealed === 'function') onRevealed();
    }, halfFlipDuration * 2);
}

function revealStats() {
    if (yourTurn) {
        elements.opponentOptions.innerHTML = '';
        elements.opponentTypeName.innerText = formatTypes(opponentCard.types);

        stats.forEach(stat => {
            const opponentStat = createStatButton(stat, `opp-${stat}`, opponentCard, true, false);
            elements.opponentOptions.append(opponentStat);
        });
    } else {
        elements.yourOptions.innerHTML = '';
        elements.yourTypeName.innerText = formatTypes(yourCard.types);

        stats.forEach(stat => {
            const yourStat = createStatButton(stat, `${stat}`, yourCard, true, false);
            elements.yourOptions.append(yourStat);
        });
    }
}

function highlightStats() {
    [yourStat, `opp-${opponentStat}`].forEach(id => {
        getElement(id).classList.add('active');
    });
}

function compareStats() {
    const yourBattle = calculateBattleValue(yourCard, yourStat, opponentCard, yourTurn, defenseBonuses);
    const opponentBattle = calculateBattleValue(opponentCard, opponentStat, yourCard, !yourTurn, defenseBonuses);
    yourValue = yourBattle.baseValue;
    opponentValue = opponentBattle.baseValue;
    yourValueWithMultiplier = yourBattle.value;
    opponentValueWithMultiplier = opponentBattle.value;

    updateChosenStatValue(yourStat, yourValue, yourValueWithMultiplier);
    updateChosenStatValue(`opp-${opponentStat}`, opponentValue, opponentValueWithMultiplier);

    updateCompareStatsLog(yourBattle, opponentBattle);
    applyCardsAnimations();
}

function updateCompareStatsLog(yourBattle, opponentBattle) {
    if (yourValueWithMultiplier > opponentValueWithMultiplier) {
        addLog('You won the round', 'win');
    } else if (yourValueWithMultiplier < opponentValueWithMultiplier) {
        addLog('Opponent won the round', 'loss');
    } else {
        addLog('Round tied', 'draw');
    }

    const comparison = addLog('', 'comparison');
    function addScore(owner, stat, value) {
        const side = document.createElement('span');
        const label = document.createElement('span');
        const score = document.createElement('strong');
        label.textContent = owner;
        score.textContent = value;
        side.append(label, score, formatStatLabel(stat));
        comparison.append(side);
    }
    addScore('You', yourStat, yourValueWithMultiplier);
    addScore('Opponent', opponentStat, opponentValueWithMultiplier);

    // explain every multiplier that changed a value
    [
        [yourBattle, yourCard, opponentCard, yourStat],
        [opponentBattle, opponentCard, yourCard, opponentStat]
    ].forEach(([battle, card, otherCard, stat]) => {
        if (battle.source === 'type') {
            addLog(`${formatTypes(card.types)} vs. ${formatTypes(otherCard.types)} · ${formatStatLabel(stat)} ×${battle.multiplier}`);
        } else if (battle.source === 'defense') {
            addLog(`Pack balance · ${formatStatLabel(stat)} ×${battle.multiplier}`);
        }
    });
}

function formatStatLabel(stat) {
    return stat.replace(/([a-z])([A-Z])/g, '$1 $2');
}

function addCurrentCardsToWinner() {
    let evolutionAnimating = false;

    // Knockout: the losing card leaves the game and the winning card goes back
    // to the bottom of its owner's deck. On a tie both cards leave, so the
    // game always ends within one round per card.
    if (yourValueWithMultiplier > opponentValueWithMultiplier) {
        addLog(`${opponentCard.name} was knocked out.`);
        evolutionAnimating = processEvolutionResult(yourCard);
        yourDeck.unshift(yourCard);
        yourTurn = true;
    } else if (yourValueWithMultiplier < opponentValueWithMultiplier) {
        addLog(`${yourCard.name} was knocked out.`);
        evolutionAnimating = processEvolutionResult(opponentCard);
        opponentDeck.unshift(opponentCard);
        yourTurn = false;
    } else {
        addLog('Both cards were knocked out.');
    }

    updateDecksLength();
    yourCard = null;
    opponentCard = null;
    roundPhase = 'idle';
    if (yourDeck.length && opponentDeck.length) {
        saveGame();
    } else {
        clearSavedGame();
    }

    if (evolutionAnimating) {
        scheduleGameTimeout(showContinueButton, 2200);
    } else {
        showContinueButton();
    }
}

function processEvolutionResult(winner) {
    if (!evolutionMode) return false;

    const evolutions = getEvolutions(winner.name);
    if (!evolutions.length) return false;

    winner.xp += 1;
    animateXpGain(winner);

    if (winner.xp < EVOLUTION_XP) {
        addXpProgressLog(winner);
        return false;
    }

    const evolvedName = evolutions[Math.floor(Math.random() * evolutions.length)];
    const evolvedCard = cardCatalog.get(evolvedName);
    if (!evolvedCard) return false;

    const previousName = winner.name;
    copyCardStats(winner, evolvedCard);
    winner.xp = 0;
    winner.hasEvolved = true;
    addLog(`${previousName} evolved into ${winner.name}!`);
    if (prefersReducedMotion()) {
        refreshDisplayedCard(winner, winner === yourCard);
        return false;
    }
    playEvolutionAnimation(winner, previousName);
    return true;
}

function playEvolutionAnimation(card, previousName) {
    const isYourCard = card === yourCard;
    const cardElement = getElement(isYourCard ? 'your-current-card' : 'opponent-current-card');
    const banner = isYourCard ? elements.yourEvolutionBanner : elements.opponentEvolutionBanner;

    banner.innerText = `${previousName} is evolving...`;
    cardElement.classList.add('evolving');

    scheduleGameTimeout(() => {
        refreshDisplayedCard(card, isYourCard);
        banner.innerText = `${card.name}!`;
        cardElement.classList.add('evolution-revealed');
    }, 700);

    scheduleGameTimeout(() => {
        cardElement.classList.remove('evolving', 'evolution-revealed');
        banner.innerText = '';
    }, 2100);
}

function refreshDisplayedCard(card, isYourCard) {
    const nameElement = isYourCard ? elements.yourName : elements.opponentName;
    const typeElement = isYourCard ? elements.yourType : elements.opponentType;
    const typeNameElement = isYourCard ? elements.yourTypeName : elements.opponentTypeName;
    const imageElement = isYourCard ? elements.yourImg : elements.opponentImg;
    const optionsElement = isYourCard ? elements.yourOptions : elements.opponentOptions;
    const idPrefix = isYourCard ? '' : 'opp-';

    getElement(isYourCard ? 'your-current-card' : 'opponent-current-card').dataset.type = card.type;
    nameElement.innerText = card.name;
    renderTypeIcons(typeElement, card);
    typeNameElement.innerText = formatTypes(card.types);
    imageElement.src = `img/pokemons/${card.name}.png`;
    optionsElement.innerHTML = '';

    stats.forEach(stat => {
        optionsElement.append(createStatButton(stat, `${idPrefix}${stat}`, card, true, false));
    });

    updateXpDisplay();
}

function updateChosenStatValue(chosenStat, oldValue, newValue) {
    if (oldValue === newValue) return;

    const button = getElement(chosenStat);
    const direction = newValue > oldValue ? 'increased' : 'reduced';
    const original = document.createElement('del');
    const adjusted = document.createElement('strong');
    original.textContent = oldValue;
    adjusted.textContent = `${newValue > oldValue ? '↑' : '↓'}${newValue}`;
    button.dataset.adjustment = direction;
    button.setAttribute('aria-label', `${button.firstElementChild.textContent} ${direction} from ${oldValue} to ${newValue}`);
    button.querySelector('.stat-value').replaceChildren(original, adjusted);
}

function applyCardsAnimations() {
    const yourCardElement = getElement('your-current-card');
    const opponentCardElement = getElement('opponent-current-card');

    if (yourValueWithMultiplier > opponentValueWithMultiplier) {
        yourCardElement.classList.add('shake');
        opponentCardElement.classList.add('fade');
    } else if (yourValueWithMultiplier < opponentValueWithMultiplier) {
        yourCardElement.classList.add('fade');
        opponentCardElement.classList.add('shake');
    } else {
        yourCardElement.classList.add('fade');
        opponentCardElement.classList.add('fade');
    }

    addCurrentCardsToWinner();
}

// Game Over Handling
function handleGameOver() {
    clearSavedGame();
    updateDecksLength();
    hideElements('.table');
    showElement('header');
    showElement('menu');
    const resultMessage = getElement('result-message');

    const outcome = yourDeck.length > 0 ? 'win' : opponentDeck.length > 0 ? 'loss' : 'draw';
    resultMessage.dataset.outcome = outcome;
    resultMessage.innerText = {
        win: 'You won the game!',
        loss: 'Opponent won the game',
        draw: 'The game is a draw'
    }[outcome];
}

// Display Handling
function hideElements(...selectors) {
    selectors.forEach(selector => { getQuerySelector(selector).hidden = true; });
}

function showElement(selector) {
    getElement(selector).hidden = false;
}

function selectPack(pack, useEvolutionMode = false) {
    clearSavedGame();
    evolutionMode = useEvolutionMode;
    currentPack = [...pack];
    startGame();
}

// Difficulty
const difficultyInputs = document.querySelectorAll('input[name="difficulty"]');

function setOpponentDifficulty(difficulty) {
    if (!opponentDifficulties.includes(difficulty)) difficulty = DEFAULT_OPPONENT_DIFFICULTY;
    opponentDifficulty = difficulty;
    difficultyInputs.forEach(input => { input.checked = input.value === difficulty; });
    getElement('difficulty-description').innerText = difficultyDescriptions[difficulty];
}

function readStoredDifficulty() {
    try {
        return localStorage.getItem(DIFFICULTY_KEY);
    } catch {
        return null;
    }
}

difficultyInputs.forEach(input => input.addEventListener('change', () => {
    setOpponentDifficulty(input.value);
    try {
        localStorage.setItem(DIFFICULTY_KEY, opponentDifficulty);
    } catch {
        // The choice still applies to this visit.
    }
}));
setOpponentDifficulty(readStoredDifficulty());

// Event Listeners
getElement('first-stage-pack').addEventListener('click', () => selectPack(firstStagePack));
getElement('mid-stage-pack').addEventListener('click', () => selectPack(midStagePack));
getElement('last-stage-pack').addEventListener('click', () => selectPack(lastStagePack));
getElement('evolution-mode').addEventListener('click', () => selectPack(evolutionPack, true));
getElement('next-turn').addEventListener('click', () => popCards());
elements.resumeButton.addEventListener('click', resumeSavedGame);
elements.enterLandscapeButton.addEventListener('click', requestLandscapeMode);
elements.continuePortraitButton.addEventListener('click', dismissOrientationPrompt);
elements.orientationPrompt.addEventListener('cancel', event => {
    event.preventDefault();
    dismissOrientationPrompt();
});
document.addEventListener('keydown', containOrientationPromptFocus);
portraitScreen.addEventListener('change', syncOrientationPrompt);

updateResumeOption();
syncOrientationPrompt();

const shell = elements.appShell;
const orientationPanel = elements.orientationPrompt.querySelector('.orientation-prompt-content');

function fitLayout() {
    const availableHeight = document.body.clientHeight;
    const availableWidth = document.body.clientWidth;
    const fit = Math.min(1, availableHeight / shell.offsetHeight, availableWidth / shell.offsetWidth);
    shell.style.setProperty('--fit', fit);

    if (orientationPanel.offsetHeight) {
        const padding = getComputedStyle(elements.orientationPrompt);
        const panelHeight = availableHeight - parseFloat(padding.paddingTop) - parseFloat(padding.paddingBottom);
        orientationPanel.style.setProperty('--fit', Math.min(1, panelHeight / orientationPanel.offsetHeight));
    }
}

const layoutObserver = new ResizeObserver(fitLayout);
[document.body, shell, orientationPanel].forEach(element => layoutObserver.observe(element));
new MutationObserver(fitLayout).observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['hidden', 'open', 'class']
});
fitLayout();
