// The button that installs the game as an app. Chrome and Edge have a question
// of their own. On the iPhone and the iPad only the player can install, so the
// button explains how, and helps to take the progress to the installed game.
import { t } from '../i18n/language.js';
import { getElement, isEmbedded } from './dom.js';
import { playEffect } from './sound.js';
import { openGuideDialog } from './tutorial.js';
import { exportProgress, importProgress } from '../Progress.js';
import { storage } from '../storage.js';

const button = getElement('install-app');
const isInstalled = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// The iPad says it's a Mac, but no Mac has a touch screen.
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let installPrompt = null;

const close = { label: t('Fechar'), onClick: () => {} };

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
    const steps = t('Toque em Compartilhar (em alguns aparelhos, fica dentro dos três pontinhos) e em Adicionar à Tela de Início.');
    const progress = t('O aplicativo começa vazio: copie o seu progresso agora e cole quando ele abrir.');
    openGuideDialog({
        title: t('Brisalume na tela de início'),
        text: hasProgress ? `${steps} ${progress}` : steps,
        actions: hasProgress ? [{ label: t('Copiar meu progresso'), onClick: copyProgress }, close] : [close]
    });
}

async function copyProgress() {
    try {
        await navigator.clipboard.writeText(exportProgress(storage));
        openGuideDialog({
            title: t('Progresso copiado!'),
            text: t('Agora toque em Compartilhar e em Adicionar à Tela de Início. Abra o jogo por lá e escolha Trazer meu progresso, sem copiar outra coisa antes.'),
            actions: [close]
        });
    } catch {
        openGuideDialog({ title: t('Não deu para copiar'), text: t('O navegador não deixou copiar o progresso. Tente de novo.'), actions: [{ label: t('Tentar de novo'), onClick: copyProgress }, close] });
    }
}

async function bringProgress() {
    let text = '';
    try {
        text = await navigator.clipboard.readText();
    } catch {
        // Refusing to paste is the same as having nothing to paste.
    }
    if (importProgress(storage, text)) {
        location.reload();
        return;
    }
    openGuideDialog({
        title: t('Não achei o seu progresso'),
        text: t('Abra o jogo no Safari, abra a Ajuda, toque em Instalar e em Copiar meu progresso. Depois volte aqui e tente de novo. Se o aparelho perguntar, permita colar.'),
        actions: [{ label: t('Tentar de novo'), onClick: bringProgress }, close]
    });
}

function offerProgress() {
    openGuideDialog({
        title: t('Trazer o seu progresso?'),
        text: t('Ele vem do jogo no Safari, depois de copiado por lá, e substitui tudo o que está salvo aqui.'),
        actions: [{ label: t('Trazer meu progresso'), onClick: bringProgress }, close]
    });
}

// The first time in the installed game of an iPhone or iPad. onSkip: what comes
// next for who is new. Returns whether it asked.
export function welcomeToApp(onSkip) {
    if (!isInstalled || !isApple) return false;
    openGuideDialog({
        title: t('Já jogava no Safari?'),
        text: t('Traga as suas criaturas, conquistas e partidas para cá. Antes, no Safari, abra a Ajuda, toque em Instalar e em Copiar meu progresso.'),
        actions: [{ label: t('Trazer meu progresso'), onClick: bringProgress }, { label: t('Começar do zero'), onClick: onSkip }],
        dismiss: onSkip
    });
    return true;
}

// hasProgress(): whether there is something saved.
export function setupInstall(hasProgress) {
    if (isEmbedded) return;
    if (isInstalled) {
        // Asks the browser not to erase the saved data when the device is full.
        navigator.storage?.persist?.().catch(() => {});
        if (isApple) showButton(t('Trazer progresso'), offerProgress);
        return;
    }
    if (isApple) {
        showButton(t('Instalar'), () => explainInstall(hasProgress()));
        return;
    }
    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        installPrompt = event;
        showButton(t('Instalar'), install);
    });
    window.addEventListener('appinstalled', () => { button.hidden = true; });
}
