# Block the Beast: Game Design (draft 3)

**[You]** marks what you specified. **[1984]** marks a rule from the original. Everything else is a suggestion that is open to change, and all numbers are starting points for tuning. Worlds 1, 2 and 3 are built (section 13 says what exists). Numbers in the parts that are built are the ones the game really uses.

![Concept drawing](concept.jpg)

The drawing is `concept.html`. It uses the studio's own pencil lines, so it shows what the game can really look like.

## 1. The game in brief

Beasts shaped like the letter H are after you. You have no weapon. You have blocks: push them, pull them, drop them, and squash every beast on the board. In 1984 the board was flat. Now it has cliffs, ramps, bridges and tunnels, and a block pushed off an edge is the best weapon in the game.

- A remake and upgrade of the DOS game *Beast* from 1984 **[You]**
- 1 to 5 players, fully playable alone **[You]**
- Land with height: ramps, bridges and more **[You]**
- More heroes and more beasts. Most beasts look like an H, and old skills are mixed with new ones **[You]**
- Levels start out very hard, and get easier with the upgrades you buy **[You]**
- Looks like the studio's other games: ink lines, flat colours, cream paper **[You]**
- 5 worlds with 10 levels each **[You]**. The last level of each world is a boss. A level takes 3 to 5 minutes

### Rules for later decisions

1. **The block is the weapon.** Heroes, upgrades and skills make blocks better. Nothing replaces them.
2. **One look tells you everything.** You can always see how high something is, which blocks move, and what will squash a beast.
3. **Height is a choice.** High ground gives you drops, but beasts can corner you there.
4. **The walls are honest.** A level is hard because its beasts are strong. It never gets harder because you bought something.
5. **Every hero works alone.** A group makes you better, but no level needs a certain hero.

## 2. What we keep from 1984

| Then | Now |
|---|---|
| The player walks in eight directions | Four, so that every push follows one key |
| Push a row of blocks | The same, any length |
| Hold Space to pull a block | The same |
| Beasts walk towards you, and one touch hurts | The same |
| Common beast: squash it against anything | The same |
| Super-beast: only against a block that can't move | The same at first. Upgrades change it (section 4) |
| Eggs hatch into beasts that push blocks themselves | The same |
| Blocks that explode when you touch them | Return in world 5 |
| Two players on one keyboard | Up to 5, each on their own device |

These rules come from [Wikipedia](https://en.wikipedia.org/wiki/Beast_(video_game)) and the notes of [a later remake](https://docs.rs/crate/beast1984/1.0.2). We haven't checked them against the original program. The pulling rule comes only from the second one.

**The first level is a tribute.** It starts flat, green and full of blocks, like the 1984 screen. When you squash the first beast, the ground rumbles and the first cliff rises.

## 3. The land

The world is a grid of squares. Each square has a height from 0 to 3 (3 since world 2), and everything moves from square to square, as in 1984. That keeps pushing exact.

| Piece | What it does |
|---|---|
| **Loose block** (green) | Can be pushed and pulled. One level high |
| **Solid block** (yellow, with bolts) | Never moves |
| **Cliff** | You can jump down one level, but not climb up |
| **Ramp** | Joins two levels. Heroes and beasts can also step on and off at the sides **[You]**, blocks can't. One block at a time can go up. A block pushed down slides until it hits something |
| **Bridge** | You can walk over it and under it |
| **Smooth stone** (the Quarry) | A block pushed onto it slides on until it hits something or the stone ends |
| **Water** (world 3) | Nobody walks or lands on it. A block pushed in fills its square, and becomes ground to walk on |
| **Lift** (world 3) | Goes up and down with whatever stands on it: heroes, beasts and blocks. It rests 3 seconds at each end |
| **Cracked floor** (world 4) | Falls after the second time something heavy crosses it |

### What blocks do

- **Off an edge:** a block falls and squashes whatever is below.
- **Beside a cliff:** a block is one level high, so it becomes a step. You build your own way up.
- **On top of each other:** a block with another one on top is too heavy for one player. Two friends pushing together can move it (not built yet).
- **Into a beast with free space behind it:** the beast is pushed along. Over an edge, it falls and is dizzy for 2 seconds.
- **Into two beasts in a line, with something behind them:** both are squashed.
- **Into a friend:** the friend hops on top. You can never squash each other. Everybody on the same square hops together.

### The view

We look from the front and above, so W is always straight up and every push follows a key. A turned (isometric) view shows more depth, but its diagonal squares fit badly with WASD.

- The higher the ground, the lighter it is.
- A cliff has one row of stones for each level, so you can count how deep it is. A light rim runs along every edge you can fall off, and cliffs and blocks throw shadows.
- At an edge, a white arrow means you can jump down and a red cross means it's too deep.
- Blocks are a little smaller than their square, so the ground shows around them. On a ramp they tilt with it, and arrows on a ramp point up.
- One level is drawn 25 dots high and one square 38 dots deep, so "higher" and "further back" look different.
- Land mostly rises away from you, so cliffs rarely hide anything.
- If something does get hidden, its outline shows through.
- A shadow on the ground shows where a falling block will land.

## 4. Squashing, and why upgrades matter

This is the heart of the upgrade feel. Every beast has **toughness**, shown as dots on its forehead. Every squash has **power**:

| Squash | Power |
|---|---|
| Against a loose block | 1 × your Weight |
| Against a solid block, a cliff or the edge of the board **[You]** | 2 × your Weight |
| A block dropped one level | 2 × your Weight |
| A block dropped two or three levels | 4 × your Weight |
| Two friends in a line or on one square, both pushing the same way | Add both Weights together |

Power at or above its toughness beats the beast. Less, and it survives. Squashes don't add up.

**Weight** starts at 1 and can be upgraded to 3. With Weight 1, a Big H (toughness 2) needs something that can't move: a solid block, a cliff or the edge. With Weight 2, any block will do. That is how a level that beat you becomes one you can handle, without a health bar.

| World | Beast | Hatchling | Big H |
|---|---|---|---|
| 1 and 2 | 1 | 1 | 2 |
| 3 | 2 | 2 | 4 |
| 4 | 2 | 3 | 4 |
| 5 | 3 | 3 | 6 |

Everything can be beaten without Weight 3. In world 5, for example, Weight 2 and a two-level drop beats a Big H.

### Rage

When a **Big H** survives a squash, it becomes **enraged** for 6 seconds: it turns red, moves twice as fast, and smashes loose blocks in its way. It only charges in straight lines, though, and running into a solid block makes it dizzy for 3 seconds. A failed squash is dangerous, but it's also a chance.

The last beast of a level is always enraged, so levels end with a bang instead of a long chase.

## 5. The heroes

Everybody pushes and pulls the same way. Each hero has one **button skill** with a wait, and one small talent. All wear the diamond, after the `◄►` of 1984.

| Hero | Button skill | Talent | Opens |
|---|---|---|---|
| **Scout** | **Dash:** 4 squares, straight past beasts | Walks 10% faster | Start |
| **Smith** | **Anvil:** a loose block becomes solid for 10 s | +1 heart | Start |
| **Carpenter** | **Plank:** a small bridge or a ramp, for 20 s | Jumps down two levels safely | Start |
| **Climber** | **Rope:** climb one level. Friends can use it for 8 s | Beasts notice you later | Beat world 1 |
| **Bell Ringer** | **Bell:** beasts nearby run to the bell for 5 s | Sees eggs shake before they hatch | Beat world 1 |
| **Mason** | **New Block:** puts a loose block in front of you | Pulls two blocks at once | Beat world 2 |
| **Firework Maker** | **Rocket:** pushes a row from far away, as hard as you do | Explosive blocks don't hurt you | Beat world 3 |

*Built: Scout (ready again after 6 s), Smith (12 s), Carpenter (14 s), Climber (8 s) and Bell Ringer (14 s) and Mason (10 s).* The Climber and the Bell Ringer open when you beat 1-10, the Mason when you beat 2-10. At most 6 made blocks are on the board at once. Friends may choose the same hero, because not everybody has all six yet.

**Good together:** the Bell Ringer calls a crowd under a bridge and the Mason drops a block on it. The Smith makes an anvil for the Scout. The Carpenter lays a ramp and everybody sends blocks down it.

## 6. The beasts

Two thirds of the beasts on a board are common ones. Special beasts each change one rule.

| Beast | From | Old or new | What it does | Weak spot |
|---|---|---|---|---|
| **Beast** | 1-1 | 1984 | Walks towards you. Uses ramps and bridges | Any squash |
| **Big H** | 1-3 | 1984, rage is new | Slow and tough. Becomes enraged | Solid blocks, cliffs, the edge and drops |
| **Egg** | 1-6 | 1984 | Hatches after 25 s. Can be pushed, or squashed | Be quick |
| **Hatchling** | 1-6 | 1984 | Pushes blocks, and squashes heroes and other beasts with them | It beats its own friends |
| **Hopper** | 2-1 | New | Jumps up and down one level | Dizzy for a moment after each landing |
| **Digger** | 2-6 | New | Tunnels under one block and comes up behind it | Can't dig under solid blocks. Moving earth shows its path |
| **Twins** | 3-1 | New | Two on a rope. If one is beaten, it's back after 5 s | Beat both in time. Good for two friends |
| **Mimic** | 3-5 | New | Looks like a loose block until you touch it | It blinks, and its shadow is wrong |
| **Mother** | 4-1 | New | Lays an egg every 15 s and stays away from you | Corner her |
| **Lifter** | 4-3 | New | Carries a block over its head and throws it | Squash it while it aims: it drops the block on itself |

**How they look:** the posts of the H are its horns and legs, and the bar is its face. Colour and shape show the kind, so nobody depends on colour alone.

**How they think:** beasts take the shortest way to the closest hero, ramps and bridges included. One in four tries to cut you off instead. They never look up, so a block on an edge is always a good trap.

### Bosses

| World | Boss | The fight |
|---|---|---|
| 1 | **Capital H** | A giant Big H, 2 squares wide. Make it charge into solid blocks, then squash it while it's dizzy |
| 2 | **The Ladder** | Many H's on top of each other. Each drop from above knocks one off, and they fight on |
| 3 | **The Bridge Keeper** | Stands under the bridges and shakes them. Only drops hurt it |
| 4 | **The Queen** | Her eggs hatch all around. Push her own eggs back into her |
| 5 | **The Typewriter** | A machine that stamps new H's onto the board. Jam it with blocks, row by row |

A boss needs 3 to 5 good squashes instead of one.

**Capital H as built:** it has 4 lives (5 to 8 in a group), and only a dizzy Capital H can be hurt. It charges in straight lines, smashes loose blocks and runs over its own friends. A solid block, a cliff or the edge of the board stops it and makes it dizzy for 4 seconds. Then any block pushed into it takes 1 life for each point of power, so Weight, solid blocks and drops shorten the fight. After every good squash it calls 2 more beasts and is enraged again. It never leaves the ground.

**The Ladder as built:** a tower with 5 lives, one H for each (7, 8, 9 and 10 in a group). Only blocks that fall on it hurt it, so lure it to the foot of a cliff. It leans for 1 second, with red squares on the ground where it is going to fall, then falls on as many squares as it has H's left. A solid block stops the fall. Afterwards it lies dizzy for 2.5 seconds: time to get a block over it.

**The Bridge Keeper as built:** it has 4 lives (5 to 8 in a group), walks around in the low sand and stands under the bridges. Only blocks that fall on it hurt it, from a cliff or from its own bridge. It shakes for 1 second first, with red squares on the ground around it and on the whole bridge above it: get off them. After every good drop it calls more beasts.

## 7. The worlds

| World | New in the land | Feels like |
|---|---|---|
| 1. **The Green Field** | Cliffs and ramps | 1984 comes alive |
| 2. **The Quarry** | Two-level drops, sliding blocks | Heavy and dangerous |
| 3. **The River** | Bridges, gaps to fill, lifts | Two boards on top of each other |
| 4. **The Nest** | Cracked floors, eggs everywhere | A race against the clock |
| 5. **The Print Shop** | Explosive blocks, everything mixed | The machine where the H's come from |

**Ten levels in a world [You]:** a new beast or a new kind of land comes only every few levels. In between are levels with another layout for what you already know. Levels in bold are such layouts, added when worlds grew from 5 to 10 levels.

**World 1 as built:** 1-1 The Old Field (3 beasts, starts flat, then rises), 1-2 **Two Hills**, 1-3 The Hills (Big H), 1-4 **The Long Ridge**, 1-5 **The Hollow** (you start on high ground around a low field), 1-6 The Nest (eggs and hatchlings), 1-7 **Egg Corner**, 1-8 The Bridge, 1-9 **The Dry Canal**, 1-10 Capital H.

**World 2 as built:** 2-1 The Stone Steps (Hoppers, land up to 3 high), 2-2 **The Terraces**, 2-3 The Slide (smooth stone), 2-4 **The Crossroads**, 2-5 **The Long Drop**, 2-6 The Dig Site (Diggers), 2-7 **The Molehills**, 2-8 **The Old Mine**, 2-9 The Great Pit (36 × 22 squares, the first level larger than the screen), 2-10 The Ladder.

**World 3 as built:** 3-1 The Crossing (a river with two bridges, Twins), 3-2 **The Bend**, 3-3 The Lifts (lifts up to the high ground), 3-4 **Up and Down**, 3-5 Stepping Stones (two rivers to fill in, Mimics), 3-6 **The Island**, 3-7 **The Zigzag**, 3-8 **The Canals**, 3-9 Two Boards (36 × 22 squares, with long bridges over the low land), 3-10 The Bridge Keeper. Every beast here is tougher, as in the table of section 4. Twins never get more than 4 squares apart.

**Room to push:** every height except the stairs needs at least 3 × 3 squares of room, because blocks are hard to push around on a strip of 2 **[You]**. All 30 levels follow this, on every board size, and a test checks it.

Each level has a hand-made layout of cliffs, ramps and bridges. Loose blocks and beasts are placed anew each time, so you learn the land but can't learn a level by heart. After placing them, the game checks that every beast can be reached.

### Big and dark levels [You]

Big levels are built (2-9, 3-9, and every level in a group of two or more). Dark levels come with world 4.

- **Big levels** are larger than the screen. The screen follows you, and you explore to find all the beasts.
- **Dark levels:** you only see a small circle around you. Lamps stand around the level. Walk up to one to light it, and that part of the level stays bright.
- **In the dark you see only the eyes** of beasts, and you hear them before they come close. So the dark is tense, but never unfair.
- **Lights help you win:** a lit area shows every beast in it, and which blocks you can use.
- **Ideas to try:** a beast that puts lamps out, a lamp block you can push along, a hero with a bigger light, and a store upgrade for a wider circle.
- **With friends** everybody carries a light, so splitting up shows more of the level but is more dangerous.

## 8. Upgrade to progress

**The feel [You]:** a new level beats you. You keep your coins, buy something, and get further. Later you go back to it and win easily.

### Coins

- Every beast you squash pays coins: 1 for a common one, 3 for a special one. You keep them when you lose.
- Two beasts with one push pay double, and three pay triple. So good play pays more than long play.
- The first win of a level pays 10 coins more (20 when worlds had 5 levels, so a whole world still pays the same). Replaying a level you have beaten pays half.

### The store

Each level of an upgrade costs 1×, 2×, 4×, 7×, then 12× the base price, as in *Survival as a Monster*. They count for all heroes.

| Upgrade | Base price | Levels | Per level |
|---|---|---|---|
| **Weight** | 60 | 2 | +1 Weight |
| **Hearts** | 8 | 5 | +1 heart (you start with 3) |
| **Quick Feet** | 8 | 5 | +4% walking speed |
| **Quick Hands** | 8 | 5 | Your skill is ready 6% sooner |
| **Strong Arms** | 12 | 3 | Pull one more block at once |
| **Long Shove** | 12 | 3 | A pushed block slides one square further when you double-tap |
| **Aftershock** | 15 | 5 | Beasts beside a squash are dizzy for 0.4 s longer |
| **Warm Eggs** | 15 | 5 | Eggs take 3 s longer to hatch |
| **Thick Skin** | 15 | 3 | A hit makes nearby beasts dizzy, for longer each time |
| **Greed** | 15 | 5 | +6% coins |
| **Second Wind** | 30 | 3 | Get up again by yourself, once per level and upgrade |
| **Fresh Start** | 8 | 3 | Come back with 1 more heart (you start with 2) |
| **Restless** | 6 | 5 | You're a ghost 0.7 s sooner (you start with 5 s) |
| **Boo!** | 10 | 3 | Beasts near you are dizzy when you come back, 1 s for each level |
| **Hero mastery**, one each | 30 | 3 | A better button skill |

*Built: Weight, Hearts, Quick Feet, Quick Hands, Aftershock (0.4 s for each level) Thick Skin (0.7 s for each level), Strong Arms, Greed, Second Wind, Fresh Start, Restless and Boo!.* Fresh Start and Boo! also count for Second Wind, so they help when you play alone. The store is open from the start.

**Thick Skin** used to make you safe for longer, but 3 seconds are now free for everybody. So it became: a hit makes nearby beasts dizzy.

**Weight is the big one.** It costs 60 and then 120 coins, and each step changes how you play whole worlds. The others make you a bit better each time.

### How hard should it be?

Tries a decent solo player needs for a new level, buying upgrades along the way:

| World | Tries per level | Without any upgrades |
|---|---|---|
| 1 | 2 to 4 | Hard, but a very good player can do it |
| 2 | 3 to 5 | Nearly impossible |
| 3 to 5 | 4 to 7 | Hopeless in practice |

That was roughly 5 to 8 hours for the whole game with 5 levels in a world, so with 10 it is more like 10 to 16. This is an estimate, and the bot has to confirm it.

**How we check it:** as in *Survival as a Monster*, a bot plays hundreds of rounds with different upgrades. For each level we want it to lose at least 4 in 5 rounds with the upgrades you'd have on arrival, and to win at least 4 in 5 with those from one world later.

## 9. Five players

Rooms work as in the other two games: **Start a group** gives a 2-digit code, friends type it in, and late friends can join in the middle. The code uses its own prefix, so it never meets the other games' codes.

*Built, except what is marked below.* Every player has a colour: Blue, Orange, Pink, Teal or White.

### What grows with the group

| Players | Beasts | Board, in squares |
|---|---|---|
| 1 | 100% | 24 × 15 |
| 2 | 145% | 28 × 18 |
| 3 | 185% | 32 × 20 |
| 4 | 220% | 36 × 22 |
| 5 | 250% | 40 × 24 |

- **All beasts are there from the start.** The first numbers were higher (215% for three players), but that was too crowded **[You]**. A level can take off more with `extra`: on The Hills (1-3) three players now meet 9 beasts, not 15.
- **Level 1-1 is the exception [You]:** always 3 beasts on the small board, also for a group, so new players can get the hang of the game.
- **The board grows with the group.** Five heroes on a small board would run out of blocks and get in each other's way. The middle of the level stays the same, and more land is opened around it.
- **Blocks grow with the board:** about 1 square in 4 has a loose block.
- **Toughness doesn't grow.** Otherwise Weight would lose its meaning in a group.
- The screen follows your own hero. Arrows at the edge point to friends, and to the last beasts.

### Everybody brings their own upgrades

- Your squash uses your own Weight, and everybody gets full coins for every beast.
- **What you bought never makes the level harder** for your friends. Only the number of players counts.
- **Juniors get help** (not built yet)**:** somebody with far fewer upgrades than the strongest friend gets 2 more hearts, and pushes at the group's middle Weight, rounded down. So a new player can really take part.
- A win counts for everybody there. A level opens for you as soon as you have won the one before it.

### Friends don't block each other [You]

- Friends walk through each other and can share a square. They are drawn side by side, with their names on top of each other.
- A push from a shared square counts the Weight of everybody there who pushes the same way.
- A beast that reaches a shared square hurts one friend at a time.
- You can't pull a block onto a square where a friend still stands.

### Falling and getting up

- After a hit you can't be hurt for 3 seconds and walk straight through beasts, so two of them can't pin you down **[You]**.
- Out of hearts? You're a grave for 5 seconds, and then a ghost **[You]**. You steer it yourself, and it flies through everything: blocks, beasts, cliffs and water. Beasts don't notice it, and it can't push.
- A ghost beside a friend, at any height, comes back at once on the friend's square, with 2 hearts **[You]** and 3 seconds in which it can't be hurt. If a friend waits at your grave, you're back after the 5 seconds.
- You never come back with more hearts than you can have.
- When everybody is down, ghosts too, the round is over. Alone, you have no grave: out of hearts means over, unless you have Second Wind.
- There is no pause in a group. Its button opens a small menu while the game goes on.

## 10. Controls

| | Computer | Tablet or phone |
|---|---|---|
| Move and push | WASD or arrow keys | Joystick with four directions, left thumb |
| Pull | Hold Space | Hold the PULL button |
| Button skill | E | The big button, right thumb |

Hold a key and you keep walking. A key pressed just before the end of a step counts for the next one, so turns feel quick.

## 11. Look and sound

- **The studio's pencil:** wobbly ink lines (`#3b3836`), flat colours, paper `#fffaf0`, the handwritten font, and white buttons with a rough edge.
- **Heroes** are stick figures, like those of the platformer, in their own colour.
- **No gore:** a squashed beast goes flat like paper, turns into a loose letter "H" and flutters away.
- **Big squashes** shake the screen a little, and a triple one stamps "HHH!" across it.
- **Sound:** made in the browser without sound files, as in the other games. The first level begins with the PC speaker beeps of 1984, and the band joins in when the cliff rises.
- **Music (built):** our own fast chip tunes in the spirit of Super Hexagon, with the pulse waves, racing chords and noise drums of an old handheld, plus a deep kick and an echo from side to side. Six tunes: menu, field, hills, quarry, river and boss. Each level names its own tune (`song`), and neighbours mostly differ. Every try starts at another strong part. An enraged beast adds hats and higher notes, the last beast makes it 6% faster, and a hit or a pause makes it sound as if it came from another room. New worlds get their own tune in `SONGS`.

## 12. Technology

One `index.html`, plain JavaScript on a 2D canvas, PeerJS included in the file, nothing to build, and saves kept in the browser. Same as the other two games.

**Why no 3D engine?** The *rules* are 3D: every block and beast has x, y and height. The *picture* is drawn from back to front with the studio's pencil. That keeps the hand-drawn look, a small file and good speed on tablets. The price is that the camera can't turn. A real 3D engine could turn it, but would need a new art style.

The rules never touch the screen or sound, so the bot can play without a browser.

### Who decides what

| Thing | Decided by |
|---|---|
| When you step, your upgrades and coins | Your device |
| Hearts, and whether a beast touched you | Host. You get 0.12 s to be gone, because your steps arrive a little late |
| Where every block is, and who pushed first | **Host** |
| Beasts, eggs, squashes and falling blocks | Host |

**This was the biggest technical risk.** In our other games players hardly ever touch the same thing. Here, two friends can push the same block in the same moment. How it works now: your device shows your step at once and sends it to the host. The host does everybody's steps in the order they arrive and sends the whole game (about 1 kB) to everybody 20 times a second, so a lost message never matters. If a friend was first, your block glides to where it really is.

The tests play five devices over a pretend line that is slow and loses messages, and every device has to end up with the same game. `tools/many-players.html` shows several players on one computer.

## 13. Build order

1. **One board:** push, pull, Beast, Big H, squash. *Built, together with step 2.* Is it fun already?
2. **Height:** cliffs, ramps, drops, bridges, and the view from the concept drawing. *Built: `index.html`.*
3. **Five players on one board,** with pushes in order. *Built, with bigger boards for groups and a screen that follows you.*
4. **World 1:** 5 levels at first, 3 heroes, rage, eggs and Capital H. *Built.*
5. **Coins, the store and the bot.** *Built, with six upgrades.* World 1 still needs tuning by real players. The bot won 9, 3, 5, 1 and 3 rounds in levels 1 to 5 without upgrades (of 16, in level 5 of 9), and 15, 12, 11, 11 and 8 with 1 more Weight, 3 more Hearts and 3 Quick Feet. That was before cliffs and the edge counted as solid, so it's easier now: with those upgrades the bot won all 16 rounds of 1-5.
6. **Worlds 2 to 5,** one at a time, with their beasts, heroes and boss. *World 2 is built,* with the first big level. It isn't tuned yet and is too easy in places: with 1 more Weight, 3 more Hearts and 3 Quick Feet the bot won 12, 14, 10 and 11 of 16 rounds on 2-1 to 2-4. On 2-5 it nearly always ran out of its 4 minutes. To try next: quicker beasts (a level's `quick` at 0.6, which no level uses yet) brought 2-1 and 2-3 down to 7 wins, and on 2-2 it took 4 Hoppers and 4 Big H's as well to get to 6. *World 3 is built* too, and is much harder: with 1 more Weight, 3 more Hearts and 3 Quick Feet the bot won 2, 2, 1 and 9 of 16 rounds on 3-1, 3-3, 3-4 and 3-5, and with 2 more Weight, 5 Hearts and 5 Quick Feet 9, 4 and 5 on 3-1, 3-2 and 3-3 (3-2 after it lost 1 Beast and 1 Hopper). The boss is easier than the levels before it. The bot doesn't use lifts or the Mason, so people may do better. Dark levels come with world 4.
   *Then the three worlds grew to 10 levels each.* The level numbers in steps 5 and 6 above are the old ones, with 5 levels in a world. A short bot check (up to 9 rounds a level) put the new levels close to their neighbours; only 1-9 was far too hard and got fewer beasts. World 2 is still the easy one, and world 3 the hard one.
7. **Music.** *Built.* Touch controls and publishing are *built*: the game is at https://rappscott1.github.io/beast-dos-remake/.

After step 5 there is a complete small game to play with friends. That is the moment to decide what to change.

## 14. Decisions

**Decided [You]:** remake with height, studio look, more heroes and beasts, mostly H shapes, up to 5 players, hard levels that upgrades make easier, a first level of 24 × 15 squares, and later levels that are larger than the screen or dark. The fixed, hand-drawn view and separate levels were proposed, and the first build uses the fixed view.

**The name** is *Block the Beast*, because *Beast* belongs to the 1984 game.

**Maybe later:** two players on one keyboard, endless mode, a level editor.
