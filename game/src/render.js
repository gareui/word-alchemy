// Drawing only: the world's state and the current screen in, pixels out. The fixed 1280x720
// playfield is scaled to fit the window and centred. Every panel, tile, button, icon and particle
// is drawn with the canvas API: no images, no fonts loaded, no network. The alchemy look is a dark
// violet field, brass edges and a green brewing glow.
import { BASE_WORDS, FIELD, FONT, PALETTE, ROUND, SCORE } from './config.js';
import {
  BANK,
  BUTTONS,
  FORGED,
  HUD_HEIGHT,
  PANEL_LEFT,
  PANEL_RIGHT,
  SLOTS,
  baseTileRect,
  forgedTileRect,
} from './layout.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_HOWTO = 'howto';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

function roundRect(context, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

function easeOut(value) {
  return 1 - (1 - value) ** 3;
}

function timeLabel(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return `${minutes}:${rest < 10 ? '0' : ''}${rest}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, ratio: 1 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
    view.ratio = ratio;
  }

  /** CSS client coordinates to the fixed playfield; the inverse of the draw transform. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - view.x) / view.scale,
      y: (clientY - rect.top - view.y) / view.scale,
    };
  }

  function font(size, weight) {
    const key = `${weight} ${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight} ${size}px ${FONT}`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align = 'left', weight = '400', spacing = '0px') {
    context.font = font(size, weight);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.letterSpacing = spacing;
    context.fillText(value, x, y);
    context.letterSpacing = '0px';
  }

  function label(value, x, y, color = PALETTE.muted) {
    text(value, x, y, 12, color, 'left', '700', '1.6px');
  }

  /** Long text wrapped to `maxWidth`, one line per line of the result. */
  function wrap(value, maxWidth, size, weight) {
    context.font = font(size, weight);
    const words = value.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const next = line === '' ? word : `${line} ${word}`;
      if (context.measureText(next).width > maxWidth && line !== '') {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line !== '') lines.push(line);
    return lines;
  }

  function panel(rect, fill = PALETTE.panel, edge = PALETTE.panelEdge) {
    roundRect(context, rect.x, rect.y, rect.w, rect.h, 18);
    context.fillStyle = fill;
    context.fill();
    context.strokeStyle = edge;
    context.lineWidth = 1.5;
    context.stroke();
  }

  function drawBackdrop(time) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, '#1a1330');
    gradient.addColorStop(0.55, PALETTE.backdrop);
    gradient.addColorStop(1, '#0b0913');
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    const glow = context.createRadialGradient(1000, 250, 20, 1000, 250, 500);
    glow.addColorStop(0, 'rgba(95, 227, 181, 0.12)');
    glow.addColorStop(0.5, 'rgba(95, 227, 181, 0.04)');
    glow.addColorStop(1, 'rgba(95, 227, 181, 0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    const violet = context.createRadialGradient(260, 620, 20, 260, 620, 520);
    violet.addColorStop(0, 'rgba(155, 135, 232, 0.12)');
    violet.addColorStop(1, 'rgba(155, 135, 232, 0)');
    context.fillStyle = violet;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    for (let index = 0; index < 34; index += 1) {
      const x = (index * 361 + 83) % FIELD.width;
      const y = (index * 197 + 41) % FIELD.height;
      const radius = 0.8 + (index % 4) * 0.5;
      context.globalAlpha = 0.1 + 0.07 * Math.sin(time * 0.8 + index * 1.7);
      context.fillStyle = index % 5 === 0 ? PALETTE.gold : PALETTE.violet;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawAlchemyRing(time) {
    context.save();
    context.translate(640, 226);
    context.rotate(time * 0.06);
    context.strokeStyle = 'rgba(246, 196, 83, 0.16)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(0, 0, 232, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = 'rgba(155, 135, 232, 0.2)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(0, 0, 252, 0.3, 1.7);
    context.stroke();
    context.beginPath();
    context.arc(0, 0, 252, 3.4, 4.1);
    context.stroke();
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2;
      context.fillStyle = 'rgba(246, 196, 83, 0.25)';
      context.beginPath();
      context.arc(Math.cos(angle) * 232, Math.sin(angle) * 232, 3, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function drawTile(word, rect, options = {}) {
    const {
      tone = 'base',
      selected = false,
      hovered = false,
      highlighted = false,
      small = false,
      dimmed = false,
    } = options;
    const forged = tone === 'forged';
    roundRect(context, rect.x, rect.y, rect.w, rect.h, 10);
    context.fillStyle = forged
      ? PALETTE.forgedTile
      : selected
        ? '#3c3166'
        : hovered
          ? PALETTE.tileHover
          : PALETTE.tile;
    context.fill();
    if (highlighted) {
      const pulse = 0.65 + 0.35 * Math.sin(performance.now() / 130);
      context.save();
      context.shadowColor = PALETTE.hint;
      context.shadowBlur = 16 + 8 * pulse;
      context.strokeStyle = PALETTE.hint;
      context.lineWidth = 3;
      context.stroke();
      context.restore();
    } else {
      context.strokeStyle = selected
        ? PALETTE.gold
        : forged
          ? 'rgba(199, 154, 68, 0.75)'
          : hovered
            ? PALETTE.violet
            : PALETTE.tileEdge;
      context.lineWidth = selected ? 2.5 : 1.5;
      context.stroke();
    }

    const maxTextWidth = rect.w - 16;
    let size = small ? 16 : 20;
    context.font = font(size, '700');
    while (context.measureText(word).width > maxTextWidth && size > 10) {
      size -= 1;
      context.font = font(size, '700');
    }
    context.fillStyle = dimmed ? PALETTE.dim : forged ? PALETTE.forgedText : PALETTE.tileText;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(word, rect.x + rect.w / 2, rect.y + rect.h / 2 + (small ? 0.5 : 1));

    if (selected) {
      context.fillStyle = PALETTE.gold;
      context.beginPath();
      context.arc(rect.x + rect.w - 11, rect.y + 11, 5, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawButton(button, title, options = {}) {
    const { variant = 'primary', hovered = false, disabled = false, size = 24 } = options;
    const primary = variant === 'primary';
    roundRect(context, button.x, button.y, button.w, button.h, 13);
    if (primary) {
      const gradient = context.createLinearGradient(0, button.y, 0, button.y + button.h);
      gradient.addColorStop(0, hovered ? '#ffd97a' : '#f9cf6a');
      gradient.addColorStop(1, hovered ? '#f0b437' : PALETTE.goldDeep);
      context.fillStyle = disabled ? '#5a4a2a' : gradient;
      if (!disabled && hovered) {
        context.save();
        context.shadowColor = 'rgba(246, 196, 83, 0.45)';
        context.shadowBlur = 22;
        context.fill();
        context.restore();
      } else {
        context.fill();
      }
      text(title, button.x + button.w / 2, button.y + button.h / 2 + size * 0.36, size, disabled ? '#9a8a68' : PALETTE.buttonText, 'center', '800', '1px');
    } else {
      context.fillStyle = hovered ? '#372c58' : PALETTE.secondary;
      context.fill();
      context.strokeStyle = hovered ? PALETTE.violet : '#453a6b';
      context.lineWidth = 1.5;
      context.stroke();
      text(title, button.x + button.w / 2, button.y + button.h / 2 + size * 0.36, size, PALETTE.secondaryText, 'center', '700', '0.5px');
    }
  }

  function buttonHovered(ui, id) {
    return ui.hover !== null && ui.hover.type === 'button' && ui.hover.id === id;
  }

  function drawSpeakerIcon(cx, cy, muted) {
    context.strokeStyle = muted ? PALETTE.dim : PALETTE.text;
    context.fillStyle = muted ? PALETTE.dim : PALETTE.text;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(cx - 9, cy - 5);
    context.lineTo(cx - 4, cy - 5);
    context.lineTo(cx + 2, cy - 10);
    context.lineTo(cx + 2, cy + 10);
    context.lineTo(cx - 4, cy + 5);
    context.lineTo(cx - 9, cy + 5);
    context.closePath();
    context.fill();
    if (muted) {
      context.strokeStyle = PALETTE.danger;
      context.lineWidth = 2.5;
      context.beginPath();
      context.moveTo(cx - 12, cy - 11);
      context.lineTo(cx + 12, cy + 11);
      context.stroke();
    } else {
      context.strokeStyle = PALETTE.text;
      context.beginPath();
      context.arc(cx + 2, cy, 8, -0.9, 0.9);
      context.stroke();
    }
  }

  function drawHud(state, ui) {
    context.fillStyle = 'rgba(20, 15, 36, 0.92)';
    context.fillRect(0, 0, FIELD.width, HUD_HEIGHT);
    context.fillStyle = 'rgba(246, 196, 83, 0.28)';
    context.fillRect(0, HUD_HEIGHT - 2, FIELD.width, 2);

    label('SCORE', 28, 40);
    text(String(state.score), 28, 70, 26, PALETTE.gold, 'left', '800');

    label('DISCOVERED', 190, 40);
    text(`${state.found.length} / ${ROUND.goal}`, 190, 70, 26, PALETTE.text, 'left', '700');

    label('TIME', 600, 40);
    const low = state.timeLeft <= 30;
    text(timeLabel(state.timeLeft), 600, 70, 26, low ? PALETTE.danger : PALETTE.text, 'left', '700');
    if (low) {
      context.globalAlpha = 0.35 + 0.35 * Math.sin(performance.now() / 150);
      context.fillStyle = PALETTE.danger;
      context.beginPath();
      context.arc(586, 61, 5, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
    }

    label('STREAK', 760, 40);
    text(state.streak > 0 ? `x${state.streak}` : '—', 760, 70, 26, state.streak >= 3 ? PALETTE.success : PALETTE.text, 'left', '700');

    label('HINTS', 870, 40);
    text(String(state.hintsLeft), 870, 70, 26, PALETTE.text, 'left', '700');

    const hintButton = BUTTONS.hint;
    roundRect(context, hintButton.x, hintButton.y, hintButton.w, hintButton.h, 22);
    context.fillStyle = state.hintsLeft > 0 ? (buttonHovered(ui, 'hint') ? '#3b3060' : PALETTE.secondary) : '#231d38';
    context.fill();
    context.strokeStyle = state.hintsLeft > 0 ? PALETTE.hint : '#3a3450';
    context.lineWidth = 1.5;
    context.stroke();
    text('HINT', hintButton.x + 26, hintButton.y + 30, 15, state.hintsLeft > 0 ? PALETTE.hint : PALETTE.dim, 'left', '800', '1px');
    text(String(state.hintsLeft), hintButton.x + hintButton.w - 22, hintButton.y + 30, 17, state.hintsLeft > 0 ? PALETTE.text : PALETTE.dim, 'right', '800');

    for (const id of ['mute', 'help']) {
      const button = BUTTONS[id];
      roundRect(context, button.x, button.y, button.w, button.h, 12);
      context.fillStyle = buttonHovered(ui, id) ? '#352b52' : '#241d3a';
      context.fill();
      context.strokeStyle = '#453a6b';
      context.lineWidth = 1.5;
      context.stroke();
      const cx = button.x + button.w / 2;
      const cy = button.y + button.h / 2;
      if (id === 'mute') drawSpeakerIcon(cx, cy, ui.muted);
      else text('?', cx, cy + 8, 22, PALETTE.text, 'center', '800');
    }
  }

  function drawBank(state, ui) {
    panel(PANEL_LEFT);
    text('WORD TILES', 48, 140, 20, PALETTE.text, 'left', '800', '1.4px');
    text(`28 base  +  ${state.found.length} forged`, 740, 140, 14, PALETTE.muted, 'right', '600');

    const hover = ui.hover;
    for (let index = 0; index < BASE_WORDS.length; index += 1) {
      const word = BASE_WORDS[index];
      drawTile(word, baseTileRect(index), {
        selected: state.cauldron[0] === word || state.cauldron[1] === word,
        hovered: hover !== null && hover.type === 'base' && hover.index === index,
        highlighted: state.hintWord === word && state.hintClock > 0,
      });
    }

    context.strokeStyle = 'rgba(246, 196, 83, 0.18)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(48, 484);
    context.lineTo(740, 484);
    context.stroke();

    text('FORGED WORDS', 48, 506, 14, PALETTE.gold, 'left', '800', '1.4px');
    text('forge with these too', 740, 506, 13, PALETTE.dim, 'right', '600');

    if (state.found.length === 0) {
      roundRect(context, FORGED.x, FORGED.y, FORGED.cols * (FORGED.tileW + FORGED.gapX) - FORGED.gapX, FORGED.tileH + 2, 10);
      context.setLineDash([6, 5]);
      context.strokeStyle = '#3b3160';
      context.lineWidth = 1.5;
      context.stroke();
      context.setLineDash([]);
      text('New words land here — and can be forged again.', FORGED.x + 16, FORGED.y + 25, 14, PALETTE.dim, 'left', '600');
    }
    for (let index = 0; index < state.found.length; index += 1) {
      const word = state.found[index];
      drawTile(word, forgedTileRect(index), {
        tone: 'forged',
        small: true,
        selected: state.cauldron[0] === word || state.cauldron[1] === word,
        hovered: hover !== null && hover.type === 'forged' && hover.index === index,
        highlighted: state.hintWord === word && state.hintClock > 0,
      });
    }

    text('Click a tile to add it · click again to take it out', 48, 676, 14, PALETTE.dim, 'left', '500');
  }

  function drawSlot(state, slotIndex, ui) {
    const rect = SLOTS[slotIndex];
    const word = state.cauldron[slotIndex];
    const hover = ui.hover;
    const hovered = hover !== null && hover.type === 'slot' && hover.slot === slotIndex;
    roundRect(context, rect.x, rect.y, rect.w, rect.h, 12);
    context.fillStyle = hovered ? '#241c40' : PALETTE.slot;
    context.fill();
    if (word === null) {
      context.setLineDash([7, 6]);
      context.strokeStyle = hovered ? PALETTE.brew : '#3f3466';
      context.lineWidth = 1.8;
      context.stroke();
      context.setLineDash([]);
      text(`WORD ${slotIndex + 1}`, rect.x + rect.w / 2, rect.y + rect.h / 2 + 5, 14, PALETTE.dim, 'center', '700', '1px');
    } else {
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 2;
      context.stroke();
      const inner = { x: rect.x + 8, y: rect.y + 8, w: rect.w - 16, h: rect.h - 16 };
      drawTile(word, inner, { tone: state.found.includes(word) ? 'forged' : 'base' });
    }
  }

  function drawCauldronPanel(state, ui) {
    panel(PANEL_RIGHT);
    text('THE CAULDRON', 808, 146, 20, PALETTE.text, 'left', '800', '1.4px');
    text('Two words in. One new word out.', 808, 170, 14, PALETTE.muted, 'left', '500');

    // Brewing glow behind the slots.
    const glow = context.createRadialGradient(1020, 250, 10, 1020, 250, 190);
    glow.addColorStop(0, 'rgba(95, 227, 181, 0.16)');
    glow.addColorStop(1, 'rgba(95, 227, 181, 0)');
    context.fillStyle = glow;
    context.fillRect(808, 178, 424, 150);

    drawSlot(state, 0, ui);
    drawSlot(state, 1, ui);

    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 3;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(1012, 236);
    context.lineTo(1032, 236);
    context.moveTo(1022, 226);
    context.lineTo(1022, 246);
    context.stroke();
    context.lineCap = 'butt';

    drawButton(BUTTONS.forge, 'FORGE', {
      variant: 'primary',
      hovered: buttonHovered(ui, 'forge'),
      disabled: state.cauldron[0] === null || state.cauldron[1] === null,
      size: 26,
    });
    text('Enter / Space', 1020, 388, 12, PALETTE.dim, 'center', '600', '0.8px');

    // Feedback panel: the latest forge's plain-language result.
    const box = { x: 808, y: 398, w: 424, h: 148 };
    const message = state.message;
    const tone = message === null ? 'info' : message.tone;
    const toneColor = tone === 'good' ? PALETTE.success : tone === 'bad' ? PALETTE.danger : tone === 'hint' ? PALETTE.hint : PALETTE.violet;
    roundRect(context, box.x, box.y, box.w, box.h, 12);
    context.fillStyle = PALETTE.panelDeep;
    context.fill();
    context.strokeStyle = message === null ? '#332a52' : `${toneColor}88`;
    context.lineWidth = 1.5;
    context.stroke();

    const icon = tone === 'good' ? '✓' : tone === 'bad' ? '✕' : tone === 'hint' ? '?' : 'i';
    context.fillStyle = message === null ? '#3a3060' : toneColor;
    context.beginPath();
    context.arc(box.x + 30, box.y + 34, 15, 0, Math.PI * 2);
    context.fill();
    text(icon, box.x + 30, box.y + 41, 18, '#151124', 'center', '800');

    if (message === null) {
      text('Place two tiles, then press FORGE.', box.x + 56, box.y + 40, 17, PALETTE.text, 'left', '600');
      text('A real compound is added to your collection.', box.x + 56, box.y + 68, 15, PALETTE.muted, 'left', '500');
    } else {
      const lines = wrap(message.text, box.w - 76, 19, '700');
      const startY = box.y + 40 - Math.max(0, lines.length - 1) * 13;
      for (let index = 0; index < lines.length && index < 3; index += 1) {
        text(lines[index], box.x + 56, startY + index * 26, 19, toneColor, 'left', '700');
      }
    }

    const streakLine = state.streak > 1
      ? `${state.streak} in a row · next success +${SCORE.streak * state.streak}`
      : 'Streak bonus starts on your second success';
    text(streakLine, 1020, box.y + box.h - 22, 13, PALETTE.dim, 'center', '500');

    text('e.g. SUN + FLOWER = SUNFLOWER', 1020, 578, 15, PALETTE.gold, 'center', '600', '0.3px');
    text('H hint · M mute · Esc clear · ? rules', 1020, 646, 13, PALETTE.dim, 'center', '500');
  }

  function drawBanner(banner) {
    const t = banner.t;
    const enter = Math.min(1, t / 0.22);
    const exit = t > 2.3 ? Math.max(0, 1 - (t - 2.3) / 0.5) : 1;
    const alpha = easeOut(enter) * exit;
    if (alpha <= 0.01) return;

    const width = 660;
    const height = 176;
    const x = (FIELD.width - width) / 2;
    const y = 198 - (1 - easeOut(enter)) * 18;
    const scale = 0.94 + 0.06 * easeOut(enter);

    context.save();
    context.globalAlpha = alpha;
    context.translate(FIELD.width / 2, y + height / 2);
    context.scale(scale, scale);
    context.translate(-FIELD.width / 2, -(y + height / 2));

    context.save();
    context.shadowColor = banner.gen === 2 ? 'rgba(95,227,181,0.55)' : 'rgba(246,196,83,0.45)';
    context.shadowBlur = 38;
    roundRect(context, x, y, width, height, 20);
    context.fillStyle = 'rgba(23, 17, 41, 0.97)';
    context.fill();
    context.restore();
    roundRect(context, x, y, width, height, 20);
    context.strokeStyle = banner.gen === 2 ? PALETTE.brew : PALETTE.gold;
    context.lineWidth = 2;
    context.stroke();

    const eyebrow = banner.gen === 2 ? 'MASTER FORGE · SECOND GENERATION' : 'FORGE SUCCESS';
    text(eyebrow, FIELD.width / 2, y + 34, 12, banner.gen === 2 ? PALETTE.brew : PALETTE.gold, 'center', '800', '2.4px');
    text(`${banner.left}  +  ${banner.right}`, FIELD.width / 2, y + 68, 21, PALETTE.muted, 'center', '600');
    text(`= ${banner.result}`, FIELD.width / 2, y + 114, 40, banner.gen === 2 ? PALETTE.brew : PALETTE.gold, 'center', '800');
    const tail = banner.bonus > 0 ? `+${banner.points}  ·  streak +${banner.bonus}` : `+${banner.points}`;
    text(tail, FIELD.width / 2, y + 148, 20, PALETTE.success, 'center', '700');
    context.restore();
  }

  function drawPlay(state, ui) {
    drawBackdrop(ui.time);
    context.save();
    if (state.shake > 0) {
      const wobble = Math.sin(ui.time * 70) * 12 * state.shake;
      context.translate(wobble, Math.cos(ui.time * 55) * 4 * state.shake);
    }
    drawBank(state, ui);
    drawCauldronPanel(state, ui);
    context.restore();
    drawHud(state, ui);

    if (state.flash > 0) {
      const flash = context.createRadialGradient(1020, 240, 10, 1020, 240, 330);
      flash.addColorStop(0, `rgba(255, 240, 190, ${0.22 * state.flash})`);
      flash.addColorStop(1, 'rgba(255, 240, 190, 0)');
      context.fillStyle = flash;
      context.fillRect(700, 100, 580, 460);
    }

    if (state.banner !== null) {
      // Dim the round behind the toast, so the banner reads as an event, not an overlap.
      context.fillStyle = 'rgba(13, 10, 22, 0.55)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawBanner(state.banner);
    }
  }

  function drawFloatingTile(word, x, y, angle, forged) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.globalAlpha = 0.62;
    context.translate(-48, -23);
    drawTile(word, { x: 0, y: 0, w: 96, h: 46 }, { tone: forged ? 'forged' : 'base', small: true });
    context.restore();
  }

  function drawTitle(time) {
    drawBackdrop(time);
    drawAlchemyRing(time);
    drawFloatingTile('SUN', 134, 168, -0.14, false);
    drawFloatingTile('FLOWER', 1042, 152, 0.12, false);
    drawFloatingTile('RAIN', 108, 392, 0.1, false);
    drawFloatingTile('BOW', 1066, 386, -0.12, false);
    drawFloatingTile('FIRE', 96, 574, 0.06, false);
    drawFloatingTile('FLY', 1082, 590, -0.08, false);

    // A small cauldron under the title, breathing a green glow.
    const glow = context.createRadialGradient(640, 326, 8, 640, 326, 210);
    glow.addColorStop(0, 'rgba(95, 227, 181, 0.18)');
    glow.addColorStop(1, 'rgba(95, 227, 181, 0)');
    context.fillStyle = glow;
    context.fillRect(420, 260, 440, 220);

    text('A WORD-FORGING GAME', FIELD.width / 2, 138, 14, PALETTE.violet, 'center', '800', '3.2px');

    const titleGradient = context.createLinearGradient(0, 168, 0, 240);
    titleGradient.addColorStop(0, '#fff1c6');
    titleGradient.addColorStop(0.5, '#f9d271');
    titleGradient.addColorStop(1, '#dda02c');
    context.font = font(78, '800');
    context.textAlign = 'center';
    context.textBaseline = 'alphabetic';
    context.save();
    context.shadowColor = 'rgba(246, 196, 83, 0.35)';
    context.shadowBlur = 28;
    context.fillStyle = titleGradient;
    context.fillText('WORD ALCHEMY', FIELD.width / 2, 232);
    context.restore();

    text('Two words go in. One new word comes out.', FIELD.width / 2, 282, 25, PALETTE.text, 'center', '500');

    const card = { x: 418, y: 316, w: 444, h: 74 };
    roundRect(context, card.x, card.y, card.w, card.h, 14);
    context.fillStyle = 'rgba(30, 23, 52, 0.9)';
    context.fill();
    context.strokeStyle = 'rgba(246, 196, 83, 0.4)';
    context.lineWidth = 1.5;
    context.stroke();
    text('Pick two tiles  ·  FORGE  ·  keep the real word', FIELD.width / 2, 414, 15, PALETTE.muted, 'center', '600');
    text('SUN + FLOWER = ', card.x + 26, card.y + 45, 22, PALETTE.text, 'left', '600');
    context.font = font(22, '600');
    const prefixWidth = context.measureText('SUN + FLOWER = ').width;
    text('SUNFLOWER', card.x + 26 + prefixWidth, card.y + 45, 22, PALETTE.gold, 'left', '800');

    drawButton(BUTTONS.play, 'PLAY', { variant: 'primary', hovered: buttonHovered(uiGlobal, 'play'), size: 28 });
    drawButton(BUTTONS.howto, 'HOW TO PLAY', { variant: 'secondary', hovered: buttonHovered(uiGlobal, 'howto'), size: 21 });

    text('28 starting tiles  ·  46 real recipes  ·  3:00 on the clock', FIELD.width / 2, 648, 15, PALETTE.muted, 'center', '500');
    if ((uiGlobal.best ?? 0) > 0) {
      text('Best score  ' + uiGlobal.best, FIELD.width / 2, 676, 13, PALETTE.dim, 'center', '500');
    }
  }

  // The title screen keeps the current UI around so its buttons show hover like the rest.
  let uiGlobal = { hover: null, time: 0, muted: false, best: 0 };

  function drawHowTo(ui) {
    drawBackdrop(ui.time);
    const panelRect = { x: 120, y: 56, w: 1040, h: 620 };
    panel(panelRect, 'rgba(28, 23, 48, 0.96)');

    text('HOW TO PLAY', 160, 112, 30, PALETTE.text, 'left', '800', '1.5px');
    text('Forge real English compound words from the tiles you own.', 160, 140, 17, PALETTE.muted, 'left', '500');
    drawButton(BUTTONS.howtoBack, 'BACK', { variant: 'secondary', hovered: buttonHovered(ui, 'howtoBack'), size: 16 });

    context.strokeStyle = 'rgba(246, 196, 83, 0.22)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(160, 158);
    context.lineTo(1120, 158);
    context.stroke();

    const step = (number, title, lines, top) => {
      context.fillStyle = PALETTE.gold;
      context.beginPath();
      context.arc(174, top - 6, 14, 0, Math.PI * 2);
      context.fill();
      text(String(number), 174, top, 16, PALETTE.buttonText, 'center', '800');
      text(title, 200, top, 19, PALETTE.text, 'left', '700');
      for (let index = 0; index < lines.length; index += 1) {
        text(lines[index], 200, top + 26 + index * 22, 15, PALETTE.muted, 'left', '500');
      }
    };

    step(1, 'Pick two words', ['Click two tiles — any pair. They drop into', 'the cauldron. Click a tile again to remove it.'], 196);
    step(2, 'Press FORGE', ['Enter, Space, or the gold button. One word', 'forges from the two you chose.'], 290);
    step(3, 'Real word? It is yours', ['A true one-word compound joins your collection', 'as a new tile you can forge with again.'], 384);

    const winBox = { x: 160, y: 458, w: 470, h: 92 };
    roundRect(context, winBox.x, winBox.y, winBox.w, winBox.h, 12);
    context.fillStyle = 'rgba(95, 227, 181, 0.1)';
    context.fill();
    context.strokeStyle = 'rgba(95, 227, 181, 0.5)';
    context.lineWidth = 1.5;
    context.stroke();
    text('WIN THE ROUND', winBox.x + 20, winBox.y + 28, 12, PALETTE.brew, 'left', '800', '1.8px');
    text(`Forge ${ROUND.goal} words before the 3:00 clock runs out.`, winBox.x + 20, winBox.y + 56, 17, PALETTE.text, 'left', '700');
    text('Time left when you win pays +5 a second.', winBox.x + 20, winBox.y + 78, 14, PALETTE.muted, 'left', '500');

    const card = { x: 676, y: 178, w: 444, h: 118 };
    roundRect(context, card.x, card.y, card.w, card.h, 14);
    context.fillStyle = 'rgba(38, 29, 22, 0.85)';
    context.fill();
    context.strokeStyle = 'rgba(246, 196, 83, 0.55)';
    context.lineWidth = 1.5;
    context.stroke();
    text('THE TWIST', card.x + 22, card.y + 28, 12, PALETTE.gold, 'left', '800', '2px');
    text('SUN  +  FLOWER', card.x + 22, card.y + 58, 19, PALETTE.text, 'left', '600');
    text('=  SUNFLOWER', card.x + 22, card.y + 94, 27, PALETTE.gold, 'left', '800');
    text('+100', card.x + card.w - 22, card.y + 94, 22, PALETTE.success, 'right', '700');

    text('THE MASTER FORGE', 676, 334, 12, PALETTE.brew, 'left', '800', '2px');
    text('A forged tile forges again. Two generations deep:', 676, 362, 16, PALETTE.text, 'left', '600');
    text('BUTTERFLY + FISH = BUTTERFLYFISH', 676, 388, 17, PALETTE.brew, 'left', '700');
    text('+500 points and a big streak — the rarest forge.', 676, 412, 14, PALETTE.muted, 'left', '500');

    text('SCORING', 676, 452, 12, PALETTE.gold, 'left', '800', '2px');
    const scoreRows = [
      ['New word', '+100'],
      ['Master Forge', '+500'],
      ['Each success in a row', '+10 more'],
      ['A pair that is not a word', '−10, streak resets'],
      ['Win bonus', '+5 per second left'],
    ];
    for (let index = 0; index < scoreRows.length; index += 1) {
      const y = 478 + index * 26;
      text(scoreRows[index][0], 676, y, 15, PALETTE.muted, 'left', '500');
      text(scoreRows[index][1], 1120, y, 15, PALETTE.text, 'right', '700');
    }

    text('CONTROLS', 676, 622, 12, PALETTE.gold, 'left', '800', '2px');
    text('Click tiles · Enter forge · H hint · M mute · Esc clear', 676, 646, 14, PALETTE.muted, 'left', '500');

    drawButton(BUTTONS.howtoPlay, 'PLAY', { variant: 'primary', hovered: buttonHovered(ui, 'play'), size: 22 });
  }

  function drawStats(rows, startY, gap) {
    for (let index = 0; index < rows.length; index += 1) {
      const y = startY + index * gap;
      context.fillStyle = index % 2 === 0 ? 'rgba(255, 255, 255, 0.03)' : 'transparent';
      context.fillRect(384, y - 23, 512, 30);
      text(rows[index][0], 404, y, 17, PALETTE.muted, 'left', '500');
      text(rows[index][1], 876, y, 17, PALETTE.text, 'right', '700');
    }
  }

  function drawWin(state, ui) {
    drawBackdrop(ui.time);
    drawAlchemyRing(ui.time);
    const box = { x: 340, y: 92, w: 600, h: 556 };
    panel(box, 'rgba(28, 23, 48, 0.97)');
    context.strokeStyle = 'rgba(246, 196, 83, 0.4)';
    context.lineWidth = 1.5;
    roundRect(context, box.x + 8, box.y + 8, box.w - 16, box.h - 16, 14);
    context.stroke();

    text('ROUND COMPLETE', FIELD.width / 2, 146, 12, PALETTE.gold, 'center', '800', '3px');
    text('Word Alchemist!', FIELD.width / 2, 204, 48, PALETTE.text, 'center', '800');
    text(`${ROUND.goal} words forged before the clock ran out.`, FIELD.width / 2, 236, 16, PALETTE.muted, 'center', '500');

    text('FINAL SCORE', FIELD.width / 2, 286, 12, PALETTE.muted, 'center', '700', '2px');
    context.save();
    context.shadowColor = 'rgba(246, 196, 83, 0.4)';
    context.shadowBlur = 24;
    text(String(state.finalScore), FIELD.width / 2, 344, 60, PALETTE.gold, 'center', '800');
    context.restore();

    drawStats([
      ['Words forged', `${state.found.length} / ${ROUND.goal}`],
      ['Best streak', `x${state.bestStreak}`],
      ['Time left', timeLabel(state.timeLeft)],
      ['Time bonus', `+${state.timeBonus}`],
    ], 400, 32);

    text(`+5 per second left  ·  +${state.timeBonus} earned`, FIELD.width / 2, 522, 13, PALETTE.dim, 'center', '500');

    drawButton(BUTTONS.playAgain, 'PLAY AGAIN', { variant: 'primary', hovered: buttonHovered(ui, 'playAgain'), size: 20 });
    text('A fresh 3:00 round with all 28 tiles back.', FIELD.width / 2, 626, 13, PALETTE.dim, 'center', '500');
  }

  function drawLose(state, ui) {
    drawBackdrop(ui.time);
    const box = { x: 340, y: 132, w: 600, h: 516 };
    panel(box, 'rgba(28, 23, 48, 0.97)');
    context.strokeStyle = 'rgba(255, 114, 114, 0.35)';
    context.lineWidth = 1.5;
    roundRect(context, box.x + 8, box.y + 8, box.w - 16, box.h - 16, 14);
    context.stroke();

    text("TIME'S UP", FIELD.width / 2, 188, 12, PALETTE.danger, 'center', '800', '3px');
    text('The cauldron cooled', FIELD.width / 2, 246, 42, PALETTE.text, 'center', '800');
    text(`You forged ${state.found.length} of ${ROUND.goal} words.`, FIELD.width / 2, 278, 17, PALETTE.muted, 'center', '500');

    text('SCORE', FIELD.width / 2, 326, 12, PALETTE.dim, 'center', '700', '2px');
    text(String(state.finalScore), FIELD.width / 2, 382, 54, PALETTE.gold, 'center', '800');

    text(`${ROUND.goal - state.found.length} more ${ROUND.goal - state.found.length === 1 ? 'word' : 'words'} would have done it.`, FIELD.width / 2, 424, 15, PALETTE.muted, 'center', '500');

    drawButton(BUTTONS.playAgain, 'PLAY AGAIN', { variant: 'primary', hovered: buttonHovered(ui, 'playAgain'), size: 20 });
    text('All 28 tiles come back. Try a different pair.', FIELD.width / 2, 626, 13, PALETTE.dim, 'center', '500');
  }

  /** Paint one frame: the screen's backdrop and panels, the HUD on the play screen, and the banner. */
  function draw(state, screen, ui) {
    uiGlobal = ui;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const scale = view.scale * view.ratio;
    context.setTransform(scale, 0, 0, scale, view.x * view.ratio, view.y * view.ratio);

    if (screen === SCREEN_TITLE) drawTitle(ui.time);
    else if (screen === SCREEN_HOWTO) drawHowTo(ui);
    else if (screen === SCREEN_PLAY) drawPlay(state, ui);
    else if (screen === SCREEN_WIN) drawWin(state, ui);
    else drawLose(state, ui);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
