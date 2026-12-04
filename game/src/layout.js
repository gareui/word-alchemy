// Where everything sits on the fixed 1280x720 playfield, and the hit tests the pointer uses. The
// renderer and the input handler share these rectangles, so a tile is clicked exactly where it is
// drawn. One job: geometry, not drawing and not rules.

export const HUD_HEIGHT = 88;

export const PANEL_LEFT = { x: 24, y: 104, w: 740, h: 592 };
export const PANEL_RIGHT = { x: 784, y: 104, w: 472, h: 592 };

export const BANK = { x: 48, y: 162, cols: 6, tileW: 104, tileH: 52, gapX: 10, gapY: 9, rows: 5 };
export const FORGED = { x: 48, y: 512, cols: 6, tileW: 104, tileH: 38, gapX: 10, gapY: 6, rows: 3 };

export const SLOTS = [
  { x: 862, y: 184, w: 140, h: 104 },
  { x: 1042, y: 184, w: 140, h: 104 },
];

export const BUTTONS = {
  play: { x: 460, y: 430, w: 360, h: 68 },
  howto: { x: 460, y: 514, w: 360, h: 60 },
  forge: { x: 880, y: 308, w: 280, h: 64 },
  hint: { x: 1012, y: 20, w: 120, h: 46 },
  mute: { x: 1148, y: 20, w: 46, h: 46 },
  help: { x: 1210, y: 20, w: 46, h: 46 },
  howtoBack: { x: 1016, y: 92, w: 104, h: 46 },
  howtoPlay: { x: 160, y: 574, w: 220, h: 58 },
  playAgain: { x: 540, y: 540, w: 200, h: 60 },
};

export function baseTileRect(index) {
  const col = index % BANK.cols;
  const row = Math.floor(index / BANK.cols);
  return {
    x: BANK.x + col * (BANK.tileW + BANK.gapX),
    y: BANK.y + row * (BANK.tileH + BANK.gapY),
    w: BANK.tileW,
    h: BANK.tileH,
  };
}

export function forgedTileRect(index) {
  const col = index % FORGED.cols;
  const row = Math.floor(index / FORGED.cols);
  return {
    x: FORGED.x + col * (FORGED.tileW + FORGED.gapX),
    y: FORGED.y + row * (FORGED.tileH + FORGED.gapY),
    w: FORGED.tileW,
    h: FORGED.tileH,
  };
}

export function inRect(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

/**
 * What is under the pointer on this screen: a button by id, a bank tile or forged tile by index, a
 * cauldron slot by index, or null. `screen` is the current screen name and `forgedCount` how many
 * forged words are in the bank, which is how many forged tiles are drawn.
 */
export function hitTest(point, screen, forgedCount) {
  if (screen === 'title') {
    if (inRect(point, BUTTONS.play)) return { type: 'button', id: 'play' };
    if (inRect(point, BUTTONS.howto)) return { type: 'button', id: 'howto' };
    return null;
  }
  if (screen === 'howto') {
    if (inRect(point, BUTTONS.howtoBack)) return { type: 'button', id: 'howtoBack' };
    if (inRect(point, BUTTONS.howtoPlay)) return { type: 'button', id: 'play' };
    return null;
  }
  if (screen === 'win' || screen === 'lose') {
    if (inRect(point, BUTTONS.playAgain)) return { type: 'button', id: 'playAgain' };
    return null;
  }
  if (screen === 'play') {
    for (const id of ['hint', 'mute', 'help', 'forge']) {
      if (inRect(point, BUTTONS[id])) return { type: 'button', id };
    }
    for (let slot = 0; slot < SLOTS.length; slot += 1) {
      if (inRect(point, SLOTS[slot])) return { type: 'slot', slot };
    }
    for (let index = 0; index < forgedCount; index += 1) {
      if (inRect(point, forgedTileRect(index))) return { type: 'forged', index };
    }
    for (let index = 0; index < 28; index += 1) {
      if (inRect(point, baseTileRect(index))) return { type: 'base', index };
    }
  }
  return null;
}
