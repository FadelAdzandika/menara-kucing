'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../js/games.js');
const E = require('../js/engine.js');

const TYPES = ['oren', 'siam', 'telon'];
const DT = 1 / 60;
/** Memainkan satu permainan sampai selesai; act dipanggil tiap frame. */
function run(id, seed, act) {
  const rules = G.RULES[id];
  const s = rules.create({ types: TYPES, rng: E.makeRng(seed) });
  let frames = 0;
  while (!s.over) {
    act(s, rules, frames);
    rules.step(s, DT);
    rules.scene(s).forEach((it) => assert.ok(Number.isFinite(it.x) && Number.isFinite(it.y) && it.art.every(Boolean), id));
    const ids = rules.scene(s).map((it) => it.id);
    assert.equal(new Set(ids).size, ids.length, 'id sprite kembar');
    assert.ok(++frames < 60 * 900, id + ' tidak pernah selesai');
  }
  return { s, seconds: frames / 60 };
}

test('menara: tap tepat menumpuk, tap asal habis setelah tiga kali meleset', () => {
  const good = run('menara', 1, (s, r) => { if (s.score < 40 && !s.drop && Math.abs(r.hookX(s) - (s.cats.length ? s.cats[s.cats.length - 1].x : 0)) < 8) r.tap(s); else if (s.score >= 40 && Math.abs(r.hookX(s) - s.cats[s.cats.length - 1].x) > 80) r.tap(s); });
  assert.equal(good.s.score, 40);
  run('menara', 2, (x, r) => { // kucing yang berayun selalu terlihat, setinggi apa pun tumpukannya
    const it = x.drop || !x.lives ? null : r.scene(x).find((c) => c.id === 'c' + x.n);
    if (it && x.settled === x.score) assert.ok(it.y > 60 && it.y < G.FIELD.h - 60, 'y ' + it.y);
    x.wait = x.last === x.score ? (x.wait || 0) + 1 : 0;
    x.last = x.score;
    if (x.wait > 90) x.settled = x.score;
    const near = Math.abs(r.hookX(x) - (x.cats.length ? x.cats[x.cats.length - 1].x : 0));
    if (x.wait > 95 && (x.score < 15 ? near < 8 : near > 80)) r.tap(x);
  });
  assert.equal(good.s.lives, 0);
  let total = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const { s, seconds } = run('menara', seed, (x, r, f) => { if (f % 70 === 0) r.tap(x); });
    assert.equal(s.lives, 0);
    assert.ok(seconds < 200);
    total += s.score;
  }
  assert.ok(total > 20, 'tap asal pun masih dapat beberapa: ' + total);
});

test('ikan: 30 detik, semua yang jatuh bisa ditangkap, sandal tidak mengurangi nilai', () => {
  let greedy = 0;
  let idle = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const { s, seconds } = run('ikan', seed, (x, r) => { const f = x.items.filter((i) => i.y < G.FISH.bowl).sort((a, b) => b.y - a.y)[0]; if (f) r.move(x, x.x + Math.max(-7, Math.min(7, f.x - x.x))); });
    assert.ok(Math.abs(seconds - G.FISH.time) < 0.1);
    greedy += s.score / 20;
    idle += run('ikan', seed, () => {}).s.score / 20;
  }
  assert.ok(greedy > 30 && idle < greedy * 0.6, `rajin ${greedy}, diam ${idle}`);
  const s = G.RULES.ikan.create({ types: TYPES, rng: () => 0.5 });
  G.RULES.ikan.move(s, -999);
  assert.ok(s.x > 0);
  s.items = [{ id: 1, kind: 'sandal', x: s.x, y: G.FISH.bowl - 1, v: 200, spin: 0, r: 0 }];
  G.RULES.ikan.step(s, DT);
  assert.deepEqual([s.score, s.news[0]], [0, 'sandal']);
});

test('lift: selalu tepat satu pelaku, salah atau telat tidak menghentikan permainan', () => {
  G.TELLS.forEach(([a, b]) => assert.notEqual(a, b));
  for (let seed = 1; seed <= 20; seed++) {
    const perfect = run('lift', seed, (s, r) => {
      const odd = s.cats.filter((c) => c.look === s.cats[s.culprit].look);
      assert.equal(odd.length, 1);
      if (!s.open) { r.choose(s, s.culprit); r.choose(s, s.culprit); }
    });
    assert.equal(perfect.s.score, G.LIFT.rounds, 'tap ganda tidak dihitung dua kali');
  }
  assert.equal(run('lift', 1, (s, r) => { if (!s.open) r.choose(s, (s.culprit + 1) % s.cats.length); }).s.score, 0);
  assert.equal(run('lift', 1, () => {}).s.score, 0);
  for (let count = 3; count <= 6; count++) {
    const spots = Array.from({ length: count }, (_, i) => G.RULES.lift.place(count, i));
    spots.forEach((p, i) => {
      assert.ok(p.x >= 42 && p.x <= G.FIELD.w - 42);
      spots.slice(i + 1).forEach((q) => assert.ok(Math.abs(p.x - q.x) >= 84 || Math.abs(p.y - q.y) >= 84, 'tombol bertumpuk'));
    });
  }
});

test('umpet: selalu ada yang bersembunyi, salah tap tidak dihukum, dan selesai tepat waktu', () => {
  const quick = run('umpet', 5, (s, r, f) => { if (f % 30 === 0) r.choose(s, s.spots.findIndex((x) => x.type && !x.found)); });
  assert.ok(quick.s.score > 25 && quick.s.score < 60, 'nilai ' + quick.s.score);
  assert.ok(Math.abs(quick.seconds - G.HIDE.time) < 0.1);
  const wrong = run('umpet', 6, (s, r, f) => {
    const n = s.spots.filter((x) => x.type).length;
    assert.ok(n >= 1 && n <= G.HIDE.most && s.spots.length === 9);
    if (f % 20 === 0) r.choose(s, s.spots.findIndex((x) => !x.type));
  });
  assert.deepEqual([wrong.s.score, wrong.s.round], [0, 0]);
  assert.ok(Math.abs(wrong.seconds - G.HIDE.time) < 0.1);
  const s = G.RULES.umpet.create({ types: TYPES, rng: E.makeRng(1) });
  [-1, 9, NaN].forEach((i) => assert.doesNotThrow(() => G.RULES.umpet.choose(s, i)));
  G.RULES.umpet.scene(s).forEach((it) => assert.ok(it.x - 46 >= 0 && it.x + 46 <= G.FIELD.w + 1 && it.y - 96 >= 0 && it.y <= G.FIELD.h, JSON.stringify(it)));
});

test('hadiah: tiga permainan pertama tiap hari dibayar, rekor selalu tersimpan', () => {
  assert.deepEqual(E.GAMES.map((g) => g.id).sort(), Object.keys(G.RULES).sort());
  const s = E.newState(0);
  s.guide = null;
  const back = () => E.restore(JSON.stringify(E.toSave(s, 0)), 0);
  for (let i = 0; i < E.GAME.paid; i++) {
    const { coins, hearts } = s;
    const r = E.finishGame(s, 'menara', 5 + i);
    assert.ok(r.coins > 0 && s.coins - coins === r.coins && s.hearts - hearts === E.GAME.hearts);
    assert.deepEqual([r.record, r.best, r.left], [true, 5 + i, E.GAME.paid - 1 - i]);
  }
  const { coins } = s;
  const extra = E.finishGame(s, 'menara', 3);
  assert.deepEqual([extra.coins, extra.record, extra.best, s.coins], [0, false, 5 + E.GAME.paid - 1, coins]);
  assert.deepEqual(back().games, s.games);
  s.t += E.DAY_LENGTH;
  assert.equal(E.gamesPaid(s), E.GAME.paid, 'besok dibayar lagi');
  assert.ok(E.finishGame(s, 'ikan', 0).coins > 0);
  assert.equal(E.finishGame(s, 'x', 5).ok, false);
  const huge = E.finishGame(s, 'ikan', 1e9).coins;
  assert.ok(huge <= E.eventUnit(s) * E.GAME.max, 'hadiahnya dibatasi');
  const bad = E.restore({ ...E.toSave(s, 0), games: { day: 'x', played: -5, best: { menara: 'a', lift: 1e99, __proto__: 1 } } }, 0);
  assert.deepEqual([bad.games.played, bad.games.best.menara], [0, 0]);
  assert.ok(Number.isSafeInteger(bad.games.best.lift));
  const old = E.toSave(s, 0);
  delete old.games;
  assert.deepEqual(E.restore(old, 0).games.best, { menara: 0, ikan: 0, lift: 0, umpet: 0 });
});
