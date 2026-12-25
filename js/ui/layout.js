// Fits the game to the screen without scrolling: what doesn't fit gets smaller,
// and on large monitors everything grows together.
import { elements } from './dom.js';

const shell = elements.appShell;
const root = document.documentElement;

// The screen for which the sizes of style.css were drawn. Only larger ones make the game grow.
const DESIGN = { landscape: { width: 1280, height: 800 }, portrait: { width: 816, height: 1100 } };
const MAX_ZOOM = 3;
// Under this the texts of a dialog are too small to read, and scrolling is better.
const MIN_DIALOG_FIT = 0.75;
const FIT_STEP = 0.03;

// Upright phones read the book as one long page, which scrolls.
const longPage = matchMedia('(max-width: 600px) and (orientation: portrait)');

function getZoom() {
    const { clientWidth, clientHeight } = root;
    const { width, height } = DESIGN[clientWidth > clientHeight ? 'landscape' : 'portrait'];
    return Math.min(MAX_ZOOM, Math.max(1, Math.min(clientWidth / width, clientHeight / height)));
}

function fitShell(zoom) {
    const fit = Math.min(zoom, document.body.clientHeight / shell.offsetHeight, document.body.clientWidth / shell.offsetWidth);
    shell.style.setProperty('--fit', fit);
}

const isScrolling = element => element.scrollHeight > element.clientHeight + 1;
// The list of the notices has no end, so it always scrolls inside its panel.
const isTooTall = dialog => [dialog, ...dialog.querySelectorAll('.bestiary-contents, .bestiary-page')].some(isScrolling);

// The dialogs already open keep the smallest size they needed, so the book doesn't
// change its size from one page to another.
const dialogFits = new WeakMap();

function fitDialog(dialog, zoom) {
    const setFit = fit => {
        dialog.style.setProperty('--fit', fit);
        dialogFits.set(dialog, fit);
    };
    let fit = dialogFits.get(dialog) ?? zoom;
    setFit(fit);
    if (longPage.matches) return;
    while (isTooTall(dialog)) {
        fit -= FIT_STEP;
        if (fit < MIN_DIALOG_FIT) return setFit(1);
        setFit(fit);
    }
}

function fitLayout() {
    const zoom = getZoom();
    root.style.setProperty('--zoom', zoom);
    fitShell(zoom);
    document.querySelectorAll('dialog').forEach(dialog => {
        if (dialog.open) fitDialog(dialog, zoom);
        else dialogFits.delete(dialog);
    });
}

function refitDialogs() {
    document.querySelectorAll('dialog').forEach(dialog => dialogFits.delete(dialog));
    fitLayout();
}

export function setupLayout() {
    const layoutObserver = new ResizeObserver(fitLayout);
    [document.body, shell].forEach(element => layoutObserver.observe(element));
    window.addEventListener('resize', refitDialogs);
    // The font can change the height of the texts after a dialog opens.
    document.fonts?.ready.then(refitDialogs);
    new MutationObserver(fitLayout).observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['hidden', 'open', 'class']
    });
    fitLayout();
}
