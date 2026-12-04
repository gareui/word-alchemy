// The alchemy table: two ingredient words in, one real English compound out. Every result is a
// single-word compound; multi-word phrases are deliberately absent. Gen-2 recipes forge a word from
// two earlier results and pay a large bonus.
import { SCORE } from './config.js';

export const RECIPES = [
  // Gen-1: base words only.
  { a: 'SUN', b: 'FLOWER', result: 'SUNFLOWER', gen: 1 },
  { a: 'SUN', b: 'FISH', result: 'SUNFISH', gen: 1 },
  { a: 'SUN', b: 'LIGHT', result: 'SUNLIGHT', gen: 1 },
  { a: 'MOON', b: 'FISH', result: 'MOONFISH', gen: 1 },
  { a: 'MOON', b: 'LIGHT', result: 'MOONLIGHT', gen: 1 },
  { a: 'STAR', b: 'FISH', result: 'STARFISH', gen: 1 },
  { a: 'STAR', b: 'LIGHT', result: 'STARLIGHT', gen: 1 },
  { a: 'FIRE', b: 'FLY', result: 'FIREFLY', gen: 1 },
  { a: 'FIRE', b: 'BALL', result: 'FIREBALL', gen: 1 },
  { a: 'FIRE', b: 'WORK', result: 'FIREWORK', gen: 1 },
  { a: 'FIRE', b: 'HOUSE', result: 'FIREHOUSE', gen: 1 },
  { a: 'FIRE', b: 'MAN', result: 'FIREMAN', gen: 1 },
  { a: 'WATER', b: 'FALL', result: 'WATERFALL', gen: 1 },
  { a: 'WATER', b: 'MAN', result: 'WATERMAN', gen: 1 },
  { a: 'RAIN', b: 'BOW', result: 'RAINBOW', gen: 1 },
  { a: 'RAIN', b: 'FALL', result: 'RAINFALL', gen: 1 },
  { a: 'SNOW', b: 'BALL', result: 'SNOWBALL', gen: 1 },
  { a: 'SNOW', b: 'MAN', result: 'SNOWMAN', gen: 1 },
  { a: 'SNOW', b: 'FALL', result: 'SNOWFALL', gen: 1 },
  { a: 'SEA', b: 'STAR', result: 'SEASTAR', gen: 1 },
  { a: 'SEA', b: 'HORSE', result: 'SEAHORSE', gen: 1 },
  { a: 'SEA', b: 'MAN', result: 'SEAMAN', gen: 1 },
  { a: 'BOOK', b: 'SHOP', result: 'BOOKSHOP', gen: 1 },
  { a: 'HAND', b: 'BALL', result: 'HANDBALL', gen: 1 },
  { a: 'HAND', b: 'BOOK', result: 'HANDBOOK', gen: 1 },
  { a: 'HEAD', b: 'LIGHT', result: 'HEADLIGHT', gen: 1 },
  { a: 'HEAD', b: 'MAN', result: 'HEADMAN', gen: 1 },
  { a: 'FOOT', b: 'BALL', result: 'FOOTBALL', gen: 1 },
  { a: 'FOOT', b: 'MAN', result: 'FOOTMAN', gen: 1 },
  { a: 'FOOT', b: 'WORK', result: 'FOOTWORK', gen: 1 },
  { a: 'BLACK', b: 'BERRY', result: 'BLACKBERRY', gen: 1 },
  { a: 'BUTTER', b: 'FLY', result: 'BUTTERFLY', gen: 1 },
  { a: 'HONEY', b: 'MOON', result: 'HONEYMOON', gen: 1 },
  { a: 'WORK', b: 'SHOP', result: 'WORKSHOP', gen: 1 },
  { a: 'WORK', b: 'HOUSE', result: 'WORKHOUSE', gen: 1 },
  { a: 'WORK', b: 'MAN', result: 'WORKMAN', gen: 1 },
  { a: 'SHOP', b: 'MAN', result: 'SHOPMAN', gen: 1 },
  { a: 'HOUSE', b: 'FLY', result: 'HOUSEFLY', gen: 1 },
  { a: 'HOUSE', b: 'WORK', result: 'HOUSEWORK', gen: 1 },
  { a: 'HOUSE', b: 'MAN', result: 'HOUSEMAN', gen: 1 },
  { a: 'HORSE', b: 'FLY', result: 'HORSEFLY', gen: 1 },
  { a: 'HORSE', b: 'MAN', result: 'HORSEMAN', gen: 1 },
  { a: 'FLY', b: 'MAN', result: 'FLYMAN', gen: 1 },
  { a: 'BOW', b: 'MAN', result: 'BOWMAN', gen: 1 },
  { a: 'LIGHT', b: 'HOUSE', result: 'LIGHTHOUSE', gen: 1 },
  // Gen-2: a forged word plus a base word, the Master Forge.
  { a: 'BUTTERFLY', b: 'FISH', result: 'BUTTERFLYFISH', gen: 2 },
];

/** `SUN` and `FLOWER` and `FLOWER` and `SUN` both key to `FLOWER+SUN`. */
export function recipeKey(a, b) {
  return a < b ? `${a}+${b}` : `${b}+${a}`;
}

const INDEX = new Map();
for (const recipe of RECIPES) {
  INDEX.set(recipeKey(recipe.a, recipe.b), { ...recipe, points: recipe.gen === 2 ? SCORE.gen2 : SCORE.gen1 });
}

export function findRecipe(a, b) {
  return INDEX.get(recipeKey(a, b)) ?? null;
}
