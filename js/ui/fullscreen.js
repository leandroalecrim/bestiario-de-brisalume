// The full screen: its buttons and the F key. Where the browser can't do it, as on
// the iPhone, the buttons stay hidden.
import { t } from '../i18n/language.js';
import { playEffect } from './sound.js';

const buttons = document.querySelectorAll('.fullscreen-toggle');

function updateButtons() {
    const isFull = Boolean(document.fullscreenElement);
    const label = isFull ? t('Sair da tela cheia') : t('Tela cheia');
    buttons.forEach(button => {
        button.dataset.full = isFull;
        button.setAttribute('aria-label', label);
        button.title = `${label} (F)`;
    });
}

async function toggleFullscreen() {
    playEffect('select');
    try {
        if (document.fullscreenElement) await document.exitFullscreen();
        // The whole page, so the dialogs and the cutscenes appear in it too.
        else await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    } catch {
        // The browser refused: the game stays as it was.
    }
}

export function setupFullscreen() {
    if (!document.fullscreenEnabled) return;
    buttons.forEach(button => {
        button.hidden = false;
        button.addEventListener('click', toggleFullscreen);
    });
    // Esc and the gestures of the device also leave the full screen.
    document.addEventListener('fullscreenchange', updateButtons);
    document.addEventListener('keydown', event => {
        if (event.key.toLowerCase() !== 'f' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
        // Typing a letter in a list picks an option of it.
        if (event.target.tagName === 'SELECT') return;
        toggleFullscreen();
    });
    updateButtons();
}
