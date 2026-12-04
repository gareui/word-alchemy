// The four screenshot scenes behind ?shot=start|play|forge|end. Each plays the real rules from a
// fresh world, driven by a small deterministic autopilot that forges a fixed list of real recipes,
// so the frame is a real game state and the same scene always gives the same picture.
//
//   start  the title screen over a fresh round
//   play   seven words found, the clock part-spent, SUN and FLOWER waiting in the cauldron
//   forge  a forge that just succeeded: the SUN + FLOWER = SUNFLOWER banner is coming in
//   end    the round won at 15 words, with the time bonus already counted
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const PLAY_PLAN = [
  ['SUN', 'FLOWER'],
  ['RAIN', 'BOW'],
  ['FIRE', 'FLY'],
  ['SNOW', 'BALL'],
  ['SEA', 'HORSE'],
  ['BOOK', 'SHOP'],
  ['STAR', 'FISH'],
];

const FORGE_PLAN = [
  ['RAIN', 'BOW'],
  ['FIRE', 'FLY'],
  ['SNOW', 'BALL'],
  ['SEA', 'HORSE'],
  ['BOOK', 'SHOP'],
  ['SUN', 'FLOWER'],
];

const WIN_PLAN = [
  ['SUN', 'FLOWER'],
  ['RAIN', 'BOW'],
  ['FIRE', 'FLY'],
  ['SNOW', 'BALL'],
  ['SEA', 'HORSE'],
  ['BOOK', 'SHOP'],
  ['STAR', 'FISH'],
  ['MOON', 'LIGHT'],
  ['BLACK', 'BERRY'],
  ['BUTTER', 'FLY'],
  ['FOOT', 'BALL'],
  ['WATER', 'FALL'],
  ['HAND', 'BALL'],
  ['BUTTERFLY', 'FISH'],
  ['LIGHT', 'HOUSE'],
];

/** Play `pair`, then let the UI timers settle for `pause` seconds (banner, message, shake). */
function fold(world, pair, pause) {
  world.setCauldron(pair[0], pair[1]);
  world.forge();
  if (pause > 0) world.step(pause);
}

/**
 * Set the world to the named scene (any other name is start) and return the screen to draw. The
 * clock is spent through step(), the same way play spends it, so the outcome comes from the rules.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'forge' && name !== 'end') {
    return { screen: SCREEN_TITLE };
  }

  if (name === 'play') {
    for (const pair of PLAY_PLAN) fold(world, pair, 3.1);
    world.step(24);
    world.setCauldron('SUN', 'FLOWER');
    world.say('SUN + FLOWER are in the cauldron. Press FORGE.', 'info');
    world.step(0.1);
    return { screen: SCREEN_PLAY };
  }

  if (name === 'forge') {
    for (let index = 0; index < FORGE_PLAN.length; index += 1) {
      fold(world, FORGE_PLAN[index], index < FORGE_PLAN.length - 1 ? 3.1 : 0);
    }
    world.step(0.24);
    return { screen: SCREEN_PLAY };
  }

  // end: a full winning run. Eight seconds between forges leaves a believable clock.
  for (let index = 0; index < WIN_PLAN.length; index += 1) {
    fold(world, WIN_PLAN[index], index < WIN_PLAN.length - 1 ? 8 : 0);
  }
  world.step(0.2);
  return { screen: SCREEN_WIN };
}
