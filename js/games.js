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

  // Semua minigame tanpa batas: berakhir karena nyawa habis, bukan karena ronde atau waktu total, dan kesulitannya naik terus.
  /** Panas kesulitan: 0 sampai 1 selama pemanasan, sesudahnya merambat terus makin pelan. */
  const rise = (h) => (h <= 1 ? h : 1 + Math.log(h) * 0.35);
  /** Waktu satu ronde: mulai dari from, turun mendekati to. */
  const shrink = ([from, to], round, keep) => to + (from - to) * keep ** round;

  // ---------------------------------------------------------------- Menara Kucing

  const STACK = { lives: 3, layer: 38, reach: 54, neat: 9, mat: 80, swing: 96, slow: 1.7, faster: 0.055, fast: 3.4, hang: 160, gravity: 1500,
    span: 6, calm: 14, wild: 58, sway: 26, beat: 3.1, tip: 2.2, safe: 34 }; // tip = detik terlalu miring sebelum roboh, safe = miring yang tersisa sesudahnya; goyang: span = kucing teratas yang dihitung, calm sampai wild = miring dalam satuan lapangan, sway = simpangan puncaknya
  const menara = {
    create: ({ types, rng }) => ({ id: 'menara', score: 0, lives: STACK.lives, over: false, t: rng() * 6, cats: [], drop: null, slips: [], cam: { x: 0, y: 0 }, next: pick(types, rng), n: 0, wobble: 0, beat: 0, tilt: 0, types, rng, news: [] }),
    /** Seberapa miring tumpukan teratas terhadap kucing yang menopangnya. */
    lean(s) {
      const part = s.cats.slice(-STACK.span);
      return part.length < 3 ? 0 : part.slice(1).reduce((n, c) => n + c.x, 0) / (part.length - 1) - part[0].x;
    },
    /** Simpangan kucing ke-i karena goyang: penopangnya diam, puncaknya paling jauh. */
    sway(s, i) {
      const base = Math.max(0, s.cats.length - STACK.span);
      return i <= base ? 0 : Math.sin(s.beat) * s.wobble * STACK.sway * ((i - base) / (STACK.span - 1)) ** 1.4;
    },
    /** Letak puncak menara sekarang, termasuk goyangnya. */
    topX: (s) => (s.cats.length ? s.cats[s.cats.length - 1].x + menara.sway(s, s.cats.length - 1) : 0),
    hookX: (s) => s.cam.x + Math.sin(s.t) * STACK.swing,
    /** Tap menjatuhkan kucing yang berayun. */
    tap(s) {
      if (s.over || s.drop || !s.lives) return;
      s.drop = { id: s.n++, type: s.next, x: menara.hookX(s), h: s.cats.length * STACK.layer + STACK.hang, v: 0 };
      s.next = pick(s.types, s.rng);
    },
    /** Terlalu miring terlalu lama: yang di puncak berjatuhan sampai sisanya cukup tegak. Satu kali roboh, satu nyawa. */
    topple(s) {
      const side = Math.sign(menara.lean(s));
      while (Math.abs(menara.lean(s)) > STACK.safe) {
        const x = menara.topX(s);
        const c = s.cats.pop();
        s.slips.push({ id: c.id, type: c.type, x, h: c.h, v: -160, r: 0, side });
      }
      s.tilt = 0;
      s.lives--;
      s.news.push('roboh');
    },
    step(s, dt) {
      s.tilt = Math.abs(menara.lean(s)) >= STACK.wild ? s.tilt + dt : 0;
      if (s.tilt >= STACK.tip && !s.drop && s.lives) menara.topple(s);
      const top = s.cats[s.cats.length - 1];
      s.t += dt * (STACK.slow + (STACK.fast - STACK.slow) * rise(s.score * STACK.faster / (STACK.fast - STACK.slow)));
      const ease = 1 - Math.exp(-dt * 5);
      const calm = s.wobble;
      s.beat += dt * STACK.beat;
      s.wobble += (clamp((Math.abs(menara.lean(s)) - STACK.calm) / (STACK.wild - STACK.calm), 0, 1) - s.wobble) * (1 - Math.exp(-dt * 3));
      if (calm < 0.3 && s.wobble >= 0.3) s.news.push('goyang');
      s.cam.x += ((top ? top.x : 0) - s.cam.x) * ease;
      s.cam.y += (Math.max(0, s.cats.length - 3) * STACK.layer - s.cam.y) * ease;
      s.slips.forEach((c) => { c.v += STACK.gravity * dt; c.h -= c.v * dt; c.x += c.side * 90 * dt; c.r += c.side * 200 * dt; });
      s.slips = s.slips.filter((c) => c.h > s.cam.y - 160);
      if (!s.drop) { if (!s.lives && !s.slips.length) s.over = true; return; }
      const d = s.drop;
      d.v += STACK.gravity * dt;
      d.h -= d.v * dt;
      const floor = s.cats.length * STACK.layer;
      if (d.h > floor) return;
      s.drop = null;
      const off = d.x - menara.topX(s);
      if (Math.abs(off) > (top ? STACK.reach : STACK.mat)) {
        s.lives--;
        s.slips.push({ ...d, h: floor, v: 0, r: 0, side: Math.sign(off) });
        s.news.push('luput');
        return;
      }
      const neat = Boolean(top) && Math.abs(off) <= STACK.neat;
      s.cats.push({ id: d.id, type: d.type, x: top ? top.x + (neat ? 0 : off) : d.x, h: floor });
      s.score++;
      s.news.push(neat ? 'pas' : 'hap');
    },
    status: (s) => ({ left: s.lives }),
    scene(s) {
      const at = (x, h) => ({ x: FIELD.w / 2 + x - s.cam.x, y: FIELD.h - 26 - (h - s.cam.y) });
      const list = [{ id: 'kasur', art: ['toy', 'kasur'], w: 180, ...at(0, -14) }];
      const from = Math.max(0, s.cats.length - 10);
      s.cats.slice(from).forEach((c, i) => {
        const sway = menara.sway(s, from + i);
        list.push({ id: 'c' + c.id, art: ['cat', c.type, 'ok', 'sleep'], w: 108, r: sway * 0.5, ...at(c.x + sway, c.h) });
      });
      s.slips.forEach((c) => list.push({ id: 'c' + c.id, art: ['cat', c.type, 'meh', 'sit'], w: 92, r: c.r, ...at(c.x, c.h) }));
      if (s.drop) list.push({ id: 'c' + s.drop.id, art: ['cat', s.drop.type, 'ok', 'sleep'], w: 108, ...at(s.drop.x, s.drop.h) });
      else if (s.lives) list.push({ id: 'c' + s.n, art: ['cat', s.next, 'ok', 'sleep'], w: 108, r: Math.cos(s.t) * 7, ...at(menara.hookX(s), s.cats.length * STACK.layer + STACK.hang) });
      return list;
    },
  };

  // ---------------------------------------------------------------- Tangkap Ikan

  // bowl = bibir mangkuk, reach = sejauh mana bibirnya menangkap. Di bawah bibir (sampai low), yang tertutup badan mangkuk (body) ikut terambil supaya tidak tampak tembus.
  // Yang tertangkap melompat masuk dalam sink detik: merapat, mendatar, dan mengecil ke titik deep, jadi tidak ada ekor yang keluar dari mangkuk.
  // Tanpa waktu: hanya bom yang mengurangi hati, ikan yang lolos tidak apa-apa. Panasnya t / warm, jadi terus naik selama bertahan; mix memakai batas akhir di 1, lalu lajunya masih bertambah sedikit demi sedikit.
  // bomb = [awal, akhir] peluang bom, apart = jarak detik antarbom supaya selalu ada celah, grab = bibir yang kena bom (lebih sempit dari reach, jadi yang nyaris kena dimaafkan).
  const FISH = { lives: 3, warm: 110, bomb: [0.1, 0.46], apart: [1.5, 0.5], grab: 46, calm: 4, heal: 16, safe: 0.9, boom: 0.5, coin: 0.09, gold: 0.1, reach: 60, bowl: 326, late: 18, low: 360, body: 46, deep: 344, inside: 12, small: 0.5, sink: 0.2, first: 0.4, every: [0.72, 0.3], fall: [150, 400], kinds: { ikan: 1, emas: 3, koin: 1, hati: 0, bom: 0 } };
  const ikan = {
    create: ({ rng }) => ({ id: 'ikan', score: 0, lives: FISH.lives, got: 0, t: 0, over: false, x: FIELD.w / 2, items: [], boom: null, next: FISH.first, bombAt: 0, healAt: FISH.heal, oops: 0, gulp: 0, n: 0, rng, news: [] }),
    move(s, x) { if (s.lives) s.x = clamp(x, 34, FIELD.w - 34); },
    heat: (s) => rise(s.t / FISH.warm),
    /** Benda berikutnya. Hati hanya jatuh kalau ada yang hilang, dan tidak sering. */
    kind(s) {
      const heat = Math.min(1, ikan.heat(s));
      const mix = ([a, b]) => a + (b - a) * heat;
      if (s.lives < FISH.lives && s.t >= s.healAt) { s.healAt = s.t + FISH.heal * (1 + heat); return 'hati'; }
      const r = s.rng();
      if (s.t >= FISH.calm && s.t >= s.bombAt && r < mix(FISH.bomb)) { s.bombAt = s.t + mix(FISH.apart); return 'bom'; }
      return r > 1 - FISH.gold ? 'emas' : r > 1 - FISH.gold - FISH.coin ? 'koin' : 'ikan';
    },
    /** Kena bom: satu hati hilang, lalu sebentar kebal supaya tidak kena dua kali beruntun. */
    blast(s, f) {
      s.lives--;
      s.oops = FISH.safe;
      s.boom = { id: s.n++, x: f.x, y: FISH.bowl, t: 0 };
      s.healAt = Math.max(s.healAt, s.t + FISH.heal / 2);
      s.news.push('bom');
    },
    step(s, dt) {
      if (s.over) return;
      s.t += dt;
      s.oops = Math.max(0, s.oops - dt);
      s.gulp = Math.max(0, s.gulp - dt);
      if (s.boom && (s.boom.t += dt) >= FISH.boom) s.boom = null;
      if (!s.lives) { if (!s.oops) s.over = true; return; } // ledakan terakhir sempat terlihat
      const heat = ikan.heat(s);
      const mix = ([a, b], h = heat) => a + (b - a) * h;
      s.next -= dt;
      if (s.next <= 0) {
        const kind = ikan.kind(s);
        const steady = kind === 'bom' || kind === 'hati'; // jatuh lurus dan tegak supaya mudah dikenali
        s.items.push({ id: s.n++, kind, x: 30 + s.rng() * (FIELD.w - 60), y: -10, v: mix(FISH.fall) * (steady ? 0.9 : 0.85 + s.rng() * 0.3), spin: steady ? 0 : (s.rng() - 0.5) * 240, r: 0 });
        s.next = mix(FISH.every, Math.min(1, heat));
      }
      s.items = s.items.filter((f) => {
        if (f.in) {
          f.in = Math.min(1, f.in + dt / FISH.sink);
          const near = 1 - (1 - f.in) ** 2;
          const { dx, y, r } = f.from;
          const goal = clamp(dx, -FISH.inside, FISH.inside);
          f.x = s.x + dx + (goal - dx) * near;
          f.y = y + (FISH.deep - y) * (y > FISH.deep ? near : f.in ** 2) - Math.abs(goal - dx) * 0.45 * Math.sin(f.in * Math.PI); // yang kena pinggir melompat dulu melewati bibirnya
          f.r = r + (Math.round(r / 180) * 180 - r) * near;
          f.z = 1 - (1 - FISH.small) * f.in;
          return f.in < 1;
        }
        f.y += f.v * dt;
        f.r += f.spin * dt;
        const off = Math.abs(f.x - s.x);
        if (f.kind === 'bom') {
          if (f.y < FISH.bowl || f.y >= FISH.bowl + FISH.late || off > FISH.grab || s.oops) return f.y < FIELD.h + 40;
          ikan.blast(s, f);
          return false;
        }
        if (f.y >= FISH.bowl && f.y < FISH.low && off <= (f.y < FISH.bowl + FISH.late ? FISH.reach : FISH.body)) {
          f.in = 1e-6;
          f.from = { dx: f.x - s.x, y: f.y, r: f.r };
          s.score += FISH.kinds[f.kind];
          s.gulp = 0.16;
          if (f.kind === 'koin') s.got++;
          if (f.kind === 'hati') s.lives = Math.min(FISH.lives, s.lives + 1);
          s.news.push(f.kind);
        }
        return f.y < FIELD.h + 40;
      });
    },
    status: (s) => ({ left: s.lives }),
    scene: (s) => s.items.map((f) => ({ id: 'f' + f.id, art: ['toy', f.kind], w: 46, x: f.x, y: f.y + 16, r: f.r, z: f.z, mid: true }))
      .concat({ id: 'mangkuk', art: ['toy', s.oops ? 'mangkukgosong' : 'mangkuk'], w: 104, front: true, x: s.x, y: FIELD.h - 8 + Math.sin(s.gulp / 0.16 * Math.PI) * 5, r: s.oops ? Math.sin(s.oops * 40) * 6 : 0 }, s.boom ? [{ id: 'd' + s.boom.id, art: ['toy', 'duar'], w: 96, front: true, mid: true, x: s.boom.x, y: s.boom.y + 30, z: 0.6 + 0.6 * Math.sin(Math.min(1, s.boom.t / FISH.boom) * Math.PI * 0.75) }] : []),
  };

  // ---------------------------------------------------------------- Siapa yang Kentut?

  // Tiap babak satu pelaku berwajah beda. [wajah pelaku, wajah yang lain], makin lama makin mirip.
  const TELLS = [['happy', 'sad'], ['ok', 'sad'], ['happy', 'meh'], ['sleep', 'meh'], ['meh', 'sad'], ['ok', 'happy']];
  const LIFT = { lives: 3, time: [6, 1.5], keep: 0.94, reveal: 1.4 }; // time = waktu ronde pertama dan batas tercepatnya
  const deal = (s) => {
    const { rng, round } = s;
    const count = Math.min(6, 3 + Math.floor(round / 2));
    const [guilty, rest] = TELLS[round < 3 ? round : Math.floor(rng() * TELLS.length)];
    s.culprit = Math.floor(rng() * count);
    s.cats = Array.from({ length: count }, (_, i) => ({ type: pick(s.types, rng), look: i === s.culprit ? guilty : rest }));
    s.of = s.left = shrink(LIFT.time, round, LIFT.keep);
    s.open = 0;
    s.picked = null;
  };
  const lift = {
    create({ types, rng }) {
      const s = { id: 'lift', score: 0, lives: LIFT.lives, round: 0, over: false, types, rng, news: [] };
      deal(s);
      return s;
    },
    choose(s, i) {
      if (s.over || s.open || !s.cats[i]) return;
      s.picked = i;
      s.open = LIFT.reveal;
      if (i === s.culprit) s.score++; else s.lives--;
      s.news.push(i === s.culprit ? 'kena' : 'salah');
    },
    step(s, dt) {
      if (s.over) return;
      if (!s.open) {
        s.left = Math.max(0, s.left - dt);
        if (!s.left) { s.lives--; s.open = LIFT.reveal; s.news.push('telat'); }
        return;
      }
      s.open -= dt;
      if (s.open > 0) return;
      if (!s.lives) { s.open = LIFT.reveal; s.over = true; return; }
      s.round++;
      deal(s);
    },
    status: (s) => ({ left: s.lives, time: s.left / s.of }),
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

  // Tiap babak beberapa kucing mengintip dari sembilan benda, dan waktunya diisi lagi. Salah tap hanya memotong sedikit waktu; waktu habis = satu nyawa.
  const HIDE = { lives: 3, time: [6, 0.6], each: [1.6, 0.5], keep: 0.95, slip: 0.8, kinds: ['kardus', 'pot', 'koper', 'keranjang', 'tirai', 'tong'], rows: [140, 250, 365], most: 5, pause: 0.7, zonk: 0.6 };
  const shuffled = (list, rng) => list.map((x) => [rng(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const conceal = (s) => {
    const { rng } = s;
    const cats = shuffled([0, 1, 2, 3, 4, 5, 6, 7, 8], rng).slice(0, Math.min(HIDE.most, 1 + Math.floor(s.round / 3)));
    const kinds = shuffled(HIDE.kinds.concat(HIDE.kinds), rng);
    s.spots = kinds.slice(0, 9).map((kind, i) => ({ kind, type: cats.includes(i) ? pick(s.types, rng) : '', found: false, zonk: 0 }));
    s.of = s.left = shrink(HIDE.time, s.round, HIDE.keep) + cats.length * shrink(HIDE.each, s.round, HIDE.keep);
    s.open = 0;
  };
  const umpet = {
    create({ types, rng }) {
      const s = { id: 'umpet', score: 0, lives: HIDE.lives, round: 0, over: false, types, rng, news: [] };
      conceal(s);
      return s;
    },
    choose(s, i) {
      const spot = s.spots[i];
      if (s.over || s.open || !spot || spot.found || spot.zonk) return;
      if (!spot.type) { spot.zonk = HIDE.zonk; s.left = Math.max(0.05, s.left - HIDE.slip); s.news.push('kosong'); return; }
      spot.found = true;
      s.score++;
      s.news.push('ketemu');
      if (s.spots.every((x) => !x.type || x.found)) s.open = HIDE.pause;
    },
    step(s, dt) {
      if (s.over) return;
      if (!s.open) {
        s.left = Math.max(0, s.left - dt);
        if (!s.left) { s.lives--; s.open = HIDE.pause * 2; s.spots.forEach((x) => { if (x.type) x.found = true; }); s.news.push('waktu'); }
      }
      s.spots.forEach((x) => { x.zonk = Math.max(0, x.zonk - dt); });
      if (!s.open) return;
      s.open -= dt;
      if (s.open > 0) return;
      if (!s.lives) { s.over = true; return; }
      s.round++;
      conceal(s);
    },
    status: (s) => ({ left: s.lives, time: s.left / s.of }),
    scene: (s) => s.spots.map((x, i) => ({
      id: `u${s.round}-${i}`, art: ['hideout', x.kind, x.found ? 'ketemu' : x.zonk ? 'zonk' : x.type ? 'intip' : 'kosong'].concat(x.type || []), w: 90, tap: i,
      x: 54 + (i % 3) * 96, y: HIDE.rows[Math.floor(i / 3)],
    })),
  };

  // ---------------------------------------------------------------- Cuci Kucing

  // Tiga tahap, alatnya berganti sendiri: gosok lumpur pakai spons, bilas busa pakai air, lap pakai handuk.
  // Tiap kucing punya waktunya sendiri. Belum kinclong saat waktunya habis = satu nyawa, lalu kucing berikutnya.
  const WASH = { lives: 3, each: [3.2, 0.45], keep: 0.925, reach: 32, rub: 42, first: 3, most: 6, steps: 3, pause: 0.75, enter: 0.25, shine: 0.45,
    spots: [[108, 162], [192, 160], [150, 142], [98, 200], [202, 202], [150, 206], [118, 238], [182, 240], [150, 252]] };
  const TOOLS = [null, 'handuk', 'semprot', 'spons']; // menurut tahapnya
  const soak = (s) => {
    const { rng } = s;
    s.type = pick(s.types, rng);
    s.spots = shuffled(WASH.spots, rng).slice(0, Math.min(WASH.most, WASH.first + Math.floor(s.score / 2)))
      .map(([x, y]) => ({ x: x + (rng() - 0.5) * 10, y: y + (rng() - 0.5) * 8, r: (rng() - 0.5) * 40, dirt: WASH.steps, rubbed: 0, shine: 0 }));
    s.phase = WASH.steps;
    s.of = s.left = s.spots.length * shrink(WASH.each, s.score, WASH.keep);
    s.fled = false;
    s.open = 0;
    s.enter = WASH.enter;
  };
  const cuci = {
    create({ types, rng }) {
      const s = { id: 'cuci', score: 0, lives: WASH.lives, n: 0, over: false, x: 246, y: 60, types, rng, news: [] };
      soak(s);
      return s;
    },
    /** Memindahkan spons. lift = diangkat dulu (awal sentuhan), jadi jalur ke sana tidak ikut mengusap. */
    rub(s, x, y, lift = false) {
      if (s.over || !Number.isFinite(x) || !Number.isFinite(y)) return;
      const from = { x: s.x, y: s.y };
      s.x = clamp(x, 0, FIELD.w);
      s.y = clamp(y, 0, FIELD.h);
      const way = Math.hypot(s.x - from.x, s.y - from.y);
      if (lift || s.open || !way) return;
      // Geseran cepat dipecah kecil-kecil supaya noda di tengah jalan tidak terlompati.
      const parts = Math.ceil(way / 6);
      for (let i = 1; i <= parts; i++) {
        const px = from.x + (s.x - from.x) * i / parts;
        const py = from.y + (s.y - from.y) * i / parts;
        s.spots.forEach((d) => {
          if (d.dirt !== s.phase || Math.hypot(px - d.x, py - d.y) > WASH.reach) return;
          d.rubbed += way / parts;
          if (d.rubbed < WASH.rub) return;
          d.rubbed = 0;
          d.dirt--;
          if (!d.dirt) d.shine = WASH.shine;
          s.news.push(d.dirt ? 'busa' : 'bilas');
        });
      }
      if (s.spots.some((d) => d.dirt >= s.phase)) return;
      s.phase--;
      if (s.phase) { s.news.push(s.phase === 2 ? 'air' : 'lap'); return; }
      s.score++;
      s.open = WASH.pause;
      s.news.push('bersih');
    },
    step(s, dt) {
      if (s.over) return;
      if (!s.open && !s.enter) {
        s.left = Math.max(0, s.left - dt);
        if (!s.left) { s.lives--; s.fled = true; s.open = WASH.pause; s.news.push('waktu'); }
      }
      s.enter = Math.max(0, s.enter - dt);
      s.spots.forEach((d) => { d.shine = Math.max(0, d.shine - dt); });
      if (!s.open) return;
      s.open -= dt;
      if (s.open > 0) return;
      if (!s.lives) { s.open = 0; s.over = true; return; }
      s.n++;
      soak(s);
    },
    status: (s) => ({ left: s.lives, time: s.left / s.of }),
    scene(s) {
      const drop = -70 * s.enter / WASH.enter;
      const hop = s.open && !s.fled ? -Math.abs(Math.sin(s.open / WASH.pause * Math.PI * 2)) * 14 : 0;
      return [{ id: 'm' + s.n, art: ['cat', s.type, s.fled ? 'sad' : s.open ? 'happy' : 'meh', 'sit'], w: 210, x: FIELD.w / 2, y: 322 + drop + hop }]
        .concat(s.spots.map((d, i) => ({ id: `n${s.n}-${i}`, art: ['toy', ['kilau', 'basah', 'busa', 'lumpur'][d.dirt]], w: 52, x: d.x, y: d.y + 22 + drop + hop, r: d.dirt ? d.r : 0, on: d.dirt || d.shine })).filter((d) => d.on))
        .concat({ id: 'bak', art: ['toy', 'bak'], w: 260, x: FIELD.w / 2, y: 372, front: true }, { id: 'alat', art: ['toy', TOOLS[s.phase] || 'handuk'], w: s.phase === 3 ? 58 : 70, x: s.x, y: s.y + (s.phase === 2 ? 38 : 26), r: Math.sin((s.x + s.y) / 14) * (s.phase === 2 ? 3 : 9), front: true });
    },
  };

  // ---------------------------------------------------------------- Kucing Seluncur

  // Kucingnya diam di ketinggian yang sama, lerengnya yang bergerak ke atas. Ikan berjajar di jalur yang selalu bisa dilewati.
  // Tanpa batas waktu: menabrak gundukan mengurangi satu nyawa, dan permainan selesai setelah nyawanya habis. Ikan yang terlewat tidak apa-apa.
  // Makin jauh makin cepat, dan tempatnya berganti. Tiap tempat punya satu hati kalau nyawanya sedang kurang.
  // full = jarak sampai kecepatan penuh, place = panjang satu tempat, meter = satuan lapangan per meter.
  const SLIDE = { lives: 3, full: 22000, place: 3600, meter: 20, y: 112, speed: [165, 350], edge: 52, row: 58, group: 6, fish: 4, wander: [70, 170], clear: 66, detour: 84, reach: 28, near: 22, hit: 27, mound: [0.2, 0.75], fall: 0.9, safe: 0.8, air: 0.95, high: 44, kinds: { ikan: 1, emas: 3, hati: 0 },
    places: [['pagi', 'pinus'], ['senja', 'cemara'], ['malam', 'lampion'], ['gua', 'kristal'], ['permen', 'lolipop']] };
  const placeAt = (far) => Math.floor(far / SLIDE.place) % SLIDE.places.length;
  const LEAN = 7; // seberapa cepat kucing mengejar jari
  const pave = (s, y) => {
    const { rng } = s;
    const n = s.row++;
    const turn = n % SLIDE.group;
    const lap = Math.floor(n / SLIDE.group);
    const put = (kind, x, w) => s.items.push({ id: s.n++, kind, x, y, w });
    const heat = Math.min(1, s.far / SLIDE.full);
    if (s.straight) s.straight--; else s.trail = clamp(s.trail + (rng() - 0.5) * (SLIDE.wander[0] + (SLIDE.wander[1] - SLIDE.wander[0]) * heat), SLIDE.edge, FIELD.w - SLIDE.edge);
    if (turn < SLIDE.fish) put('ikan', s.trail, 44);
    else if (turn === SLIDE.fish && lap % 3 !== 1) { // ikan emas selalu di luar jalur, untuk yang berani berbelok
      const side = s.trail > FIELD.w / 2 ? -1 : 1;
      const heal = s.lives < SLIDE.lives && s.healed !== s.stage;
      if (heal) s.healed = s.stage;
      put(heal ? 'hati' : 'emas', clamp(s.trail + side * (SLIDE.detour + rng() * 60), SLIDE.edge, FIELD.w - SLIDE.edge), 48);
      return;
    }
    else if (turn === SLIDE.group - 1 && lap % 3 === 1) { put('lompatan', s.trail, 88); s.straight = SLIDE.fish; } // sesudah tanjakan ikannya lurus
    const tree = SLIDE.places[s.stage % SLIDE.places.length][1];
    if (n % 2) { put(tree, 0, 58); put(tree, FIELD.w, 58); }
    if (n < 8 || rng() > SLIDE.mound[0] + (SLIDE.mound[1] - SLIDE.mound[0]) * heat) return;
    const spots = [54, 86, 118, 150, 182, 214, 246].filter((x) => Math.abs(x - s.trail) >= SLIDE.clear);
    put('gundukan', pick(spots, rng), 56);
  };
  const seluncur = {
    create({ types, rng, rider }) {
      const s = { id: 'seluncur', score: 0, lives: SLIDE.lives, far: 0, stage: 0, healed: 0, over: false, x: FIELD.w / 2, goal: FIELD.w / 2, tilt: 0, v: SLIDE.speed[0], fall: 0, safe: 0, air: 0, gone: 0, row: 0, trail: FIELD.w / 2, straight: 3, items: [], marks: [], n: 0,
        type: rider || pick(types, rng), rng, news: [] };
      for (let y = 228; y < FIELD.h + 60; y += SLIDE.row) { pave(s, y); s.gone = y; }
      s.gone = FIELD.h + 60 - s.gone; // jarak sejak baris terakhir
      return s;
    },
    move(s, x) { if (Number.isFinite(x)) s.goal = clamp(x, SLIDE.edge - 8, FIELD.w - SLIDE.edge + 8); },
    step(s, dt) {
      if (s.over) return;
      if (!s.lives && !s.fall) { s.over = true; return; } // guling terakhirnya ditampilkan dulu
      const was = s.x;
      if (!s.fall) s.x += (s.goal - s.x) * (1 - Math.exp(-dt * LEAN));
      s.tilt += ((dt ? (s.x - was) / dt : 0) * 0.07 - s.tilt) * (1 - Math.exp(-dt * 10));
      const pace = (SLIDE.speed[0] + (SLIDE.speed[1] - SLIDE.speed[0]) * rise(s.far / SLIDE.full)) * (s.fall ? 0.3 : 1);
      s.v += (pace - s.v) * (1 - Math.exp(-dt * 6));
      s.fall = Math.max(0, s.fall - dt);
      s.safe = Math.max(0, s.safe - dt);
      s.air = Math.max(0, s.air - dt);
      const way = s.v * dt;
      s.gone += way;
      s.far += way;
      const stage = Math.floor(s.far / SLIDE.place);
      if (stage > s.stage) { s.stage = stage; s.news.push(SLIDE.places[placeAt(s.far)][0]); }
      while (s.gone >= SLIDE.row) { s.gone -= SLIDE.row; pave(s, FIELD.h + 60 - s.gone); }
      s.marks.forEach((m) => { m.y -= way; });
      s.marks = s.marks.filter((m) => m.y > 40);
      const last = s.marks[s.marks.length - 1];
      if (!s.air && !s.fall && (!last || last.y <= SLIDE.y - 16)) s.marks.push({ id: s.n++, x: s.x, y: last && last.y > SLIDE.y - 32 ? last.y + 16 : SLIDE.y });
      s.items = s.items.filter((f) => {
        const before = f.y;
        f.y -= way;
        const off = Math.abs(f.x - s.x);
        const cross = before > SLIDE.y && f.y <= SLIDE.y;
        if (f.kind in SLIDE.kinds) {
          if (s.fall || off > SLIDE.reach || Math.abs(f.y - SLIDE.y) > SLIDE.near) return f.y > 30;
          s.score += SLIDE.kinds[f.kind];
          if (f.kind === 'hati') s.lives = Math.min(SLIDE.lives, s.lives + 1);
          s.news.push(f.kind);
          return false;
        }
        if (cross && !s.air && !s.fall && off <= SLIDE.hit) {
          if (f.kind === 'lompatan') { s.air = SLIDE.air; s.news.push('lompat'); }
          else if (f.kind === 'gundukan' && !s.safe) { s.lives--; s.fall = SLIDE.fall; s.safe = SLIDE.fall + SLIDE.safe; s.news.push('gubrak'); }
        }
        return f.y > 30;
      });
    },
    status: (s) => ({ left: s.lives, far: Math.floor(s.far / SLIDE.meter), place: SLIDE.places[placeAt(s.far)][0] }),
    scene(s) {
      const up = Math.sin(s.air / SLIDE.air * Math.PI) * SLIDE.high + Math.abs(Math.sin(s.fall / SLIDE.fall * Math.PI * 2)) * 12;
      const y = SLIDE.y + 10 - up;
      const r = s.fall ? (1 - s.fall / SLIDE.fall) * 360 : clamp(-s.tilt, -16, 16);
      // Yang masih di bawah kucing tampil di depannya; setelah terlewati pindah ke belakang.
      const ahead = (f) => f.y > SLIDE.y + 6;
      // Kucing dan kardusnya berputar bersama, porosnya di tengah badan (sprite sendiri berporos di kakinya).
      const spin = (deep) => ({ x: s.x - Math.sin(r * Math.PI / 180) * deep, y: y - 32 + Math.cos(r * Math.PI / 180) * deep, r, front: true });
      const cat = [{ id: 'k', art: ['cat', s.type, s.fall ? 'sad' : 'happy', 'sit'], w: 60, ...spin(19) }, { id: 'kardus', art: ['toy', 'luncur'], w: 72, ...spin(32) }];
      return s.marks.map((m) => ({ id: 'j' + m.id, art: ['toy', 'jejak'], w: 44, x: m.x, y: m.y + 8 }))
        .concat(cat, s.fall ? { id: 'salju', art: ['toy', 'cipratan'], w: 84, x: s.x, y: SLIDE.y + 18, front: true } : [],
          s.items.map((f) => ({ id: 'f' + f.id, art: ['toy', f.kind], w: f.w, x: f.x, y: f.y + 16, front: ahead(f) })));
    },
  };

  // ---------------------------------------------------------------- Kucing Sekandang

  // Tap satu kandang, lalu kandang tujuan: kucing sejenis di pinggirnya pindah bersama. Levelnya tanpa batas, waktunya penuh lagi tiap level.
  // rooms = jumlah jenis kucing tiap level (yang terakhir dipakai seterusnya); free = kandang kosong; nyawa = kandang bantuan saat buntu, atau waktu tambahan saat habis.
  // time = detik dasar dan tambahan tiap jenis kucing; sesudah levelnya berhenti membesar, waktunya menyusut sampai cut bagian. heal = tiap berapa level satu nyawa kembali.
  const HOME = { size: 4, rooms: [2, 3, 4, 4, 5, 5, 6], free: [1, 1, 2, 1, 1, 1, 1], time: [20, 12], cut: [1, 0.3], keep: 0.94, heal: 5, hurry: 8, lives: 3, w: 140, gap: 34, fast: 9, shut: 0.45, rest: 1.2, end: 1.6, look: 6000,
    types: ['oren', 'belang', 'kecap', 'telon', 'persia', 'siam', 'sphynx'] };
  const outer = (list) => list[list.length - 1];
  /** Berapa kucing yang pindah dari a ke b; 0 = tidak boleh. Isi kandang diurut dari dinding ke pinggir. */
  const moving = (a, b) => {
    if (a === b || !a.length || b.length >= HOME.size || (b.length && outer(b) !== outer(a))) return 0;
    let n = 1;
    while (n < a.length && a[a.length - 1 - n] === outer(a)) n++;
    return Math.min(n, HOME.size - b.length);
  };
  const alike = (list) => list.every((x) => x === list[0]);
  const settled = (list) => list.length === HOME.size && alike(list);
  /** Mencari jalan sampai semua sekandang. Hasil: daftar langkah, atau null kalau buntu. Terlalu rumit untuk dipastikan = dianggap masih bisa. */
  const solve = (start) => {
    const seen = new Set();
    let count = 0;
    const path = [];
    const walk = (cages) => {
      if (cages.every((c) => !c.length || settled(c))) return true;
      const key = cages.map((c) => c.join()).sort().join('|');
      if (seen.has(key)) return false;
      if (++count > HOME.look) return true;
      seen.add(key);
      const steps = [];
      cages.forEach((a, i) => {
        if (settled(a)) return;
        let empty = false;
        cages.forEach((b, j) => {
          const n = moving(a, b);
          if (!n || (!b.length && (empty || alike(a)))) return; // memindah seisi kandang ke kandang kosong tidak mengubah apa pun
          if (!b.length) empty = true;
          steps.push([i, j, n, b.length ? (n === a.length ? 2 : 1) : 0]);
        });
      });
      steps.sort((p, q) => q[3] - p[3]);
      return steps.some(([i, j, n]) => {
        const next = cages.map((c, k) => (k === i ? c.slice(0, -n) : k === j ? c.concat(cages[i].slice(-n)) : c));
        path.push([i, j]);
        if (walk(next)) return true;
        path.pop();
        return false;
      });
    };
    return walk(start) ? path : null;
  };
  const typesIn = (s) => s.cages.map((c) => c.cats.map((x) => x.type));
  /** Kandang yang bisa dituju dari kandang ke-i. */
  const goalsOf = (s, i) => { const all = typesIn(s); return i < 0 ? [] : all.map((_, j) => j).filter((j) => j !== i && moving(all[i], all[j])); };
  const stage = (list, room) => list[Math.min(room, list.length - 1)];
  const kandang = {
    solve,
    /** Lama satu level dalam detik. */
    limit: (room) => (HOME.time[0] + HOME.time[1] * stage(HOME.rooms, room)) * shrink(HOME.cut, Math.max(0, room - HOME.rooms.length + 1), HOME.keep),
    create({ types, rng }) {
      const known = HOME.types.filter((t) => types.includes(t));
      const s = { id: 'kandang', score: 0, lives: HOME.lives, room: 0, over: false, picked: -1, rest: 0, ending: 0, cages: [], n: 0, t: 0, types: known.concat(HOME.types.filter((t) => !known.includes(t))), rng, news: [] };
      kandang.fill(s);
      return s;
    },
    fill(s) {
      const kinds = shuffled(s.types.slice(0, 6), s.rng).slice(0, stage(HOME.rooms, s.room));
      s.of = s.left = kandang.limit(s.room);
      let deck;
      do {
        const cats = shuffled(kinds.flatMap((t) => Array(HOME.size).fill(t)), s.rng);
        deck = kinds.map((_, i) => cats.slice(i * HOME.size, (i + 1) * HOME.size)).concat(Array.from({ length: stage(HOME.free, s.room) }, () => []));
      } while (deck.some(settled) || !solve(deck));
      s.picked = -1;
      s.cages = deck.map((list, i) => ({ id: s.room + '-' + i, cats: list.map((type) => ({ id: s.n++, type })), done: false, shut: 0, bonus: false }));
      s.cages.forEach((c, i) => c.cats.forEach((cat, k) => { const at = kandang.slot(s, i, k); cat.x = at.x + (i % 2 ? 190 : -190); cat.y = at.y; }));
    },
    /** Kiri dan kanan bergantian. Kandang menempel ke dinding, jadi pinggirnya menghadap ke tengah. */
    place(s, i) {
      const rows = Math.ceil(s.cages.length / 2);
      const high = Math.min(92, 372 / rows);
      return { x: i % 2 ? FIELD.w - 4 - HOME.w / 2 : 4 + HOME.w / 2, y: FIELD.h / 2 + (Math.floor(i / 2) - rows / 2 + 1) * high - (high - 70) / 2 };
    },
    slot(s, i, k) {
      const at = kandang.place(s, i);
      const off = (k - (HOME.size - 1) / 2) * HOME.gap;
      return { x: at.x + (i % 2 ? -off : off), y: at.y - 5 };
    },
    choose(s, i) {
      const cage = s.cages[i];
      if (s.over || s.rest || s.ending || !cage || cage.done) return;
      const from = s.cages[s.picked];
      if (from === cage) { s.picked = -1; s.news.push('taruh'); return; }
      const n = from ? moving(from.cats.map((c) => c.type), cage.cats.map((c) => c.type)) : 0;
      if (!n) { // belum memilih, atau tujuannya tidak cocok: kandang yang ditap jadi pilihan baru
        if (!cage.cats.length) { s.picked = -1; s.news.push('taruh'); return; }
        const could = goalsOf(s, s.picked).length; // sebelumnya ada tujuan lain: jelaskan kenapa bukan yang ini
        s.picked = i;
        s.news.push(could ? (cage.cats.length >= HOME.size ? 'sesak' : 'beda') : goalsOf(s, i).length ? 'pilih' : 'mentok');
        return;
      }
      cage.cats.push(...from.cats.splice(-n).reverse());
      s.picked = -1;
      s.news.push('pindah');
      if (settled(cage.cats.map((c) => c.type))) { cage.done = true; cage.shut = HOME.shut; }
      if (s.cages.every((c) => c.done || !c.cats.length)) s.rest = HOME.rest;
      else if (!solve(typesIn(s))) {
        if (!s.lives) { s.ending = HOME.end; s.news.push('penuh'); return; }
        s.lives--;
        s.cages.push({ id: s.room + '-b' + s.cages.length, cats: [], done: false, shut: 0, bonus: true });
        s.news.push('bantuan');
      }
    },
    step(s, dt) {
      if (s.over) return;
      s.t += dt;
      const ease = 1 - Math.exp(-dt * HOME.fast);
      s.cages.forEach((c, i) => {
        c.cats.forEach((cat, k) => { const at = kandang.slot(s, i, k); cat.x += (at.x - cat.x) * ease; cat.y += (at.y - cat.y) * ease; });
        if (!c.shut) return;
        c.shut = Math.max(0, c.shut - dt);
        if (!c.shut) { s.score++; s.news.push('sekandang'); }
      });
      if (s.ending) { s.ending = Math.max(0, s.ending - dt); if (!s.ending) s.over = true; return; }
      if (!s.rest) {
        const before = s.left;
        s.left = Math.max(0, s.left - dt);
        if (before > HOME.hurry && s.left <= HOME.hurry) s.news.push('cepat');
        if (s.left) return;
        s.news.push('waktu');
        s.lives = Math.max(0, s.lives - 1);
        if (s.lives) s.left = s.of; else { s.picked = -1; s.ending = HOME.end; }
        return;
      }
      s.rest = Math.max(0, s.rest - dt);
      if (s.rest) return;
      s.room++;
      kandang.fill(s);
      s.news.push('kamar');
      if (s.room % HOME.heal === 0 && s.lives < HOME.lives) { s.lives++; s.news.push('hati'); }
    },
    status: (s) => ({ left: s.lives, time: s.left / s.of, tag: `Lv ${s.room + 1}` }),
    scene(s) {
      const list = s.cages.map((c, i) => ({ id: 'r' + c.id, art: ['toy', s.picked === i ? 'kandangpilih' : c.bonus ? 'kandangbonus' : 'kandang'], w: HOME.w, tap: i, ...kandang.place(s, i) }));
      s.cages.forEach((c, i) => {
        const group = s.picked === i ? c.cats.length - moving(c.cats.map((x) => x.type), []) : Infinity;
        c.cats.forEach((cat, k) => list.push({ id: 'c' + cat.id, art: ['cat', cat.type, c.done && !c.shut ? 'happy' : 'ok', 'sit'], w: 40, front: true, x: cat.x, y: cat.y - (k >= group ? 4 + Math.abs(Math.sin(s.t * 7)) * 5 : 0) }));
      });
      s.cages.forEach((c, i) => { if (c.done && !c.shut) list.push({ id: 't' + c.id, art: ['toy', 'kandangtutup'], w: HOME.w, front: true, ...kandang.place(s, i) }); });
      // Panah di tempat kosong berikutnya, supaya tujuannya langsung kelihatan.
      return list;
    },
  };

  // ---------------------------------------------------------------- Mesin Capit

  // Geser untuk membidik, lepas untuk menjepit. Meleset atau dapat sandal = satu nyawa.
  // reach = jarak tepat yang masih terjepit, makin sempit; sway = goyangan tumpukan, makin lebar; gold = peluang kucing emas.
  const CLAW = { lives: 3, base: 77, first: 112, edge: 34, gap: 51, tier: 38, w: 58, claw: 96, rest: 128, chute: 50, reach: [16, 9], tight: 5, full: 24, sway: 16, calm: 3, gold: 0.05, sandal: 0.12, trap: 8, worth: 3, down: 0.42, shut: 0.14, up: 0.42, carry: 0.4, drop: 0.3, fall: 0.45 };
  const DOLLS = ['sarden', 'tikus', 'onigiri', 'benang', 'kepiting', 'salju', 'kerang', 'cupcake', 'roket', 'hantu', 'kaktus', 'emas'];
  const heatOf = (s) => rise(s.score / CLAW.full);
  const capit = {
    create({ rng }) {
      const s = { id: 'capit', score: 0, lives: CLAW.lives, over: false, w: FIELD.w, h: FIELD.h, x: 170, goal: 170, phase: 'aim', left: 0, t: 0, held: null, n: 0, pile: [], got: [], rng, news: [] };
      capit.fill(s);
      return s;
    },
    /** Ukuran mesin mengikuti layar: lebih tinggi di HP tegak, lebih lebar di HP miring. */
    size(s, w, h) {
      if (s.w === w && s.h === h) return;
      s.w = w; s.h = h;
      s.x = clamp(s.x, 84, w - CLAW.edge);
      s.goal = s.x;
      capit.fill(s);
    },
    slots(s) {
      const n = Math.max(4, Math.round((s.w - CLAW.first - CLAW.edge) / CLAW.gap) + 1);
      const gap = (s.w - CLAW.first - CLAW.edge) / (n - 1);
      const rows = s.h >= 450 ? 3 : 2;
      return Array.from({ length: rows }, (_, row) => Array.from({ length: n - row }, (__, i) => ({ row, x: CLAW.first + gap * (i + row / 2), y: s.h - CLAW.base - row * CLAW.tier }))).flat();
    },
    fresh(s, slot, falling) {
      const seen = s.pile.map((d) => d.kind);
      const spare = DOLLS.slice(0, -1).filter((k) => !seen.includes(k));
      const r = s.rng();
      const kind = s.score >= CLAW.calm && r < CLAW.gold && !seen.includes('emas') ? 'emas' : s.score >= CLAW.trap && r > 1 - CLAW.sandal && seen.filter((k) => k === 'sandal').length < 2 ? 'sandal' : pick(spare.length ? spare : DOLLS.slice(0, -1).filter((k) => !seen.slice(-7).includes(k)), s.rng);
      return { id: s.n++, kind, slot, r: (s.rng() - 0.5) * 30, fall: falling ? 1 : 0 };
    },
    fill(s) {
      const old = s.pile;
      s.pile = [];
      capit.slots(s).forEach((_, i) => { s.pile.push(old[i] ? { ...old[i], slot: i } : capit.fresh(s, i)); });
    },
    /** Letak boneka sekarang, termasuk goyangannya. Yang di atas bergoyang lebih jauh. */
    at(s, d) {
      const slot = capit.slots(s)[d.slot];
      const wide = CLAW.sway * Math.min(1, Math.max(0, s.score - CLAW.calm) / CLAW.full);
      return { x: slot.x + Math.sin(s.t * (1.2 + heatOf(s)) + slot.row * 1.4) * wide * (0.4 + slot.row * 0.3), y: slot.y - d.fall * d.fall * (slot.y - 60), row: slot.row };
    },
    /** Boneka yang akan terjepit di x: yang paling atas lebih dulu. */
    under(s, x) {
      const reach = Math.max(CLAW.tight, CLAW.reach[0] + (CLAW.reach[1] - CLAW.reach[0]) * heatOf(s));
      return s.pile.filter((d) => !d.fall).map((d) => ({ d, ...capit.at(s, d) })).filter((p) => Math.abs(p.x - x) <= reach).sort((a, b) => b.row - a.row || Math.abs(a.x - x) - Math.abs(b.x - x))[0] || null;
    },
    move(s, x) { s.goal = clamp(x, 84, s.w - CLAW.edge); },
    /** Jari dilepas: capit turun. Selama capit bekerja, lepasan lain diabaikan. */
    release(s) {
      if (s.over || s.phase !== 'aim') return;
      s.x = s.goal;
      s.phase = 'down';
      s.left = CLAW.down;
      s.news.push('turun');
    },
    tap: (s) => capit.release(s),
    /** Dalamnya capit turun: 0 = di atas, 1 = menyentuh tumpukan. */
    depth: (s) => ({ down: 1 - s.left / CLAW.down, shut: 1, up: s.left / CLAW.up }[s.phase] || 0),
    clawY(s) {
      const low = s.aim === undefined ? s.h - CLAW.base - CLAW.tier : s.aim;
      const d = capit.depth(s);
      return CLAW.rest + (low - CLAW.rest) * d * d * (3 - 2 * d);
    },
    miss(s, news) { s.lives--; s.news.push(news); },
    step(s, dt) {
      if (s.over) return;
      s.t += dt;
      s.pile.forEach((d) => { d.fall = Math.max(0, d.fall - dt / CLAW.fall); });
      if (s.phase === 'aim') {
        const far = s.goal - s.x;
        s.x += clamp(far, -620 * dt, 620 * dt);
        if (!s.lives) s.over = true;
        return;
      }
      if (s.phase === 'down') { // capit berhenti tepat di boneka yang ada di bawahnya
        const hit = capit.under(s, s.x);
        s.aim = hit ? hit.y - 22 : s.h - CLAW.base - 16;
      }
      s.left = Math.max(0, s.left - dt);
      if (s.phase === 'carry') s.x = s.from + (CLAW.chute - s.from) * (1 - s.left / CLAW.carry);
      if (s.phase === 'back') s.x = CLAW.chute + (84 - CLAW.chute) * (1 - s.left / CLAW.carry);
      if (s.left) return;
      const next = (phase, left) => { s.phase = phase; s.left = left; };
      if (s.phase === 'down') {
        const hit = capit.under(s, s.x);
        if (hit) {
          s.held = hit.d;
          s.pile.splice(s.pile.indexOf(hit.d), 1, capit.fresh(s, hit.d.slot, true));
          s.news.push('jepit');
        } else capit.miss(s, 'luput');
        next('shut', CLAW.shut);
      } else if (s.phase === 'shut') next('up', CLAW.up);
      else if (s.phase === 'up') {
        s.aim = undefined;
        s.from = s.x;
        if (s.held) next('carry', CLAW.carry); else next('aim', 0);
      } else if (s.phase === 'carry') next('drop', CLAW.drop);
      else if (s.phase === 'drop') {
        const { kind } = s.held;
        s.held = null;
        if (kind === 'sandal') capit.miss(s, 'sandal');
        else {
          s.score += kind === 'emas' ? CLAW.worth : 1;
          s.got.push(kind);
          s.news.push(kind === 'emas' ? 'langka' : 'dapat');
        }
        next('back', CLAW.carry);
      } else { s.x = 84; next('aim', 0); }
    },
    status: (s) => ({ left: s.lives }),
    scene(s) {
      const list = s.pile.map((d) => { const p = capit.at(s, d); return { id: 'b' + d.id, row: p.row, art: d.kind === 'sandal' ? ['toy', 'sandal'] : ['capit', 'boneka', d.kind], w: d.kind === 'sandal' ? CLAW.w - 10 : CLAW.w, x: p.x, y: p.y, r: d.r * (1 - d.fall), mid: true }; }).sort((a, b) => b.row - a.row);
      const y = capit.clawY(s);
      if (s.held) {
        const fallen = s.phase === 'drop' ? 1 - s.left / CLAW.drop : 0;
        const low = s.phase === 'shut' ? s.aim + 22 : y + 36;
        list.push({ id: 'b' + s.held.id, art: s.held.kind === 'sandal' ? ['toy', 'sandal'] : ['capit', 'boneka', s.held.kind], w: s.held.kind === 'sandal' ? CLAW.w - 10 : CLAW.w, x: s.x, y: low + fallen * fallen * (s.h - CLAW.base - low), r: 0, z: 1 - fallen * 0.25, mid: true });
      }
      const open = s.phase === 'aim' || s.phase === 'down' || s.phase === 'back' || s.phase === 'drop' ? 1 : 0;
      if (s.phase === 'aim' && s.lives) list.push({ id: 'garis', art: ['capit', 'garis', Math.max(40, s.h - CLAW.base - CLAW.rest - CLAW.tier - 40)], w: 4, x: s.x, y: s.h - CLAW.base - CLAW.tier - 36 });
      list.push({ id: 'tali', art: ['capit', 'tali'], w: 10, x: s.x, y: y - 58 }, { id: 'capit', art: ['capit', 'capit', open], w: CLAW.claw, x: s.x, y },
        { id: 'corong', art: ['capit', 'corong'], w: 68, x: CLAW.chute, y: s.h - CLAW.base + 1, front: true }, { id: 'atap', art: ['capit', 'atap', s.w], w: s.w, x: s.w / 2, y: 58, front: true },
        { id: 'tuas', art: ['capit', 'tuas'], w: 42, x: 122 + (clamp(s.x, 84, s.w - CLAW.edge) - 84) / (s.w - CLAW.edge - 84) * (s.w - 122 - 44), y: s.h - 16, front: true });
      return list;
    },
  };

  // ---------------------------------------------------------------- Pulang ke Kandang

  // Tap = maju selangkah, geser = ke kiri atau kanan. Barisnya dihitung dari bawah: 0 dan 4 aman, 7 = kandang.
  // speed = satuan per detik, gap = jarak antarrintangan, keduanya dari awal ke panas penuh (warm = kucing yang sudah diantar), lalu merambat terus.
  const WALK = { lives: 3, rows: 7, safe: 4, places: ['lobi', 'dapur', 'pantai', 'gunung'], warm: 14, speed: [26, 62], vary: 0.25, gap: [215, 140], tight: 118, hop: 0.15, hurt: 0.7, calm: 1.1, rest: 1.1,
    hit: 34, slick: 31, edge: 24, home: 3, fish: 2, grab: 27, heal: 3, lean: 18,
    movers: { lobi: ['tamu', 'troli', 'robot'], dapur: ['koki', 'hidangan', 'panci'], pantai: ['selancar', 'kepiting', 'bola'], gunung: ['ski', 'luncur', 'salju'] }, // yang bergerak
    slicks: { lobi: 'basah', dapur: 'kuah', pantai: 'ombak', gunung: 'es' } }; // yang diam di tempat, dilewati dari samping
  const WIDE = { tamu: 1.35, koki: 1.35, selancar: 1.35, ski: 1.35, troli: 1.26, hidangan: 1.26, kepiting: 1.26, luncur: 1.26, robot: 1.09, panci: 1.09, bola: 1.09, salju: 1.09 };
  const pulang = {
    tallest: 580,
    create({ types, rng, rider }) {
      const s = { id: 'pulang', score: 0, lives: WALK.lives, over: false, homes: 0, row: 0, from: 0, hop: 0, next: false, hurt: 0, safe: 0, rest: 0, x: FIELD.w / 2, goal: FIELD.w / 2, w: FIELD.w, h: FIELD.h, t: 0, n: 0, lanes: [], fish: [], place: WALK.places[0], type: rider || pick(types, rng), types, rng, news: [] };
      pulang.lay(s);
      return s;
    },
    /** Lapangan mengikuti bentuk layar. */
    size(s, w, h) { const wide = w !== s.w; Object.assign(s, { w, h }); if (wide) { s.x = clamp(s.x, WALK.edge, w - WALK.edge); s.goal = s.x; pulang.lay(s); } },
    top: (s) => Math.round(s.h * 0.19),
    tall: (s) => (s.h - pulang.top(s)) / WALK.rows,
    /** Letak kaki di sebuah baris. */
    y: (s, row) => (row >= WALK.rows ? pulang.top(s) - 3 : s.h - (row + 0.13) * pulang.tall(s)),
    /** Menyusun rintangan satu perjalanan. */
    lay(s) {
      const { rng } = s;
      const heat = rise(s.homes / WALK.warm);
      const still = s.homes ? pick([1, 2, 3, 5, 6], rng) : 3;
      const gap = Math.max(WALK.tight, WALK.gap[0] + (WALK.gap[1] - WALK.gap[0]) * heat);
      s.lanes = [];
      for (let row = 1; row < WALK.rows; row++) {
        if (row === WALK.safe) continue;
        const slick = row === still;
        const dir = row % 2 ? 1 : -1;
        const n = slick ? Math.max(1, Math.round(s.w / 190)) : Math.ceil((s.w + 100) / gap);
        const loop = slick ? s.w : n * gap;
        const start = rng() * loop;
        const v = slick ? 0 : dir * (WALK.speed[0] + (WALK.speed[1] - WALK.speed[0]) * heat) * (1 - WALK.vary + rng() * WALK.vary * 2);
        s.lanes.push({ row, dir, slick, v, loop, list: Array.from({ length: n }, (_, i) => ({ id: s.n++, name: slick ? WALK.slicks[s.place] : pick(WALK.movers[s.place], rng), x: slick ? 40 + (i + 0.15 + rng() * 0.7) * (s.w - 80) / n : start + i * gap })) });
      }
      s.lanes.reverse(); // yang jauh digambar lebih dulu
      s.fish = s.lanes.slice().sort(() => rng() - 0.5).slice(0, WALK.fish).map((lane) => {
        const free = Array.from({ length: 8 }, () => WALK.edge + 10 + rng() * (s.w - WALK.edge * 2 - 20)).find((x) => !lane.slick || lane.list.every((o) => Math.abs(o.x - x) > 62));
        return free === undefined ? null : { id: s.n++, row: lane.row, x: free, kind: 'ikan' };
      }).filter(Boolean);
      if (s.fish.length && s.lives < WALK.lives && s.homes % WALK.heal === 0) s.fish[0].kind = 'hati';
    },
    /** Letak sebuah rintangan, dengan ahead detik ke depan. Yang keluar di satu sisi masuk lagi dari sisi lain. */
    at: (s, lane, o, ahead = 0) => (lane.slick ? o.x : (((o.x + lane.v * (s.t + ahead) + 50) % lane.loop) + lane.loop) % lane.loop - 50),
    blocked: (s, row, x, ahead = 0, more = 0) => { const lane = s.lanes.find((l) => l.row === row); return Boolean(lane) && lane.list.some((o) => Math.abs(pulang.at(s, lane, o, ahead) - x) < (lane.slick ? WALK.slick : WALK.hit) + more); },
    move(s, x) { if (Number.isFinite(x) && !s.rest && !s.hurt) s.goal = clamp(x, WALK.edge, s.w - WALK.edge); },
    /** Maju selangkah. Tap saat masih melompat disimpan satu, supaya tap cepat tidak hilang. */
    jump(s) {
      if (s.over || !s.lives || s.rest || s.hurt || s.row >= WALK.rows) return;
      if (s.hop) { s.next = true; return; }
      s.from = s.row++;
      s.hop = WALK.hop;
      s.news.push('langkah');
    },
    step(s, dt) {
      if (s.over) return;
      s.t += dt;
      s.safe = Math.max(0, s.safe - dt);
      if (s.rest) {
        s.rest = Math.max(0, s.rest - dt);
        if (s.rest) return;
        Object.assign(s, { row: 0, from: 0, hop: 0, next: false, x: s.w / 2, goal: s.w / 2, place: WALK.places[s.homes % WALK.places.length], type: pick(s.types, s.rng) });
        pulang.lay(s);
        s.news.push(s.place);
        return;
      }
      if (s.hurt) {
        s.hurt = Math.max(0, s.hurt - dt);
        if (!s.hurt) { s.from = s.row; if (!s.lives) s.over = true; }
        return;
      }
      s.x += (s.goal - s.x) * (1 - Math.exp(-dt * WALK.lean));
      if (s.hop) {
        s.hop = Math.max(0, s.hop - dt);
        if (!s.hop) {
          s.from = s.row;
          if (s.row >= WALK.rows) { s.score += WALK.home; s.homes++; s.rest = WALK.rest; s.news.push('pulang'); return; }
          if (s.next) { s.next = false; pulang.jump(s); }
        }
      }
      const row = s.hop > WALK.hop / 2 ? s.from : s.row;
      s.fish = s.fish.filter((f) => {
        if (f.row !== row || Math.abs(f.x - s.x) > WALK.grab) return true;
        if (f.kind === 'hati') s.lives = Math.min(WALK.lives, s.lives + 1); else s.score++;
        s.news.push(f.kind);
        return false;
      });
      if (s.safe || !pulang.blocked(s, row, s.x)) return;
      s.lives--;
      Object.assign(s, { hurt: WALK.hurt, safe: WALK.hurt + WALK.calm, from: row, row: Math.max(0, row - 1), hop: 0, next: false, goal: s.x });
      s.news.push('tabrak');
    },
    status: (s) => ({ left: s.lives, place: s.place }),
    scene(s) {
      const tall = pulang.tall(s);
      const top = pulang.top(s);
      const list = [{ id: 'rumah', art: ['pulang', 'home', s.rest ? 1 : '', s.rest ? s.type : ''], w: Math.round(top * 1.12), x: s.w / 2, y: top - 3 }];
      s.lanes.forEach((lane) => {
        const y = pulang.y(s, lane.row);
        lane.list.forEach((o) => { const x = pulang.at(s, lane, o); if (x > -60 && x < s.w + 60) list.push({ id: 'o' + o.id, art: ['pulang', 'obstacle', o.name, lane.dir < 0 ? 1 : ''], w: Math.round((WIDE[o.name] || 1.2) * tall), x, y: y + 1 }); });
      });
      s.fish.forEach((f) => list.push({ id: 'i' + f.id, art: f.kind === 'hati' ? ['toy', 'hati'] : ['pulang', 'fish'], w: Math.round(tall * 0.52), x: f.x, y: pulang.y(s, f.row) - tall * 0.12 }));
      if (s.rest) return list;
      const p = s.hurt ? 1 - Math.max(0, s.hurt - WALK.hurt * 0.6) / (WALK.hurt * 0.4) : s.hop ? 1 - s.hop / WALK.hop : 1;
      const arc = s.hurt || s.hop ? Math.sin(p * Math.PI) * tall * 0.3 : 0;
      const a = pulang.y(s, s.from);
      return list.concat({ id: 'k' + s.homes, art: ['pulang', 'player', s.type, s.hurt ? 'kaget' : s.hop ? 'lompat' : 'diam'], w: Math.round(tall * 0.98), x: s.x, y: a + (pulang.y(s, s.row) - a) * p - arc, r: s.hurt ? Math.sin(s.hurt * 34) * 9 : 0, front: true });
    },
    /** Tempat terdekat untuk mulai melangkah supaya sampai ke baris aman berikutnya, kalau tiap langkah butuh pace detik. */
    path(s, pace, more = 6) {
      const last = s.row < WALK.safe ? WALK.safe : WALK.rows;
      const free = (x) => { for (let row = s.row + 1, t = 0; row < last; row++, t += pace) for (let d = 0.05; d < pace + 0.1; d += 0.06) if (pulang.blocked(s, row, x, t + d, more)) return false; return true; };
      const spots = [s.x];
      for (let d = 12; d < s.w; d += 12) [s.x - d, s.x + d].forEach((x) => { if (x > WALK.edge && x < s.w - WALK.edge) spots.push(x); });
      return spots.find(free);
    },
  };

  // ---------------------------------------------------------------- Trampolin Kucing

  // Tiap lompatan sudah tahu kapan dan di mana mendaratnya, jadi dua kucing tidak pernah mendarat berdekatan waktunya di tempat yang tidak terkejar.
  // gap = jarak detik antarpendaratan, makin pendek seiring panas; more = nilai saat kucingnya bertambah; run = laju geser wajar yang dijadikan patokan jarak.
  // pad = kain dari dasar lapangan, rest = sekejap menekan kain, late = terlambat sedikit masih tertangkap.
  const BOUNCE = { lives: 3, warm: 45, gap: 0.98, tighter: 0.85, more: [5, 16, 32, 54, 85], air: [1.6, 2.7], enter: 1.25, high: [0.5, 0.82], edge: 62, run: 330, reach: 58, w: 150, pad: 40, rest: 0.1, late: 18, safe: 0.9, nap: 1.1, wait: 0.7,
    cat: 62, places: ['siang', 'senja', 'malam', 'awan'], stay: 25, treat: 7, every: [6, 10], heal: 14, gold: 3, coats: ['oren', 'putih', 'abu', 'cokelat'] };
  const trampolin = {
    create: ({ rng }) => ({ id: 'trampolin', w: FIELD.w, h: FIELD.h, x: FIELD.w / 2, goal: FIELD.w / 2, score: 0, lives: BOUNCE.lives, over: false, t: 0, cats: [], naps: [], treat: null, treatAt: 8, healAt: BOUNCE.heal, press: 0, oops: 0, next: 0.3, trip: 0, n: 0, rng, news: [] }),
    tallest: 580,
    size(s, w, h) {
      const kx = w / s.w;
      const ky = h / s.h;
      s.cats.forEach((c) => { c.from *= kx; c.to *= kx; c.high *= ky; });
      s.naps.forEach((c) => { c.x *= kx; });
      if (s.treat) { s.treat.x *= kx; s.treat.y *= ky; }
      Object.assign(s, { w, h, x: s.x * kx, goal: s.goal * kx });
    },
    move(s, x) { if (s.lives && Number.isFinite(x)) s.goal = clamp(x, 74, s.w - 74); }, // kedua pemegangnya selalu terlihat,
    heat: (s) => rise(s.score / BOUNCE.warm),
    gap: (s) => BOUNCE.gap / (1 + BOUNCE.tighter * trampolin.heat(s)),
    crowd: (s) => 1 + BOUNCE.more.filter((n) => s.score >= n).length,
    place: (s) => BOUNCE.places[s.trip % BOUNCE.places.length],
    /** Letak kucing di udara; p = bagian lompatan yang sudah lewat, lebih dari 1 berarti luput. */
    spot(s, c) {
      const p = c.sit > 0 ? 0 : c.t / c.air;
      return { p, x: c.from + (c.to - c.from) * Math.min(1, p), y: s.h - BOUNCE.pad - 4 * c.high * p * (1 - p) + (c.sit > 0 ? 9 : 0) };
    },
    lands: (c) => c.air - c.t + Math.max(0, c.sit),
    /** Memilih pendaratan: waktunya berjarak dari yang lain, dan tempatnya terkejar dari pendaratan sebelum dan sesudahnya. */
    plan(s, from, base, others) {
      const gap = trampolin.gap(s);
      const edge = BOUNCE.edge;
      let best = null;
      for (let i = 0; i < 24; i++) {
        const air = base + (i ? s.rng() * gap * 1.8 : 0);
        const to = clamp(from + (s.rng() - 0.5) * 2 * Math.min(s.w - edge * 2, 110 + 60 * Math.min(2, trampolin.heat(s))), edge, s.w - edge);
        let bad = 0;
        others.forEach((c) => {
          const apart = Math.abs(trampolin.lands(c) - air);
          bad += Math.max(0, gap - apart) * 3 + Math.max(0, Math.abs(c.to - to) - BOUNCE.reach * 0.7 - apart * BOUNCE.run) / BOUNCE.run;
        });
        if (!best || bad < best.bad) best = { bad, air, to };
        if (!bad) break;
      }
      return best;
    },
    /** Kucing baru jatuh dari atas, lurus ke bawah supaya mudah ditebak. */
    enter(s) {
      const c = { id: s.n++, coat: pick(BOUNCE.coats, s.rng), sit: 0, high: s.h - BOUNCE.pad + 50 };
      const { air, to } = trampolin.plan(s, s.w / 2 + (s.rng() - 0.5) * (s.w - BOUNCE.edge * 2), BOUNCE.enter, s.cats);
      Object.assign(c, { air: air * 2, t: air, from: to, to }); // paruh kedua sebuah lompatan setinggi layar
      s.cats.push(c);
    },
    bounce(s, c) {
      const from = trampolin.spot(s, c).x;
      const others = s.cats.filter((x) => x !== c);
      const { air, to } = trampolin.plan(s, from, clamp(trampolin.gap(s) * trampolin.crowd(s) * 1.05, ...BOUNCE.air) / (1 + 0.12 * Math.max(0, trampolin.heat(s) - 1)), others);
      const [low, top] = BOUNCE.high;
      Object.assign(c, { from, to, air, t: 0, sit: BOUNCE.rest, high: (s.h - BOUNCE.pad) * (low + (top - low) * s.rng()) });
      const f = s.treat;
      if (f && !f.by && s.rng() < 0.6) { // lompatan ini lewat tepat di bonusnya
        f.by = c.id;
        c.high = s.h - BOUNCE.pad - f.y;
        c.to = clamp(f.x * 2 - from, BOUNCE.edge, s.w - BOUNCE.edge);
      }
      s.score++;
      s.press = 0.16;
      s.news.push('pantul');
      if (Math.floor(s.score / BOUNCE.stay) > s.trip) { s.trip++; s.news.push('t' + trampolin.place(s)); }
    },
    miss(s, c) {
      s.naps.push({ id: c.id, coat: c.coat, x: trampolin.spot(s, c).x, t: 0 });
      s.next = Math.max(s.next, BOUNCE.wait);
      if (s.oops || !s.lives) return; // dua kucing yang jatuh hampir bersamaan dihitung sekali
      s.lives--;
      s.oops = BOUNCE.safe;
      s.healAt = Math.max(s.healAt, s.t + BOUNCE.heal / 2);
      s.news.push('empuk');
    },
    step(s, dt) {
      if (s.over) return;
      s.t += dt;
      s.oops = Math.max(0, s.oops - dt);
      s.press = Math.max(0, s.press - dt);
      s.x += (s.goal - s.x) * Math.min(1, dt * 26);
      s.naps = s.naps.filter((c) => (c.t += dt) < BOUNCE.nap);
      if (!s.lives) { if (!s.oops) s.over = true; return; } // yang terakhir sempat terlihat mendarat di bantal
      s.next = Math.max(0, s.next - dt);
      if (!s.next && s.cats.length < trampolin.crowd(s)) { trampolin.enter(s); s.next = BOUNCE.wait; }
      s.cats = s.cats.filter((c) => {
        if (c.sit > 0) { c.sit -= dt; return true; }
        c.t += dt;
        const { p, x, y } = trampolin.spot(s, c);
        const f = s.treat;
        if (f && Math.hypot(f.x - x, f.y - (y - 28)) < 40) {
          if (f.kind === 'hati') s.lives = Math.min(BOUNCE.lives, s.lives + 1); else s.score += BOUNCE.gold;
          s.news.push(f.kind);
          s.treat = null;
        }
        if (p < 1) return true;
        if (Math.abs(x - s.x) <= BOUNCE.reach) { trampolin.bounce(s, c); return true; }
        if (y < s.h - BOUNCE.pad + BOUNCE.late) return true;
        trampolin.miss(s, c);
        return false;
      });
      if (s.treat && (s.treat.t += dt) > BOUNCE.treat) s.treat = null;
      if (!s.treat && s.t >= s.treatAt) {
        const heart = s.lives < BOUNCE.lives && s.t >= s.healAt;
        s.treat = { id: s.n++, kind: heart ? 'hati' : 'emas', x: BOUNCE.edge + 20 + s.rng() * (s.w - BOUNCE.edge * 2 - 40), y: s.h * (0.22 + s.rng() * 0.22), t: 0 };
        s.treatAt = s.t + BOUNCE.treat + BOUNCE.every[0] + s.rng() * (BOUNCE.every[1] - BOUNCE.every[0]);
        if (heart) s.healAt = s.t + BOUNCE.heal * (1 + Math.min(1, trampolin.heat(s)));
      }
    },
    status: (s) => ({ left: s.lives, place: trampolin.place(s) }),
    scene(s) {
      const list = [];
      const f = s.treat;
      if (f) list.push({ id: 'b' + f.id, art: ['trampolin', f.kind === 'hati' ? 'heart' : 'fish'], w: f.kind === 'hati' ? 34 : 44, mid: true, x: f.x, y: f.y + Math.sin(s.t * 3) * 4 + 18, z: Math.min(1, 0.4 + f.t * 3, 0.4 + (BOUNCE.treat - f.t) * 3) });
      list.push({ id: 'kain', art: ['trampolin', 'trampoline', s.press ? 'tekan' : 'diam'], w: BOUNCE.w, x: s.x, y: s.h - 4 });
      s.naps.forEach((c) => {
        const x = clamp(c.x, 44, s.w - 44);
        list.push({ id: 'g' + c.id, art: ['trampolin', 'pillow'], w: 88, front: true, x, y: s.h - 2 });
        list.push({ id: 'z' + c.id, art: ['trampolin', 'cat', c.coat, 'bantal'], w: BOUNCE.cat, front: true, x, y: s.h - 16 - 14 * Math.max(0, Math.sin(c.t * 9)) * Math.max(0, 1 - c.t * 2.2) });
      });
      s.cats.forEach((c) => {
        const { p, x, y } = trampolin.spot(s, c);
        const flip = c.air > 1.9 && p > 0.3 && p < 0.62; // lompatan panjang sempat bersalto
        list.push({ id: 'k' + c.id, art: ['trampolin', 'cat', c.coat, c.sit > 0 ? 'mendarat' : flip ? 'salto' : p < 0.5 ? 'pantul' : 'jatuh'], w: BOUNCE.cat, mid: true, x, y: y + 5, r: flip ? (p - 0.3) / 0.32 * 360 * (c.to < c.from ? -1 : 1) : 0 });
      });
      return list;
    },
  };

  // ---------------------------------------------------------------- Contoh main untuk tutorial

  /**
   * Pemain contoh tiap permainan: menjalankan satu langkah dan mengembalikan letak jarinya { x, y, down }.
   * m = ingatannya antarlangkah: posisi jari, dan wait = detik sampai boleh menekan lagi.
   */
  const glide = (m, x, y, step) => {
    const far = Math.hypot(x - m.x, y - m.y);
    const k = far > step ? step / far : 1;
    m.x += (x - m.x) * k;
    m.y += (y - m.y) * k;
    return k === 1;
  };
  const pressing = (m) => m.wait > 0.75;
  /** Jari menuju sebuah benda, menekannya, lalu menunggu sebentar. */
  const poke = (s, m, dt, spot, act) => {
    if (spot && glide(m, spot.x, spot.y, 260 * dt) && m.wait <= 0) { act(); m.wait = 1; }
    return { x: m.x, y: m.y, down: pressing(m) };
  };
  const DEMO = {
    menara(s, m) {
      if (!s.drop && m.wait <= 0 && Math.abs(menara.hookX(s) - menara.topX(s)) < 5) { menara.tap(s); m.wait = 1; }
      return { x: 236, y: 250, down: pressing(m) };
    },
    ikan(s, m, dt) {
      const bom = s.items.find((f) => f.kind === 'bom' && f.y > 130 && f.y < FISH.bowl + FISH.late);
      const goal = s.items.filter((f) => f.kind !== 'bom' && !f.in && f.y < FISH.bowl && !(bom && Math.abs(f.x - bom.x) < 74)).sort((a, b) => b.y - a.y)[0];
      const away = bom && Math.abs(s.x - bom.x) < 74 ? bom.x + (bom.x < FIELD.w / 2 ? 100 : -100) : null;
      glide(m, away !== null ? away : goal ? goal.x : s.x, 330, 230 * dt);
      ikan.move(s, m.x);
      return { x: s.x, y: 330, down: true };
    },
    lift(s, m, dt) {
      const at = lift.place(s.cats.length, s.culprit);
      return poke(s, m, dt, !s.open && s.of - s.left > 1 && { x: at.x, y: at.y - 40 }, () => lift.choose(s, s.culprit));
    },
    umpet(s, m, dt) {
      const i = s.spots.findIndex((x) => x.type && !x.found);
      return poke(s, m, dt, !s.open && i >= 0 && { x: 54 + (i % 3) * 96, y: HIDE.rows[Math.floor(i / 3)] - 40 }, () => umpet.choose(s, i));
    },
    cuci(s, m, dt) {
      const d = s.spots.find((x) => x.dirt === s.phase);
      m.t = (m.t || 0) + dt;
      if (d && !s.enter) glide(m, d.x + Math.sin(m.t * 11) * 26, d.y, 330 * dt);
      cuci.rub(s, m.x, m.y);
      return { x: s.x + 6, y: s.y + 8, down: true };
    },
    kandang(s, m, dt) {
      if (s.rest) m.plan = null; else if (!m.plan) m.plan = kandang.solve(typesIn(s)) || []; // satu rencana sampai selesai, supaya tidak bolak-balik
      const step = m.plan && m.plan[0];
      const i = step ? step[s.picked === step[0] ? 1 : 0] : -1;
      const at = step && kandang.place(s, i);
      return poke(s, m, dt, at && { x: at.x, y: at.y - 26 }, () => { kandang.choose(s, i); if (i === step[1]) m.plan.shift(); });
    },
    capit(s, m, dt) {
      const top = s.phase === 'aim' && s.pile.filter((d) => d.kind !== 'sandal' && !d.fall).map((d) => capit.at(s, d)).sort((a, b) => b.row - a.row || a.x - b.x)[s.score % 3];
      if (top && glide(m, top.x, 330, 170 * dt) && m.wait <= 0) { capit.move(s, m.x); capit.release(s); m.wait = 1; }
      if (top) capit.move(s, m.x);
      return { x: m.x, y: 330, down: s.phase === 'aim' };
    },
    seluncur(s, m, dt) {
      const goal = s.items.filter((f) => (f.kind in SLIDE.kinds || f.kind === 'lompatan') && f.y > SLIDE.y).sort((a, b) => a.y - b.y)[0];
      glide(m, goal ? goal.x : s.x, 214, 260 * dt);
      seluncur.move(s, m.x);
      return { x: m.x, y: m.y, down: true };
    },
    /** Berhenti di baris aman, geser ke tempat yang kosong, lalu tap sampai baris aman berikutnya. */
    trampolin(s, m, dt) {
      const soon = s.cats.slice().sort((a, b) => trampolin.lands(a) - trampolin.lands(b))[0];
      const to = soon ? soon.to : s.w / 2;
      m.x += clamp(to - m.x, -260 * dt, 260 * dt);
      trampolin.move(s, m.x);
      return { x: s.x + 8, y: s.h - 46, down: Math.abs(to - m.x) > 2 };
    },
    pulang(s, m, dt) {
      const hand = () => ({ x: clamp(s.x + 26, 0, s.w), y: Math.min(s.h - 8, pulang.y(s, s.row) + 4), down: m.wait > 0.12 || Math.abs(s.goal - s.x) > 3 });
      if (s.rest || s.hurt || s.hop || m.wait > 0) return hand();
      const home = s.row === 0 || s.row === WALK.safe;
      if (home && (m.look = (m.look || 0) - dt) > 0) return hand();
      const x = home ? pulang.path(s, 0.3) : s.x;
      if (x === undefined) return hand();
      if (Math.abs(x - s.x) > 3) { pulang.move(s, x); m.look = 0.35; return hand(); }
      pulang.jump(s);
      m.wait = 0.3;
      return hand();
    },
  };
  /** Contoh main yang berulang sendiri. types dan rng sama seperti create. */
  function demo(id, options) {
    const d = { id, s: null, hand: { x: 150, y: 330, down: false }, mind: null };
    d.step = (dt) => {
      if (!d.s || d.s.over || (d.s.lives !== undefined && d.s.score >= 6)) { d.s = RULES[id].create(options); d.mind = { x: 150, y: 330, wait: 0.6 }; }
      d.mind.wait = Math.max(0, d.mind.wait - dt);
      d.hand = DEMO[id](d.s, d.mind, dt);
      RULES[id].step(d.s, dt);
      d.s.news.length = 0;
    };
    d.step(0);
    return { step: d.step, now: () => d.s, point: () => d.hand };
  }

  const RULES = { menara, ikan, lift, umpet, cuci, seluncur, kandang, capit, pulang, trampolin };
  return { FIELD, RULES, STACK, FISH, LIFT, TELLS, HIDE, WASH, SLIDE, HOME, CLAW, WALK, BOUNCE, DOLLS, demo };
});
