// The prompt that asks phone players to turn the screen to landscape.
import { elements, getElement } from './dom.js';

const portraitScreen = window.matchMedia('(max-width: 768px) and (orientation: portrait)');
let orientationDismissed = false;

function focusAvailableGameControl() {
    if (!elements.continueButton.hidden) {
        elements.continueButton.focus();
    } else if (!getElement('menu').hidden) {
        getElement('bestiary-pack').focus();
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

export function setupOrientationPrompt() {
    elements.enterLandscapeButton.addEventListener('click', requestLandscapeMode);
    elements.continuePortraitButton.addEventListener('click', dismissOrientationPrompt);
    elements.orientationPrompt.addEventListener('cancel', event => {
        event.preventDefault();
        dismissOrientationPrompt();
    });
    document.addEventListener('keydown', containOrientationPromptFocus);
    portraitScreen.addEventListener('change', syncOrientationPrompt);
    syncOrientationPrompt();
}
