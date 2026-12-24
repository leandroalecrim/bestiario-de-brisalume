// The challenge of the day in the menu: its button, and the dialog with the
// result, the record and the text to share.
import { t } from '../i18n/language.js';
import { createPair, getElement } from './dom.js';
import { playEffect } from './sound.js';
import { describeResult, getDailyMode, getDay, getShareText, getTimeToNextDay } from '../Daily.js';
import { getMode } from '../Modes.js';

const REFRESH_DELAY = 30 * 1000;
const markLabels = { you: t('você acendeu'), opponent: t('o oponente acendeu'), none: t('ninguém acendeu') };

const dialog = getElement('daily-dialog');
const shareText = getElement('daily-share-text');
const shareStatus = getElement('daily-share-status');
let record = null;
let hasSavedGame = () => false;
let shownResult = null;

// "6 h 58 min"
function formatWait(milliseconds) {
    const minutes = Math.ceil(milliseconds / 60000);
    return [[Math.floor(minutes / 60), 'h'], [minutes % 60, 'min']]
        .filter(([amount]) => amount).map(([amount, unit]) => `${amount} ${unit}`).join(' ');
}

const describeChallenge = (day, state) => t('Nº {day} · {mode} · {state}', { day, mode: getMode(getDailyMode(day)).name, state });

export function updateDailyButton() {
    const day = getDay();
    const result = record.getResult(day);
    const state = result ? describeResult(result) : hasSavedGame(day) ? t('Continue de onde parou') : t('Uma tentativa por dia');
    getElement('daily-summary').innerText = describeChallenge(result?.day ?? day, state);
}

function updateWait() {
    getElement('daily-wait').innerText = t('O próximo desafio chega em {wait}.', { wait: formatWait(getTimeToNextDay()) });
}

function createMark(owner) {
    const mark = document.createElement('li');
    mark.dataset.owner = owner ?? 'none';
    mark.setAttribute('aria-label', markLabels[owner ?? 'none']);
    return mark;
}

export function showDailyResult(result) {
    shownResult = result;
    getElement('daily-result').innerText = describeChallenge(result.day, describeResult(result));
    getElement('daily-marks').replaceChildren(...result.marks.map(createMark));
    getElement('daily-record').replaceChildren(
        createPair(t('Jogados'), record.played),
        createPair(t('Vitórias'), record.wins),
        createPair(t('Dias seguidos'), record.getStreak(result.day)),
        createPair(t('Recorde'), record.best)
    );
    shareText.hidden = true;
    shareStatus.innerText = '';
    updateWait();
    dialog.showModal();
}

// Phones open their own share menu. Elsewhere the text is copied and, where the
// browser doesn't allow it, shown to be copied by hand.
async function share() {
    const text = getShareText(shownResult, record.getStreak(shownResult.day));
    playEffect('select');
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        try {
            await navigator.share({ text });
            return;
        } catch (error) {
            if (error.name === 'AbortError') return;
        }
    }
    try {
        await navigator.clipboard.writeText(text);
        shareStatus.innerText = t('Resultado copiado. É só colar na conversa.');
    } catch {
        shareText.value = text;
        shareText.hidden = false;
        shareText.select();
        shareStatus.innerText = t('Copie o texto acima para compartilhar.');
    }
}

// hasGame(day): whether the challenge of that day was left in the middle.
// onPlay: starts or continues it.
export function setupDaily(dailyRecord, { hasGame, onPlay }) {
    record = dailyRecord;
    hasSavedGame = hasGame;
    getElement('open-daily').addEventListener('click', () => {
        const result = record.getResult(getDay());
        if (!result) return onPlay();
        playEffect('select');
        showDailyResult(result);
    });
    getElement('daily-share').addEventListener('click', share);
    getElement('daily-close').addEventListener('click', () => dialog.close());
    updateDailyButton();
    // The page can stay open until the next day.
    setInterval(() => {
        updateDailyButton();
        updateWait();
    }, REFRESH_DELAY);
}
