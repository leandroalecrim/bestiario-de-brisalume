// Ways to play, in the order the menu shows them. All of them share the rules
// of the lanterns in GameEngine.js. rules: what each one adds to those.
import { t } from './i18n/language.js';

export const gameModes = [
    { id: 'classic', name: t('Clássico'), rules: [], description: t('Só os duelos e os seis lampiões.') },
    { id: 'wind', name: t('Vento na vila'), rules: ['wind'], description: t('Um elemento ganha +20. Quem perde o duelo pode girar o vento.') },
    { id: 'keepsake', name: t('Lembrança'), rules: ['keepsake'], description: t('Quem perde o duelo deixa +30 para uma criatura da sua mão.') },
    { id: 'helpers', name: t('Mutirão'), rules: ['helpers'], description: t('Duas vezes por partida, chame mais uma criatura para o duelo.') },
    { id: 'stroll', name: t('Passeio pela vila'), rules: ['places'], description: t('O lugar muda a cada três duelos. Um elemento ganha +10 e outro perde 10.') },
    // The last game of each chapter of the journey. The menu offers it once the chapter is complete.
    { id: 'festival', name: t('Festa'), rules: ['wind', 'keepsake', 'helpers'], description: t('Vento, lembranças e ajudantes na mesma partida.') },
    { id: 'parade', name: t('Cortejo'), rules: ['places', 'keepsake', 'helpers'], description: t('Lugares, lembranças e ajudantes na mesma partida.') }
];
// Modes that only the second chapter of the journey uses.
export const journeyModes = [
    { id: 'stroll-helpers', name: t('Passeio com ajudantes'), rules: ['places', 'helpers'], description: t('O lugar muda a cada três duelos. Duas vezes por partida, chame mais uma criatura para o duelo.') },
    { id: 'stroll-keepsake', name: t('Passeio com lembranças'), rules: ['places', 'keepsake'], description: t('O lugar muda a cada três duelos. Quem perde o duelo deixa +30 para uma criatura da sua mão.') }
];
// The modes of the events of the village (see Events.js). They aren't in the menu nor in
// the challenge of the day.
export const eventModes = [
    { id: 'gifts', name: t('Amigo secreto'), rules: ['gifts'], description: t('A cada dois duelos, cada jogador dá uma criatura de presente ao outro. O presente ganha +15 e não pode ser dado de novo.') },
    { id: 'countdown', name: t('Contagem regressiva'), rules: ['countdown'], description: t('Depois de três duelos vem um com fogos, que acende dois lampiões de uma vez: o que você usou e o par dele. Os pares são Vida e Agilidade, Força e Armadura, Magia e Vontade.') }
];
export const DEFAULT_GAME_MODE = 'classic';
// The modes the journey opens in the menu, one for each chapter.
export const prizeModes = ['festival', 'parade'];

export const getMode = id => [...gameModes, ...journeyModes, ...eventModes].find(mode => mode.id === id);
export const isGameMode = id => !!getMode(id);
export const hasRule = (id, rule) => !!getMode(id)?.rules.includes(rule);
