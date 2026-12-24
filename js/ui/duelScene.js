// The end of a duel, told step by step: the element of one card reaches the
// other, the numbers change, the winner appears and its flame flies to the
// lantern. Touching the table shows the result at once.
import { elements, prefersReducedMotion } from './dom.js';
import { playEffect } from './sound.js';
import { countScores, hasTradedCostumes, showCardNumbers, showCostumes, showTypeAction } from './log.js';
import { dressDuelCard, getLantern } from './table.js';
import { burst, clearSparks, flyElement, flyFlame } from './sparks.js';
import { getRival, players } from '../GameEngine.js';

const FIRST_LOOK = 300;
const ELEMENT_FLIGHT = 450;
const COSTUME_FLIGHT = 600;
const COSTUME_LOOK = 500;
const COUNTING = 500;
const FLAME_FLIGHT = 500;

const getCardElement = player => player === 'you' ? elements.yourCard : elements.opponentCard;
const getScore = player => (player === 'you' ? elements.yourScore : elements.opponentScore).firstElementChild;

// The steps still to come: { after, show, run }. show only decorates, so it is
// left out when the scene is skipped; run always happens.
let pending = [];

// The player whose element beats the other one, when that changed a number.
export function getStrongPlayer({ battles }) {
    const changed = players.find(player => battles[player].source === 'type');
    if (!changed) return null;
    return battles[changed].multiplier > 1 ? changed : getRival(changed);
}

function replay(element, className) {
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
}

function getSteps(result, { onResult, onLanterns, onEnd }) {
    const { winner, battles, elements: types, stats, lantern, second } = result;
    const strong = getStrongPlayer(result);
    const isChanged = players.some(player => battles[player].value !== battles[player].baseValue);
    const lit = [lantern, second?.lantern].filter(Boolean);
    const steps = [];

    if (hasTradedCostumes(result)) {
        steps.push({
            after: FIRST_LOOK,
            show: () => {
                playEffect('tradeCostumes');
                showCostumes();
                players.forEach(player => flyElement(types[player], getCardElement(getRival(player)), getCardElement(player), COSTUME_FLIGHT));
            }
        }, {
            after: COSTUME_FLIGHT,
            show: () => players.forEach(player => burst(getCardElement(player), types[player])),
            run: () => players.forEach(player => dressDuelCard(player, types[player]))
        }, { after: COSTUME_LOOK });
    }

    if (strong) {
        const [from, to] = [strong, getRival(strong)].map(getCardElement);
        steps.push({
            after: FIRST_LOOK,
            show: () => {
                playEffect('throwElement');
                flyElement(types[strong], from, to, ELEMENT_FLIGHT);
            }
        }, {
            after: ELEMENT_FLIGHT,
            show: () => {
                burst(to, types[strong]);
                replay(to, 'hit');
                showTypeAction(types[strong], types[getRival(strong)]);
            }
        });
    }
    if (isChanged) {
        const isRise = players.some(player => battles[player].value > battles[player].baseValue);
        steps.push({
            after: strong ? 0 : FIRST_LOOK,
            show: () => {
                playEffect(isRise ? 'numberUp' : 'numberDown');
                countScores(result, COUNTING);
            }
        });
    }
    steps.push({ after: isChanged ? COUNTING + 150 : FIRST_LOOK, run: onResult });
    if (winner) {
        const targets = (lit.length ? lit : [stats[winner]]).map(getLantern);
        steps.push(lit.length
            ? { after: 350, show: () => targets.forEach(target => flyFlame(winner, getScore(winner), target, FLAME_FLIGHT)) }
            : { after: 350, show: () => targets.forEach(target => replay(target, 'already')) });
        steps.push({
            after: FLAME_FLIGHT,
            show: () => { if (lit.length) targets.forEach(target => burst(target, winner)); },
            run: onLanterns
        });
    }
    steps.push({ after: 300, run: onEnd });
    return steps;
}

export function stopDuelScene() {
    pending = [];
    clearSparks();
    elements.table.querySelector('.round-summary').removeAttribute('aria-busy');
}

function skipDuelScene() {
    const steps = pending;
    stopDuelScene();
    steps.forEach(({ run }) => run?.());
}

// schedule runs a callback later and is cancelled with the game's other timers.
export function playDuelScene(result, schedule, callbacks) {
    pending = getSteps(result, { ...callbacks, onEnd: () => {
        elements.table.querySelector('.round-summary').removeAttribute('aria-busy');
        callbacks.onEnd();
    } });
    showCardNumbers(result);
    if (prefersReducedMotion()) {
        skipDuelScene();
        return;
    }
    // The numbers on their way aren't read aloud, only the result.
    elements.table.querySelector('.round-summary').setAttribute('aria-busy', 'true');
    const scheduleNext = () => {
        if (!pending.length) return;
        schedule(() => {
            const step = pending.shift();
            // The scene was skipped.
            if (!step) return;
            step.show?.();
            step.run?.();
            scheduleNext();
        }, pending[0].after);
    };
    scheduleNext();
}

export function setupDuelScene() {
    elements.table.addEventListener('click', event => {
        if (pending.length && !event.target.closest('button')) skipDuelScene();
    });
}
