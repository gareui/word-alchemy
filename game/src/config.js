// Every tuning number, word and colour in one place. The playfield is a fixed 1280x720 logical
// area the renderer scales to the window, so no rule or position depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const ROUND = {
  seconds: 180,
  goal: 15,
  hints: 3,
};

export const SCORE = {
  gen1: 100,
  gen2: 500,
  streak: 10,
  fail: 10,
  timeBonusPerSecond: 5,
};

/** The 28 words every player starts with, in tile order. Forged words join them. */
export const BASE_WORDS = [
  'SUN', 'MOON', 'STAR', 'FIRE', 'WATER', 'RAIN', 'SNOW', 'SEA',
  'BOOK', 'HAND', 'HEAD', 'FOOT', 'BLACK', 'BUTTER', 'HONEY', 'BERRY',
  'FLY', 'FISH', 'BALL', 'FLOWER', 'LIGHT', 'FALL', 'BOW', 'MAN',
  'SHOP', 'WORK', 'HOUSE', 'HORSE',
];

export const PALETTE = {
  backdrop: '#100d1a',
  backdropGlow: '#241b3d',
  panel: '#1c1730',
  panelEdge: '#3a2f5c',
  panelDeep: '#151124',
  tile: '#2a2346',
  tileHover: '#352c58',
  tileEdge: '#4a3c73',
  tileText: '#f2ecff',
  forgedTile: '#3b2d1c',
  forgedEdge: '#c79a44',
  forgedText: '#ffe6ad',
  gold: '#f6c453',
  goldDeep: '#d9a12f',
  violet: '#9b87e8',
  cauldron: '#0e2b26',
  cauldronEdge: '#2f7a68',
  brew: '#5fe3b5',
  success: '#7df0a8',
  danger: '#ff7272',
  hint: '#8fd3ff',
  text: '#f4eefc',
  muted: '#a89ec6',
  dim: '#6f6590',
  slot: '#191430',
  button: '#f6c453',
  buttonText: '#241a08',
  secondary: '#2c2449',
  secondaryText: '#e7ddff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** localStorage key for the best score kept between visits. */
export const BEST_KEY = 'word-alchemy.best';
