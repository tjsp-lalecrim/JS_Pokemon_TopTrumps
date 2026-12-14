import { firstStagePack, midStagePack, lastStagePack, evolutionMap, evolutionPack } from './CardData.js';
import { typeChart, getTypeHint, formatTypes } from './Type.js';
import { stats, getStatValue } from './Stat.js';
import { opponentDifficulties, DEFAULT_OPPONENT_DIFFICULTY } from './OpponentAI.js';
import { Game, EVOLUTION_XP, isValidSavedGame } from './GameEngine.js';
import * as SavedGameStore from './SavedGameStore.js';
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

// Game state lives in the engine; the page keeps only what the screen needs.
let game = null;
let roundResolving = false;
let gameTimeoutGeneration = 0;
const pendingGameTimeouts = new Set();
let opponentDifficulty = DEFAULT_OPPONENT_DIFFICULTY;

const OPPONENT_THINKING_DELAY = 600;
const SAVED_GAME_KEY = 'pokemon-top-trumps:game:v1';
const DIFFICULTY_KEY = 'pokemon-top-trumps:difficulty';
const difficultyDescriptions = {
    easy: 'Always plays its highest number.',
    normal: 'Plays the stat that wins most often in this pack.',
    hard: 'Also reads the type hint of your card, like you can.'
};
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

function readSavedGame() {
    return SavedGameStore.read(localStorage, SAVED_GAME_KEY, isValidSavedGame);
}

function updateResumeOption() {
    elements.resumeButton.hidden = !readSavedGame();
}

function saveGame() {
    SavedGameStore.write(localStorage, SAVED_GAME_KEY, game.toSavedGame());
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

    cancelPendingGameTimeouts();
    game = Game.fromSavedGame(savedGame, { difficulty: opponentDifficulty });
    setOpponentDifficulty(game.difficulty);
    roundResolving = false;

    hideElements('.menu', 'header');
    showElement('table');

    if (game.yourCard && game.opponentCard) {
        mountCurrentRound();
    } else {
        popCards();
    }
}

// Game Initialization
function startGame(pack, evolutionMode) {
    cancelPendingGameTimeouts();
    hideElements('.menu','header');
    showElement('table');
    game = new Game({ pack, evolutionMode, difficulty: opponentDifficulty });
    game.deal();
    saveGame();
    popCards();
}

function popCards() {
    cancelPendingGameTimeouts();
    if (!game.drawCards()) {
        return handleGameOver();
    }

    updateDecksLength();
    mountCurrentRound();
}

function mountCurrentRound() {
    roundResolving = false;
    game.roundPhase = 'idle';

    hideContinueButton();
    resetLog();
    resetCardsAnimations();
    updateImgs();
    updateNameAndType();
    updateStatsButtons();
    updateXpDisplay();
    updateTurnMessage(game.yourTurn ? 'human' : 'opponent');
    saveGame();

    if (!game.yourTurn) {
        scheduleGameTimeout(opponentChooseStat, OPPONENT_THINKING_DELAY);
    }
}

function updateXpDisplay() {
    [elements.yourXp, elements.opponentXp].forEach(element => element.hidden = !game.evolutionMode);
    if (!game.evolutionMode) return;

    // Between rounds the current cards are cleared; keep the last label shown.
    if (game.yourCard) elements.yourXp.innerText = getXpLabel(game.yourCard);
    if (game.opponentCard) elements.opponentXp.innerText = getXpLabel(game.opponentCard);
}

function animateXpGain(xpElement, label) {
    xpElement.innerText = label;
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
    updateTurnMessage(game.yourDeck.length && game.opponentDeck.length ? 'roundComplete' : 'gameComplete');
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
    elements.yourCards.innerText = game.yourDeck.length;
    elements.opponentCards.innerText = game.opponentDeck.length;
}

function updateImgs() {
    const yourCardElement = getElement('your-current-card');
    const opponentCardElement = getElement('opponent-current-card');
    yourCardElement.dataset.type = game.yourCard.type;
    opponentCardElement.dataset.type = game.opponentCard.type;

    if (game.yourTurn) {
        yourCardElement.classList.remove('card-hidden');
        opponentCardElement.classList.add('card-hidden');
        elements.yourImg.src = `img/pokemons/${game.yourCard.name}.png`;
        elements.opponentImg.src = 'img/pokeball.png';
    } else {
        yourCardElement.classList.add('card-hidden');
        opponentCardElement.classList.remove('card-hidden');
        elements.yourImg.src = 'img/pokeball.png';
        elements.opponentImg.src = `img/pokemons/${game.opponentCard.name}.png`;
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

    renderTypeIcons(elements.yourType, game.yourCard);
    renderTypeIcons(elements.opponentType, game.opponentCard);

    if (game.yourTurn) {
        typeHint = getTypeHint(game.opponentCard.types);

        elements.yourName.innerText = game.yourCard.name;
        elements.yourTypeName.innerText = formatTypes(game.yourCard.types);
        elements.opponentName.innerText = '???';
        elements.opponentTypeName.innerText = typeHint;
    } else {
        typeHint = getTypeHint(game.yourCard.types);

        elements.yourName.innerText = '???';
        elements.yourTypeName.innerText = typeHint;
        elements.opponentName.innerText = game.opponentCard.name;
        elements.opponentTypeName.innerText = formatTypes(game.opponentCard.types);
    }
}

function updateStatsButtons() {
    elements.yourOptions.innerHTML = '';
    elements.opponentOptions.innerHTML = '';

    stats.forEach(stat => {
        const yourStatButton = createStatButton(stat, `${stat}`, game.yourCard, game.yourTurn, game.yourTurn);
        elements.yourOptions.append(yourStatButton);

        const opponentStatButton = createStatButton(stat, `opp-${stat}`, game.opponentCard, !game.yourTurn, false);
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
    if (!game.yourTurn || roundResolving) return;
    roundResolving = true;
    game.chooseStat(e.currentTarget.id);
    saveGame();

    disableYourButtons();
    revealCard(() => {
        highlightStats();
        resolveRound();
    });
}

function opponentChooseStat() {
    if (game.yourTurn || roundResolving) return;
    roundResolving = true;
    game.chooseStat(game.pickOpponentStat());
    saveGame();

    revealCard(() => {
        highlightStats();
        resolveRound();
    });
}

function disableYourButtons() {
    const yourButtons = elements.yourOptions.querySelectorAll('button');
    yourButtons.forEach(button => { button.disabled = true; });
}

function revealCard(onRevealed) {
    updateTurnMessage('resolving');
    const { yourTurn, yourCard, opponentCard } = game;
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
        revealStats(yourTurn ? opponentCard : yourCard, !yourTurn);
    }, halfFlipDuration);

    scheduleGameTimeout(() => {
        hiddenCardElement.classList.remove('card-flipping');
        if (typeof onRevealed === 'function') onRevealed();
    }, halfFlipDuration * 2);
}

function revealStats(card, isYourCard) {
    const optionsElement = isYourCard ? elements.yourOptions : elements.opponentOptions;
    const typeNameElement = isYourCard ? elements.yourTypeName : elements.opponentTypeName;
    const idPrefix = isYourCard ? '' : 'opp-';

    optionsElement.innerHTML = '';
    typeNameElement.innerText = formatTypes(card.types);
    stats.forEach(stat => {
        optionsElement.append(createStatButton(stat, `${idPrefix}${stat}`, card, true, false));
    });
}

function highlightStats() {
    [game.yourStat, `opp-${game.opponentStat}`].forEach(id => {
        getElement(id).classList.add('active');
    });
}

function resolveRound() {
    const round = game.resolveRound();
    const { yourBattle, opponentBattle } = round;

    updateChosenStatValue(round.yourStat, yourBattle.baseValue, yourBattle.value);
    updateChosenStatValue(`opp-${round.opponentStat}`, opponentBattle.baseValue, opponentBattle.value);
    updateCompareStatsLog(round);
    applyCardsAnimations(round.winner);
    showRoundOutcome(round);
}

function updateCompareStatsLog({ winner, yourCard, opponentCard, yourStat, opponentStat, yourBattle, opponentBattle }) {
    if (winner === 'you') {
        addLog('You won the round', 'win');
    } else if (winner === 'opponent') {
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
    addScore('You', yourStat, yourBattle.value);
    addScore('Opponent', opponentStat, opponentBattle.value);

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

function showRoundOutcome(round) {
    if (round.knockedOut.length === 2) {
        addLog('Both cards were knocked out.');
    } else {
        addLog(`${round.knockedOut[0].name} was knocked out.`);
    }

    const evolutionAnimating = round.evolution ? showEvolution(round.evolution, round.winner === 'you') : false;

    updateDecksLength();
    if (game.isOver) {
        clearSavedGame();
    } else {
        saveGame();
    }

    if (evolutionAnimating) {
        scheduleGameTimeout(showContinueButton, 2200);
    } else {
        showContinueButton();
    }
}

// Shows the XP a winning card gained and, when it evolved, its evolution.
// Returns true while an evolution animation is playing.
function showEvolution({ card, evolvedFrom }, isYourCard) {
    const xpElement = isYourCard ? elements.yourXp : elements.opponentXp;
    if (!evolvedFrom) {
        animateXpGain(xpElement, getXpLabel(card));
        addXpProgressLog(card);
        return false;
    }

    animateXpGain(xpElement, `XP ${EVOLUTION_XP}/${EVOLUTION_XP}`);
    addLog(`${evolvedFrom} evolved into ${card.name}!`);
    if (prefersReducedMotion()) {
        refreshDisplayedCard(card, isYourCard);
        return false;
    }
    playEvolutionAnimation(card, evolvedFrom, isYourCard);
    return true;
}

function playEvolutionAnimation(card, previousName, isYourCard) {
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
    const imageElement = isYourCard ? elements.yourImg : elements.opponentImg;

    getElement(isYourCard ? 'your-current-card' : 'opponent-current-card').dataset.type = card.type;
    nameElement.innerText = card.name;
    renderTypeIcons(typeElement, card);
    imageElement.src = `img/pokemons/${card.name}.png`;
    revealStats(card, isYourCard);

    // The evolution reveal runs after the round ended and the current cards
    // were cleared, so label the evolved card itself.
    if (game.evolutionMode) {
        (isYourCard ? elements.yourXp : elements.opponentXp).innerText = getXpLabel(card);
    }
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

function applyCardsAnimations(winner) {
    const yourCardElement = getElement('your-current-card');
    const opponentCardElement = getElement('opponent-current-card');

    yourCardElement.classList.add(winner === 'you' ? 'shake' : 'fade');
    opponentCardElement.classList.add(winner === 'opponent' ? 'shake' : 'fade');
}

// Game Over Handling
function handleGameOver() {
    clearSavedGame();
    updateDecksLength();
    hideElements('.table');
    showElement('header');
    showElement('menu');
    const resultMessage = getElement('result-message');

    const outcome = game.outcome;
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
    startGame(pack, useEvolutionMode);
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

// Type chart in the "How to play" panel.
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
