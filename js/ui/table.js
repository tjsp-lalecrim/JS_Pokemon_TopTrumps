// The two cards on the table: names, types, stats, flips, XP and evolutions.
import { elements, getElement, prefersReducedMotion } from './dom.js';
import { getTypeHint, formatTypes } from '../Type.js';
import { stats, getStatValue } from '../Stat.js';
import { evolutionMap } from '../CardData.js';
import { EVOLUTION_XP } from '../GameEngine.js';

export function updateXpDisplay(game) {
    [elements.yourXp, elements.opponentXp].forEach(element => element.hidden = !game.evolutionMode);
    if (!game.evolutionMode) return;

    // Between rounds the current cards are cleared; keep the last label shown.
    if (game.yourCard) elements.yourXp.innerText = getXpLabel(game.yourCard);
    if (game.opponentCard) elements.opponentXp.innerText = getXpLabel(game.opponentCard);
}

export function animateXpGain(xpElement, label) {
    xpElement.innerText = label;
    xpElement.classList.remove('xp-gained');
    void xpElement.offsetWidth;
    xpElement.classList.add('xp-gained');
    xpElement.addEventListener('animationend', () => {
        xpElement.classList.remove('xp-gained');
    }, { once: true });
}

export function getXpLabel(card) {
    return evolutionMap[card.name]
        ? `XP ${card.xp}/${EVOLUTION_XP}`
        : 'FINAL FORM';
}

export function hideContinueButton() {
    elements.continueButton.hidden = true;
}

export function showContinueButton(game) {
    elements.continueButton.hidden = false;
    updateTurnMessage(game.yourDeck.length && game.opponentDeck.length ? 'roundComplete' : 'gameComplete');
}

export function updateTurnMessage(state) {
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

export function resetCardsAnimations() {
    ['your-current-card', 'opponent-current-card'].forEach(id => {
        getElement(id).classList.remove('shake', 'fade', 'card-flipping');
    });
}

export function updateDecksLength(game) {
    elements.yourCards.innerText = game.yourDeck.length;
    elements.opponentCards.innerText = game.opponentDeck.length;
}

export function updateImgs(game) {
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

export function renderTypeIcons(container, card) {
    container.replaceChildren(...card.types.map(type => {
        const icon = document.createElement('img');
        icon.src = `img/types/${type.toLowerCase()}.png`;
        icon.alt = '';
        return icon;
    }));
}

export function updateNameAndType(game) {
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

// onChoose gets the id of the stat you pick on your turn.
export function updateStatsButtons(game, onChoose) {
    elements.yourOptions.innerHTML = '';
    elements.opponentOptions.innerHTML = '';

    stats.forEach(stat => {
        const yourStatButton = createStatButton(stat, `${stat}`, game.yourCard, game.yourTurn, game.yourTurn ? onChoose : null);
        elements.yourOptions.append(yourStatButton);

        const opponentStatButton = createStatButton(stat, `opp-${stat}`, game.opponentCard, !game.yourTurn, null);
        elements.opponentOptions.append(opponentStatButton);
    });
}

export function createStatButton(stat, id, card, showStatValue, onClick) {
    const statButton = document.createElement('button');
    statButton.id = id;
    statButton.disabled = !onClick;

    const statDescription = document.createElement('span');
    statDescription.innerText = stat.replace(/([a-z])([A-Z])/g, '$1 $2');

    const statValue = document.createElement('span');
    statValue.classList.add('stat-value');
    statValue.innerText = showStatValue ? getStatValue(card, stat) : '???';

    statButton.append(statDescription);
    statButton.append(statValue);

    if (onClick) {
        statButton.addEventListener('click', e => onClick(e.currentTarget.id));
    }

    return statButton;
}

export function disableYourButtons() {
    const yourButtons = elements.yourOptions.querySelectorAll('button');
    yourButtons.forEach(button => { button.disabled = true; });
}

// Flips the hidden card. schedule runs a callback later and is cancelled
// with the game's other timers.
export function revealCard(game, schedule, onRevealed) {
    updateTurnMessage('resolving');
    const { yourTurn, yourCard, opponentCard } = game;
    const hiddenCardElement = getElement(yourTurn ? 'opponent-current-card' : 'your-current-card');
    const halfFlipDuration = prefersReducedMotion() ? 0 : 300;

    hiddenCardElement.classList.add('card-flipping');

    schedule(() => {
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

    schedule(() => {
        hiddenCardElement.classList.remove('card-flipping');
        if (typeof onRevealed === 'function') onRevealed();
    }, halfFlipDuration * 2);
}

export function revealStats(card, isYourCard) {
    const optionsElement = isYourCard ? elements.yourOptions : elements.opponentOptions;
    const typeNameElement = isYourCard ? elements.yourTypeName : elements.opponentTypeName;
    const idPrefix = isYourCard ? '' : 'opp-';

    optionsElement.innerHTML = '';
    typeNameElement.innerText = formatTypes(card.types);
    stats.forEach(stat => {
        optionsElement.append(createStatButton(stat, `${idPrefix}${stat}`, card, true, null));
    });
}

export function highlightStats(game) {
    [game.yourStat, `opp-${game.opponentStat}`].forEach(id => {
        getElement(id).classList.add('active');
    });
}

export function playEvolutionAnimation(card, previousName, isYourCard, schedule) {
    const cardElement = getElement(isYourCard ? 'your-current-card' : 'opponent-current-card');
    const banner = isYourCard ? elements.yourEvolutionBanner : elements.opponentEvolutionBanner;

    banner.innerText = `${previousName} is evolving...`;
    cardElement.classList.add('evolving');

    schedule(() => {
        refreshDisplayedCard(card, isYourCard, true);
        banner.innerText = `${card.name}!`;
        cardElement.classList.add('evolution-revealed');
    }, 700);

    schedule(() => {
        cardElement.classList.remove('evolving', 'evolution-revealed');
        banner.innerText = '';
    }, 2100);
}

export function refreshDisplayedCard(card, isYourCard, evolutionMode) {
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
    if (evolutionMode) {
        (isYourCard ? elements.yourXp : elements.opponentXp).innerText = getXpLabel(card);
    }
}

export function updateChosenStatValue(chosenStat, oldValue, newValue) {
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

export function applyCardsAnimations(winner) {
    const yourCardElement = getElement('your-current-card');
    const opponentCardElement = getElement('opponent-current-card');

    yourCardElement.classList.add(winner === 'you' ? 'shake' : 'fade');
    opponentCardElement.classList.add(winner === 'opponent' ? 'shake' : 'fade');
}
