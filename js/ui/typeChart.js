// Element chart in the menu.
import { typeChart, formatMultiplier } from '../Type.js';

const attackingTypePicker = document.getElementById('attacking-type');

function renderTypeMatchups() {
    const chart = document.getElementById('type-chart');
    chart.replaceChildren();
    for (const [defender, multiplier] of Object.entries(typeChart[attackingTypePicker.value])) {
        const entry = document.createElement('div');
        const name = document.createElement('dt');
        const value = document.createElement('dd');
        name.textContent = defender;
        value.textContent = `×${formatMultiplier(multiplier)}`;
        entry.append(name, value);
        chart.append(entry);
    }
}

export function setupTypeChart() {
    for (const type of Object.keys(typeChart)) {
        attackingTypePicker.add(new Option(type, type));
    }
    attackingTypePicker.addEventListener('change', renderTypeMatchups);
    renderTypeMatchups();
}
