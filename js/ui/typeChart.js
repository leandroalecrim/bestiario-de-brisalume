// The elements in the help: who each one is strong against.
import { getElement } from './dom.js';
import { createTypeName } from './typeTip.js';
import { elementCircle, getTypeMatchups } from '../Type.js';

function createEntry(type) {
    const entry = document.createElement('div');
    const name = document.createElement('dt');
    const matchups = document.createElement('dd');
    const [first, second] = getTypeMatchups(type).strong.map(createTypeName);
    name.append(createTypeName(type));
    matchups.append(first, ' e ', second);
    entry.append(name, matchups);
    return entry;
}

export function setupTypeChart() {
    getElement('type-chart').replaceChildren(...elementCircle.map(createEntry));
}
