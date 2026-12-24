// The page's sound: the sound buttons, the M key and when the audio may play.
import { t } from '../i18n/language.js';
import { SoundPlayer } from '../audio/SoundPlayer.js';

const player = new SoundPlayer({
    createContext: () => new (window.AudioContext ?? window.webkitAudioContext)(),
    // A function, because reading localStorage throws where it is blocked.
    storage: () => localStorage,
    key: 'bestiario-de-brisalume:som'
});
const buttons = document.querySelectorAll('.sound-toggle');

export const playEffect = name => player.playEffect(name);
export const playSong = name => player.playSong(name);

function updateButtons() {
    buttons.forEach(button => {
        const label = player.muted ? t('Ligar o som') : t('Silenciar o som');
        button.dataset.muted = player.muted;
        button.setAttribute('aria-label', label);
        button.title = `${label} (M)`;
    });
}

function toggleSound() {
    player.setMuted(!player.muted);
    player.playEffect('select');
    updateButtons();
}

export function setupSound() {
    // Which of these counts as permission to play varies between browsers.
    ['pointerdown', 'pointerup', 'keydown', 'click'].forEach(type => {
        document.addEventListener(type, event => {
            // The sound buttons decide by themselves, or muting would start with a blip.
            if (!event.target.closest?.('.sound-toggle')) player.unlock();
        }, { capture: true });
    });
    document.addEventListener('visibilitychange', () => player.setPaused(document.hidden));
    document.addEventListener('keydown', event => {
        if (event.key.toLowerCase() !== 'm' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
        // Typing a letter in a list picks an option of it.
        if (event.target.tagName === 'SELECT') return;
        toggleSound();
    });
    buttons.forEach(button => button.addEventListener('click', toggleSound));
    updateButtons();
}
