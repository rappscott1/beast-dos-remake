"use strict";
/* Checks the rules without a browser: node tools/test-rules.js
   The wild play takes a while. To split it over 4 runs at the same time: node tools/test-rules.js 1/4, then 2/4 and so on. */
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
const put = (p, x, y, z) => { p.x = x; p.y = y; p.z = z; p.from = [x, y, z]; };
test("more players, more beasts, and everybody starts on a free square", () => {
  const all = [0, 1, 2, 3, 4], one = R.newRound({ seed: 3, round: 2 }), five = R.newRound({ seed: 3, round: 2, slots: all }); assert.equal(one.total, 7); assert.equal(five.total, 22); for (const slots of [[0], [0, 1, 2], all]) assert.equal(R.newRound({ seed: 3, slots }).total, 3); // the first level stays small assert.equal(new Set(five.heroes.map(p => pos(p).join())).size, 5);
});
test("a block hops a friend on top, never squashes them", () => {
  const G = team(flat(["000000"]), [0, 1]), f = G.heroes[1], b = R.addBlock(G, 1, 0, 0); put(f, 2, 0, 0); press(G, E); assert.deepEqual(pos(b), [2, 0, 0]); assert.deepEqual(pos(f), [2, 0, 1]); press(G, E); assert.deepEqual(pos(f), [3, 0, 1], "and rides along"); assert.equal(f.hearts, 3);
});
test("two friends in a line squash a Big H against a loose block", () => {
  const G = team(flat(["0000000"], { start: [1, 0] }), [0, 1]), f = G.heroes[1]; put(f, 0, 0, 0); R.addBlock(G, 2, 0, 0); freeze(R.addBeast(G, "big", 3, 0, 0)); R.addBlock(G, 4, 0, 0); f.queue.push({ n: 1, d: E }); R.step(G, {}, DT); press(G, E); assert.equal(G.over, "won");
});
test("a friend is a grave until somebody stands beside it for 3 seconds", () => {
  const G = team(flat(["000000"]), [0, 1]), f = G.heroes[1]; put(f, 4, 0, 0); const b = R.addBeast(G, "beast", 5, 0, 0); f.hearts = 1; wait(G, 2); assert.ok(f.down); assert.equal(G.over, null); b.dizzy = 99; put(G.hero, 3, 0, 0); wait(G, 2); assert.ok(f.down); wait(G, 1.3); assert.ok(!f.down); assert.equal(f.hearts, 1);
  f.down = true; G.hero.down = true; wait(G, 0.1); assert.equal(G.over, "lost");
});
test("a friend who steps away in time isn't hit", () => {
  for (const flee of [true, false]) { const G = team(flat(["00000", "00000"]), [0, 1]), f = G.heroes[1]; put(f, 2, 0, 0); f.far = true; const b = R.addBeast(G, "beast", 3, 0, 0); b.wait = 0.01; for (let i = 0; i < 60 && !f.grab; i++) { b.wait = Math.min(b.wait, 0.01); R.step(G, {}, DT); } assert.ok(f.grab); b.dizzy = 0; if (flee) f.queue.push({ n: 1, d: S }); wait(G, 0.14); assert.equal(f.hearts, flee ? 3 : 2); }
});
const same = (H, C) => { const row = G => JSON.stringify([G.heroes.map(p => [p.slot, ...pos(p), p.hearts, p.down]), G.beasts.map(b => [b.id, ...pos(b), b.kind, b.lives]).sort((a, b) => a[0] - b[0]), G.high.join(), G.coins, G.heroes.map(p => [p.kind, p.most, p.up.weight, p.up.feet]), G.planks.map(q => [q.x, q.y, q.z, q.up]), G.blocks.filter(b => !b.solid).map(b => [b.id, ...pos(b)]).sort((a, b) => a[0] - b[0])]); return row(H) === row(C); };
function online(seed, secs, lag, loss) { // one host, four friends, and a line that is slow and loses messages
  let k = seed; const dice = () => (k = (k * 48271) % 2147483647) / 2147483647, slots = [0, 1, 2, 3, 4], round = 1 + seed % 5, kinds = Object.keys(R.HEROES), crew = Object.fromEntries(slots.map(j => [j, { kind: kinds[(j + seed) % 3], up: { feet: j, weight: j % 3 } }])), H = R.newRound({ seed, slots, round, crew }), air = []; for (const p of H.heroes) p.far = p.slot > 0;
  const friends = [1, 2, 3, 4].map(me => R.joinRound({ me, round, crew })), dirs = slots.map(() => null); let now = 0, seq = 0, most = 0; const send = go => { if (dice() > loss) air.push([now + lag * (0.5 + dice()), go]); };
  for (let i = 0; i < secs * 60; i++) {
    now += DT; const calm = i > (secs - 3) * 60; if (i % 12 === 0) slots.forEach(j => { dirs[j] = calm || dice() < 0.2 ? null : R.DIRS[Math.floor(dice() * 4)]; }); if (calm) for (const b of H.beasts) b.dizzy = 9;
    for (const p of H.heroes) if (!p.down) p.hearts = p.most; if (H.over) break;
    const skill = () => !calm && dice() < 0.02; if (seed % 5 === 0 && i % 300 === 299) H.rising = H.L.rise ? 0.01 : 0;
    R.step(H, { dir: dirs[0], pull: dice() < 0.1, skill: skill() }, DT); friends.forEach((C, j) => R.follow(C, { dir: dirs[j + 1], pull: j === 2, skill: skill() }, DT));
    if (i % 3 === 0) { const news = R.pack(H, 7, seq++); most = Math.max(most, news.length); friends.forEach(C => { send(() => R.hear(C, 7, news)); const acts = JSON.parse(JSON.stringify(R.sendActs(C))); send(() => R.hearActs(H, C.me, acts)); }); }
    for (let j = air.length - 1; j >= 0; j--) if (air[j][0] <= now) air.splice(j, 1)[0][1]();
    if (i % 20 === 0) for (const G of [H, ...friends]) { const seen = new Set(); for (const e of [...G.blocks, ...G.heroes.filter(p => !p.down)]) { const q = pos(e).join(); assert.ok(!seen.has(q), `two in one place: seed ${seed}, ${G === H ? "host" : "friend " + G.me} at ${q}`); seen.add(q); } }
  }
  return { H, friends, most };
}
test("five devices on a slow line that loses messages end up with the same game", () => {
  let steps = 0, big = 0, ended = 0;
  for (let seed = 1; seed <= 24; seed++) { if (seed % parts !== part - 1) continue; const { H, friends, most } = online(seed, 25, seed % 2 ? 0.05 : 0.15, 0.15); big = Math.max(big, most); if (H.over) { ended++; continue; } for (const C of friends) { assert.equal(C.acts.length, 0, "steps without an answer"); assert.ok(same(H, C), "seed " + seed + ", friend " + C.me); steps += C.hero.got; } }
  console.log(`  online: ${steps} steps by friends, ${ended} games ended early, biggest message ${big} bytes`); assert.ok(steps > 500 / parts);
});

/* world 1 */
const as = (kind, level, up) => R.newRound({ bare: true, level, crew: { 0: { kind, up } } });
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

/* the real levels */
for (const round of [1, 2, 3, 4, 5]) for (const risen of round === 1 ? [false, true] : [false]) test(`level ${round}${risen ? " after it rose" : ""}: every square can be reached and has a way back, and the ramps are free`, () => {
  const G = R.newRound({ bare: true, round }); if (risen) R.rise(G); for (const [k, q] of G.ramp) { const x = k % G.w, y = Math.floor(k / G.w); assert.ok(!R.voxel(G, x - q.up[0], y - q.up[1], q.lo), "below " + [x, y]); assert.ok(!R.voxel(G, x + q.up[0], y + q.up[1], q.lo + 1), "above " + [x, y]); assert.equal(G.high[y + q.up[1]][x + q.up[0]], q.lo + 1, "ramp " + [x, y]); }
  const spread = (from, goal) => { const seen = new Set([from.join()]), line = [from]; for (const q of line) for (const d of R.DIRS) { const t = R.walk(G, ...q, d); if (t && !seen.has(t.join())) { seen.add(t.join()); line.push(t); } } return goal ? seen.has(goal.join()) : seen; };
  const home = pos(G.hero), all = spread(home), miss = []; assert.equal(G.w, 24); assert.equal(G.h, 15);
  for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) { const q = [x, y, G.high[y][x]]; if (!R.voxel(G, ...q) && !(all.has(q.join()) && spread(q, home))) miss.push(q.join()); }
  assert.deepEqual(miss, []);
});
test("300 rounds of wild play never break the world", () => {
  let squashed = 0, lost = 0, rages = 0;
  for (let seed = 1; seed <= 300; seed++) {
    if (seed % parts !== part - 1) continue;
    const kinds = Object.keys(R.HEROES), G = R.newRound({ seed, round: 1 + seed % 5, crew: { 0: { kind: kinds[seed % 3], up: { feet: seed % 6 } } } }), loose = G.blocks.filter(b => !b.solid).length; assert.ok(loose > 50); let dir = E, k = seed;
    for (let i = 0; i < 60 * 60 && !G.over; i++) {
      if (i % 9 === 0) { k = (k * 1103515245 + 12345) % 2147483648; dir = R.DIRS[(k >> 16) % 4]; } G.hero.hearts = Math.max(G.hero.hearts, seed % 3 ? 1 : 3);
      R.step(G, { dir, pull: (k >> 20) % 3 === 0, skill: (k >> 22) % 5 === 0 }, DT);
      for (const e of G.fx.splice(0)) { if (e[0] === "squash") squashed++; if (e[0] === "rage") rages++; }
      if (i % 20) continue; const seen = new Set();
      for (const b of G.blocks) { assert.equal(R.voxel(G, ...pos(b)), b); assert.ok(b.z >= G.high[b.y][b.x], "block inside the ground"); assert.ok(!seen.has(pos(b).join())); seen.add(pos(b).join()); }
      assert.ok(!seen.has(pos(G.hero).join()), "hero inside a block"); // sharing a square with a beast is fine after a hit
      for (const b of G.beasts) if (b.wide) { for (const x of [b.x, b.x + 1]) { assert.ok(x < G.w && b.z === G.high[b.y][x]); assert.ok(!seen.has([x, b.y, b.z].join()), "Capital H in something: seed " + seed); seen.add([x, b.y, b.z].join()); } } else { assert.ok(b.x >= 0 && b.y >= 0 && b.x < G.w && b.y < G.h && b.z >= G.high[b.y][b.x]); assert.ok(!seen.has(pos(b).join()), `two things in one place: seed ${seed}, ${b.kind || "hero"} at ${pos(b)}`); seen.add(pos(b).join()); }
      assert.equal(G.blocks.filter(b => !b.solid).length + G.regrow.length, loose);
    }
    if (G.over === "lost") lost++;
  }
  console.log(`  wild play: ${squashed} squashed, ${rages} rages, ${lost} rounds lost (part ${part} of ${parts})`); assert.ok(squashed > 50 / parts);
});

console.log(`${passed} passed, ${failed.length} failed`); process.exit(failed.length ? 1 : 0);
