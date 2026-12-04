// Keyboard and pointer input. Keys that do something are queued as one-shot ACTION_* flags and
// pointer presses as click points in CSS pixels, both taken once per frame, so a press between two
// frames is never lost and never counted twice. Where a click lands is not this file's business.

export const ACTION_FORGE = 1;
export const ACTION_HINT = 2;
export const ACTION_MUTE = 4;
export const ACTION_BACK = 8;

const CONFIRM = new Set(['Space', 'Enter', 'NumpadEnter']);

export function createInput(target) {
  let actions = 0;
  let clicks = [];
  const pointer = { x: -100, y: -100 };

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) actions |= ACTION_FORGE;
    else if (event.code === 'KeyH') actions |= ACTION_HINT;
    else if (event.code === 'KeyM') actions |= ACTION_MUTE;
    else if (event.code === 'Escape') actions |= ACTION_BACK;
    else return;
    event.preventDefault();
  });

  window.addEventListener('pointermove', (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });

  target.addEventListener('pointerdown', (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    clicks.push({ x: event.clientX, y: event.clientY });
    if (clicks.length > 4) clicks.shift();
    event.preventDefault();
  });

  return {
    /** The latest pointer position, in CSS pixels. */
    pointer() {
      return pointer;
    },
    /** Everything that happened since the last call. */
    take() {
      const taken = { actions, clicks };
      actions = 0;
      clicks = [];
      return taken;
    },
  };
}
