// The elements in the help: a wheel where each one shows who it beats, who beats
// it and why.
import { getElement, getLivingArt } from './dom.js';
import { createElement, createTypeName } from './typeTip.js';
import { burst } from './sparks.js';
import { playEffect } from './sound.js';
import { t } from '../i18n/language.js';
import { describeAction, elementCircle, getTypeMatchups, getTypeName, typeActions } from '../Type.js';

const SVG = 'http://www.w3.org/2000/svg';
// In the units of the drawing, which is 200 wide.
const CENTER = 100;
const RADIUS = 76;
// Space for the element at each end of an arrow.
const ARROW_GAP = 25;
const HEAD = 9;

const buttons = new Map();
const arrows = document.createElementNS(SVG, 'svg');

function getPoint(type) {
    const angle = elementCircle.indexOf(type) / elementCircle.length * Math.PI * 2 - Math.PI / 2;
    return [CENTER + Math.cos(angle) * RADIUS, CENTER + Math.sin(angle) * RADIUS];
}

function createArrow(winner, loser, kind) {
    const [[x1, y1], [x2, y2]] = [winner, loser].map(getPoint);
    const length = Math.hypot(x2 - x1, y2 - y1);
    const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
    const [startX, startY] = [x1 + ux * ARROW_GAP, y1 + uy * ARROW_GAP];
    const [endX, endY] = [x2 - ux * ARROW_GAP, y2 - uy * ARROW_GAP];
    const [baseX, baseY] = [endX - ux * HEAD, endY - uy * HEAD];
    const arrow = document.createElementNS(SVG, 'g');
    const line = document.createElementNS(SVG, 'path');
    const head = document.createElementNS(SVG, 'path');
    line.setAttribute('class', 'wheel-line');
    line.setAttribute('d', `M${startX} ${startY}L${baseX} ${baseY}`);
    head.setAttribute('class', 'wheel-head');
    head.setAttribute('d', `M${endX} ${endY}L${baseX - uy * HEAD * 0.7} ${baseY + ux * HEAD * 0.7}L${baseX + uy * HEAD * 0.7} ${baseY - ux * HEAD * 0.7}z`);
    arrow.dataset.kind = kind;
    arrow.append(line, head);
    return arrow;
}

function createReason(winner, loser, kind) {
    const reason = createElement('li', '', createElement('strong', '', `${describeAction(winner, loser)}.`), ` ${typeActions[winner][loser].reason}`);
    reason.dataset.kind = kind;
    return reason;
}

function select(type) {
    const { strong, weak, even } = getTypeMatchups(type);
    const pairs = [...strong.map(other => [type, other, 'strong']), ...weak.map(other => [other, type, 'weak'])];
    buttons.forEach((button, other) => {
        button.setAttribute('aria-pressed', other === type);
        button.dataset.kind = strong.includes(other) ? 'strong' : weak.includes(other) ? 'weak' : '';
    });
    arrows.replaceChildren(...pairs.map(pair => createArrow(...pair)));
    const unchanged = createElement('li', '', t('Nada muda contra: {types}.', { types: even.map(getTypeName).join(', ') }));
    unchanged.dataset.kind = 'even';
    getElement('type-reasons').replaceChildren(...pairs.map(pair => createReason(...pair)), unchanged);
}

export function setupTypeChart() {
    arrows.setAttribute('viewBox', `0 0 ${CENTER * 2} ${CENTER * 2}`);
    arrows.setAttribute('aria-hidden', 'true');
    elementCircle.forEach(type => {
        const [x, y] = getPoint(type);
        const button = createElement('button', 'wheel-element', createTypeName(type));
        button.type = 'button';
        button.querySelector('img').src = getLivingArt('elementos', type.toLowerCase());
        button.style.left = `${x / CENTER * 50}%`;
        button.style.top = `${y / CENTER * 50}%`;
        button.addEventListener('click', () => {
            select(type);
            playEffect('select');
            getTypeMatchups(type).strong.forEach(other => burst(buttons.get(other), type));
        });
        buttons.set(type, button);
    });
    getElement('type-wheel').replaceChildren(arrows, ...buttons.values());
    select(elementCircle[0]);
}
