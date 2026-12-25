// Ways to play, in the order the menu shows them. All of them share the rules
// of the lanterns in GameEngine.js. rules: what each one adds to those.
import { t } from './i18n/language.js';

export const gameModes = [
    { id: 'classic', name: t('Clássico'), rules: [], description: t('Só os duelos e os lampiões.') },
    { id: 'wind', name: t('Vento na vila'), rules: ['wind'], description: t('Um elemento ganha +20. Quem perde o duelo pode girar o vento.') },
    { id: 'keepsake', name: t('Lembrança'), rules: ['keepsake'], description: t('Quem perde o duelo deixa +30 para uma criatura da sua mão.') },
    { id: 'helpers', name: t('Mutirão'), rules: ['helpers'], description: t('Duas vezes por partida, chame mais uma criatura para o duelo.') },
    { id: 'stroll', name: t('Passeio pela vila'), rules: ['places'], description: t('O lugar muda a cada três duelos. Um elemento ganha +10 e outro perde 10.') },
    { id: 'sparks', name: t('Faíscas'), rules: ['sparks'], description: t('Cada um tem 5 faíscas. Gaste no duelo para ganhar +10 com cada uma, ou guarde para o desempate.') },
    // The last game of each chapter of the journey. The menu offers it once the chapter is complete.
    { id: 'festival', name: t('Festa'), rules: ['wind', 'keepsake', 'helpers'], description: t('Vento, lembranças e ajudantes na mesma partida.') },
    { id: 'parade', name: t('Cortejo'), rules: ['places', 'keepsake', 'helpers'], description: t('Lugares, lembranças e ajudantes na mesma partida.') },
    { id: 'serenade', name: t('Serenata'), rules: ['music', 'keepsake', 'helpers'], description: t('Música, lembranças e ajudantes na mesma partida.') }
];
// Modes that only the second and the third chapters of the journey use.
export const journeyModes = [
    { id: 'stroll-helpers', name: t('Passeio com ajudantes'), rules: ['places', 'helpers'], description: t('O lugar muda a cada três duelos. Duas vezes por partida, chame mais uma criatura para o duelo.') },
    { id: 'stroll-keepsake', name: t('Passeio com lembranças'), rules: ['places', 'keepsake'], description: t('O lugar muda a cada três duelos. Quem perde o duelo deixa +30 para uma criatura da sua mão.') },
    { id: 'band', name: t('Banda'), rules: ['music'], description: t('A cada dois duelos, a banda toca um poder. Quem vencer com ele fica com o lampião até o fim.') },
    { id: 'band-helpers', name: t('Banda com ajudantes'), rules: ['music', 'helpers'], description: t('A cada dois duelos, a banda toca um poder. Quem vencer com ele fica com o lampião até o fim. Duas vezes por partida, chame mais uma criatura para o duelo.') },
    { id: 'band-keepsake', name: t('Banda com lembranças'), rules: ['music', 'keepsake'], description: t('A cada dois duelos, a banda toca um poder. Quem vencer com ele fica com o lampião até o fim. Quem perde o duelo deixa +30 para uma criatura da sua mão.') }
];
// The modes of the events of the village (see Events.js). They aren't in the menu nor in
// the challenge of the day.
export const eventModes = [
    { id: 'gifts', name: t('Amigo secreto'), rules: ['gifts'], description: t('A cada dois duelos, cada jogador dá uma criatura de presente ao outro. O presente ganha +15 e não pode ser dado de novo.') },
    { id: 'countdown', name: t('Contagem regressiva'), rules: ['countdown'], description: t('Depois de três duelos vem um com fogos, que acende dois lampiões de uma vez: o que você usou e o par dele. Os pares são Vida e Agilidade, Força e Armadura, Magia e Vontade.'),
        basicDescription: t('Depois de três duelos vem um com fogos, que acende dois lampiões de uma vez: o que você usou e o par dele. Os pares são Força e Armadura, Magia e Vontade.') },
    { id: 'costumes', name: t('Troca de fantasias'), rules: ['costumes'], description: t('Depois de dois duelos vem um em que as criaturas trocam de fantasia: cada uma luta com o elemento da outra, e quem era fraco fica forte.') }
];
export const DEFAULT_GAME_MODE = 'classic';
// The modes the journey opens in the menu, one for each chapter.
export const prizeModes = ['festival', 'parade', 'serenade'];

// basicDescription: how a mode that names the powers is told to who only has four.
export const getMode = id => [...gameModes, ...journeyModes, ...eventModes].find(mode => mode.id === id);
export function getModeDescription(id, isBasic = false) {
    const { description, basicDescription = description } = getMode(id);
    return isBasic ? basicDescription : description;
}
export const isGameMode = id => !!getMode(id);
export const hasRule = (id, rule) => !!getMode(id)?.rules.includes(rule);
