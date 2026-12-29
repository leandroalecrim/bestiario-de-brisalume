// Keeps the game on the device through sw.js, and changes to a new version
// without interrupting anyone: by itself when the game opens, or by a button in
// the notices when the version arrives with the game already open.
import { getElement, isEmbedded } from './dom.js';

const CHECK_INTERVAL = 60 * 60 * 1000;

const button = getElement('update-game');
let newWorker = null;
let onOffer = () => {};
let isTouched = false;

function offerUpdate(worker) {
    newWorker = worker;
    button.hidden = false;
    onOffer();
}

// Reloads as soon as the new version is in charge, unless canReload says no.
function changeVersion(worker, canReload = () => true) {
    const finish = () => canReload() ? location.reload() : offerUpdate(worker);
    // Another tab may have changed it already.
    if (worker.state !== 'installed') return finish();
    worker.addEventListener('statechange', () => {
        if (worker.state === 'activated') finish();
    });
    worker.postMessage('activate');
}

// The new version may already be in charge of a page that is still the old one:
// another window changed it while this one was opening, or the browser had kept
// the old page. No event tells this, so the page asks the worker its version.
// It only offers: reloading by itself could repeat forever if they never matched.
function checkPage(worker) {
    const pageVersion = new URL(document.querySelector('script[type=module]').src).searchParams.get('v');
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data }) => {
        port1.close();
        if (data !== pageVersion) offerUpdate(worker);
    };
    worker.postMessage('version', [port2]);
}

function watch(registration) {
    const follow = worker => worker?.addEventListener('statechange', () => {
        // Without an older version in charge, this is the first download.
        if (worker.state === 'installed' && registration.active) offerUpdate(worker);
        if (worker.state === 'activated' && !newWorker) checkPage(worker);
    });
    follow(registration.installing);
    registration.addEventListener('updatefound', () => follow(registration.installing));
}

// An installed game can stay open for days, so it looks for news when it's back.
function checkOnReturn(registration) {
    let lastCheck = Date.now();
    document.addEventListener('visibilitychange', () => {
        if (document.hidden || Date.now() - lastCheck < CHECK_INTERVAL) return;
        lastCheck = Date.now();
        registration.update().catch(() => {}); // Without internet, it stays for the next time.
    });
}

// onNewVersion: called when the button shows.
export async function setupUpdates(onNewVersion) {
    onOffer = onNewVersion;
    if (isEmbedded || !('serviceWorker' in navigator)) return;
    ['pointerdown', 'keydown'].forEach(type => document.addEventListener(type, () => { isTouched = true; }, { capture: true, once: true }));
    button.addEventListener('click', () => {
        button.disabled = true;
        changeVersion(newWorker);
    });
    try {
        const registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
        watch(registration);
        checkOnReturn(registration);
        if (registration.waiting) changeVersion(registration.waiting, () => !isTouched);
        else if (registration.active) checkPage(registration.active);
    } catch (error) {
        console.warn('The game will need internet to open.', error);
    }
}
