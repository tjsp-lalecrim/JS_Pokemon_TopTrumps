// The menu: opponent level, the resume button and the last game's result.
import { elements, getElement } from './dom.js';
import { opponentDifficulties, DEFAULT_OPPONENT_DIFFICULTY } from '../OpponentAI.js';

const DIFFICULTY_KEY = 'pokemon-top-trumps:difficulty';
const difficultyDescriptions = {
    easy: 'Always plays its highest number.',
    normal: 'Plays the stat that wins most often in this pack.',
    hard: 'Also reads the type hint of your card, like you can.'
};
const difficultyInputs = document.querySelectorAll('input[name="difficulty"]');
let opponentDifficulty = DEFAULT_OPPONENT_DIFFICULTY;

export function getOpponentDifficulty() {
    return opponentDifficulty;
}

export function setOpponentDifficulty(difficulty) {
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

export function setupDifficultyPicker() {
    difficultyInputs.forEach(input => input.addEventListener('change', () => {
        setOpponentDifficulty(input.value);
        try {
            localStorage.setItem(DIFFICULTY_KEY, opponentDifficulty);
        } catch {
            // The choice still applies to this visit.
        }
    }));
    setOpponentDifficulty(readStoredDifficulty());
}

export function setResumeVisible(visible) {
    elements.resumeButton.hidden = !visible;
}

export function showGameResult(outcome) {
    const resultMessage = getElement('result-message');
    resultMessage.dataset.outcome = outcome;
    resultMessage.innerText = {
        win: 'You won the game!',
        loss: 'Opponent won the game',
        draw: 'The game is a draw'
    }[outcome];
}
