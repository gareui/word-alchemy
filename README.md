# Word Alchemy

[![make.fun · build-a-word-game-people-want-to](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/gareui/word-alchemy/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/gareui/word-alchemy/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Word Alchemy** is a word game where the words themselves are the ingredients. You start with 28 plain tiles — SUN, FIRE, RAIN, BOOK — and a cauldron. Drop two tiles in, press FORGE, and if the pair makes a real English compound the new word appears, scores, and becomes a tile of its own: SUN + FLOWER = SUNFLOWER, RAIN + BOW = RAINBOW, FIRE + FLY = FIREFLY. Forge 15 words before the 3:00 clock runs out.

The twist goes one generation deeper. Forged tiles can be forged again: BUTTERFLY + FISH = BUTTERFLYFISH, the Master Forge, worth +500. Wrong pairs cost 10 points and break your streak. Three hints a round point at the first word of a recipe you have not found yet, and every success builds a streak worth +10 more than the last.

![Word Alchemy gameplay](screenshots/2-play.jpg)

## How to play

1. **Pick two words.** Click any two tiles in your bank and they drop into the cauldron. Click a tile again to take it back out.
2. **Press FORGE** (or Enter / Space). One word is forged from the two you chose.
3. **Real word? It is yours.** A true one-word compound joins your collection as a new tile — click it later to forge with it.

Win by finding 15 words before 3:00 runs out; time left pays +5 a second. A pair that is not a word shakes the cauldron, says so plainly, and costs 10 points. Hints: 3 a round, on the HINT button or `H`.

## Run it

```sh
node serve.ts
```

The game is plain HTML and ES modules in `game/`, no network requests and no external assets. Open <http://localhost:8080> in a desktop browser. To produce the hand-in instead: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=pngfa4ya&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
