// The neighbours of the village. You choose one before a game, and it helps you once in it,
// in a duel of your choice. No DOM. The opponent has none. In the code they aren't "helpers",
// which are the creatures of the "Mutirão" mode (Helper.js).
import { t } from './i18n/language.js';

// Added to your creature in the duel of the snack.
export const SNACK_BONUS = 15;

// short: what the button on the table says. help: what the neighbour does. The ids are
// saved with the game.
export const neighbors = [
    {
        id: 'snack', name: t('Dona Quitute'), short: t('+{bonus} neste duelo', { bonus: SNACK_BONUS }),
        help: t('Dá um lanche: a sua criatura ganha +{bonus} em um duelo.', { bonus: SNACK_BONUS })
    },
    {
        id: 'mail', name: t('Seu Carimbo'), short: t('Trocar a mão'),
        help: t('Leva as cartas da sua mão e entrega outras do seu baralho.')
    },
    {
        id: 'spyglass', name: t('Tia Luneta'), short: t('Espiar a carta'),
        help: t('Espia a carta fechada do oponente antes de você responder.')
    },
    {
        id: 'umbrella', name: t('Vovô Toró'), short: t('Proteger os lampiões'),
        help: t('Abre o guarda-chuva: se você perder o duelo, nenhum lampião muda.')
    }
];

export const getNeighbor = id => neighbors.find(neighbor => neighbor.id === id);
