// The game's rules and state, with no drawing and no browser in it: the tile bank, the cauldron,
// the timer, score, streak, hints and the win/lose outcome. forge() and hint() change the state and
// say what happened; step() advances the clock and the animation timers and returns events as bit
// flags, so the caller can react without the world knowing about screens or sound.
import { BASE_WORDS, ROUND, SCORE } from './config.js';
import { findRecipe, RECIPES } from './recipes.js';

export const EVENT_WIN = 1;
export const EVENT_LOSE = 2;

export function createWorld() {
  const state = {
    score: 0,
    streak: 0,
    bestStreak: 0,
    found: [],
    foundSet: new Set(),
    cauldron: [null, null],
    hintsLeft: ROUND.hints,
    timeLeft: ROUND.seconds,
    timeBonus: 0,
    finalScore: 0,
    message: null,
    banner: null,
    shake: 0,
    flash: 0,
    hintWord: null,
    hintClock: 0,
    over: null,
  };

  function reset() {
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.found = [];
    state.foundSet = new Set();
    state.cauldron = [null, null];
    state.hintsLeft = ROUND.hints;
    state.timeLeft = ROUND.seconds;
    state.timeBonus = 0;
    state.finalScore = 0;
    state.message = null;
    state.banner = null;
    state.shake = 0;
    state.flash = 0;
    state.hintWord = null;
    state.hintClock = 0;
    state.over = null;
  }

  /** Every word a tile: the 28 the round starts with, then each word forged since. */
  function availableWords() {
    return BASE_WORDS.concat(state.found);
  }

  function inCauldron(word) {
    return state.cauldron[0] === word || state.cauldron[1] === word;
  }

  function say(text, tone) {
    state.message = { text, tone, t: 0 };
  }

  function clearCauldron() {
    state.cauldron[0] = null;
    state.cauldron[1] = null;
  }

  /** Click a tile: in the cauldron it comes out, otherwise it fills the first free slot. */
  function toggleWord(word) {
    const slot = state.cauldron.indexOf(word);
    if (slot !== -1) {
      state.cauldron[slot] = null;
      return 'removed';
    }
    const free = state.cauldron.indexOf(null);
    if (free === -1) {
      say('The cauldron holds two words. Take one out first.', 'info');
      return 'full';
    }
    state.cauldron[free] = word;
    return 'added';
  }

  function setCauldron(first, second) {
    state.cauldron[0] = first ?? null;
    state.cauldron[1] = second ?? null;
  }

  /**
   * Try the two words in the cauldron. A real compound is added to the collection and scored; a
   * pair with no recipe costs a small penalty and breaks the streak. Always empties the cauldron.
   */
  function forge() {
    const a = state.cauldron[0];
    const b = state.cauldron[1];
    if (a === null || b === null) {
      say('Place two words in the cauldron first.', 'info');
      return { ok: false, reason: 'empty' };
    }
    const recipe = findRecipe(a, b);
    if (recipe === null) {
      state.score = Math.max(0, state.score - SCORE.fail);
      state.streak = 0;
      state.shake = 1;
      state.hintWord = null;
      state.hintClock = 0;
      say(`${a} + ${b} is not a word.  -${SCORE.fail}`, 'bad');
      clearCauldron();
      return { ok: false, reason: 'no-recipe' };
    }
    if (state.foundSet.has(recipe.result)) {
      say(`${recipe.result} is already in your collection.`, 'info');
      clearCauldron();
      return { ok: false, reason: 'duplicate' };
    }

    const bonus = state.streak * SCORE.streak;
    const points = recipe.points + bonus;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.score += points;
    state.found.push(recipe.result);
    state.foundSet.add(recipe.result);
    state.banner = { left: a, right: b, result: recipe.result, points, bonus, gen: recipe.gen, t: 0 };
    state.flash = 1;
    state.shake = 0;
    state.hintWord = null;
    state.hintClock = 0;
    say(`${recipe.result} forged!  +${points}`, 'good');
    clearCauldron();

    let events = 0;
    if (state.found.length >= ROUND.goal) {
      state.over = 'win';
      state.timeBonus = Math.ceil(state.timeLeft) * SCORE.timeBonusPerSecond;
      state.finalScore = state.score + state.timeBonus;
      state.score = state.finalScore;
      events |= EVENT_WIN;
    }
    return { ok: true, result: recipe.result, points, events };
  }

  /** Spend one hint on the first undiscovered recipe whose two ingredients are in the bank. */
  function hint() {
    if (state.over !== null) return null;
    if (state.hintsLeft <= 0) {
      say('No hints left this round.', 'info');
      return null;
    }
    const bank = availableWords();
    const recipe = RECIPES.find((r) => !state.foundSet.has(r.result) && bank.includes(r.a) && bank.includes(r.b));
    if (recipe === undefined) return null;
    state.hintsLeft -= 1;
    state.hintWord = recipe.a;
    state.hintClock = 3.2;
    say(`Hint: start with ${recipe.a}.`, 'hint');
    return recipe.a;
  }

  /** One fixed step: the clock runs down, the banner, shake and hint fade, and the round can end. */
  function step(dt) {
    let events = 0;
    if (state.banner !== null) {
      state.banner.t += dt;
      if (state.banner.t > 2.8) state.banner = null;
    }
    if (state.message !== null) state.message.t += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.8);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2.2);
    if (state.hintClock > 0) {
      state.hintClock = Math.max(0, state.hintClock - dt);
      if (state.hintClock === 0) state.hintWord = null;
    }
    if (state.over === null) {
      state.timeLeft = Math.max(0, state.timeLeft - dt);
      if (state.timeLeft <= 0) {
        state.over = 'lose';
        state.finalScore = state.score;
        say("Time's up.", 'bad');
        events |= EVENT_LOSE;
      }
    }
    return events;
  }

  reset();
  return { state, reset, availableWords, inCauldron, toggleWord, setCauldron, clearCauldron, say, forge, hint, step };
}
