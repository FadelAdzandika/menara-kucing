/* Aturan minigame Menara Meong, tanpa DOM. Tampilannya di js/play.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Games = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Semua ukuran dalam satuan lapangan 300 x 380. y dihitung dari atas; titik sprite = tengah bawahnya.
  const FIELD = { w: 300, h: 380 };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const pick = (list, rng) => list[Math.floor(rng() * list.length)];

  // ---------------------------------------------------------------- Menara Kucing

  const STACK = { lives: 3, layer: 38, reach: 54, neat: 9, mat: 80, swing: 96, slow: 1.7, faster: 0.055, fast: 3.4, hang: 160, gravity: 1500 };
  const menara = {
    create: ({ types, rng }) => ({ id: 'menara', score: 0, lives: STACK.lives, over: false, t: rng() * 6, cats: [], drop: null, slips: [], cam: { x: 0, y: 0 }, next: pick(types, rng), n: 0, types, rng, news: [] }),
    hookX: (s) => s.cam.x + Math.sin(s.t) * STACK.swing,
    /** Tap menjatuhkan kucing yang berayun. */
    tap(s) {
      if (s.over || s.drop || !s.lives) return;
      s.drop = { id: s.n++, type: s.next, x: menara.hookX(s), h: s.score * STACK.layer + STACK.hang, v: 0 };
      s.next = pick(s.types, s.rng);
    },
    step(s, dt) {
      const top = s.cats[s.cats.length - 1];
      s.t += dt * Math.min(STACK.fast, STACK.slow + s.score * STACK.faster);
      const ease = 1 - Math.exp(-dt * 5);
      s.cam.x += ((top ? top.x : 0) - s.cam.x) * ease;
      s.cam.y += (Math.max(0, s.score - 3) * STACK.layer - s.cam.y) * ease;
      s.slips.forEach((c) => { c.v += STACK.gravity * dt; c.h -= c.v * dt; c.x += c.side * 90 * dt; c.r += c.side * 200 * dt; });
      s.slips = s.slips.filter((c) => c.h > s.cam.y - 160);
      if (!s.drop) { if (!s.lives && !s.slips.length) s.over = true; return; }
      const d = s.drop;
      d.v += STACK.gravity * dt;
      d.h -= d.v * dt;
      const floor = s.score * STACK.layer;
      if (d.h > floor) return;
      s.drop = null;
      const off = d.x - (top ? top.x : 0);
      if (Math.abs(off) > (top ? STACK.reach : STACK.mat)) {
        s.lives--;
        s.slips.push({ ...d, h: floor, v: 0, r: 0, side: Math.sign(off) });
        s.news.push('luput');
        return;
      }
      const neat = Boolean(top) && Math.abs(off) <= STACK.neat;
      s.cats.push({ id: d.id, type: d.type, x: neat ? top.x : d.x, h: floor });
      s.score++;
      s.news.push(neat ? 'pas' : 'hap');
    },
    status: (s) => ({ kind: 'lives', left: s.lives, of: STACK.lives }),
    scene(s) {
      const at = (x, h) => ({ x: FIELD.w / 2 + x - s.cam.x, y: FIELD.h - 26 - (h - s.cam.y) });
      const list = [{ id: 'kasur', art: ['toy', 'kasur'], w: 180, ...at(0, -14) }];
      s.cats.slice(-10).forEach((c) => list.push({ id: 'c' + c.id, art: ['cat', c.type, 'ok', 'sleep'], w: 108, ...at(c.x, c.h) }));
      s.slips.forEach((c) => list.push({ id: 'c' + c.id, art: ['cat', c.type, 'meh', 'sit'], w: 92, r: c.r, ...at(c.x, c.h) }));
      if (s.drop) list.push({ id: 'c' + s.drop.id, art: ['cat', s.drop.type, 'ok', 'sleep'], w: 108, ...at(s.drop.x, s.drop.h) });
      else if (s.lives) list.push({ id: 'c' + s.n, art: ['cat', s.next, 'ok', 'sleep'], w: 108, r: Math.cos(s.t) * 7, ...at(menara.hookX(s), s.score * STACK.layer + STACK.hang) });
      return list;
    },
  };

  // ---------------------------------------------------------------- Tangkap Ikan

  const FISH = { time: 30, reach: 40, bowl: 336, first: 0.4, every: [0.72, 0.4], fall: [150, 235], kinds: { ikan: 1, emas: 3, sandal: 0 } };
  const ikan = {
    create: ({ rng }) => ({ id: 'ikan', score: 0, left: FISH.time, over: false, x: FIELD.w / 2, items: [], next: FISH.first, oops: 0, n: 0, rng, news: [] }),
    move(s, x) { s.x = clamp(x, 34, FIELD.w - 34); },
    step(s, dt) {
      if (s.over) return;
      s.left = Math.max(0, s.left - dt);
      s.oops = Math.max(0, s.oops - dt);
      if (!s.left) { s.over = true; return; }
      const heat = 1 - s.left / FISH.time;
      const mix = ([a, b]) => a + (b - a) * heat;
      s.next -= dt;
      // Yang jatuh setelah waktunya habis tidak dimunculkan.
      if (s.next <= 0 && s.left > 1.6) {
        const r = s.rng();
        s.items.push({ id: s.n++, kind: r < 0.12 ? 'sandal' : r < 0.22 ? 'emas' : 'ikan', x: 30 + s.rng() * (FIELD.w - 60), y: -10, v: mix(FISH.fall) * (0.85 + s.rng() * 0.3), spin: (s.rng() - 0.5) * 240, r: 0 });
        s.next = mix(FISH.every);
      }
      s.items = s.items.filter((f) => {
        const before = f.y;
        f.y += f.v * dt;
        f.r += f.spin * dt;
        if (before < FISH.bowl && f.y >= FISH.bowl && Math.abs(f.x - s.x) <= FISH.reach) {
          s.score += FISH.kinds[f.kind];
          if (f.kind === 'sandal') s.oops = 0.7;
          s.news.push(f.kind);
          return false;
        }
        return f.y < FIELD.h + 40;
      });
    },
    status: (s) => ({ kind: 'time', left: s.left, of: FISH.time }),
    scene: (s) => s.items.map((f) => ({ id: 'f' + f.id, art: ['toy', f.kind], w: 46, x: f.x, y: f.y + 16, r: f.r }))
      .concat({ id: 'mangkuk', art: ['toy', s.oops ? 'mangkuksandal' : 'mangkuk'], w: 104, x: s.x, y: FIELD.h - 8, r: s.oops ? Math.sin(s.oops * 40) * 6 : 0 }),
  };

  // ---------------------------------------------------------------- Siapa yang Kentut?

  // Tiap babak satu pelaku berwajah beda. [wajah pelaku, wajah yang lain], makin lama makin mirip.
  const TELLS = [['happy', 'sad'], ['ok', 'sad'], ['happy', 'meh'], ['sleep', 'meh'], ['meh', 'sad'], ['ok', 'happy']];
  const LIFT = { rounds: 10, time: [6, 3], reveal: 1.4 };
  const deal = (s) => {
    const { rng, round } = s;
    const count = Math.min(6, 3 + Math.floor(round / 2));
    const [guilty, rest] = TELLS[round < 3 ? round : Math.floor(rng() * TELLS.length)];
    s.culprit = Math.floor(rng() * count);
    s.cats = Array.from({ length: count }, (_, i) => ({ type: pick(s.types, rng), look: i === s.culprit ? guilty : rest }));
    s.of = s.left = LIFT.time[0] + (LIFT.time[1] - LIFT.time[0]) * (round / (LIFT.rounds - 1));
    s.open = 0;
    s.picked = null;
  };
  const lift = {
    create({ types, rng }) {
      const s = { id: 'lift', score: 0, round: 0, over: false, types, rng, news: [] };
      deal(s);
      return s;
    },
    choose(s, i) {
      if (s.over || s.open || !s.cats[i]) return;
      s.picked = i;
      s.open = LIFT.reveal;
      if (i === s.culprit) s.score++;
      s.news.push(i === s.culprit ? 'kena' : 'salah');
    },
    step(s, dt) {
      if (s.over) return;
      if (!s.open) {
        s.left = Math.max(0, s.left - dt);
        if (!s.left) { s.open = LIFT.reveal; s.news.push('telat'); }
        return;
      }
      s.open -= dt;
      if (s.open > 0) return;
      if (++s.round >= LIFT.rounds) { s.open = LIFT.reveal; s.over = true; return; }
      deal(s);
    },
    status: (s) => ({ kind: 'round', left: s.left, of: s.of, round: Math.min(s.round + 1, LIFT.rounds), rounds: LIFT.rounds }),
    /** Letak tiap kucing: satu baris sampai tiga ekor, selebihnya dua baris. */
    place(count, i) {
      const front = Math.ceil(count / 2);
      if (count <= 3) return { x: FIELD.w / 2 + (i - (count - 1) / 2) * 86, y: 300 };
      return i < front ? { x: FIELD.w / 2 + (i - (front - 1) / 2) * 86, y: 338 } : { x: FIELD.w / 2 + (i - front - (count - front - 1) / 2) * 86, y: 222 };
    },
    scene: (s) => s.cats.map((c, i) => {
      const guilty = s.open && i === s.culprit;
      const mood = guilty ? 'happy' : s.open && i === s.picked ? 'sad' : c.look === 'sleep' ? 'ok' : c.look;
      return { id: `k${s.round}-${i}`, art: ['cat', c.type, mood, c.look === 'sleep' && !guilty ? 'sleep' : 'sit'], w: 84, tap: i, ...lift.place(s.cats.length, i) };
    }).concat(s.open ? [{ id: 'bau' + s.round, art: ['toy', 'bau'], w: 92, ...lift.place(s.cats.length, s.culprit), front: true }] : []),
  };

  // ---------------------------------------------------------------- Petak Umpet

  // Tiap babak beberapa kucing mengintip dari sembilan benda. Salah tap tidak dihukum: bendanya cuma kosong.
  const HIDE = { time: 30, kinds: ['kardus', 'pot', 'koper', 'keranjang', 'tirai', 'tong'], rows: [140, 250, 365], most: 3, pause: 0.7, zonk: 0.6 };
  const shuffled = (list, rng) => list.map((x) => [rng(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const conceal = (s) => {
    const { rng } = s;
    const cats = shuffled([0, 1, 2, 3, 4, 5, 6, 7, 8], rng).slice(0, Math.min(HIDE.most, 1 + Math.floor(s.round / 2)));
    const kinds = shuffled(HIDE.kinds.concat(HIDE.kinds), rng);
    s.spots = kinds.slice(0, 9).map((kind, i) => ({ kind, type: cats.includes(i) ? pick(s.types, rng) : '', found: false, zonk: 0 }));
    s.open = 0;
  };
  const umpet = {
    create({ types, rng }) {
      const s = { id: 'umpet', score: 0, round: 0, left: HIDE.time, over: false, types, rng, news: [] };
      conceal(s);
      return s;
    },
    choose(s, i) {
      const spot = s.spots[i];
      if (s.over || s.open || !spot || spot.found || spot.zonk) return;
      if (!spot.type) { spot.zonk = HIDE.zonk; s.news.push('kosong'); return; }
      spot.found = true;
      s.score++;
      s.news.push('ketemu');
      if (s.spots.every((x) => !x.type || x.found)) s.open = HIDE.pause;
    },
    step(s, dt) {
      if (s.over) return;
      s.left = Math.max(0, s.left - dt);
      if (!s.left) { s.over = true; return; }
      s.spots.forEach((x) => { x.zonk = Math.max(0, x.zonk - dt); });
      if (!s.open) return;
      s.open -= dt;
      if (s.open > 0) return;
      s.round++;
      conceal(s);
    },
    status: (s) => ({ kind: 'time', left: s.left, of: HIDE.time }),
    scene: (s) => s.spots.map((x, i) => ({
      id: `u${s.round}-${i}`, art: ['hideout', x.kind, x.found ? 'ketemu' : x.zonk ? 'zonk' : x.type ? 'intip' : 'kosong'].concat(x.type || []), w: 90, tap: i,
      x: 54 + (i % 3) * 96, y: HIDE.rows[Math.floor(i / 3)],
    })),
  };

  const RULES = { menara, ikan, lift, umpet };
  return { FIELD, RULES, STACK, FISH, LIFT, TELLS, HIDE };
});
