// Scales the table to fit the screen without scrolling.
import { elements } from './dom.js';

const shell = elements.appShell;

function fitLayout() {
    const availableHeight = document.body.clientHeight;
    const availableWidth = document.body.clientWidth;
    const fit = Math.min(1, availableHeight / shell.offsetHeight, availableWidth / shell.offsetWidth);
    shell.style.setProperty('--fit', fit);
}

export function setupLayout() {
    const layoutObserver = new ResizeObserver(fitLayout);
    [document.body, shell].forEach(element => layoutObserver.observe(element));
    new MutationObserver(fitLayout).observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['hidden', 'open', 'class']
    });
    fitLayout();
}
