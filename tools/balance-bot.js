"use strict";
/* A bot plays the real rules: node tools/balance-bot.js [level] [games] [first seed] [settings]
   Settings: kind=smith, what was bought: weight=1 hearts=3 feet=2, and other numbers to try out: extra=4 (common beasts) quick=0.8 (their time for a step) big=3 hopper=4 digger=5 twin=2 mimic=3 (so many of them) calm=5 lean=1.2 (The Ladder) beast=0.7 loose=0.3 lives=6 dizzy=5
   It walks to a place where a push squashes something, and tries out moves in a copy of the game to see what the next second could bring.
   Good for comparing two settings, not for telling how hard the game is for a person. */
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const R = new Function(html.match(/<script id="rules">([\s\S]*?)<\/script>/)[1] + "\nreturn Rules;")();
const round = +process.argv[2] || 1, games = +process.argv[3] || 40, first = +process.argv[4] || 1, MOST = 240, WAIT = 0.15, TRIES = 20;
let s = 1; const random = () => (s = (s * 48271) % 2147483647) / 2147483647;

const me = { kind: "scout", up: {} }, other = process.argv.slice(5); for (const a of other) { const [k, v] = a.split("="); if (k === "beast") R.KINDS.beast.step = +v; else if (k === "lives") R.TUNE.boss.lives[0] = R.TUNE.ladder.lives[0] = R.TUNE.keeper.lives[0] = +v; else if (k === "calm" || k === "lean") R.TUNE.ladder[k] = +v; else if (["big", "hopper", "digger", "twin", "mimic"].includes(k)) R.LEVELS[round - 1].beasts[k] = +v; else if (k === "quick") R.LEVELS[round - 1].quick = +v; else if (k === "extra") R.LEVELS[round - 1].beasts.beast = +v; else if (k === "dizzy") R.TUNE.boss.dizzy = +v; else if (k === "kind") me.kind = v; else if (R.STORE[k]) me.up[k] = +v; else R.TUNE[k] = +v; }

function kills(G, q, d) { // would a push from here squash a beast?
  let c = R.next(G, ...q, d), n = 0; for (let b; c && (b = R.voxel(G, ...c)); c = R.next(G, ...c, d)) { if (R.hard(b) || R.voxel(G, c[0], c[1], c[2] + 1)) return false; n++; }
  if (n && c && !R.holds(G, ...c)) { let z = c[2]; while (!R.holds(G, c[0], c[1], z)) z--; const b = R.beastAt(G, c[0], c[1], z); return !!b && !(b.kind === "capital" && !(b.dizzy > 0.3)) && R.power(G.hero) * (c[2] - z > 1 ? 4 : 2) >= R.tough(G, b); } // it falls on somebody
  const b = n && c && R.beastAt(G, ...c); if (!b || b.kind === "ladder" || b.kind === "keeper") return false;
  return R.holds(G, ...c) && (!b.wide || b.dizzy > 0.3) && R.power(G.hero) * Math.max(R.behind(G, b, d), b.wide ? 1 : 0) >= R.tough(G, b);
}
function think(G) {
  const p = G.hero, home = [p.x, p.y, p.z], danger = q => G.beasts.some(b => !(b.dizzy > 0) && !b.hid && b.z === q[2] && Math.max(0, b.x - q[0], q[0] - b.x - (b.wide ? 1 : 0)) + Math.abs(b.y - q[1]) <= 1);
  for (const d of R.DIRS) if (kills(G, home, d)) return d;
  const near = q => Math.min(...G.beasts.map(b => Math.abs(b.x - q[0]) + Math.abs(b.y - q[1]) + Math.abs(b.z - q[2])));
  if (near(home) <= 2) { const ways = R.DIRS.map(d => [d, R.walk(G, ...home, d)]).filter(w => w[1] && !R.beastAt(G, ...w[1])).sort((a, b) => near(b[1]) - near(a[1])); if (ways[0] && near(ways[0][1]) >= near(home)) return ways[0][0]; }
  const seen = new Set([home.join()]), line = [[home, null]];
  for (const [q, first] of line) for (const d of R.DIRS) { const t = R.walk(G, ...q, d); if (!t || seen.has(t.join()) || danger(t)) continue; seen.add(t.join()); if (R.DIRS.some(e => kills(G, t, e))) return first || d; line.push([t, first || d]); }
  return R.DIRS[Math.floor(random() * 4)];
}
function copy(G) { // with other dice, so the bot can't see the real future
  const C = { ...G, rand: random, fx: [], hero: { ...G.hero }, beasts: G.beasts.map(b => ({ ...b })), regrow: [...G.regrow], high: G.high.map(r => [...r]), water: new Set(G.water), filled: [...G.filled], lift: new Map([...G.lift].map(([k, q]) => [k, { ...q }])), planks: G.planks.map(q => ({ ...q })), ramp: new Map(G.ramp), bridge: new Map(G.bridge), vox: new Array(G.vox.length).fill(null) };
  C.heroes = [C.hero];
  C.made = []; C.blocks = G.blocks.map(b => { const c = { ...b }; if (G.made.includes(b)) C.made.push(c); C.vox[c.x + (c.y + c.z * C.h) * C.w] = c; return c; }); return C;
}
const lives = G => G.beasts.reduce((n, b) => n + b.lives, 0);
function decide(G) {
  const p = G.hero, plan = think(G); if (Math.min(...G.beasts.map(b => Math.abs(b.x - p.x) + Math.abs(b.y - p.y))) > 6) return plan;
  let best = -1e9, pick = plan;
  for (let i = 0; i < TRIES; i++) {
    const C = copy(G), start = i < 4 ? plan : i % 5 < 4 ? R.DIRS[i % 5] : i < 10 && !(G.hero.cool > 0) ? "skill" : null; let dir = start, score = i < 4 ? 4 : 0;
    for (let k = 0; k < 6; k++) { for (let j = 0; j < 5; j++) R.step(C, dir === "skill" ? { skill: true } : { dir }, WAIT / 5); dir = random() < 0.2 ? null : R.DIRS[Math.floor(random() * 4)]; }
    score += (G.beasts.length - C.beasts.length) * 60 + lives(G) * 90 - lives(C) * 90 - (G.hero.hearts - C.hero.hearts) * 100; if (score > best) { best = score; pick = start; }
  }
  return pick;
}
let won = 0, lost = 0, squashed = 0, total = 0, coins = 0; const times = [];
for (let seed = first; seed < first + games; seed++) {
  s = seed * 7919;
  const G = R.newRound({ seed, round, crew: { 0: me } }); let dir = null, next = 0;
  while (!G.over && G.t < MOST) { if (G.t >= next) { dir = decide(G); next = G.t + WAIT; } R.step(G, dir === "skill" ? { skill: true } : { dir }, 1 / 60); } coins += G.coins;
  total += G.total; squashed += G.total - G.beasts.length; if (G.over === "won") { won++; times.push(G.t); } else if (G.over) lost++;
}
times.sort((a, b) => a - b);
console.log(`level ${round} ${other.join(" ")}: won ${won}, lost ${lost}, not finished ${games - won - lost} of ${games}; squashed ${Math.round(100 * squashed / total)}%, ${(coins / games).toFixed(1)} coins; middle winning time ${times.length ? Math.round(times[times.length >> 1]) : "-"} s`);
