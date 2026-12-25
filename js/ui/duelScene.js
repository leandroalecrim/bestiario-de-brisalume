// The end of a duel, told step by step: the strong element flies to the number it
// changes, the number grows or shrinks, the winner appears and its flame flies to the
// lantern. Touching the table shows the result at once.
import { elements, prefersReducedMotion } from './dom.js';
import { playEffect } from './sound.js';
import { countScores, getElementValue, hasTradedCostumes, markScoreElement, showCardNumbers, showCostumes, showTypeAction } from './log.js';
import { dressDuelCard, getLantern, markDuelElements } from './table.js';
import { burst, clearSparks, flyElement, flyFlame } from './sparks.js';
import { getRival, players } from '../GameEngine.js';

const FIRST_LOOK = 300;
// For the card with the strong element, before and after its stamp.
const ELEMENT_LOOK = 450;
const ELEMENT_FLIGHT = 650;
const ELEMENT_COUNTING = 800;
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
    const hasBonus = players.some(player => battles[player].value !== getElementValue(battles[player]));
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

    // Only one number feels the element: the one of the strong card grows, or the one of
    // the weak card shrinks. The element flies to it, so the reason is seen before the change.
    if (strong) {
        const changed = players.find(player => battles[player].source === 'type');
        const isRise = changed === strong;
        const weakCard = getCardElement(getRival(strong));
        steps.push({
            after: ELEMENT_LOOK,
            show: () => replay(getCardElement(strong), 'calling'),
            run: () => markDuelElements(strong)
        }, {
            after: ELEMENT_LOOK,
            show: () => {
                playEffect('throwElement');
                showTypeAction(types[strong], types[getRival(strong)], stats[changed], isRise);
                flyElement(types[strong], getCardElement(strong), getScore(changed), ELEMENT_FLIGHT);
            }
        }, {
            after: ELEMENT_FLIGHT,
            show: () => {
                burst(getScore(changed), types[strong]);
                if (!isRise) replay(weakCard, 'hit');
                replay(getScore(changed), isRise ? 'growing' : 'shrinking');
                playEffect(isRise ? 'numberUp' : 'numberDown');
                countScores(result, ELEMENT_COUNTING, ({ baseValue }) => baseValue, getElementValue);
            },
            run: () => markScoreElement(changed, types[strong])
        }, { after: ELEMENT_COUNTING + 200 });
    }
    // Then what the mode, the neighbour and the defence add.
    if (hasBonus) {
        const isRise = players.some(player => battles[player].value > getElementValue(battles[player]));
        steps.push({
            after: strong ? 0 : FIRST_LOOK,
            show: () => {
                playEffect(isRise ? 'numberUp' : 'numberDown');
                countScores(result, COUNTING, getElementValue, ({ value }) => value);
            }
        });
    }
    steps.push({ after: hasBonus ? COUNTING + 150 : FIRST_LOOK, run: onResult });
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
