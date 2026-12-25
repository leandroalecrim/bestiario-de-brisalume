// The sparks of the "Faíscas" mode. Each player starts with a few and can spend any of
// them in a duel to make its creature stronger. In a final tie, who saved more wins. The
// pieces that fly over the table are another thing (js/ui/sparks.js).

// Sparks each player has for the whole game.
export const SPARKS = 5;
// What each one adds to the creature's value.
export const SPARK_BONUS = 10;

export const getSparkBonus = spent => spent * SPARK_BONUS;
