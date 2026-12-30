"use strict";
/* A bot plays the real rules: node tools/balance-bot.js [round] [games] [first seed] [settings]
   Settings try out other numbers without changing the game: beast=0.7 weight=2 hearts=5
   It walks to a place where a push squashes something, and tries out moves in a copy of the game to see what the next second could bring.
   Good for comparing two settings, not for telling how hard the game is for a person. */
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const R = new Function(html.match(/<script id="rules">([\s\S]*?)<\/script>/)[1] + "\nreturn Rules;")();
const round = +process.argv[2] || 1, games = +process.argv[3] || 40, first = +process.argv[4] || 1, MOST = 240, WAIT = 0.15, TRIES = 20;
let s = 1; const random = () => (s = (s * 48271) % 2147483647) / 2147483647;

const other = process.argv.slice(5); for (const a of other) { const [k, v] = a.split("="); if (k === "beast") R.KINDS.beast.step = +v; else R.TUNE[k] = +v; }

function kills(G, q, d) { // would a push from here squash a beast?
  let c = R.next(G, ...q, d), n = 0; for (let b; c && (b = R.voxel(G, ...c)); c = R.next(G, ...c, d)) { if (b.solid || R.voxel(G, c[0], c[1], c[2] + 1)) return false; n++; }
  const b = n && c && R.beastAt(G, ...c); if (!b) return false;
  if (!R.holds(G, ...c)) return false; const e = R.next(G, ...c, d), v = e && R.voxel(G, ...e); return R.TUNE.weight * (v && v.solid ? 2 : !e || v ? 1 : 0) >= R.KINDS[b.kind].tough;
}
function think(G) {
  const p = G.hero, home = [p.x, p.y, p.z], danger = q => G.beasts.some(b => !(b.dizzy > 0) && b.z === q[2] && Math.abs(b.x - q[0]) + Math.abs(b.y - q[1]) <= 1);
  for (const d of R.DIRS) if (kills(G, home, d)) return d;
  const near = q => Math.min(...G.beasts.map(b => Math.abs(b.x - q[0]) + Math.abs(b.y - q[1]) + Math.abs(b.z - q[2])));
  if (near(home) <= 2) { const ways = R.DIRS.map(d => [d, R.walk(G, ...home, d)]).filter(w => w[1] && !R.beastAt(G, ...w[1])).sort((a, b) => near(b[1]) - near(a[1])); if (ways[0] && near(ways[0][1]) >= near(home)) return ways[0][0]; }
  const seen = new Set([home.join()]), line = [[home, null]];
  for (const [q, first] of line) for (const d of R.DIRS) { const t = R.walk(G, ...q, d); if (!t || seen.has(t.join()) || danger(t)) continue; seen.add(t.join()); if (R.DIRS.some(e => kills(G, t, e))) return first || d; line.push([t, first || d]); }
  return R.DIRS[Math.floor(random() * 4)];
}
function copy(G) { // with other dice, so the bot can't see the real future
  const C = { ...G, rand: random, fx: [], hero: { ...G.hero }, beasts: G.beasts.map(b => ({ ...b })), regrow: [...G.regrow], vox: new Array(G.vox.length).fill(null) };
  C.heroes = [C.hero];
  C.blocks = G.blocks.map(b => { const c = { ...b }; C.vox[c.x + (c.y + c.z * C.h) * C.w] = c; return c; }); return C;
}
function decide(G) {
  const p = G.hero, plan = think(G); if (Math.min(...G.beasts.map(b => Math.abs(b.x - p.x) + Math.abs(b.y - p.y))) > 6) return plan;
  let best = -1e9, pick = plan;
  for (let i = 0; i < TRIES; i++) {
    const C = copy(G), start = i < 4 ? plan : i % 5 < 4 ? R.DIRS[i % 5] : null; let dir = start, score = i < 4 ? 4 : 0;
    for (let k = 0; k < 6; k++) { for (let j = 0; j < 5; j++) R.step(C, { dir }, WAIT / 5); dir = random() < 0.2 ? null : R.DIRS[Math.floor(random() * 4)]; }
    score += (G.beasts.length - C.beasts.length) * 60 - (G.hero.hearts - C.hero.hearts) * 100; if (score > best) { best = score; pick = start; }
  }
  return pick;
}
let won = 0, lost = 0, squashed = 0, total = 0; const times = [];
for (let seed = first; seed < first + games; seed++) {
  s = seed * 7919;
  const G = R.newRound({ seed, round }); let dir = null, next = 0;
  while (!G.over && G.t < MOST) { if (G.t >= next) { dir = decide(G); next = G.t + WAIT; } R.step(G, { dir }, 1 / 60); }
  total += G.total; squashed += G.total - G.beasts.length; if (G.over === "won") { won++; times.push(G.t); } else if (G.over) lost++;
}
times.sort((a, b) => a - b);
console.log(`round ${round} ${other.join(" ")}: won ${won}, lost ${lost}, not finished ${games - won - lost} of ${games}; squashed ${Math.round(100 * squashed / total)}%; middle winning time ${times.length ? Math.round(times[times.length >> 1]) : "-"} s`);
