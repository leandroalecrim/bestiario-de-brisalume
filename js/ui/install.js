// The button that installs the game as an app. Chrome and Edge have a question
// of their own. On the iPhone and the iPad only the player can install, so the
// button explains how, and helps to take the progress to the installed game.
import { getElement } from './dom.js';
import { playEffect } from './sound.js';
import { openGuideDialog } from './tutorial.js';
import { exportProgress, importProgress } from '../Progress.js';

const button = getElement('install-app');
const isInstalled = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// The iPad says it's a Mac, but no Mac has a touch screen.
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let installPrompt = null;

const close = { label: 'Fechar', onClick: () => {} };

function showButton(label, onClick) {
    button.innerText = label;
    button.onclick = () => {
        playEffect('select');
        onClick();
    };
    button.hidden = false;
}

async function install() {
    const prompt = installPrompt;
    // Each prompt can be shown only once. After a refusal, the browser may send another.
    installPrompt = null;
    button.hidden = true;
    await prompt.prompt();
}

function explainInstall(hasProgress) {
    const steps = 'Toque em Compartilhar (em alguns aparelhos, fica dentro dos três pontinhos) e em Adicionar à Tela de Início.';
    const progress = ' O aplicativo começa vazio: copie o seu progresso agora e cole quando ele abrir.';
    openGuideDialog({
        title: 'Brisalume na tela de início',
        text: steps + (hasProgress ? progress : ''),
        actions: hasProgress ? [{ label: 'Copiar meu progresso', onClick: copyProgress }, close] : [close]
    });
}

async function copyProgress() {
    try {
        await navigator.clipboard.writeText(exportProgress(localStorage));
        openGuideDialog({
            title: 'Progresso copiado!',
            text: 'Agora toque em Compartilhar e em Adicionar à Tela de Início. Abra o jogo por lá e escolha Trazer meu progresso, sem copiar outra coisa antes.',
            actions: [close]
        });
    } catch {
        openGuideDialog({ title: 'Não deu para copiar', text: 'O navegador não deixou copiar o progresso. Tente de novo.', actions: [{ label: 'Tentar de novo', onClick: copyProgress }, close] });
    }
}

async function bringProgress() {
    let text = '';
    try {
        text = await navigator.clipboard.readText();
    } catch {
        // Refusing to paste is the same as having nothing to paste.
    }
    if (importProgress(localStorage, text)) {
        location.reload();
        return;
    }
    openGuideDialog({
        title: 'Não achei o seu progresso',
        text: 'Abra o jogo no Safari, abra a Ajuda, toque em Instalar e em Copiar meu progresso. Depois volte aqui e tente de novo. Se o aparelho perguntar, permita colar.',
        actions: [{ label: 'Tentar de novo', onClick: bringProgress }, close]
    });
}

function offerProgress() {
    openGuideDialog({
        title: 'Trazer o seu progresso?',
        text: 'Ele vem do jogo no Safari, depois de copiado por lá, e substitui tudo o que está salvo aqui.',
        actions: [{ label: 'Trazer meu progresso', onClick: bringProgress }, close]
    });
}

// The first time in the installed game of an iPhone or iPad. onSkip: what comes
// next for who is new. Returns whether it asked.
export function welcomeToApp(onSkip) {
    if (!isInstalled || !isApple) return false;
    openGuideDialog({
        title: 'Já jogava no Safari?',
        text: 'Traga as suas criaturas, conquistas e partidas para cá. Antes, no Safari, abra a Ajuda, toque em Instalar e em Copiar meu progresso.',
        actions: [{ label: 'Trazer meu progresso', onClick: bringProgress }, { label: 'Começar do zero', onClick: onSkip }],
        dismiss: onSkip
    });
    return true;
}

// hasProgress(): whether there is something saved.
export function setupInstall(hasProgress) {
    if (isInstalled) {
        // Asks the browser not to erase the saved data when the device is full.
        navigator.storage?.persist?.().catch(() => {});
        if (isApple) showButton('Trazer progresso', offerProgress);
        return;
    }
    if (isApple) {
        showButton('Instalar', () => explainInstall(hasProgress()));
        return;
    }
    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        installPrompt = event;
        showButton('Instalar', install);
    });
    window.addEventListener('appinstalled', () => { button.hidden = true; });
}
