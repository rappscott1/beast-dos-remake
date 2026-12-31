"use strict";
/* Checks the rules without a browser: node tools/test-rules.js
   The wild play takes a while. To split it over 8 runs at the same time: node tools/test-rules.js 1/8, then 2/8 and so on. */
const fs = require("fs"), path = require("path"), assert = require("assert");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const R = new Function(html.match(/<script id="rules">([\s\S]*?)<\/script>/)[1] + "\nreturn Rules;")();
const { N, S, E, W, TUNE } = R, DT = 1 / 60;

const flat = (rows, more = {}) => ({ land: rows, ramps: [], bridges: [], solids: [], start: [0, 0], ...more });
const make = level => R.newRound({ bare: true, level });
const wait = (G, secs, input = {}) => { for (let t = 0; t < secs; t += DT) R.step(G, input, DT); };
const press = (G, dir, pull) => { const n = G.tried; for (let i = 0; i < 60 && G.tried === n; i++) R.step(G, { dir, pull }, DT); wait(G, 0.2); };
const pos = e => [e.x, e.y, e.z];
const heard = (G, name) => G.fx.some(e => e[0] === name);
const freeze = b => { b.dizzy = 99; return b; }; // it stands still, but can be squashed

const [part, parts] = (process.argv[2] || "1/1").split("/").map(Number);
let passed = 0; const failed = [];
function test(name, go) { try { go(); passed++; } catch (e) { failed.push(name); console.log("FAILED: " + name + "\n  " + e.message.split("\n").slice(0, 6).join("\n  ")); } }

test("a row of blocks moves together", () => {
  const G = make(flat(["000000"])), a = R.addBlock(G, 1, 0, 0), b = R.addBlock(G, 2, 0, 0); press(G, E);
  assert.deepEqual([pos(G.hero), pos(a), pos(b)], [[1, 0, 0], [2, 0, 0], [3, 0, 0]]);
});
test("the edge of the board stops a row", () => { const G = make(flat(["000"])); R.addBlock(G, 1, 0, 0); R.addBlock(G, 2, 0, 0); press(G, E); assert.deepEqual(pos(G.hero), [0, 0, 0]); });
test("solid blocks never move", () => { const G = make(flat(["0000"], { solids: [[1, 0]] })); press(G, E); assert.deepEqual(pos(G.hero), [0, 0, 0]); });
test("pulling brings the block along, walking doesn't", () => {
  const G = make(flat(["00000"], { start: [2, 0] })), b = R.addBlock(G, 1, 0, 0); press(G, E); assert.equal(b.x, 1); press(G, W); press(G, E, true); assert.equal(b.x, 2); assert.equal(G.hero.x, 3);
});
test("a beast is squashed against a loose block, a solid one and the edge", () => {
  for (const kind of ["loose", "solid", "edge"]) { const G = make(flat([kind === "edge" ? "000" : "00000"])); R.addBlock(G, 1, 0, 0); if (kind !== "edge") R.addBlock(G, 3, 0, 0, kind === "solid"); freeze(R.addBeast(G, "beast", 2, 0, 0)); press(G, E); assert.equal(G.beasts.length, 0, kind); assert.equal(G.over, "won"); }
});
test("a beast with free space behind it is pushed along", () => { const G = make(flat(["00000"])), b = (R.addBlock(G, 1, 0, 0), freeze(R.addBeast(G, "beast", 2, 0, 0))); press(G, E); assert.deepEqual(pos(b), [3, 0, 0]); });
test("a Big H needs a solid block, and is enraged by a loose one", () => {
  const G = make(flat(["00000"])), b = freeze(R.addBeast(G, "big", 2, 0, 0)); R.addBlock(G, 1, 0, 0); const back = R.addBlock(G, 3, 0, 0); press(G, E); assert.equal(G.beasts.length, 1); assert.ok(b.rage > 0);
  const Q = make(flat(["00000"])); freeze(R.addBeast(Q, "big", 2, 0, 0)); R.addBlock(Q, 1, 0, 0); R.addBlock(Q, 3, 0, 0, true); press(Q, E); assert.equal(Q.beasts.length, 0); assert.ok(back);
});
test("a cliff and the edge of the board are as good as a solid block against a Big H", () => {
  for (const land of ["000", "0001"]) { const G = make(flat([land])); freeze(R.addBeast(G, "big", 2, 0, 0)); R.addBlock(G, 1, 0, 0); press(G, E); assert.equal(G.over, "won", land); }
});
test("a dropped block squashes a Big H below", () => { const G = make(flat(["1100"])), b = R.addBlock(G, 1, 0, 1); freeze(R.addBeast(G, "big", 2, 0, 0)); press(G, E); wait(G, 0.6); assert.equal(G.beasts.length, 0); assert.deepEqual(pos(b), [2, 0, 0]); });
test("a block with another one on top is too heavy", () => { const G = make(flat(["0000"])); R.addBlock(G, 1, 0, 0); R.addBlock(G, 1, 0, 1); press(G, E); assert.equal(G.hero.x, 0); });
test("you can't climb a cliff, and jump down only one level", () => {
  let G = make(flat(["0100"])); press(G, E); assert.equal(G.hero.x, 0);
  G = make(flat(["1000"])); press(G, E); assert.equal(G.hero.x, 0, "one tap isn't enough"); wait(G, 0.4, { dir: E }); assert.ok(G.hero.x >= 1); assert.equal(G.hero.z, 0);
  G = make(flat(["2000"])); wait(G, 1.5, { dir: E }); assert.equal(G.hero.x, 0);
});
test("ramps go up and down", () => {
  const L = flat(["111", "000", "000"], { ramps: [[1, 1, N]], start: [1, 2] }), G = make(L); press(G, N); assert.deepEqual(pos(G.hero), [1, 1, 0]); press(G, N); assert.deepEqual(pos(G.hero), [1, 0, 1]); press(G, S); press(G, S); assert.deepEqual(pos(G.hero), [1, 2, 0]);
});
test("you and beasts use the sides of a ramp, blocks don't", () => {
  const L = flat(["111", "000", "000"], { ramps: [[1, 1, N]], start: [0, 1] }); let G = make(L); press(G, E); assert.deepEqual(pos(G.hero), [1, 1, 0]); press(G, E); assert.deepEqual(pos(G.hero), [2, 1, 0]); press(G, W); press(G, N); assert.deepEqual(pos(G.hero), [1, 0, 1]);
  G = make({ ...L, land: ["0111", "0000", "0000"], ramps: [[2, 1, N]] }); R.addBlock(G, 1, 1, 0); press(G, E); assert.equal(G.hero.x, 0, "a block doesn't go in from the side");
  G = make({ ...L, land: ["111", "101", "000"], start: [0, 1] }); press(G, E); assert.deepEqual(pos(G.hero), [1, 1, 0], "from the cliff beside it"); press(G, E); assert.deepEqual(pos(G.hero), [2, 1, 1]);
  G = make({ ...L, start: [1, 0] }); const b = R.addBeast(G, "beast", 0, 1, 0); assert.deepEqual(R.route(G, b), E);
});
test("after a hit you walk through beasts for 3 seconds, out of a pinch", () => {
  const G = make(flat(["0000000"], { start: [3, 0] })), a = R.addBeast(G, "beast", 2, 0, 0), b = R.addBeast(G, "beast", 4, 0, 0); a.wait = b.wait = 99; press(G, E); assert.equal(G.hero.hearts, 2); assert.equal(G.hero.x, 3); press(G, E); press(G, E); assert.equal(G.hero.x, 5); assert.equal(G.hero.hearts, 2); assert.equal(b.x, 4);
  wait(G, 3); press(G, W); assert.equal(G.hero.hearts, 1);
});
test("one block goes up a ramp, two don't", () => {
  const L = flat(["000111"], { ramps: [[2, 0, E]] }); let G = make({ ...L, land: ["000111"] }), b = R.addBlock(G, 1, 0, 0); press(G, E); press(G, E); assert.deepEqual(pos(b), [3, 0, 1]);
  G = make(flat(["0000111"], { ramps: [[3, 0, E]] })); R.addBlock(G, 1, 0, 0); R.addBlock(G, 2, 0, 0); press(G, E); assert.equal(G.hero.x, 0);
});
test("a block slides down a ramp and squashes a Big H", () => {
  const G = make(flat(["1110000000"], { land: ["1100000000"], ramps: [[2, 0, W]] })), b = R.addBlock(G, 1, 0, 1); freeze(R.addBeast(G, "big", 7, 0, 0)); press(G, E); wait(G, 1); assert.equal(G.beasts.length, 0); assert.deepEqual(pos(b), [6, 0, 0]);
});
test("a bridge has room underneath, and a block pushed off lands below", () => {
  const L = flat(["111", "101", "000"], { land: ["10001", "10001", "00000"], bridges: [[1, 0, 1], [2, 0, 1], [3, 0, 1]], start: [0, 0] }), G = make(L); press(G, E); press(G, E); assert.deepEqual(pos(G.hero), [2, 0, 1]);
  freeze(R.addBeast(G, "beast", 2, 0, 0)); assert.equal(G.hero.hearts, 3); const b = R.addBlock(G, 2, 1, 0); assert.ok(R.holds(G, 2, 1, 1)); assert.ok(b);
  const Q = make(L); const c = R.addBlock(Q, 1, 0, 1); Q.hero.x = 1; Q.hero.y = 0; Q.hero.z = 0; wait(Q, 0.3); assert.deepEqual(pos(c), [1, 0, 1], "a block on a bridge doesn't fall on you");
});
test("a filled gap becomes ground", () => { const G = make(flat(["11011"])), b = R.addBlock(G, 1, 0, 1); press(G, E); wait(G, 0.5); assert.deepEqual(pos(b), [2, 0, 0]); press(G, E); press(G, E); assert.deepEqual(pos(G.hero), [3, 0, 1]); });
test("a beast shoved off an edge is dizzy", () => { const G = make(flat(["11100"])), b = R.addBeast(G, "beast", 2, 0, 1); b.wait = 9; R.addBlock(G, 1, 0, 1); press(G, E); wait(G, 0.2); assert.deepEqual(pos(b), [3, 0, 0]); assert.ok(b.dizzy > 0); });
test("beasts find you up a ramp, and three hits end the round", () => {
  const G = make(flat(["1111", "0000", "0000"], { ramps: [[3, 1, N]], start: [0, 0] })); R.addBeast(G, "beast", 0, 2, 0); R.addBeast(G, "beast", 1, 2, 0); wait(G, 60); assert.equal(G.over, "lost"); assert.equal(G.hero.hearts, 0);
});
test("an enraged Big H smashes loose blocks and is dizzy after a solid one", () => {
  const G = make(flat(["0000000000"], { start: [9, 0], solids: [[5, 0]] })), b = R.addBeast(G, "big", 1, 0, 0); R.addBlock(G, 3, 0, 0); b.rage = 6; b.wait = 0; wait(G, 1.2); assert.ok(heard(G, "smash") && heard(G, "crash")); assert.ok(b.dizzy > 0); assert.equal(b.x, 4); assert.equal(G.hero.hearts, 3);
});

/* together */
const team = (level, slots) => R.newRound({ bare: true, level, slots });
const as = (kind, level, up) => R.newRound({ bare: true, level, crew: { 0: { kind, up } } });
const put = (p, x, y, z) => { p.x = x; p.y = y; p.z = z; p.from = [x, y, z]; };
test("more players, more beasts, and everybody starts on a free square", () => {
  const all = [0, 1, 2, 3, 4], round = 1 + R.LEVELS.findIndex(l => l.name === "The Hills"), one = R.newRound({ seed: 3, round }), five = R.newRound({ seed: 3, round, slots: all }); assert.equal(one.total, 7); assert.equal(five.total, 10); for (const slots of [[0], [0, 1, 2], all]) assert.equal(R.newRound({ seed: 3, slots }).total, 3); /* the first level stays small */ assert.equal(new Set(five.heroes.map(p => pos(p).join())).size, 5);
});
test("a block hops a friend on top, never squashes them", () => {
  const G = team(flat(["000000"]), [0, 1]), f = G.heroes[1], b = R.addBlock(G, 1, 0, 0); put(f, 2, 0, 0); press(G, E); assert.deepEqual(pos(b), [2, 0, 0]); assert.deepEqual(pos(f), [2, 0, 1]); press(G, E); assert.deepEqual(pos(f), [3, 0, 1], "and rides along"); assert.equal(f.hearts, 3);
});
test("friends walk through each other and can share a square", () => {
  const G = team(flat(["000000"]), [0, 1]), f = G.heroes[1]; put(f, 1, 0, 0); press(G, E); assert.deepEqual(pos(G.hero), [1, 0, 0]); assert.deepEqual(pos(f), [1, 0, 0]); press(G, E); assert.deepEqual(pos(G.hero), [2, 0, 0]); assert.deepEqual(pos(f), [1, 0, 0]);
  const D = team(flat(["000000"]), [0, 1]); put(D.heroes[1], 2, 0, 0); D.heroes[1].queue.push({ n: 1, d: W }); press(D, E); press(D, E); assert.deepEqual([D.hero.x, D.heroes[1].x], [2, 1], "straight through");
});
test("a block takes everybody on a square along, and never lands on them", () => {
  const G = team(flat(["000000"]), [0, 1, 2]), [, f, h] = G.heroes, b = R.addBlock(G, 1, 0, 0); put(f, 2, 0, 0); put(h, 2, 0, 0); press(G, E); assert.deepEqual(pos(b), [2, 0, 0]); assert.deepEqual(pos(f), [2, 0, 1]); assert.deepEqual(pos(h), [2, 0, 1]); press(G, E); assert.deepEqual(pos(f), [3, 0, 1]); assert.deepEqual(pos(h), [3, 0, 1]);
});
test("you can't pull a block onto a friend who shares your square", () => {
  const G = team(flat(["000000"], { start: [2, 0] }), [0, 1]), f = G.heroes[1], b = R.addBlock(G, 1, 0, 0); put(f, 2, 0, 0); R.step(G, { dir: E, pull: true }, DT); wait(G, 0.3); assert.deepEqual(pos(b), [1, 0, 0]); assert.deepEqual(pos(f), [2, 0, 0]);
});
test("a beast hurts the friend on a square who can be hurt, one at a time", () => {
  const G = team(flat(["000000"]), [0, 1]), f = G.heroes[1]; put(f, 0, 0, 0); G.hero.safe = 9; const b = R.addBeast(G, "beast", 1, 0, 0); b.wait = 0; wait(G, 0.7); assert.equal(G.hero.hearts, 3); assert.equal(f.hearts, 2);
});
test("two friends on one square push together too", () => {
  const G = team(flat(["0000000"], { start: [1, 0] }), [0, 1]), f = G.heroes[1]; put(f, 1, 0, 0); R.addBlock(G, 2, 0, 0); freeze(R.addBeast(G, "big", 3, 0, 0)); R.addBlock(G, 4, 0, 0); f.queue.push({ n: 1, d: E }); R.step(G, {}, DT); press(G, E); assert.equal(G.over, "won");
});
test("two friends in a line squash a Big H against a loose block", () => {
  const G = team(flat(["0000000"], { start: [1, 0] }), [0, 1]), f = G.heroes[1]; put(f, 0, 0, 0); R.addBlock(G, 2, 0, 0); freeze(R.addBeast(G, "big", 3, 0, 0)); R.addBlock(G, 4, 0, 0); f.queue.push({ n: 1, d: E }); R.step(G, {}, DT); press(G, E); assert.equal(G.over, "won");
});
const bury = p => { p.hearts = 0; p.down = true; p.ghost = false; p.rev = 0; p.queue = []; p.grab = null; };
test("you're a grave for 5 seconds, then a ghost, and come back at a friend with 2 hearts", () => {
  const G = team(flat(["00000000"]), [0, 1]), f = G.heroes[1]; put(f, 5, 0, 0); const b = R.addBeast(G, "beast", 6, 0, 0); f.hearts = 1; for (let i = 0; i < 300 && !f.down; i++) R.step(G, {}, DT); assert.ok(f.down); assert.equal(G.over, null); b.dizzy = 99;
  f.queue.push({ n: 1, d: W }); wait(G, 4.8); assert.ok(!f.ghost); assert.equal(f.x, 5, "a grave doesn't move"); wait(G, 0.4); assert.ok(f.ghost && f.down); assert.equal(R.heroAt(G, 5, 0, 0), undefined, "beasts can't touch it");
  for (let n = 2; n < 6; n++) { f.queue.push({ n, d: W }); wait(G, 0.3); } assert.ok(!f.down && !f.ghost); assert.deepEqual(pos(f), pos(G.hero)); assert.equal(f.hearts, 2); assert.ok(f.safe > 0 && heard(G, "ghost") && heard(G, "up"));
  bury(f); bury(G.hero); wait(G, 0.1); assert.equal(G.over, "lost");
});
test("a ghost flies through blocks, beasts, cliffs and water, and hurts nothing", () => {
  const G = R.newRound({ bare: true, level: flat(["000300000"], { solids: [[1, 0]], water: [[4, 0, 4, 0]], bridges: [[6, 0, 2]] }), slots: [0, 1], size: 1 }), f = G.heroes[1], loose = R.addBlock(G, 2, 0, 0), b = freeze(R.addBeast(G, "beast", 5, 0, 0)); put(G.hero, 0, 0, 0); put(f, 8, 0, 0); bury(G.hero); wait(G, 5.1); assert.ok(G.hero.ghost);
  const zs = [0]; for (let x = 1; x < 7; x++) { press(G, E); assert.equal(G.hero.x, x); zs.push(G.hero.z); } assert.deepEqual(zs, [0, 0, 0, 3, 0, 0, 2]); assert.equal(loose.x, 2); assert.equal(b.x, 5); assert.ok(G.hero.ghost); press(G, W); assert.equal(G.hero.x, 5); press(G, E); press(G, E); assert.ok(!G.hero.down); assert.deepEqual(pos(G.hero), [8, 0, 0]);
  const Q = team(flat(["000000"]), [0, 1]); put(Q.heroes[1], 5, 0, 0); bury(Q.hero); wait(Q, 5.1); press(Q, W); assert.equal(Q.hero.x, 0, "the edge of the board"); Q.heroes[1].away = true; wait(Q, 0.1); assert.equal(Q.over, "lost");
});
test("the comeback upgrades: more hearts, sooner a ghost, and Boo!", () => {
  const G = R.newRound({ bare: true, level: flat(["00000000"]), slots: [0, 1], crew: { 0: { kind: "scout", up: { fresh: 3, restless: 5, boo: 2, hearts: 3 } } } }); put(G.hero, 1, 0, 0); put(G.heroes[1], 0, 0, 0); const b = R.addBeast(G, "beast", 7, 0, 0); b.wait = 99; bury(G.hero); wait(G, 1.3); assert.ok(G.hero.down); b.x = 2; wait(G, 0.4); assert.ok(!G.hero.down); assert.equal(G.hero.hearts, 5); assert.ok(b.dizzy > 1.5);
  const Q = as("scout", flat(["00000"]), { fresh: 3, wind: 1 }); Q.hero.hearts = 1; R.addBeast(Q, "beast", 1, 0, 0).wait = 0; wait(Q, 1); assert.equal(Q.hero.hearts, 3, "never more than all your hearts");
});
test("a friend who steps away in time isn't hit", () => {
  for (const flee of [true, false]) { const G = team(flat(["00000", "00000"]), [0, 1]), f = G.heroes[1]; put(f, 2, 0, 0); f.far = true; const b = R.addBeast(G, "beast", 3, 0, 0); b.wait = 0.01; for (let i = 0; i < 60 && !f.grab; i++) { b.wait = Math.min(b.wait, 0.01); R.step(G, {}, DT); } assert.ok(f.grab); b.dizzy = 0; if (flee) f.queue.push({ n: 1, d: S }); wait(G, 0.14); assert.equal(f.hearts, flee ? 3 : 2); }
});
const same = (H, C) => { const row = G => JSON.stringify([G.heroes.map(p => [p.slot, ...pos(p), p.hearts, p.down, !!p.ghost]), G.beasts.map(b => [b.id, ...pos(b), b.kind, b.lives]).sort((a, b) => a[0] - b[0]), G.high.join(), G.coins, G.heroes.map(p => [p.kind, p.most, p.up.weight, p.up.feet]), G.blocks.filter(b => !b.solid).map(b => [b.id, ...pos(b)]).sort((a, b) => a[0] - b[0])]); const inn = (A, B) => A.planks.every(q => q.t < 1 || B.planks.some(o => o.x === q.x && o.y === q.y && o.z === q.z && String(o.up) === String(q.up) && (o.what || 0) === (q.what || 0))); return row(H) === row(C) && inn(H, C) && inn(C, H); }; // a plank that's about to go may be gone on one side
function online(seed, secs, lag, loss, deaths) { // one host, four friends, and a line that is slow and loses messages
  let k = seed; const dice = () => (k = (k * 48271) % 2147483647) / 2147483647, slots = [0, 1, 2, 3, 4], round = 1 + seed % R.LEVELS.length, kinds = Object.keys(R.HEROES), crew = Object.fromEntries(slots.map(j => [j, { kind: kinds[(j + seed) % 6], up: { feet: j, weight: j % 3 } }])), H = R.newRound({ seed, slots, round, crew }), air = []; for (const p of H.heroes) p.far = p.slot > 0;
  const friends = [1, 2, 3, 4].map(me => R.joinRound({ me, round, crew, size: 5 })), dirs = slots.map(() => null); let now = 0, seq = 0, most = 0, fell = 0; const send = go => { if (dice() > loss) air.push([now + lag * (0.5 + dice()), go]); };
  for (let i = 0; i < secs * 60; i++) {
    now += DT; const calm = i > (secs - 3) * 60; if (i % 12 === 0) slots.forEach(j => { dirs[j] = calm || dice() < 0.2 ? null : R.DIRS[Math.floor(dice() * 4)]; }); if (calm) for (const b of H.beasts) b.dizzy = 9;
    for (const p of H.heroes) if (!p.down) p.hearts = p.most; if (H.over) break; if (deaths && !calm && i % 200 === 100) { const p = H.heroes[1 + Math.floor(i / 200) % 4]; if (!p.down) { bury(p); fell++; } } // friends fall, fly as ghosts and come back
    const skill = () => !calm && dice() < 0.02; if (round === 1 && i % 300 === 299) H.rising = H.L.rise ? 0.01 : 0;
    R.step(H, { dir: dirs[0], pull: dice() < 0.1, skill: skill() }, DT); friends.forEach((C, j) => R.follow(C, { dir: dirs[j + 1], pull: j === 2, skill: skill() }, DT));
    if (i % 3 === 0) { const news = R.pack(H, 7, seq++); most = Math.max(most, news.length); friends.forEach(C => { send(() => R.hear(C, 7, news)); const acts = JSON.parse(JSON.stringify(R.sendActs(C))); send(() => R.hearActs(H, C.me, acts)); }); }
    for (let j = air.length - 1; j >= 0; j--) if (air[j][0] <= now) air.splice(j, 1)[0][1]();
    if (i % 20 === 0) for (const G of [H, ...friends]) { const seen = new Map(); for (const e of [...G.blocks, ...G.heroes.filter(p => !p.down)]) { const q = pos(e).join(); if (e.hero && seen.get(q) === "hero") continue; assert.ok(!seen.has(q), `two in one place: seed ${seed}, ${G === H ? "host" : "friend " + G.me} at ${q}`); seen.set(q, e.hero ? "hero" : "block"); } }
  }
  if (!H.over) for (const C of friends) R.hear(C, 7, R.pack(H, 7, seq)); // one last message that isn't lost, because a block may have grown back just now
  return { H, friends, most, fell, flew: H.fx.filter(e => e[0] === "up").length };
}
test("five devices on a slow line that loses messages end up with the same game", () => {
  let steps = 0, big = 0, ended = 0, falls = 0, backs = 0;
  for (let seed = 1; seed <= 30; seed++) { if (seed % parts !== part - 1) continue; const { H, friends, most, fell, flew } = online(seed, 25, seed % 2 ? 0.05 : 0.15, 0.15, seed % 3 === 0); big = Math.max(big, most); falls += fell; backs += flew; if (H.over) { ended++; continue; } for (const C of friends) { assert.equal(C.acts.length, 0, "steps without an answer"); assert.ok(same(H, C), "seed " + seed + ", friend " + C.me); steps += C.hero.got; } }
  console.log(`  online: ${steps} steps by friends, ${falls} fell and ${backs} came back as ghosts, ${ended} games ended early, biggest message ${big} bytes`); assert.ok(steps > 500 / parts);
});

/* world 1 */
const use = (G, d) => { G.hero.face = d; const n = G.skills; for (let i = 0; i < 60 && G.skills === n; i++) R.step(G, { skill: true }, DT); wait(G, 0.2); };
test("the Scout dashes past beasts, but not through blocks, and then has to wait", () => {
  let G = as("scout", flat(["0000000"])); R.addBeast(G, "beast", 2, 0, 0).wait = 99; use(G, E); assert.equal(G.hero.x, 4); assert.equal(G.hero.hearts, 3); G.hero.wait = 0; R.step(G, { skill: true }, DT); assert.equal(G.hero.x, 4); assert.ok(G.hero.cool > 5);
  G = as("scout", flat(["0000000"])); R.addBlock(G, 3, 0, 0); use(G, E); assert.equal(G.hero.x, 2); assert.ok(R.HEROES.scout.pace < 1);
});
test("the Smith's anvil makes a block solid for a while", () => {
  const G = as("smith", flat(["0000000"], { start: [4, 0] })), b = R.addBlock(G, 3, 0, 0); assert.equal(G.hero.hearts, 4); use(G, W); press(G, W); assert.equal(b.x, 3); assert.ok(R.hard(b)); wait(G, R.TUNE.iron); press(G, W); assert.equal(b.x, 2);
  const Q = as("smith", flat(["00000"])); freeze(R.addBeast(Q, "big", 2, 0, 0)); R.addBlock(Q, 1, 0, 0); R.addBlock(Q, 3, 0, 0).iron = 5; press(Q, E); assert.equal(Q.over, "won");
});
test("the Carpenter makes a ramp and a bridge, which fall apart later, and jumps down two levels", () => {
  let G = as("carpenter", flat(["0111"])); use(G, E); press(G, E); assert.deepEqual(pos(G.hero), [1, 0, 1]); wait(G, R.TUNE.plank); assert.equal(G.ramp.size, 0);
  G = as("carpenter", flat(["100011"])); use(G, E); assert.equal(G.planks.length, 3); press(G, E); press(G, E); assert.deepEqual(pos(G.hero), [2, 0, 1]); wait(G, R.TUNE.plank + 0.5); assert.deepEqual(pos(G.hero), [2, 0, 0]); assert.equal(G.bridge.size, 0);
  G = as("carpenter", flat(["2000"])); wait(G, 1, { dir: E }); assert.ok(G.hero.x > 0); assert.equal(G.hero.z, 0);
});
test("bought Weight squashes a Big H against a loose block, Hearts and Quick Feet work", () => {
  const G = as("scout", flat(["00000"]), { weight: 1, hearts: 2, feet: 5 }); assert.equal(G.hero.hearts, 5); freeze(R.addBeast(G, "big", 2, 0, 0)); R.addBlock(G, 1, 0, 0); R.addBlock(G, 3, 0, 0); press(G, E); assert.equal(G.over, "won"); assert.equal(G.coins, 3);
  const far = up => { const Q = as("smith", flat(["0".repeat(40)]), up); wait(Q, 3, { dir: E }); return Q.hero.x; }; assert.ok(far({ feet: 5 }) > far({}) + 3);
  assert.deepEqual([0, 1, 2].map(n => R.price("weight", n)), [60, 120, null]);
});
test("an egg can be rolled and squashed, and hatches if you're too slow", () => {
  let G = make(flat(["00000"])), b = R.addBeast(G, "egg", 1, 0, 0); press(G, E); assert.equal(b.x, 2); assert.equal(G.hero.hearts, 3); G = make(flat(["0000"])); R.addBeast(G, "egg", 2, 0, 0); R.addBlock(G, 1, 0, 0); R.addBlock(G, 3, 0, 0); press(G, E); assert.equal(G.over, "won");
  G = make(flat(["000000000"])); b = R.addBeast(G, "egg", 8, 0, 0); b.hatch = 1; wait(G, 1.2); assert.equal(b.kind, "hatch");
});
test("a hatchling pushes blocks: into its own friends, and into you", () => {
  let G = make(flat(["0000000"], { start: [6, 0] })), b = R.addBeast(G, "hatch", 0, 0, 0); freeze(R.addBeast(G, "beast", 3, 0, 0)); R.addBlock(G, 2, 0, 0); R.addBlock(G, 4, 0, 0); b.wait = 0; wait(G, 3); assert.equal(G.beasts.length, 1);
  G = make(flat(["00000"], { start: [4, 0] })); b = R.addBeast(G, "hatch", 1, 0, 0); R.addBlock(G, 3, 0, 0); wait(G, 12); assert.ok(G.hero.hearts < 3); assert.equal(G.hero.x, 4);
});
test("two beasts in a line are squashed with one push, and pay double", () => { for (const [n, coins] of [[1, 1], [2, 4], [3, 9]]) { const G = make(flat(["0".repeat(n + 2)])); R.addBlock(G, 1, 0, 0); for (let x = 2; x < n + 2; x++) freeze(R.addBeast(G, "beast", x, 0, 0)); press(G, E); assert.equal(G.over, "won"); assert.equal(G.coins, coins); } });
const arena = (rows, more) => { const G = make(flat(rows, more)), b = R.addBeast(G, "capital", 4, 1, 0); return [G, b]; };
test("Capital H is dizzy after charging into something, and only then can be squashed", () => {
  const Z = "000000000000"; let [G, b] = arena([Z, Z, Z], { start: [9, 1], solids: [[8, 1]] }); assert.equal(R.beastAt(G, 5, 1, 0), b); assert.equal(b.lives, 4); b.rage = 6; b.wait = 0; put(G.hero, 9, 1, 0); wait(G, 1); assert.equal(b.x, 6); assert.ok(b.dizzy > 0);
  put(G.hero, 4, 1, 0); R.addBlock(G, 5, 1, 0); press(G, E); assert.equal(b.lives, 2); assert.ok(b.rage > 0); // a solid block behind it: twice as good assert.ok(G.beasts.length >= 1);
  [G, b] = arena([Z, Z, Z], { start: [2, 1], solids: [[6, 1]] }); b.wait = 99; R.addBlock(G, 3, 1, 0); press(G, E); assert.equal(b.lives, 4); assert.equal(G.hero.x, 2);
  put(b, 7, 1, 0); b.dizzy = 9; G.blocks.filter(q => q.solid).forEach(q => { q.solid = false; }); put(b, 4, 1, 0); press(G, E); assert.equal(b.lives, 3); // any block will do
  G.beasts.splice(0, 9, b); b.dizzy = 9; b.lives = 1; put(G.hero, 2, 1, 0); press(G, E); assert.equal(G.over, "won"); assert.ok(G.coins >= 20);
});
test("Capital H smashes loose blocks and runs over its friends, and never leaves the ground", () => {
  const Z = "000000000000", [G, b] = arena([Z, Z, Z], { start: [11, 1], solids: [[10, 1]] }); R.addBlock(G, 7, 1, 0); freeze(R.addBeast(G, "beast", 8, 1, 0)); b.rage = 6; b.wait = 0; wait(G, 1.5); assert.equal(G.beasts.length, 1); assert.ok(heard(G, "smash"));
});
test("the first level rises after the first squash, with everything on it", () => {
  const G = R.newRound({ seed: 5 }), n = G.blocks.length, b = G.beasts.pop(); assert.equal(Math.max(...G.high.flat()), 0); R.addBeast(G, "beast", b.x, b.y, 0); G.rising = 0.01; wait(G, 0.05); assert.ok(G.rose); assert.equal(G.ramp.size, 4); assert.equal(G.blocks.length + G.regrow.length, n);
  for (const e of [...G.blocks, ...G.beasts, ...G.heroes]) assert.equal(e.z, G.high[e.y][e.x]); assert.equal(R.newRound({}).high[0][5], 0);
});

/* world 2 */
const slickOn = (rows, slick, more) => make(flat(rows, { slick, ...more }));
test("a block slides over smooth stone to its end, and squashes what's in the way", () => {
  let G = slickOn(["00000000"], [[2, 0, 5, 0]]), b = R.addBlock(G, 1, 0, 0); press(G, E); wait(G, 1); assert.deepEqual(pos(b), [6, 0, 0]); assert.equal(G.hero.x, 1);
  G = slickOn(["00000000"], [[2, 0, 5, 0]]); b = R.addBlock(G, 1, 0, 0); freeze(R.addBeast(G, "big", 4, 0, 0)); press(G, E); wait(G, 1); assert.equal(G.over, "won"); assert.deepEqual(pos(b), [3, 0, 0]);
  G = slickOn(["11110000"], [[2, 0, 3, 0]]); b = R.addBlock(G, 1, 0, 1); freeze(R.addBeast(G, "big", 4, 0, 0)); press(G, E); wait(G, 1); assert.equal(G.over, "won"); assert.deepEqual(pos(b), [4, 0, 0], "off the edge at the end");
});
test("a drop of two levels is twice as strong", () => { for (const [land, left] of [["2200", 3], ["1100", 4]]) { const G = make(flat([land, "0000"])), b = R.addBeast(G, "ladder", 2, 0, 0); freeze(b); R.addBlock(G, 1, 0, +land[0]); press(G, E); wait(G, 0.6); assert.equal(b.lives, left); assert.equal(G.beasts.length, 1 + 5 - left, "the ones knocked off fight on"); } });
test("The Ladder isn't hurt by a push, and its last H's go with one drop", () => {
  let G = make(flat(["000000"])), b = freeze(R.addBeast(G, "ladder", 2, 0, 0)); R.addBlock(G, 1, 0, 0); R.addBlock(G, 3, 0, 0, true); press(G, E); assert.equal(b.lives, 5); assert.equal(G.hero.x, 0);
  G = make(flat(["1100", "0000"])); b = freeze(R.addBeast(G, "ladder", 2, 0, 0)); b.lives = 1; R.addBlock(G, 1, 0, 1); press(G, E); wait(G, 0.6); assert.equal(G.over, "won"); assert.equal(G.coins, 20);
});
test("The Ladder leans, then falls on you, also up on a cliff. A solid block stops it, and you can step aside", () => {
  const fall = (land, solids, go) => { const G = make(flat(land, { start: [4, 0], solids })), b = R.addBeast(G, "ladder", 0, 0, 0); b.calm = 0; b.wait = 0; wait(G, 0.3); assert.ok(b.rage > 0 && heard(G, "lean")); if (go) press(G, S); wait(G, 1); assert.ok(heard(G, "slam") && b.dizzy > 0); return G.hero.hearts; };
  assert.equal(fall(["000000", "000000"], []), 2); assert.equal(fall(["000222", "000222"], []), 2); assert.equal(fall(["000000", "000000"], [[2, 0]]), 3); assert.equal(fall(["000000", "000000"], [], true), 3);
});
test("a Hopper jumps up a cliff and over blocks, and is dizzy after it. A common beast can't", () => {
  for (const kind of ["hopper", "beast"]) { const G = make(flat(["001100"], { start: [3, 0] })), b = R.addBeast(G, kind, 0, 0, 0); G.hero.safe = 99; b.wait = 0; let jumped = false; for (let i = 0; i < 300; i++) { R.step(G, {}, DT); if (b.z === 1) { jumped = true; assert.ok(b.dizzy > 0); break; } } assert.equal(jumped, kind === "hopper"); }
  const G = make(flat(["000000"], { start: [5, 0] })), b = R.addBeast(G, "hopper", 0, 0, 0); R.addBlock(G, 2, 0, 0); assert.deepEqual(R.route(G, b), E); assert.equal(R.climb(G, 1, 0, 0, E).join(), "2,0,1"); assert.equal(R.climb(make(flat(["02"])), 0, 0, 0, E), null);
});
test("a Digger goes under one loose block, but not under a solid one or two in a row", () => {
  const dig = add => { const G = make(flat(["0000000"], { start: [6, 0] })), b = R.addBeast(G, "digger", 1, 0, 0); G.hero.safe = 99; b.wait = 0; add(G); return [G, b]; };
  let [G, b] = dig(G => R.addBlock(G, 2, 0, 0)); wait(G, 0.3); assert.ok(b.under); assert.equal(R.beastAt(G, ...pos(b)), undefined, "nothing touches it down there"); wait(G, R.TUNE.dig); assert.ok(!b.under); assert.equal(b.x, 3);
  [G, b] = dig(G => R.addBlock(G, 2, 0, 0, true)); wait(G, 4); assert.ok(b.x < 2 && !b.under); [G, b] = dig(G => { R.addBlock(G, 2, 0, 0); R.addBlock(G, 3, 0, 0); }); wait(G, 4); assert.ok(b.x < 2 && !b.under);
  [G, b] = dig(G => R.addBlock(G, 2, 0, 0)); wait(G, 0.3); R.addBlock(G, 3, 0, 0); wait(G, 2); assert.ok(!b.under && !R.voxel(G, ...pos(b)), "it comes up beside a block that's in the way");
});
test("the Climber goes up a cliff, and friends follow by the rope", () => {
  const G = R.newRound({ bare: true, level: flat(["0111"]), slots: [0, 1], crew: { 0: { kind: "climber" } } }), f = G.heroes[1]; put(f, 3, 0, 1); put(G.hero, 0, 0, 0); use(G, E); assert.deepEqual(pos(G.hero), [1, 0, 1]); assert.equal(G.planks[0].what, 1); press(G, E); put(f, 0, 0, 0); f.queue.push({ n: 1, d: E }); wait(G, 0.3); assert.deepEqual(pos(f), [1, 0, 1]);
  wait(G, R.TUNE.rope); assert.equal(G.planks.length, 0); put(G.hero, 3, 0, 1); put(f, 0, 0, 0); f.queue.push({ n: 2, d: E }); wait(G, 0.3); assert.equal(f.x, 0); const Q = as("climber", flat(["02"])); use(Q, E); assert.equal(Q.hero.x, 0, "two levels are too much");
});
test("beasts far away don't notice a Climber", () => { for (const kind of ["climber", "scout"]) { const G = as(kind, flat(["0".repeat(20)])), b = R.addBeast(G, "beast", 15, 0, 0); assert.equal(R.route(G, b) === null, kind === "climber"); } });
test("beasts run to a bell they hear, and forget about you", () => {
  const G = as("ringer", flat(["000000000000"], { start: [3, 0] })), b = R.addBeast(G, "beast", 11, 0, 0); G.hero.wait = 0; use(G, E); assert.deepEqual([G.planks[0].x, G.planks[0].what], [6, 2]); b.wait = 0; wait(G, 3.5); assert.ok(b.x <= 7 && b.x >= 5, "at the bell: " + b.x); assert.equal(G.hero.hearts, 3); wait(G, 6); assert.equal(G.planks.length, 0); assert.ok(G.hero.hearts < 3);
  const D = as("ringer", flat(["2000"])); use(D, E); assert.deepEqual([D.planks[0].x, D.planks[0].z], [3, 0]);
});
test("Quick Hands, Aftershock and Thick Skin work", () => {
  const G = as("scout", flat(["0000000"]), { hands: 5 }); use(G, E); assert.ok(G.hero.cool < 4.3);
  const Q = as("scout", flat(["0000000", "0000000"]), { shock: 5 }); freeze(R.addBeast(Q, "beast", 2, 0, 0)); const o = R.addBeast(Q, "beast", 3, 1, 0); o.wait = 99; R.addBlock(Q, 1, 0, 0); R.addBlock(Q, 3, 0, 0); press(Q, E); assert.ok(o.dizzy > 1.5);
  const P = as("scout", flat(["000", "000"]), { skin: 3 }), b = R.addBeast(P, "beast", 1, 0, 0); b.wait = 99; press(P, E); assert.equal(P.hero.hearts, 2); assert.ok(b.dizzy > 1.5);
});

/* world 3 */
const river = (row = "1101111", x = 2, more) => flat([row, row.replace(/0/g, "0")], { water: [[x, 0, x, 1]], ...more });
test("nobody walks into the river, but a block that falls in becomes ground", () => {
  const G = make(river()); press(G, E); press(G, E); assert.equal(G.hero.x, 1); const M = make(river("1110111", 3)); const b = R.addBlock(M, 1, 0, 1), n = M.regrow.length; press(M, E); press(M, E); wait(M, 1);
  assert.ok(!M.blocks.includes(b) && heard(M, "fill")); assert.equal(M.high[0][3], 1); assert.equal(M.regrow.length, n + 1); assert.deepEqual(M.filled, [3]); for (let i = 0; i < 4; i++) press(M, E); assert.ok(M.hero.x >= 4, "walks over it: " + M.hero.x);
});
test("a beast pushed into the river climbs out dizzy", () => { const G = make(river("1110111", 3)), b = freeze(R.addBeast(G, "beast", 2, 0, 1)); R.addBlock(G, 1, 0, 1); press(G, E); b.dizzy = 0; wait(G, 0.6); assert.ok(heard(G, "splash")); assert.ok(!R.wet(G, ...pos(b)) && b.dizzy > 0 && G.beasts.includes(b)); });
test("a lift carries you, a block and a beast up and down", () => {
  for (const what of ["hero", "block", "beast"]) { const G = make(flat(["00000", "00000"], { start: what === "hero" ? [2, 0] : [0, 1], lifts: [[2, 0, 0, 2]] })), e = what === "hero" ? G.hero : what === "block" ? R.addBlock(G, 2, 0, 0) : freeze(R.addBeast(G, "beast", 2, 0, 0)); let top = 0, low = 9;
    for (let i = 0; i < 60 * 12; i++) { R.step(G, {}, DT); assert.ok(e.z >= G.high[0][2]); if (what === "beast") e.dizzy = 9; top = Math.max(top, e.z); if (top === 2) low = Math.min(low, e.z); } assert.deepEqual([top, low], [2, 0], what); }
});
test("beat both Twins within 5 seconds, or the other one is back", () => {
  const G = make(flat(["0".repeat(12), "0".repeat(12)], { start: [0, 0] })), a = R.addBeast(G, "twin", 2, 0, 0), b = R.addBeast(G, "twin", 9, 1, 0); a.mate = b.id; b.mate = a.id; R.addBlock(G, 1, 0, 0); R.addBlock(G, 3, 0, 0, true); freeze(a); freeze(b); G.hero.up.weight = 2; press(G, E);
  assert.equal(G.beasts.length, 1); assert.equal(G.coins, 0); wait(G, 4); assert.equal(G.beasts.length, 1); wait(G, 1.5); assert.equal(G.beasts.length, 2); assert.equal(G.beasts[1].mate, b.id); assert.equal(b.mate, G.beasts[1].id);
});
test("a Mimic stands still until you touch it", () => {
  const G = make(flat(["00000"])), b = R.addBeast(G, "mimic", 2, 0, 0); R.addBeast(G, "egg", 4, 0, 0).hatch = 99; wait(G, 3); assert.deepEqual(pos(b), [2, 0, 0]); assert.ok(b.hid); press(G, E); press(G, E); assert.ok(!b.hid && heard(G, "mimic")); assert.equal(G.hero.hearts, 3); wait(G, 3); assert.ok(G.hero.hearts < 3);
});
test("the Mason puts a block down, fills the river with it, and pulls two", () => {
  const G = as("mason", river()); use(G, E); assert.ok(R.voxel(G, 1, 0, 1)); G.hero.cool = 0; press(G, E); wait(G, 1); assert.equal(G.high[0][2], 1); assert.equal(G.regrow.length, 0); assert.equal(G.made.length, 0);
  for (const [arms, most] of [[0, 2], [1, 3]]) { const P = as("mason", flat(["00000000"], { start: [3, 0] }), { arms }); for (const x of [0, 1, 2]) R.addBlock(P, x, 0, 0); press(P, E, true); assert.equal([4, 3, 2, 1, 0].filter(x => R.voxel(P, x, 0, 0) && x > 3 - most && x < 4).length, most); assert.equal(!!R.voxel(P, 0, 0, 0), most < 3); }
  const O = as("mason", flat(["0".repeat(20), "0".repeat(20)])); for (let i = 0; i < 9; i++) { O.hero.x = i * 2; O.hero.cool = 0; use(O, S); } assert.ok(O.made.length <= TUNE.made && O.blocks.length === O.made.length, "only so many at once");
});
test("Second Wind gets you up once", () => { const G = as("scout", flat(["00000", "00000"]), { wind: 1 }); G.hero.hearts = 1; const b = R.addBeast(G, "beast", 1, 0, 0); wait(G, 1.5); assert.equal(G.hero.hearts, 2); assert.ok(heard(G, "wind") && !G.over); wait(G, 12); assert.equal(G.over, "lost"); });
test("beasts in world 3 are tougher", () => { const G = make(flat(["00000"], { tough: { beast: 2 } })); R.addBlock(G, 1, 0, 0); R.addBlock(G, 3, 0, 0); const b = freeze(R.addBeast(G, "beast", 2, 0, 0)); press(G, E); assert.ok(G.beasts.includes(b) && !b.rage); });
test("only a drop hurts the Bridge Keeper", () => {
  const rows = ["1111111111", "0000000000", "0000000000"], G = make(flat(rows, { start: [0, 1] })), b = freeze(R.addBeast(G, "keeper", 2, 1, 0)); R.addBeast(G, "egg", 9, 2, 0).hatch = 99; const n = b.lives; R.addBlock(G, 1, 1, 0); R.addBlock(G, 4, 1, 0, true); press(G, E); assert.equal(b.lives, n);
  const D = make(flat(["1111111111", "1111111111", "0000000000", "0000000000"], { start: [2, 0] })), k = freeze(R.addBeast(D, "keeper", 2, 2, 0)), m = k.lives; R.addBeast(D, "egg", 9, 3, 0).hatch = 99; R.addBlock(D, 2, 1, 1); press(D, S); wait(D, 1); assert.equal(k.lives, m - 1); assert.ok(D.beasts.length > 2, "it calls new ones");
});
test("the Bridge Keeper shakes the bridge above it, after a warning", () => {
  const G = make(flat(["11111", "00000", "00000", "00000", "11111"], { start: [2, 0], bridges: [[2, 1, 1], [2, 2, 1], [2, 3, 1]] })), b = R.addBeast(G, "keeper", 2, 3, 0); b.calm = 0; b.wait = 0; press(G, S); assert.deepEqual(pos(G.hero), [2, 1, 1]); assert.ok(heard(G, "grip")); assert.equal(G.hero.hearts, 3); b.x = 2; wait(G, 1.2); assert.ok(heard(G, "quake")); assert.equal(G.hero.hearts, 2);
});

/* the real levels */
for (let round = 1; round <= R.LEVELS.length; round++) for (const size of [1, 2, 3, 4, 5]) for (const risen of round === 1 ? [false, true] : [false]) test(`level ${round}${risen ? " after it rose" : ""} for ${size}: every square can be reached and has a way back, and the ramps are free`, () => {
  const G = R.newRound({ bare: true, round, size }); assert.ok(G.high.every(r => r.length === G.w)); if (risen) R.rise(G); for (const [k, q] of G.ramp) { const x = k % G.w, y = Math.floor(k / G.w); assert.ok(!R.voxel(G, x - q.up[0], y - q.up[1], q.lo), "below " + [x, y]); assert.ok(!R.voxel(G, x + q.up[0], y + q.up[1], q.lo + 1), "above " + [x, y]); assert.equal(G.high[y + q.up[1]][x + q.up[0]], q.lo + 1, "ramp " + [x, y]); }
  const home = pos(G.hero), all = new Set([home.join()]), line = [home], into = new Map(), miss = []; // into = from where you can step onto a square
  const lifts = [...G.lift.values()], step = (q, t) => { const k = t.join(); if (!into.has(k)) into.set(k, []); into.get(k).push(q.join()); if (!all.has(k)) { all.add(k); line.push(t); } };
  for (const q of line) for (const up of lifts.length ? [0, 1, 2] : [0]) { // with the lifts low, and one and two levels up
    for (const l of lifts) { G.high[l.y][l.x] = Math.min(l.hi, l.lo + up); if (l.x === q[0] && l.y === q[1]) for (const z of [q[2] - 1, q[2] + 1]) if (z >= l.lo && z <= l.hi) step(q, [l.x, l.y, z]); }
    if (R.holds(G, ...q)) for (const d of R.DIRS) { const t = R.walk(G, ...q, d); if (t) step(q, t); }
  }
  for (const l of lifts) G.high[l.y][l.x] = l.lo;
  const back = new Set([home.join()]); for (const k of back) for (const q of into.get(k) || []) back.add(q); const L = R.LEVELS[round - 1], [w, h] = R.TUNE.size[L.same ? 0 : size - 1]; assert.equal(G.w, Math.max(w, L.land[0].length)); assert.equal(G.h, Math.max(h, L.land.length));
  for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) { const q = [x, y, G.high[y][x]]; if (!R.voxel(G, ...q) && !G.water.has(x + y * G.w) && !(all.has(q.join()) && back.has(q.join()))) miss.push(q.join()); }
  assert.deepEqual(miss, []);
});
test("every world has 10 levels with a boss at the end, and every level has a name, a tune and a tip of its own", () => {
  assert.equal(R.LEVELS.length, R.WORLDS.length * R.PER); R.LEVELS.forEach((l, i) => { assert.ok(l.song && l.tip, l.name); assert.equal(["capital", "ladder", "keeper"].some(k => l[k]), i % R.PER === R.PER - 1, l.name); }); for (const k of ["name", "tip"]) assert.equal(new Set(R.LEVELS.map(l => l[k])).size, R.LEVELS.length);
});
for (const L of R.LEVELS) test(L.name + " has room to push on every height", () => {
  for (const size of [1, 3, 5]) {
    const G = R.newRound({ round: 1 + R.LEVELS.indexOf(L), size, bare: true }), dry = (x, y) => !G.water.has(x + y * G.w), H = (x, y) => dry(x, y) ? (G.high[y] || [])[x] : null, three = [0, 1, 2], tight = [];
    for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) { const z = H(x, y), stair = [E, W].some(d => H(x + d[0], y) > z && H(x - d[0], y) < z); if (dry(x, y) && !stair && !three.some(a => three.some(b => three.every(i => three.every(j => H(x - a + i, y - b + j) === z))))) tight.push([x, y, z].join()); }
    assert.deepEqual(tight, []); // every square is part of a flat piece of 3 x 3. Only the stairs are narrower
  }
});
test("600 rounds of wild play never break the world", () => {
  let squashed = 0, lost = 0, rages = 0;
  for (let seed = 1; seed <= 600; seed++) {
    if (seed % parts !== part - 1) continue;
    const kinds = Object.keys(R.HEROES), G = R.newRound({ seed, round: 1 + seed % R.LEVELS.length, crew: { 0: { kind: kinds[seed % 6], up: { arms: seed % 4, feet: seed % 6, shock: seed % 4, skin: seed % 3 } } } }), loose = G.blocks.filter(b => !b.solid).length; assert.ok(loose > 50); let dir = E, k = seed;
    for (let i = 0; i < 60 * 60 && !G.over; i++) {
      if (i % 9 === 0) { k = (k * 1103515245 + 12345) % 2147483648; dir = R.DIRS[(k >> 16) % 4]; } G.hero.hearts = Math.max(G.hero.hearts, seed % 3 ? 1 : 3);
      R.step(G, { dir, pull: (k >> 20) % 3 === 0, skill: (k >> 22) % 5 === 0 }, DT);
      for (const e of G.fx.splice(0)) { if (e[0] === "squash") squashed++; if (e[0] === "rage") rages++; }
      if (i % 20) continue; const seen = new Set();
      for (const b of G.blocks) { assert.equal(R.voxel(G, ...pos(b)), b); assert.ok(b.z >= G.high[b.y][b.x], "block inside the ground"); assert.ok(!seen.has(pos(b).join())); seen.add(pos(b).join()); }
      assert.ok(!seen.has(pos(G.hero).join()), "hero inside a block"); // sharing a square with a beast is fine after a hit
      for (const b of G.beasts) if (b.under) assert.ok(b.kind === "digger"); else if (b.wide) { for (const x of [b.x, b.x + 1]) { assert.ok(x < G.w && b.z === G.high[b.y][x]); assert.ok(!seen.has([x, b.y, b.z].join()), "Capital H in something: seed " + seed); seen.add([x, b.y, b.z].join()); } } else { assert.ok(b.x >= 0 && b.y >= 0 && b.x < G.w && b.y < G.h && b.z >= G.high[b.y][b.x]); assert.ok(!seen.has(pos(b).join()), `two things in one place: seed ${seed}, ${b.kind || "hero"} at ${pos(b)}`); seen.add(pos(b).join()); }
      assert.equal(G.blocks.filter(b => !b.solid && !G.made.includes(b)).length + G.regrow.length, loose); assert.ok(G.made.length <= TUNE.made + 2);
    }
    if (G.over === "lost") lost++;
  }
  console.log(`  wild play: ${squashed} squashed, ${rages} rages, ${lost} rounds lost (part ${part} of ${parts})`); assert.ok(squashed > 50 / parts);
});

console.log(`${passed} passed, ${failed.length} failed`); process.exit(failed.length ? 1 : 0);
