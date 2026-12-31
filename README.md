# Block the Beast

A remake of the 1984 DOS game Beast, with height. You have no weapon. You have blocks: push them into the H-shaped beasts and squash them against something. Now with ramps, bridges, ledges, and up to 5 players together. There are 3 worlds with 10 levels each, the last one a boss, and 6 heroes.

## Play

**[Play it here](https://rappscott1.github.io/beast-dos-remake/)**, or open `index.html` in a browser. There is nothing to install or build.

| Key | Action |
| --- | --- |
| WASD or arrows | Walk and push |
| Hold Space | Pull the block behind you |
| E | Your hero's skill |
| P | Pause (a menu when you play with friends) |
| R | Start the round again (alone) |
| M | All sound |
| N | Music |

- **Beast (red):** squash it against anything.
- **Big H (purple):** squash it against a wall (a cliff or the edge) or a solid yellow block, or drop a block on it. Two friends pushing in a line can use any block.
- **Egg:** squash it, or it hatches. **Hatchling (orange):** pushes blocks at you.
- **Capital H (the boss):** make it charge into a solid block, then push any block into it while it's dizzy. It has 4 lives.
- **Hopper (green):** jumps up and down cliffs, and is dizzy for a moment after it lands. **Digger (brown):** tunnels under a loose block. Moving earth shows where.
- **The Ladder (the second boss):** only blocks that fall on it hurt it. Lure it to a cliff, and stay off the red squares.
- **Twins (pink):** two on a rope. If you squash one, it's back after 5 seconds, so squash the other one quickly. **Mimic:** looks like a green block until you touch it, but it blinks.
- **The Bridge Keeper (the third boss):** stands under the bridges. Drop blocks on it, and get off the red squares when it shakes.
- **Water:** nobody can cross it, but a block you push in fills its square. **Lifts** carry everything that stands on them.
- **Cliffs:** one row of stones for each level. At an edge, a white arrow means you can jump down and a red cross means it's too deep.
- **Smooth stone:** a block you push onto it slides on.
- **Heroes:** the Scout dashes past beasts, the Smith makes a block solid for 10 seconds, the Carpenter builds a ramp or a bridge. Beat world 1 for the Climber, who climbs with a rope, and the Bell Ringer, whose bell calls the beasts. Beat world 2 for the Mason, who makes new blocks.
- **Coins** buy Weight, Hearts, speed and more. You keep them when you lose. Two beasts with one push pay double.
- **After a hit** you can walk through beasts for 3 seconds.
- **With friends:** you walk through each other, and can push together from one square. One of you starts a group, the others type the 2-digit code. Out of hearts? After 5 seconds you're a ghost who flies through everything. Fly to a friend to come back with 2 hearts.

## Change the game

Everything is in `index.html`: first the rules, then the game on screen. The design is in `docs/GAME_DESIGN.md`.

- `node tools/test-rules.js` checks the rules, also for groups with a bad connection.
- `node tools/balance-bot.js` plays the game by itself to check how hard it is: level, games, first seed, then what it bought (`3 8 1 kind=smith weight=1 hearts=3`).
- `tools/many-players.html` shows several players on one computer.

## Put a change live

- `node tools/publish.js "What changed"` raises the release number, commits, pushes, and waits until the website really has it.
- `node tools/publish.js --check` tells you if this folder, GitHub and the website differ.

Open pages look for a new release when they are opened, when you come back to them, and every 5 minutes outside a round. An idle first screen updates by itself; otherwise a yellow button appears. If the messages between devices or the maps of levels change, also raise `GROUP_VER` in `index.html`.
