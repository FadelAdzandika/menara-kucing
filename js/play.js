/* Layar minigame: menggambar adegan dari js/games.js dan meneruskan tap, geseran, dan papan ketik. */
(function () {
  'use strict';
  const { FIELD, RULES, demo } = window.Games;
  const HINT = { menara: 'Tap untuk menjatuhkan kucing', ikan: 'Geser mangkuk ke kiri dan kanan', lift: 'Satu mukanya beda. Tap pelakunya!', umpet: 'Ada ekor atau telinga? Tap!', cuci: 'Gosok, bilas, lalu lap sampai kering', seluncur: 'Geser kucingnya, ambil ikannya', kandang: 'Tap satu kandang, lalu tap kandang tujuannya', capit: 'Geser untuk membidik, lepas untuk menjepit', pulang: 'Tap untuk maju, geser ke kiri atau kanan', trampolin: 'Geser trampolinnya ke bawah kucing' };
  /** Tutorial tiga langkah, tampil bersama contoh main saat permainan pertama kali dibuka. */
  const TUTOR = {
    menara: ['Tap saat kucing pas di atas menara', 'Kalau goyang, seimbangkan sebelum roboh!', 'Meleset atau roboh tiga kali, permainan selesai'],
    ikan: ['Geser mangkuk ke kiri dan kanan', 'Tadah ikan dan koin, hindari bom', 'Tiga kali kena bom selesai. Hati menambah nyawa'],
    lift: ['Ada yang kentut di dalam lift!', 'Cari satu kucing yang mukanya beda', 'Tap dia sebelum waktunya habis. Tiga kali salah, permainan selesai'],
    umpet: ['Kucing bersembunyi di balik benda', 'Cari ekor atau telinga yang kelihatan', 'Tap untuk menemukannya. Salah tap memotong waktu'],
    seluncur: ['Geser ke kiri dan kanan', 'Ambil ikan, lewati tanjakan untuk terbang', 'Tiga kali kena gundukan, permainan selesai'],
    kandang: ['Tap satu kandang, lalu tap kandang tujuannya', 'Kucing di ujung hanya mau ke teman sejenis atau kandang kosong', 'Empat yang sama jadi sekandang. Waktunya penuh lagi tiap level'],
    capit: ['Geser capitnya ke atas boneka', 'Lepas jarimu, capitnya turun dan menjepit', 'Tiga kali meleset, permainan selesai'],
    pulang: ['Tap layarnya, kucing maju selangkah', 'Geser ke kiri atau kanan untuk menghindar', 'Antar sampai kandang. Tiga kali nabrak, permainan selesai'],
    trampolin: ['Geser trampolinnya ke kiri dan kanan', 'Tangkap kucing yang jatuh supaya memantul lagi', 'Kucingnya makin banyak. Tiga kali luput, permainan selesai'],
    cuci: ['Gosok lumpurnya pakai spons', 'Bilas busanya pakai air', 'Lap pakai handuk sampai kinclong, sebelum waktunya habis'],
  };
  const SAY = { dapat: 'Dapat!', langka: 'Kucing emas! +3', pas: 'Pas!', luput: 'Meleset!', emas: '+3', ikan: '+1', sandal: 'Sandal Pak Kumis!', bom: 'Duar!', koin: 'Koin!', kena: 'Ketahuan!', salah: 'Bukan aku!', telat: 'Telat!', waktu: 'Waktunya habis!', cepat: 'Cepat, hampir habis!', ketemu: 'Ketemu!', kosong: 'Kosong!', bersih: 'Kinclong!', air: 'Bilas!', lap: 'Keringkan!', goyang: 'Awas, goyang!', roboh: 'Yah, roboh!', lompat: 'Wuuus!', gubrak: 'Gedubrak!', hati: 'Nyawa bertambah!', pagi: 'Lereng Pagi!', senja: 'Hutan Senja!', malam: 'Desa Malam!', gua: 'Gua Es!', permen: 'Negeri Permen!', sekandang: 'Sekandang!', beda: 'Ujungnya beda kucing!', sesak: 'Kandangnya penuh!', mentok: 'Belum bisa pindah!', bantuan: 'Buntu! 1 hati, 1 kandang', penuh: 'Yah, buntu!', kamar: 'Naik level!', pulang: 'Sampai rumah! +3', tabrak: 'Aduh, nabrak!', lobi: 'Lobi hotel!', dapur: 'Dapur!', pantai: 'Pantai!', gunung: 'Gunung salju!', empuk: 'Mendarat di bantal!', tsiang: 'Pagi lagi!', tsenja: 'Sudah senja!', tmalam: 'Malam berbintang!', tawan: 'Di atas awan!' };
  const SOUND = { turun: 'tap', jepit: 'buy', dapat: 'coin', langka: 'build', pas: 'buy', hap: 'tap', luput: 'no', ikan: 'tap', emas: 'coin', sandal: 'no', bom: 'no', koin: 'coin', kena: 'coin', salah: 'no', telat: 'no', waktu: 'no', cepat: 'no', ketemu: 'coin', kosong: 'tap', busa: 'tap', bilas: 'care', bersih: 'coin', air: 'buy', lap: 'buy', goyang: 'no', roboh: 'no', lompat: 'buy', gubrak: 'no', hati: 'coin', pagi: 'build', senja: 'build', malam: 'build', gua: 'build', permen: 'build', pilih: 'tap', beda: 'no', sesak: 'no', mentok: 'no', taruh: 'tap', pindah: 'tap', sekandang: 'coin', bantuan: 'no', penuh: 'no', kamar: 'build', langkah: 'tap', pulang: 'coin', tabrak: 'no', lobi: 'build', dapur: 'build', pantai: 'build', gunung: 'build', pantul: 'buy', empuk: 'no', tsiang: 'build', tsenja: 'build', tmalam: 'build', tawan: 'build' };
  let now = null; // permainan yang sedang tampil

  const readyHTML = ({ id, paint, icon }) => `<div class="g-ready"><span class="art" aria-hidden="true">${paint('gamecard', id)}</span><b>${HINT[id]}</b><span class="g-go btn">Tap untuk mulai</span><button class="link" data-g="how">${icon('buku')} Cara main</button></div>`;
  const tutorHTML = ({ id, title, paint, hand }) => `<div class="g-ready g-tutor"><div class="g-demo" aria-hidden="true"><div class="g-mini"><div class="g-back">${paint('scenery', id)}</div><div class="g-items"></div><div class="g-hand">${hand}</div></div></div>
    <div class="g-steps"><b>Cara main ${title}</b><ol>${TUTOR[id].map((x) => `<li>${x}</li>`).join('')}</ol><button class="g-go btn" data-g="go">Mulai main</button></div></div>`;

  /** Contoh main berjalan di lapangan kecilnya sendiri, tidak menyentuh permainan yang menunggu. */
  function teach() {
    const start = now.box.querySelector('.g-start');
    start.innerHTML = tutorHTML(now);
    start.classList.add('teaching');
    now.demo = { ...demo(now.id, { types: now.types, rider: now.rider, rng: Math.random }), nodes: new Map(), items: start.querySelector('.g-items'), pointer: start.querySelector('.g-hand') };
    showDemo(0);
  }
  function showDemo(dt) {
    const d = now.demo;
    d.step(dt);
    paintScene(RULES[now.id].scene(d.now()), d.nodes, d.items, 'span');
    const { x, y, down } = d.point();
    d.pointer.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${down ? 0.86 : 1})`;
  }

  /**
   * options: { box, id, title, types, rider (kucing pemain kalau ada), best() -> teks rekor atau 0, paint(kind, ...args), icon, sound(name), end(score) -> html, close(), hand (svg jari), fresh() -> belum pernah main, taught() -> tutorialnya sudah dilihat }
   * ready = true: langsung jalan, dipakai "Main lagi". Selain itu permainan menunggu tap pertama supaya pemain sempat bersiap.
   */
  function start(options, ready = false) {
    stop();
    const rules = RULES[options.id];
    const { box, icon } = options;
    box.innerHTML = `<div class="g-head"><div class="g-title"><b>${options.title}</b><div class="g-say" aria-live="polite"></div></div><span class="g-lives" role="img"></span><span class="g-round" hidden></span><span class="g-points"><span class="g-score" aria-live="polite">0</span>${options.best() ? `<small class="g-best">Rekor ${options.best()}</small>` : ''}</span><button class="icon-btn" data-g="close" aria-label="Keluar dari permainan">${icon('tutup')}</button></div>
      <div class="g-bar"><i></i></div><div class="g-area"><div class="g-field" tabindex="0" role="application" aria-label="${HINT[options.id]}"><div class="g-back">${options.paint('scenery', options.id)}</div><div class="g-items"></div></div><div class="g-start"${ready ? ' hidden' : ''}>${ready ? '' : readyHTML(options)}</div><div class="g-end" hidden></div><div class="g-end g-pause" role="alertdialog" aria-label="Keluar dari permainan?" hidden></div></div><p class="g-hint">${HINT[options.id]}</p>`;
    box.hidden = false;
    box.parentElement.classList.add('playing');
    box.dataset.game = options.id;
    box.classList.toggle('waiting', !ready);
    now = { ...options, place: undefined, far: undefined, paused: false, count: 0, drag: null, hold: false, demo: null, done: false, waiting: !ready, rules, s: rules.create({ types: options.types, rider: options.rider, rng: Math.random }), nodes: new Map(), last: 0, scale: 1, keys: 0, keysY: 0, field: box.querySelector('.g-field'), items: box.querySelector('.g-items') };
    fit();
    if (!ready && options.fresh()) teach();
    if (now.demo) box.querySelector('[data-g="go"]').focus({ preventScroll: true }); else now.field.focus({ preventScroll: true });
    draw();
    now.frame = requestAnimationFrame(loop);
  }

  function stop() {
    if (!now) return;
    cancelAnimationFrame(now.frame);
    now.box.hidden = true;
    now.box.parentElement.classList.remove('playing');
    now.box.innerHTML = '';
    now = null;
  }

  /** Lapangan selalu 300 x 380 dan diperbesar sampai pas dengan layar. */
  function fit() {
    if (!now) return;
    const area = now.box.querySelector('.g-area').getBoundingClientRect();
    let { w, h } = FIELD;
    if (now.rules.size && area.width && area.height) { // lapangannya sendiri yang menyesuaikan, jadi layar tinggi tidak menyisakan ruang kosong
      const tall = area.height / area.width;
      if (tall > h / w) h = Math.min(now.rules.tallest || 500, Math.round(w * tall)); else w = Math.min(560, Math.round(h / tall));
      if (now.w !== w || now.h !== h) {
        Object.assign(now, { w, h });
        now.rules.size(now.s, w, h);
        now.field.style.width = w + 'px';
        now.field.style.height = h + 'px';
        now.box.querySelector('.g-field > .g-back').innerHTML = backdrop();
      }
    }
    now.scale = Math.min(area.width / w, area.height / h) * (now.rules.size ? 0.97 : 1);
    now.field.style.transform = `translate(-50%, -50%) scale(${now.scale})`;
  }

  /** Latar: tempatnya berganti di beberapa permainan, ukurannya di permainan yang mengikuti bentuk layar. */
  const backdrop = () => now.paint('scenery', now.id, ...(now.rules.size && now.w ? [now.w + 'x' + now.h, now.place] : [now.place]));

  /** Kalau ada yang gagal di tengah permainan, kembali ke menu; layar yang macet tidak bisa ditutup pemain. */
  function loop(time) {
    try { frame(time); } catch (e) {
      console.error(e);
      if (!now) return;
      const { close } = now;
      stop();
      close();
    }
  }

  function frame(time) {
    if (!now) return;
    const dt = now.last ? Math.min(0.05, (time - now.last) / 1000) : 0; // layar yang sempat mati tidak dikejar
    now.last = time;
    const { s, rules } = now;
    if (now.waiting) { if (now.demo) showDemo(dt); now.frame = requestAnimationFrame(loop); return; }
    if (now.paused) { countdown(dt); now.frame = requestAnimationFrame(loop); return; }
    if (now.keys && rules.move) rules.move(s, (s.goal === undefined ? s.x : s.goal) + now.keys * 330 * dt);
    if ((now.keys || now.keysY) && rules.rub) rules.rub(s, s.x + now.keys * 330 * dt, s.y + now.keysY * 330 * dt);
    rules.step(s, dt);
    s.news.splice(0).forEach(tell);
    draw();
    if (s.over) finish(); else now.frame = requestAnimationFrame(loop);
  }

  /** Keluar di tengah permainan ditanya dulu, supaya X yang tertekan tidak sengaja tidak membuang permainannya. */
  function leave() {
    if (now.waiting || now.done) { quit(); return; }
    if (now.paused && !now.count) return;
    Object.assign(now, { paused: true, count: 0, keys: 0, keysY: 0, hold: false, drag: null });
    const box = now.box.querySelector('.g-pause');
    box.innerHTML = `<div class="card"><div class="g-result"><h2>Keluar dari permainan?</h2><p>Permainannya dijeda. Kalau keluar, nilai yang ini tidak disimpan.</p></div><div class="g-choices"><button class="btn" data-g="stay">Lanjut main</button><button class="btn plain" data-g="quit">Ya, keluar</button></div></div>`;
    box.hidden = false;
    box.querySelector('button').focus({ preventScroll: true });
  }
  function quit() { const { close } = now; stop(); close(); }
  /** Hitungan singkat sebelum jalan lagi, supaya pemain sempat bersiap. */
  function stay() {
    if (now.count) return;
    now.count = 1.8;
    now.box.querySelector('.g-pause').innerHTML = '<b class="g-count" aria-live="polite">3</b>';
    now.field.focus({ preventScroll: true });
  }
  function countdown(dt) {
    if (!now.count) return;
    now.count = Math.max(0, now.count - dt);
    if (now.count) {
      const text = String(Math.ceil(now.count / 0.6));
      const box = now.box.querySelector('.g-count');
      if (box.textContent !== text) box.textContent = text;
      return;
    }
    now.box.querySelector('.g-pause').hidden = true;
    now.paused = false;
  }

  /** Tap pertama hanya memulai; tidak ikut menjatuhkan kucing atau menunjuk pelaku. */
  function go() {
    if (now.demo) { now.taught(); now.demo = null; }
    now.waiting = false;
    now.box.classList.remove('waiting');
    now.box.querySelector('.g-start').hidden = true;
    now.field.focus({ preventScroll: true });
    now.sound('tap');
  }

  function tell(news) {
    now.sound(SOUND[news]);
    if (!SAY[news]) return;
    const say = now.box.querySelector('.g-say');
    say.textContent = SAY[news];
    if (say.animate) say.animate([{ opacity: 0, transform: 'translate(-50%, 8px) scale(.8)' }, { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.2 }, { opacity: 1, offset: 0.7 }, { opacity: 0, transform: 'translate(-50%, -14px)' }], 900);
  }

  /** Menyamakan isi lapangan dengan daftar benda. tag = elemen untuk benda yang bisa ditap. */
  function paintScene(scene, nodes, items, tag) {
    const seen = new Set();
    const spare = nodes.spare || (nodes.spare = new Map()); // gambar yang sudah lewat dipakai lagi: menyusun SVG baru di tengah permainan bikin tersendat
    scene.forEach((it) => {
      seen.add(it.id);
      let node = nodes.get(it.id);
      const key = it.art.join();
      if (!node && it.tap === undefined) {
        node = (spare.get(key + it.w) || []).pop();
        if (node) { node.style.display = ''; items.appendChild(node); nodes.set(it.id, node); } // dipasang lagi di paling depan, seperti gambar baru
      }
      if (!node) {
        node = document.createElement(it.tap === undefined ? 'div' : tag);
        node.className = 'g-item ' + it.art[0];
        node.style.width = it.w + 'px';
        node.style.marginLeft = -it.w / 2 + 'px';
        if (it.mid) node.style.transformOrigin = '50% 50%'; // berputar di tengah badannya, bukan di titik pijaknya
        if (it.tap !== undefined && tag === 'button') { node.dataset.pick = it.tap; node.setAttribute('aria-label', `${it.art[0] === 'cat' ? 'Kucing' : 'Tempat'} ${it.tap + 1}`); }
        items.appendChild(node);
        nodes.set(it.id, node);
      }
      if (node.front !== Boolean(it.front)) { node.front = Boolean(it.front); node.classList.toggle('g-front', node.front); }
      node.wide = it.w;
      if (node.painted !== key) { node.painted = key; try { node.innerHTML = now.paint(...it.art); } catch (e) { console.error(e); node.innerHTML = ''; } } // satu gambar gagal tidak menghentikan permainan
      node.style.transform = `translate(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px) translateY(-100%) rotate(${(it.r || 0).toFixed(1)}deg)${it.z ? ` scale(${it.z.toFixed(3)})` : ''}`;
    });
    nodes.forEach((node, id) => { if (seen.has(id)) return;
      nodes.delete(id);
      const key = node.painted + node.wide;
      const rest = spare.get(key) || spare.set(key, []).get(key);
      if (node.dataset.pick !== undefined || rest.length >= 8) { node.remove(); return; }
      node.style.display = 'none';
      rest.push(node);
    });
  }

  /** Latar baru memudar di atas yang lama saat tempatnya berganti. */
  function travel(place) {
    if (now.place === place) return;
    const first = now.place === undefined;
    now.place = place;
    if (first && ['pagi', 'lobi', 'siang'].includes(place)) return;
    const back = now.box.querySelector('.g-field > .g-back');
    const next = document.createElement('div');
    next.className = 'g-back';
    next.innerHTML = backdrop();
    back.after(next);
    if (first || !next.animate) { back.remove(); return; }
    next.animate([{ opacity: 0 }, { opacity: 1 }], 900).onfinish = () => back.remove();
  }

  function draw() {
    const { s, rules, nodes, items } = now;
    paintScene(rules.scene(s), nodes, items, 'button');
    const score = now.box.querySelector('.g-score');
    if (score.textContent !== String(s.score)) score.textContent = s.score;
    const st = rules.status(s);
    const lives = now.box.querySelector('.g-lives');
    if (lives.left !== st.left) {
      lives.left = st.left;
      lives.innerHTML = now.icon('heart').repeat(st.left);
      lives.setAttribute('aria-label', `Kesempatan ${st.left}`);
    }
    if (st.place) {
      travel(st.place);
      const far = now.box.querySelector('.g-round');
      if (st.far !== undefined && now.far !== st.far) { now.far = st.far; far.hidden = false; far.textContent = `${st.far} m`; }
    }
    if (st.tag) {
      const room = now.box.querySelector('.g-round');
      if (room.textContent !== st.tag) { room.hidden = false; room.textContent = st.tag; }
    }
    const bar = now.box.querySelector('.g-bar');
    bar.hidden = st.time === undefined;
    if (bar.hidden) return;
    bar.classList.toggle('hurry', st.time < 0.25);
    bar.firstChild.style.transform = `scaleX(${Math.max(0, st.time)})`;
  }

  function finish() {
    const end = now.box.querySelector('.g-end');
    end.innerHTML = now.end(now.s.score, now.far, now.s.got);
    end.hidden = false;
    now.done = true;
    now.shownAt = performance.now();
    end.querySelector('button').focus({ preventScroll: true });
  }

  function toField(event) {
    const box = now.field.getBoundingClientRect();
    return [(event.clientX - box.left) / now.scale, (event.clientY - box.top) / now.scale];
  }

  function press(event) {
    if (!now || now.done || now.paused || now.demo || !event.target.closest('.g-area') || event.target.closest('[data-g]')) return;
    const { s, rules } = now;
    if (now.waiting) { go(); if (rules.rub) rules.rub(s, ...toField(event), true); }
    else if (rules.rub) rules.rub(s, ...toField(event), true);
    else if (rules.jump) { const [x, y] = toField(event); now.drag = { x, y, from: s.x, moved: false }; now.hold = true; } // tap atau geseran baru ketahuan setelah jarinya bergerak
    else if (rules.move) { rules.move(s, toField(event)[0]); now.hold = true; }
    else if (rules.tap) rules.tap(s);
    else {
      const node = event.target.closest('[data-pick]');
      if (node) rules.choose(s, Number(node.dataset.pick));
    }
    if (event.pointerType !== 'mouse') event.preventDefault();
  }
  function slide(event) {
    if (!now || now.done || now.paused || now.waiting) return;
    if (now.rules.rub) now.rules.rub(now.s, ...toField(event));
    else if (now.rules.jump) {
      const d = now.drag;
      if (!d) return;
      const [x, y] = toField(event);
      if (!d.moved && Math.abs(x - d.x) > 8 && Math.abs(x - d.x) > Math.abs(y - d.y)) d.moved = true;
      if (d.moved) now.rules.move(now.s, d.from + (x - d.x) * 1.2);
    }
    else if (now.rules.move) now.rules.move(now.s, toField(event)[0]);
  }

  /** Tap yang memulai permainan tidak dihitung, jadi yang dilepas harus jari yang turun saat permainan berjalan. */
  function letGo(event) {
    if (!now || !now.hold) return;
    now.hold = false;
    const d = now.drag;
    now.drag = null;
    if (d && !d.moved && event.type === 'pointerup' && !now.done && !now.waiting) now.rules.jump(now.s);
    if (event.type === 'pointerup' && now.rules.release && !now.done && !now.waiting) now.rules.release(now.s);
  }

  function click(event) {
    const el = now && event.target.closest('[data-g]');
    if (!el) return;
    event.stopPropagation();
    // Tap terakhir permainan tidak langsung menekan tombol yang baru muncul.
    if (now.done && el.dataset.g !== 'close' && performance.now() - now.shownAt < 400) return;
    if (el.dataset.g === 'go') { go(); return; }
    now.sound('tap');
    if (el.dataset.g === 'close' && !now.done) { leave(); return; }
    if (el.dataset.g === 'stay') { stay(); return; }
    if (el.dataset.g === 'how') { teach(); now.box.querySelector('[data-g="go"]').focus({ preventScroll: true }); return; }
    if (el.dataset.g === 'again') start(now, true); else quit();
  }

  function key(event) {
    if (!now) return;
    const down = event.type === 'keydown';
    if (event.key === 'Escape' && down) { if (!event.repeat) { if (now.paused && !now.count) stay(); else leave(); } event.stopPropagation(); return; }
    if (event.key === 'Tab') { // fokus tetap di dalam permainan
      const list = [...now.box.querySelectorAll(now.paused && !now.count ? '.g-pause button' : 'button')].filter((b) => b.offsetParent);
      const edge = event.shiftKey ? list[0] : list[list.length - 1];
      if (down && document.activeElement === edge) { (event.shiftKey ? list[list.length - 1] : list[0]).focus(); event.preventDefault(); }
      event.stopPropagation();
      return;
    }
    if (now.done || now.paused) return;
    if (now.waiting) {
      if (down && !event.repeat && [' ', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key) && !event.target.closest('button')) { go(); event.preventDefault(); }
      return;
    }
    const side = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (side) { now.keys = down ? side : now.keys === side ? 0 : now.keys; event.preventDefault(); }
    const rise = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (now.rules.jump && down && !event.repeat && (rise === -1 || ((event.key === ' ' || event.key === 'Enter') && event.target === now.field))) { now.rules.jump(now.s); event.preventDefault(); return; }
    if (rise) { now.keysY = down ? rise : now.keysY === rise ? 0 : now.keysY; event.preventDefault(); }
    if (![' ', 'Enter'].includes(event.key) || !down || event.repeat) return;
    const picked = event.target.closest('[data-pick]');
    if (now.rules.tap && event.target === now.field) now.rules.tap(now.s);
    else if (now.rules.choose && picked) now.rules.choose(now.s, Number(picked.dataset.pick));
    else return;
    event.preventDefault();
  }

  function setup(box) {
    box.addEventListener('pointerdown', press);
    box.addEventListener('pointermove', slide);
    window.addEventListener('pointerup', letGo);
    window.addEventListener('pointercancel', letGo);
    box.addEventListener('click', click);
    document.addEventListener('keydown', key, true);
    document.addEventListener('keyup', key, true);
    window.addEventListener('resize', fit);
  }

  window.Play = { setup, start, stop, active: () => Boolean(now) };
})();
