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

/** Pemain ikan: menghindari bom terdekat, selebihnya mengejar ikan. rem = kecepatan jarinya tiap frame. */
const fisher = (rem) => (x, r) => {
  const near = x.items.filter((i) => !i.in && i.y < G.FISH.bowl + G.FISH.late);
  const bom = near.filter((i) => i.kind === 'bom' && i.y > 150).sort((a, b) => b.y - a.y)[0];
  const f = near.filter((i) => i.kind !== 'bom' && i.y < G.FISH.bowl && !(bom && Math.abs(i.x - bom.x) < 60)).sort((a, b) => b.y - a.y)[0];
  const goal = bom && Math.abs(x.x - bom.x) < 60 ? bom.x + (bom.x < 150 ? 90 : -90) : f ? f.x : x.x;
  r.move(x, x.x + Math.max(-rem, Math.min(rem, goal - x.x)));
};

test('ikan: tanpa waktu, tiga bom selesai, makin lama makin sulit, bom selalu bisa dihindari', () => {
  let greedy = 0;
  let idle = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const { s } = run('ikan', seed, (x, r) => { if (x.t < 150) fisher(5)(x, r); });
    assert.equal(s.lives, 0);
    greedy += s.score / 20;
    idle += run('ikan', seed, () => {}).s.score / 20;
  }
  assert.ok(greedy > 30 && idle < greedy * 0.6, `rajin ${greedy}, diam ${idle}`);
  const heat = [10, 60, 200, 900].map((t) => G.RULES.ikan.heat({ t }));
  assert.ok(heat.every((h, i) => !i || h > heat[i - 1]), 'terus naik selama bertahan');
  for (let seed = 1; seed <= 6; seed++) { // pemain sigap bertahan lama, jadi tidak ada bom yang mustahil dihindari
    const x = G.RULES.ikan.create({ types: TYPES, rng: E.makeRng(seed) });
    let last = -9;
    for (let i = 0; i < 60 * 240 && !x.over; i++) {
      const { bombAt } = x;
      fisher(16)(x, G.RULES.ikan);
      G.RULES.ikan.step(x, DT);
      if (x.bombAt !== bombAt) { assert.ok(x.t - last >= G.FISH.apart[1], 'jarak antarbom'); last = x.t; }
    }
    assert.ok(x.lives > 0, 'bertahan 4 menit, benih ' + seed);
  }
  const s = G.RULES.ikan.create({ types: TYPES, rng: () => 0.5 });
  G.RULES.ikan.move(s, -999);
  assert.ok(s.x > 0);
  const drop = (kind, dx = 0) => { s.items = [{ id: 'x' + s.n++, kind, x: s.x + dx, y: G.FISH.bowl - 1, v: 200, spin: 0, r: 0 }]; s.news.length = 0; s.next = 9; G.RULES.ikan.step(s, DT); return [s.score, s.lives, s.got, s.news[0]]; };
  assert.deepEqual(drop('bom', 50), [0, 3, 0, undefined], 'yang nyaris kena dimaafkan');
  assert.deepEqual(drop('bom'), [0, 2, 0, 'bom']);
  assert.deepEqual(drop('bom'), [0, 2, 0, undefined], 'sebentar kebal');
  assert.deepEqual(drop('koin'), [1, 2, 1, 'koin']);
  assert.deepEqual(drop('hati'), [1, 3, 1, 'hati']);
  assert.deepEqual(drop('hati'), [1, 3, 1, 'hati'], 'hati paling banyak tiga');
  assert.ok(G.RULES.ikan.scene(s).find((x) => x.id === 'mangkuk').front, 'mangkuk di depan ikan');
});

test('ikan: yang tertangkap tidak pernah tembus ke bawah atau ke samping mangkuk', () => {
  const R = G.RULES.ikan;
  // Badan mangkuk: bibirnya 324 selebar 52 ke tiap sisi, dasarnya 372 selebar 28.
  const hidden = (x, y) => y < 334 || (y < 370 && Math.abs(x) < 51 - ((y - 334) / 38) * 20);
  for (let r = 0; r < 360; r += 15) for (const dx of [-60, -45, -20, 0, 33, 60]) for (const [y, side] of [[G.FISH.bowl - 1, 0], [G.FISH.bowl + 14, 0], [348, 0.75], [356, 0.75]]) for (const drag of [0, 9, -9]) {
    const s = R.create({ types: TYPES, rng: () => 0.5 });
    Object.assign(s, { next: 99, items: [{ id: 1, kind: 'ikan', x: s.x + dx * (side || 1), y, v: 200, spin: 0, r }] });
    let n = 0;
    while (s.items.length && n++ < 60) {
      R.step(s, DT);
      R.move(s, s.x + drag);
      R.step(s, 0);
      const f = R.scene(s).find((x) => x.id === 'f1');
      if (!f || !f.z) continue;
      assert.ok(f.mid, 'berputar di tengah, sama dengan hitungan di bawah');
      const a = f.r * Math.PI / 180;
      if (n > 5) for (let t = 0; t < 6.3; t += 0.4) { // badan ikan kira-kira lonjong 44 x 26
        const [u, v] = [Math.cos(t) * 22 * f.z, Math.sin(t) * 13 * f.z];
        const [px, py] = [f.x - s.x + u * Math.cos(a) - v * Math.sin(a), f.y - 15 + u * Math.sin(a) + v * Math.cos(a)];
        assert.ok(hidden(px, py), `r ${r} dx ${dx} y ${y} geser ${drag} langkah ${n}: ${px.toFixed()},${py.toFixed()}`);
      }
    }
    assert.deepEqual([s.score, s.news], [1, ['ikan']], 'terhitung tepat sekali');
  }
});

test('minigame: semuanya tanpa batas, punya tiga nyawa, dan selesai karena nyawanya habis', () => {
  Object.entries(G.RULES).forEach(([id, r]) => {
    const s = r.create({ types: TYPES, rng: E.makeRng(4) });
    assert.deepEqual([s.lives, r.status(s).left], [3, 3], id);
    if (['menara', 'capit', 'pulang'].includes(id)) return; // tiga ini menunggu tap, jadi tidak pernah berakhir sendiri
    assert.equal(run(id, 4, () => {}).s.lives, 0, id);
  });
});

test('lift: selalu tepat satu pelaku, makin lama makin cepat, tiga kali salah atau telat selesai', () => {
  G.TELLS.forEach(([a, b]) => assert.notEqual(a, b));
  for (let seed = 1; seed <= 20; seed++) {
    const perfect = run('lift', seed, (s, r) => {
      const odd = s.cats.filter((c) => c.look === s.cats[s.culprit].look);
      assert.equal(odd.length, 1);
      if (!s.open && s.round < 60) { r.choose(s, s.culprit); r.choose(s, s.culprit); }
      if (s.round === 59) assert.ok(s.of > G.LIFT.time[1] && s.of < 2, 'tetap ada waktu untuk menjawab');
    });
    assert.equal(perfect.s.score, 60, 'tap ganda tidak dihitung dua kali');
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

test('umpet: selalu ada yang bersembunyi, salah tap memotong waktu, waktunya diisi lagi tiap babak', () => {
  const quick = run('umpet', 5, (s, r, f) => { if (s.round < 80 && f % 30 === 0) r.choose(s, s.spots.findIndex((x) => x.type && !x.found)); });
  assert.deepEqual([quick.s.round, quick.s.lives], [82, 0], 'pemain cepat bisa terus');
  const wrong = run('umpet', 6, (s, r, f) => {
    const n = s.spots.filter((x) => x.type).length;
    assert.ok(n >= 1 && n <= G.HIDE.most && s.spots.length === 9);
    if (f % 20 === 0) r.choose(s, s.spots.findIndex((x) => !x.type));
  });
  assert.deepEqual([wrong.s.score, wrong.s.round], [0, 2]);
  assert.ok(wrong.seconds < run('umpet', 6, () => {}).seconds, 'asal tap lebih cepat habis');
  const s = G.RULES.umpet.create({ types: TYPES, rng: E.makeRng(1) });
  [-1, 9, NaN].forEach((i) => assert.doesNotThrow(() => G.RULES.umpet.choose(s, i)));
  G.RULES.umpet.scene(s).forEach((it) => assert.ok(it.x - 46 >= 0 && it.x + 46 <= G.FIELD.w + 1 && it.y - 96 >= 0 && it.y <= G.FIELD.h, JSON.stringify(it)));
});

test('menara: tumpukan miring bergoyang, yang lurus tetap diam, dan bisa diseimbangkan lagi', () => {
  const { menara } = G.RULES;
  const build = (offsets) => {
    const s = menara.create({ types: TYPES, rng: E.makeRng(2) });
    let x = 0;
    offsets.forEach((o, i) => { x += o; s.cats.push({ id: i, type: TYPES[0], x, h: i * G.STACK.layer }); s.score++; s.n++; });
    for (let i = 0; i < 180; i++) menara.step(s, 1 / 60);
    return s;
  };
  const straight = build([0, 0, 0, 0, 0, 0, 0]);
  assert.ok(straight.wobble < 0.01 && Math.abs(menara.sway(straight, 6)) < 0.1);
  const leaning = build([0, 15, 15, 15, 15, 15, 15]);
  assert.ok(leaning.wobble > 0.6 && leaning.news.includes('goyang'));
  assert.equal(menara.sway(leaning, 1), 0, 'penopangnya diam');
  let far = 0;
  for (let i = 0; i < 240; i++) { menara.step(leaning, 1 / 60); far = Math.max(far, Math.abs(menara.topX(leaning) - leaning.cats[6].x)); }
  assert.ok(far > 12 && far < G.STACK.reach, 'goyangnya terasa tapi tetap bisa dikejar: ' + far);
  assert.equal(leaning.lives, G.STACK.lives, 'goyang ringan tidak menjatuhkan kucing');
  // Terlalu miring: ada waktu untuk menyeimbangkan, lalu roboh sekali, dan sisanya tenang kembali.
  const falling = build([0]);
  [40, 80, 120, 160].forEach((x, i) => { falling.cats.push({ id: 50 + i, type: TYPES[0], x, h: (i + 1) * G.STACK.layer }); falling.score++; });
  for (let i = 0; i < 100; i++) menara.step(falling, 1 / 60);
  assert.equal(falling.cats.length, 5, 'tidak langsung roboh');
  for (let i = 0; i < 60; i++) menara.step(falling, 1 / 60);
  assert.deepEqual([falling.lives, falling.score, falling.news.filter((x) => x === 'roboh').length], [G.STACK.lives - 1, 5, 1]);
  assert.ok(falling.cats.length >= 2 && falling.cats.length < 5 && Math.abs(menara.lean(falling)) <= G.STACK.safe);
  for (let i = 0; i < 400; i++) menara.step(falling, 1 / 60);
  assert.ok(falling.lives === G.STACK.lives - 1 && falling.wobble < 0.6 && !falling.slips.length, 'roboh sekali saja');
  assert.ok(build([0, 24, 24, 24, -30, -30, 0]).wobble < 0.5, 'menaruh di sisi sebaliknya menenangkan');
  assert.ok(build([0, 24, 24, 24, 0, 0, 0, 0, 0, 0]).wobble < 0.05, 'tumpukan lurus di atasnya menenangkan');
});

test('cuci: digosok, dibilas, lalu dilap; alatnya berganti sendiri, mengangkat spons tidak mengusap, dan tiap kucing punya waktunya', () => {
  const { WASH } = G;
  const s = G.RULES.cuci.create({ types: TYPES, rng: E.makeRng(3) });
  assert.equal(s.spots.length, WASH.first);
  const wipe = (d) => { G.RULES.cuci.rub(s, d.x - 30, d.y, true); G.RULES.cuci.rub(s, d.x + 30, d.y); };
  G.RULES.cuci.rub(s, s.spots[0].x, s.spots[0].y, true);
  assert.ok(s.spots.every((d) => d.dirt === 3 && !d.rubbed), 'menaruh spons belum mengusap');
  const tool = () => G.RULES.cuci.scene(s).find((x) => x.id === 'alat').art[1];
  wipe(s.spots[0]);
  assert.equal(s.spots[0].dirt, 2, 'satu usapan cepat jadi busa, tidak terlompati');
  assert.deepEqual([tool(), s.phase], ['spons', 3]);
  const used = [];
  for (let i = 0; i < 20 && !s.open; i++) { const now = s.phase; if (used[used.length - 1] !== tool()) used.push(tool()); s.spots.forEach((d) => { if (d.dirt === now && s.phase === now) wipe(d); }); }
  assert.deepEqual(used, ['spons', 'semprot', 'handuk']);
  assert.ok(['air', 'lap', 'bersih'].every((x) => s.news.includes(x)));
  assert.deepEqual([s.score, s.spots.every((d) => !d.dirt)], [1, true]);
  s.spots.forEach(wipe);
  assert.equal(s.score, 1, 'kucing bersih tidak dihitung dua kali');
  [[NaN, 5], [undefined, undefined], [1e9, -1e9]].forEach(([x, y]) => assert.doesNotThrow(() => G.RULES.cuci.rub(s, x, y)));
  assert.ok(s.x <= G.FIELD.w && s.y >= 0);

  // Pemain sungguhan: spons bergerak ke noda berikutnya dengan kecepatan jari yang wajar.
  const play = run('cuci', 8, (g, r, f) => {
    const d = g.spots.find((x) => x.dirt === g.phase);
    if (!d || f % 2 || g.fled) return;
    const goal = [d.x + (f % 20 < 10 ? 26 : -26), d.y];
    const far = Math.hypot(goal[0] - g.x, goal[1] - g.y);
    const k = Math.min(1, 22 / (far || 1));
    r.rub(g, g.x + (goal[0] - g.x) * k, g.y + (goal[1] - g.y) * k);
    assert.ok(g.spots.length <= WASH.most);
  });
  assert.ok(play.s.score >= 8, 'nilai ' + play.s.score);
  assert.equal(run('cuci', 9, () => {}).s.score, 0);
});

test('seluncur: tanpa batas waktu, nyawa habis baru selesai, dan tempatnya berganti', () => {
  const { SLIDE } = G;
  let good = 0;
  let idle = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const aim = (s) => s.items.filter((f) => f.kind === 'ikan' && f.y > SLIDE.y).sort((a, b) => a.y - b.y)[0];
    const places = new Set();
    const play = run('seluncur', seed, (s, r) => {
      const f = s.score < 60 && aim(s);
      if (f) r.move(s, s.goal + Math.max(-7, Math.min(7, f.x - s.goal)));
      places.add(r.status(s).place);
      assert.ok(s.items.length < 40 && s.marks.length < 12);
    });
    assert.equal(play.s.lives, 0);
    assert.ok(places.size >= Math.min(5, 1 + play.s.stage), 'tempat ' + [...places]);
    good += play.s.score / 30;
    let before = 0;
    idle += run('seluncur', seed, (s) => { assert.ok(s.score >= before); before = s.score; }).s.score / 30;
  }
  assert.ok(good > 60 && idle < good * 0.7 && idle > 5, `rajin ${good}, diam ${idle}`);
  const R = G.RULES.seluncur;
  const s = R.create({ types: TYPES, rng: E.makeRng(1), rider: 'telon' });
  assert.equal(s.type, 'telon');
  [NaN, undefined, 1e9, -1e9].forEach((x) => R.move(s, x));
  assert.ok(s.goal >= 30 && s.goal <= G.FIELD.w - 30);
  const meet = (kind) => { s.items = [{ id: 9999, kind, x: s.x, y: SLIDE.y + 1, w: 60 }]; s.news = []; R.step(s, DT); return s.news; };
  assert.deepEqual([meet('gundukan'), s.lives], [['gubrak'], 2]);
  assert.deepEqual([meet('gundukan'), s.lives], [[], 2], 'tidak kehilangan dua nyawa berturut-turut');
  s.fall = s.safe = 0;
  assert.deepEqual([meet('hati'), s.lives], [['hati'], 3]);
  assert.deepEqual([meet('hati'), s.lives], [['hati'], 3], 'nyawa tidak lebih dari tiga');
  assert.deepEqual(meet('lompatan'), ['lompat']);
  assert.deepEqual([meet('gundukan'), s.lives], [[], 3], 'melompat melewati gundukan');
  s.air = 0;
  for (let i = 0; i < 5; i++) { s.far = SLIDE.place * (i + 1) - 0.01; s.items = []; s.news = []; R.step(s, DT); assert.deepEqual(s.news, [SLIDE.places[(i + 1) % 5][0]]); }
  s.lives = 1;
  assert.deepEqual([meet('gundukan'), s.lives, s.over], [['gubrak'], 0, false]);
  for (let i = 0; i < 70; i++) { s.items = []; R.step(s, DT); }
  assert.ok(s.over, 'selesai sesudah guling terakhir');
});

test('kandang: selalu ada jalan keluar, tidak pernah macet, dan kucingnya tidak hilang', () => {
  const { HOME } = G;
  const R = G.RULES.kandang;
  const kinds = (s) => s.cages.map((c) => c.cats.map((x) => x.type));
  const totals = { teliti: 0, asal: 0 };
  for (let seed = 1; seed <= 25; seed++) {
    for (const mode of ['teliti', 'asal']) {
      const rng = E.makeRng(seed + 500);
      let plan = null;
      let room = -1;
      const { s, seconds } = run('kandang', seed, (x, r, f) => {
        if (room !== x.room) {
          room = x.room;
          plan = null;
          assert.ok(R.solve(kinds(x)), 'kamar baru selalu bisa diselesaikan');
        }
        assert.equal(kinds(x).flat().length, HOME.rooms[Math.min(x.room, HOME.rooms.length - 1)] * HOME.size);
        assert.ok(x.cages.length <= 10 && x.cages.every((c) => c.cats.length <= HOME.size));
        x.cages.forEach((c, i) => { const p = r.place(x, i); assert.ok(p.y - 70 >= 0 && p.y <= G.FIELD.h, 'kandang di dalam lapangan'); });
        if (f % 20 || x.rest || x.ending || x.room >= 14) return; // sesudah level 14 berhenti main, waktunya yang mengakhiri
        if (mode === 'teliti') {
          if (!plan || !plan.length) plan = R.solve(kinds(x)) || [];
          const step = plan.shift();
          r.choose(x, step[0]);
          r.choose(x, step[1]);
        } else r.choose(x, Math.floor(rng() * x.cages.length));
      });
      assert.ok(seconds < 1500, mode + ' ' + seconds);
      if (mode === 'teliti') assert.deepEqual([s.lives, s.room], [0, 14], 'level terus bertambah');
      totals[mode] += s.score / 25;
    }
  }
  assert.equal(Math.round(totals.teliti), HOME.rooms.reduce((a, b) => a + b) + 7 * 6);
  const limits = Array.from({ length: 60 }, (_, i) => R.limit(i));
  assert.ok(limits[6] > limits[20] && limits[20] > limits[59] && limits[59] > 27, 'waktunya menyusut tapi tetap cukup');
  const s = R.create({ types: TYPES, rng: E.makeRng(7) });
  s.lives = 2;
  s.room = HOME.heal - 1;
  s.left = 1;
  s.rest = 0.01;
  R.step(s, DT);
  assert.deepEqual([s.room, s.left, s.lives], [HOME.heal, R.limit(HOME.heal), 3], 'level baru: waktu penuh lagi, tiap lima level satu nyawa kembali');
  s.left = 0.01;
  R.step(s, DT);
  assert.deepEqual([s.lives, s.left, s.over], [2, s.of, false], 'waktu habis memakan satu nyawa');
  assert.ok(totals.asal < totals.teliti, JSON.stringify(totals));
});

test('kandang: tap ganda, tujuan salah, dan jalan buntu', () => {
  const R = G.RULES.kandang;
  const s = R.create({ types: TYPES, rng: E.makeRng(3) });
  let n = 900;
  const put = (...lists) => { s.cages = lists.map((l, i) => ({ id: 'u' + i, cats: l.map((type) => ({ id: n++, type, x: 0, y: 0 })), done: false, shut: 0, bonus: false })); s.picked = -1; s.news = []; };
  const kinds = () => s.cages.map((c) => c.cats.map((x) => x.type).join());
  put(['oren', 'kecap', 'kecap'], ['kecap', 'kecap'], ['oren', 'oren', 'oren'], []);
  R.choose(s, 3);
  assert.equal(s.picked, -1, 'kandang kosong tidak bisa dipilih');
  R.choose(s, 0); R.choose(s, 0);
  assert.equal(s.picked, -1, 'tap dua kali membatalkan');
  R.choose(s, 0); R.choose(s, 2);
  assert.equal(s.picked, 2, 'tujuan yang tidak cocok jadi pilihan baru, tanpa hukuman');
  assert.equal(s.news.pop(), 'beda');
  assert.deepEqual(R.scene(s).filter((x) => x.tap !== undefined).map((x) => x.art[1]), ['kandang', 'kandang', 'kandangpilih', 'kandang'], 'tujuannya tidak dibocorkan');
  // Dari laporan pemain: Persia terpilih, kandang Persia lain penuh, sisanya berujung kucing lain.
  put(['persia', 'siam', 'persia', 'persia'], ['siam', 'kecap', 'siam'], ['siam', 'persia'], ['kecap', 'kecap', 'kecap']);
  R.choose(s, 2);
  assert.deepEqual(s.news.pop(), 'mentok');
  R.choose(s, 0);
  assert.deepEqual([s.picked, s.news.pop()], [0, 'pilih']);
  R.choose(s, 2);
  assert.deepEqual(kinds()[2], 'siam,persia,persia,persia');
  put(['oren'], ['kecap', 'kecap', 'oren', 'oren'], []);
  R.choose(s, 0); R.choose(s, 1);
  assert.equal(s.news.pop(), 'sesak');
  put(['oren', 'kecap', 'kecap'], ['kecap', 'kecap'], ['oren', 'oren', 'oren'], []);
  R.choose(s, 0); R.choose(s, 1);
  assert.deepEqual(kinds(), ['oren', 'kecap,kecap,kecap,kecap', 'oren,oren,oren', ''], 'yang sejenis pindah bersama');
  assert.ok(s.cages[1].done);
  R.choose(s, 1);
  assert.equal(s.picked, -1, 'kandang yang sudah tertutup tidak bisa dibuka');
  R.choose(s, 0); R.choose(s, 2);
  assert.ok(s.cages[2].done && s.rest > 0 && s.lives === 3);
  // Buntu: tiap bantuan memakan satu nyawa; tanpa nyawa, permainan selesai sebelum kamar terakhir.
  let helped = 0;
  let lost = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const rng = E.makeRng(seed);
    const x = R.create({ types: TYPES, rng });
    if (seed % 2) x.lives = 0;
    let news = [];
    for (let i = 0; i < 90000 && !x.over; i++) { if (i % 20 === 0) R.choose(x, Math.floor(rng() * x.cages.length)); R.step(x, DT); news = news.concat(x.news.splice(0)); }
    assert.ok(x.over);
    const help = news.filter((w) => w === 'bantuan').length;
    if (seed % 2) assert.equal(help, 0);
    assert.equal(x.lives, 0);
    helped += help;
    if (news.includes('penuh')) { lost++; assert.equal(x.lives, 0); }
  }
  assert.ok(helped > 5 && lost > 5, helped + ' ' + lost);
});

test('tutorial: contoh main tiap permainan berhasil mencetak nilai, jarinya tidak keluar lapangan', () => {
  Object.keys(G.RULES).forEach((id) => {
    const d = G.demo(id, { types: TYPES, rng: E.makeRng(4) });
    let best = 0;
    for (let i = 0; i < 60 * 40; i++) {
      d.step(1 / 60);
      best = Math.max(best, d.now().score);
      const { x, y } = d.point();
      assert.ok(x >= 0 && x <= G.FIELD.w + 6 && y >= 0 && y <= G.FIELD.h, id);
      if (i === 60 * 8) assert.ok(best >= 1, id + ' belum memberi contoh dalam 8 detik');
      if (d.now().lives !== undefined) assert.equal(d.now().lives, G.STACK.lives, 'contohnya tidak boleh meleset');
    }
  });
  const s = E.newState(0);
  assert.ok(E.GAMES.every((g) => E.gameNew(s, g.id)));
  s.games.seen.cuci = true;
  s.games.best.ikan = 4;
  s.guide = null;
  const back = E.restore({ ...E.toSave(s, 0) }, 0);
  assert.deepEqual(E.GAMES.filter((g) => !E.gameNew(back, g.id)).map((g) => g.id), ['ikan', 'cuci']);
  assert.deepEqual(E.restore({ ...E.toSave(s, 0), games: { seen: { cuci: 1, x: true, __proto__: { menara: true } } } }, 0).games.seen, {});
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
  const tip = E.finishGame(s, 'ikan', 0, 4);
  assert.ok(tip.tips > 0 && tip.tips <= E.eventUnit(s) * E.GAME.tip * E.GAME.tips + 1, 'koin tertadah menambah hadiah');
  assert.equal(E.finishGame(s, 'menara', 1, 5).tips, 0);
  s.t += E.DAY_LENGTH;
  assert.equal(E.finishGame(s, 'x', 5).ok, false);
  const huge = E.finishGame(s, 'ikan', 1e9).coins;
  assert.ok(huge <= E.eventUnit(s) * E.GAME.max, 'hadiahnya dibatasi');
  const bad = E.restore({ ...E.toSave(s, 0), games: { day: 'x', played: -5, best: { menara: 'a', lift: 1e99, __proto__: 1 } } }, 0);
  assert.deepEqual([bad.games.played, bad.games.best.menara], [0, 0]);
  assert.ok(Number.isSafeInteger(bad.games.best.lift));
  const old = E.toSave(s, 0);
  delete old.games;
  assert.deepEqual(E.restore(old, 0).games.best, { menara: 0, ikan: 0, lift: 0, umpet: 0, capit: 0, cuci: 0, seluncur: 0, kandang: 0, pulang: 0, trampolin: 0 });
});

test('Mesin Capit: tiga kali meleset selesai, bidikan tepat selalu dapat', () => {
  const { capit } = G.RULES;
  assert.deepEqual(G.DOLLS, E.DOLLS.map((d) => d.id));
  const jalan = (s, n) => { for (let i = 0; i < n && !s.over; i++) capit.step(s, 1 / 60); };
  for (const [w, h] of [[360, 460], [340, 380], [560, 300]]) {
    const s = capit.create({ rng: E.makeRng(w) });
    capit.size(s, w, h);
    for (let i = 0; i < 10; i++) {
      const top = s.pile.filter((d) => !d.fall && d.kind !== 'sandal').map((d) => capit.at(s, d)).filter((p) => p.row === 0 || capit.under(s, p.x)).sort((a, b) => b.row - a.row)[0];
      capit.move(s, top.x);
      jalan(s, 40);
      if (s.phase === 'aim') { const now = s.pile.filter((d) => !d.fall && d.kind !== 'sandal').map((d) => capit.at(s, d)).sort((a, b) => b.row - a.row)[0]; capit.move(s, now.x); }
      capit.release(s);
      capit.release(s); // lepasan ganda diabaikan
      jalan(s, 400);
      assert.equal(s.phase, 'aim', 'capit selalu kembali siap');
    }
    assert.ok(s.score >= 6, `${w}x${h}: ${s.score}`);
    assert.equal(s.got.length + s.got.filter((k) => k === 'emas').length * 2, s.score);
    s.lives = 3;
    s.pile = [];
    for (let i = 0; i < 3; i++) { assert.equal(s.over, false); capit.release(s); jalan(s, 400); s.pile = []; }
    assert.ok(s.over && s.lives === 0);
  }
});

test('pulang: tap maju, geser menghindar, nabrak mundur, dan tempatnya berganti tanpa batas', () => {
  const { pulang } = G.RULES;
  const W = G.WALK;
  const jalan = (s, t) => { for (let i = 0; i < t * 60 && !s.over; i++) pulang.step(s, 1 / 60); };
  for (const [w, h] of [[300, 380], [300, 580], [560, 380]]) {
    for (let seed = 1; seed <= 12; seed++) {
      const s = pulang.create({ types: ['oren', 'siam'], rng: E.makeRng(seed) });
      pulang.size(s, w, h);
      jalan(s, 30);
      assert.deepEqual([s.row, s.lives, s.score], [0, W.lives, 0], 'baris awal aman selama apa pun');
      pulang.move(s, -999); jalan(s, 1); assert.ok(s.x >= W.edge);
      pulang.move(s, 9999); jalan(s, 1); assert.ok(s.x <= w - W.edge);
      pulang.move(s, NaN); assert.ok(Number.isFinite(s.goal));
      const places = [];
      for (let n = 0; n < 9; n++) {
        places.push(s.place);
        assert.ok(s.lanes.length === 5 && s.lanes.every((l) => l.row !== W.safe));
        assert.ok(s.fish.every((f) => f.x > 0 && f.x < w));
        const before = s.score;
        for (let i = 0; i < W.rows; i++) { s.safe = 9; pulang.jump(s); jalan(s, W.hop + 0.05); }
        assert.ok(s.rest && s.score >= before + W.home);
        const at = s.score; pulang.jump(s); pulang.move(s, 40); assert.deepEqual([s.row, s.score], [W.rows, at], 'saat merayakan, tap tidak dihitung');
        jalan(s, W.rest + 0.05);
        assert.equal(s.row, 0);
        pulang.scene(s).forEach((it) => assert.ok(Number.isFinite(it.x) && Number.isFinite(it.y) && it.w > 0));
      }
      assert.deepEqual(places.slice(0, 5), [...W.places, W.places[0]]);
      for (let n = W.lives - 1; n >= 0; n--) {
        s.safe = 0; s.lives = n + 1; s.row = s.from = 1; s.hop = 0;
        const lane = s.lanes.find((l) => l.row === 1);
        s.x = s.goal = pulang.at(s, lane, lane.list[0]);
        pulang.step(s, 1 / 60);
        assert.deepEqual([s.lives, s.row], [n, 0], 'nabrak = satu nyawa dan mundur');
        assert.equal(s.over, false, 'kagetnya ditampilkan dulu');
        jalan(s, W.hurt + 0.05);
      }
      assert.equal(s.over, true);
    }
  }
  const s = pulang.create({ types: ['oren'], rng: E.makeRng(3) });
  s.safe = 9; pulang.jump(s); pulang.jump(s); pulang.jump(s); jalan(s, 1);
  assert.equal(s.row, 2, 'tap saat melompat disimpan satu');
  const speed = (homes) => { const x = pulang.create({ types: ['oren'], rng: E.makeRng(5) }); x.homes = homes; pulang.lay(x); return Math.max(...x.lanes.map((l) => Math.abs(l.v))); };
  assert.ok(speed(0) < speed(8) && speed(8) < speed(40) && speed(40) < speed(400), 'makin lama makin cepat');
});

test('trampolin: memantul menambah nilai, luput mengurangi nyawa, dan kucingnya bertambah tanpa batas', () => {
  const { trampolin } = G.RULES;
  const B = G.BOUNCE;
  for (const [w, h] of [[300, 380], [300, 580], [560, 300]]) {
    for (let seed = 1; seed <= 6; seed++) {
      const s = trampolin.create({ types: ['oren'], rng: E.makeRng(seed) });
      trampolin.size(s, w, h);
      const places = new Set();
      const news = new Set();
      let most = 0;
      for (let i = 0; i < 60 * 150 && !s.over; i++) {
        const soon = s.cats.slice().sort((a, b) => trampolin.lands(a) - trampolin.lands(b))[0];
        if (soon) trampolin.move(s, soon.to);
        trampolin.step(s, 1 / 60);
        s.news.splice(0).forEach((n) => news.add(n));
        most = Math.max(most, s.cats.length);
        places.add(trampolin.status(s).place);
        const scene = trampolin.scene(s);
        assert.equal(new Set(scene.map((x) => x.id)).size, scene.length, 'id sprite kembar');
        scene.forEach((it) => assert.ok(Number.isFinite(it.x) && Number.isFinite(it.y) && it.x > 0 && it.x < w, it.id));
      }
      assert.ok(!s.over && s.lives === B.lives, `yang mengejar tepat tidak pernah kalah (${w}x${h}, ${seed}: ${s.score})`);
      assert.equal(most, B.more.length + 1);
      assert.equal(places.size, B.places.length);
      assert.ok(news.has('emas') && news.has('tawan'));
    }
  }
  const s = trampolin.create({ types: ['oren'], rng: E.makeRng(4) });
  trampolin.move(s, NaN);
  trampolin.move(s, -999);
  let lost = 0;
  for (let i = 0; i < 60 * 60 && !s.over; i++) { trampolin.step(s, 1 / 60); lost += s.news.splice(0).filter((n) => n === 'empuk').length; }
  assert.ok(s.over && s.lives === 0 && lost === B.lives);
  const gap = (score) => trampolin.gap({ score });
  assert.ok(gap(0) > gap(45) && gap(45) > gap(200) && gap(200) > gap(2000), 'makin sulit terus');
});
