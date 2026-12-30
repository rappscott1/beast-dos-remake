# Beast

A remake of the 1984 DOS game Beast, with height. You have no weapon. You have blocks: push them into the H-shaped beasts and squash them against something. Now with ramps, bridges, ledges, and up to 5 players together.

## Play

**[Play it here](https://rappscott1.github.io/beast-dos-remake/)**, or open `index.html` in a browser. There is nothing to install or build.

| Key | Action |
| --- | --- |
| WASD or arrows | Walk and push |
| Hold Space | Pull the block behind you |
| P | Pause (a menu when you play with friends) |
| R | Start the round again (alone) |
| M | Sound |

- **Beast (red):** squash it against anything.
- **Big H (purple):** squash it against a solid yellow block, or drop a block on it. Two friends pushing in a line can use any block.
- **After a hit** you can walk through beasts for 3 seconds.
- **With friends:** one of you starts a group, the others type the 2-digit code. A friend who stands beside your grave for 3 seconds brings you back.

## Change the game

Everything is in `index.html`: first the rules, then the game on screen. The design is in `docs/GAME_DESIGN.md`.

- `node tools/test-rules.js` checks the rules, also for groups with a bad connection.
- `node tools/balance-bot.js` plays the game by itself to check how hard it is.
- `tools/many-players.html` shows several players on one computer.

## Put a change live

- `node tools/publish.js "What changed"` raises the release number, commits, pushes, and waits until the website really has it.
- `node tools/publish.js --check` tells you if this folder, GitHub and the website differ.

If the messages between devices change, also raise `GROUP_VER` in `index.html`.
