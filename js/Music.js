// The music of the third chapter of the journey and of the "Serenata" mode. The band
// plays for one lantern at a time, two duels each. Who wins with that power keeps its
// lantern until the end of the game.
import { stats } from './Stat.js';

export const DUELS_PER_SONG = 2;

// The songs of a game: every one of its powers once, in the order the band plays them.
export const areValidSongs = (songs, powers = stats) => Array.isArray(songs) && songs.length === powers.length &&
    new Set(songs).size === powers.length && songs.every(stat => powers.includes(stat));
