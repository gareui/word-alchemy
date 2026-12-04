// Boot and the one loop: clicks and keys are read every frame, the world advances in fixed 1/60 s
// steps while a round runs, and the renderer paints the current screen. The game moves between
// five screens: title, how to play, play, win and lose.
//
// ?seed=N is accepted so a run is repeatable. ?shot=start|play|forge|end stages that scene instead
// of starting the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BASE_WORDS, BEST_KEY, ROUND, STEP } from './config.js';
import { createRandom } from './random.js';
import { EVENT_LOSE, createWorld } from './world.js';
import { createAudio } from './audio.js';
import { ACTION_BACK, ACTION_FORGE, ACTION_HINT, ACTION_MUTE, createInput } from './input.js';
import { createRenderer, SCREEN_HOWTO, SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';
import { hitTest } from './layout.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

const ui = { hover: null, time: 0, muted: false, best: 0, pointer: { x: -1, y: -1 } };

let screen = SCREEN_TITLE;
let returnScreen = SCREEN_TITLE;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function announce(message) {
  status.textContent = message;
}

function startRound() {
  world.reset();
  ui.hover = null;
  screen = SCREEN_PLAY;
  audio.click();
  announce(`Round started. Forge ${ROUND.goal} words before the clock runs out.`);
}

function toggleMute() {
  ui.muted = audio.toggleMute();
  announce(ui.muted ? 'Sound off.' : 'Sound on.');
}

function toggleTile(word) {
  const result = world.toggleWord(word);
  if (result === 'full') {
    announce(world.state.message.text);
    audio.fail();
    return;
  }
  audio.pour();
  announce(result === 'added' ? `${word} added to the cauldron.` : `${word} taken out of the cauldron.`);
}

function forgeNow() {
  const outcome = world.forge();
  if (outcome.ok) {
    audio.success();
    if (world.state.over === 'win') {
      audio.win();
      screen = SCREEN_WIN;
      if (world.state.finalScore > ui.best) {
        ui.best = world.state.finalScore;
        saveBest(ui.best);
      }
      announce(`Round won. ${world.state.found.length} words forged. Final score ${world.state.finalScore}.`);
    } else {
      announce(`${outcome.result} forged for ${outcome.points} points. ${world.state.found.length} of ${ROUND.goal}.`);
    }
  } else if (outcome.reason === 'no-recipe') {
    audio.fail();
    announce(world.state.message.text);
  } else {
    audio.click();
    announce(world.state.message.text);
  }
}

function hintNow() {
  const word = world.hint();
  if (word === null) {
    if (world.state.hintsLeft <= 0) announce('No hints left this round.');
    return;
  }
  audio.hint();
  announce(`Hint: a word that starts a recipe is ${word}.`);
}

function handleHit(hit) {
  if (hit === null) return;
  if (hit.type === 'button') {
    switch (hit.id) {
      case 'play':
      case 'playAgain':
        startRound();
        break;
      case 'howto':
      case 'help':
        returnScreen = screen === SCREEN_PLAY ? SCREEN_PLAY : SCREEN_TITLE;
        screen = SCREEN_HOWTO;
        audio.click();
        announce('How to play.');
        break;
      case 'howtoBack':
        screen = returnScreen;
        audio.click();
        announce(returnScreen === SCREEN_PLAY ? 'Back to the round.' : 'Back to the title.');
        break;
      case 'mute':
        toggleMute();
        break;
      case 'hint':
        hintNow();
        break;
      case 'forge':
        forgeNow();
        break;
      default:
        break;
    }
    return;
  }
  if (hit.type === 'base') toggleTile(BASE_WORDS[hit.index]);
  else if (hit.type === 'forged') toggleTile(world.state.found[hit.index]);
  else if (hit.type === 'slot') {
    const word = world.state.cauldron[hit.slot];
    if (word !== null) toggleTile(word);
  }
}

function handleInput(input) {
  const taken = input.take();
  for (const click of taken.clicks) {
    const point = renderer.toField(click.x, click.y);
    handleHit(hitTest(point, screen, world.state.found.length));
  }
  if ((taken.actions & ACTION_MUTE) !== 0) toggleMute();
  if (screen === SCREEN_TITLE) {
    if ((taken.actions & ACTION_FORGE) !== 0) startRound();
  } else if (screen === SCREEN_HOWTO) {
    if ((taken.actions & ACTION_BACK) !== 0) {
      screen = returnScreen;
      announce('Back.');
    } else if ((taken.actions & ACTION_FORGE) !== 0) startRound();
  } else if (screen === SCREEN_PLAY) {
    if ((taken.actions & ACTION_FORGE) !== 0) forgeNow();
    if ((taken.actions & ACTION_HINT) !== 0) hintNow();
    if ((taken.actions & ACTION_BACK) !== 0) {
      world.clearCauldron();
      announce('Cauldron cleared.');
    }
  } else if ((taken.actions & (ACTION_FORGE | ACTION_BACK)) !== 0) {
    startRound();
  }
}

function endRound() {
  screen = SCREEN_LOSE;
  audio.lose();
  if (world.state.finalScore > ui.best) {
    ui.best = world.state.finalScore;
    saveBest(ui.best);
  }
  announce(`Time's up. ${world.state.found.length} of ${ROUND.goal} words forged. Score ${world.state.finalScore}.`);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    const delta = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    ui.time += delta;
    accumulator += delta;

    handleInput(input);

    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const events = world.step(STEP);
        accumulator -= STEP;
        if ((events & EVENT_LOSE) !== 0) endRound();
      }
    } else {
      accumulator = 0;
    }

    const pointer = input.pointer();
    ui.hover = hitTest(renderer.toField(pointer.x, pointer.y), screen, world.state.found.length);
    canvas.style.cursor = ui.hover === null ? 'default' : 'pointer';
    renderer.draw(world.state, screen, ui);
  }

  // Leaving the tab pauses nothing and spends no clock: the loop only drops the stalled time.
  announce(`Word Alchemy. Press Space or click PLAY to start. Forge ${ROUND.goal} words in 3 minutes.`);
  requestAnimationFrame(frame);
}

function runShot(name) {
  const scene = stageShot(name, world);
  screen = scene.screen;
  ui.time = 1.35;
  ui.best = readBest();
  ui.hover = null;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, screen, ui);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

// A small read-only snapshot for local checks and for the shot runner.
window.__readState = () => ({
  screen,
  score: world.state.score,
  found: world.state.found.slice(),
  cauldron: world.state.cauldron.slice(),
  timeLeft: Math.round(world.state.timeLeft * 10) / 10,
  hintsLeft: world.state.hintsLeft,
  hintWord: world.state.hintWord,
  bestStreak: world.state.bestStreak,
  over: world.state.over,
  muted: ui.muted,
  hover: ui.hover === null ? null : { type: ui.hover.type, id: ui.hover.id ?? null, index: ui.hover.index ?? null, slot: ui.hover.slot ?? null },
  message: world.state.message === null ? null : world.state.message.text,
});

if (typeof shot === 'string') runShot(shot);
else runGame();
