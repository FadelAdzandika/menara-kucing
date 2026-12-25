/* Layar minigame: menggambar adegan dari js/games.js dan meneruskan tap, geseran, dan papan ketik. */
(function () {
  'use strict';
  const { FIELD, RULES } = window.Games;
  const HINT = { menara: 'Tap untuk menjatuhkan kucing', ikan: 'Geser mangkuk ke kiri dan kanan', lift: 'Satu mukanya beda. Tap pelakunya!', umpet: 'Ada ekor atau telinga? Tap!' };
  const SAY = { pas: 'Pas!', luput: 'Meleset!', emas: '+3', ikan: '+1', sandal: 'Sandal Pak Kumis!', kena: 'Ketahuan!', salah: 'Bukan aku!', telat: 'Telat!', ketemu: 'Ketemu!', kosong: 'Kosong!' };
  const SOUND = { pas: 'buy', hap: 'tap', luput: 'no', ikan: 'tap', emas: 'coin', sandal: 'no', kena: 'coin', salah: 'no', telat: 'no', ketemu: 'coin', kosong: 'tap' };
  let now = null; // permainan yang sedang tampil

  /**
   * options: { box, id, title, types, best() -> teks rekor atau 0, paint(kind, ...args), icon, sound(name), end(score) -> html, close() }
   * ready = true: langsung jalan, dipakai "Main lagi". Selain itu permainan menunggu tap pertama supaya pemain sempat bersiap.
   */
  function start(options, ready = false) {
    stop();
    const rules = RULES[options.id];
    const { box, icon } = options;
    box.innerHTML = `<div class="g-head"><div class="g-title"><b>${options.title}</b><div class="g-say" aria-live="polite"></div></div><span class="g-lives" role="img"></span><span class="g-round" hidden></span><span class="g-points"><span class="g-score" aria-live="polite">0</span>${options.best() ? `<small class="g-best">Rekor ${options.best()}</small>` : ''}</span><button class="icon-btn" data-g="close" aria-label="Keluar dari permainan">${icon('tutup')}</button></div>
      <div class="g-bar"${options.id === 'menara' ? ' hidden' : ''}><i></i></div><div class="g-area"><div class="g-field" tabindex="0" role="application" aria-label="${HINT[options.id]}"><div class="g-back">${options.paint('scenery', options.id)}</div><div class="g-items"></div></div><div class="g-start"${ready ? ' hidden' : ''}><div class="g-ready"><span class="art" aria-hidden="true">${options.paint('gamecard', options.id)}</span><b>${HINT[options.id]}</b><span class="g-go btn">Tap untuk mulai</span></div></div><div class="g-end" hidden></div></div><p class="g-hint">${HINT[options.id]}</p>`;
    box.hidden = false;
    box.dataset.game = options.id;
    box.classList.toggle('waiting', !ready);
    now = { ...options, waiting: !ready, rules, s: rules.create({ types: options.types, rng: Math.random }), nodes: new Map(), last: 0, scale: 1, keys: 0, field: box.querySelector('.g-field'), items: box.querySelector('.g-items') };
    fit();
    now.field.focus({ preventScroll: true });
    draw();
    now.frame = requestAnimationFrame(loop);
  }

  function stop() {
    if (!now) return;
    cancelAnimationFrame(now.frame);
    now.box.hidden = true;
    now.box.innerHTML = '';
    now = null;
  }

  /** Lapangan selalu 300 x 380 dan diperbesar sampai pas dengan layar. */
  function fit() {
    if (!now) return;
    const area = now.box.querySelector('.g-area').getBoundingClientRect();
    now.scale = Math.min(area.width / FIELD.w, area.height / FIELD.h);
    now.field.style.transform = `translate(-50%, -50%) scale(${now.scale})`;
  }

  function loop(time) {
    if (!now) return;
    const dt = now.last ? Math.min(0.05, (time - now.last) / 1000) : 0; // layar yang sempat mati tidak dikejar
    now.last = time;
    const { s, rules } = now;
    if (now.waiting) { now.frame = requestAnimationFrame(loop); return; }
    if (now.keys && rules.move) rules.move(s, s.x + now.keys * 330 * dt);
    rules.step(s, dt);
    s.news.splice(0).forEach(tell);
    draw();
    if (s.over) finish(); else now.frame = requestAnimationFrame(loop);
  }

  /** Tap pertama hanya memulai; tidak ikut menjatuhkan kucing atau menunjuk pelaku. */
  function go() {
    now.waiting = false;
    now.box.classList.remove('waiting');
    now.box.querySelector('.g-start').hidden = true;
    now.sound('tap');
  }

  function tell(news) {
    now.sound(SOUND[news]);
    if (!SAY[news]) return;
    const say = now.box.querySelector('.g-say');
    say.textContent = SAY[news];
    if (say.animate) say.animate([{ opacity: 0, transform: 'translate(-50%, 8px) scale(.8)' }, { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.2 }, { opacity: 1, offset: 0.7 }, { opacity: 0, transform: 'translate(-50%, -14px)' }], 900);
  }

  function draw() {
    const { s, rules, nodes, items } = now;
    const seen = new Set();
    rules.scene(s).forEach((it) => {
      seen.add(it.id);
      let node = nodes.get(it.id);
      if (!node) {
        node = document.createElement(it.tap === undefined ? 'div' : 'button');
        node.className = 'g-item ' + it.art[0] + (it.front ? ' g-front' : '');
        node.style.width = it.w + 'px';
        node.style.marginLeft = -it.w / 2 + 'px';
        if (it.tap !== undefined) { node.dataset.pick = it.tap; node.setAttribute('aria-label', `${it.art[0] === 'cat' ? 'Kucing' : 'Tempat'} ${it.tap + 1}`); }
        items.appendChild(node);
        nodes.set(it.id, node);
      }
      const key = it.art.join();
      if (node.painted !== key) { node.painted = key; node.innerHTML = now.paint(...it.art); }
      node.style.transform = `translate(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px) translateY(-100%) rotate(${(it.r || 0).toFixed(1)}deg)`;
    });
    nodes.forEach((node, id) => { if (!seen.has(id)) { node.remove(); nodes.delete(id); } });
    const score = now.box.querySelector('.g-score');
    if (score.textContent !== String(s.score)) score.textContent = s.score;
    const st = rules.status(s);
    const lives = now.box.querySelector('.g-lives');
    if (st.kind === 'lives' && lives.left !== st.left) {
      lives.left = st.left;
      lives.innerHTML = now.icon('heart').repeat(st.left);
      lives.setAttribute('aria-label', `Kesempatan ${st.left}`);
    }
    if (st.kind === 'round') {
      const round = now.box.querySelector('.g-round');
      const text = `${st.round}/${st.rounds}`;
      if (round.textContent !== text) { round.hidden = false; round.textContent = text; round.setAttribute('aria-label', `Ronde ${st.round} dari ${st.rounds}`); }
    }
    now.box.querySelector('.g-bar i').style.transform = `scaleX(${Math.max(0, st.left / st.of)})`;
  }

  function finish() {
    const end = now.box.querySelector('.g-end');
    end.innerHTML = now.end(now.s.score);
    end.hidden = false;
    now.done = true;
    now.shownAt = Date.now();
    end.querySelector('button').focus({ preventScroll: true });
  }

  const toField = (event) => (event.clientX - now.field.getBoundingClientRect().left) / now.scale;

  function press(event) {
    if (!now || now.done || !event.target.closest('.g-area')) return;
    const { s, rules } = now;
    if (now.waiting) go();
    else if (rules.move) rules.move(s, toField(event));
    else if (rules.tap) rules.tap(s);
    else {
      const node = event.target.closest('[data-pick]');
      if (node) rules.choose(s, Number(node.dataset.pick));
    }
    if (event.pointerType !== 'mouse') event.preventDefault();
  }
  const slide = (event) => { if (now && !now.done && !now.waiting && now.rules.move) now.rules.move(now.s, toField(event)); };

  function click(event) {
    const el = now && event.target.closest('[data-g]');
    if (!el) return;
    event.stopPropagation();
    // Tap terakhir permainan tidak langsung menekan tombol yang baru muncul.
    if (now.done && el.dataset.g !== 'close' && Date.now() - now.shownAt < 400) return;
    now.sound('tap');
    if (el.dataset.g === 'again') start(now, true); else { const { close } = now; stop(); close(); }
  }

  function key(event) {
    if (!now) return;
    const down = event.type === 'keydown';
    if (event.key === 'Escape' && down) { const { close } = now; stop(); close(); event.stopPropagation(); return; }
    if (event.key === 'Tab') { // fokus tetap di dalam permainan
      const list = [...now.box.querySelectorAll('button')].filter((b) => b.offsetParent);
      const edge = event.shiftKey ? list[0] : list[list.length - 1];
      if (down && document.activeElement === edge) { (event.shiftKey ? list[list.length - 1] : list[0]).focus(); event.preventDefault(); }
      event.stopPropagation();
      return;
    }
    if (now.done) return;
    if (now.waiting) {
      if (down && !event.repeat && [' ', 'Enter', 'ArrowLeft', 'ArrowRight'].includes(event.key) && !event.target.closest('button')) { go(); event.preventDefault(); }
      return;
    }
    const side = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (side) { now.keys = down ? side : now.keys === side ? 0 : now.keys; event.preventDefault(); }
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
    box.addEventListener('click', click);
    document.addEventListener('keydown', key, true);
    document.addEventListener('keyup', key, true);
    window.addEventListener('resize', fit);
  }

  window.Play = { setup, start, stop, active: () => Boolean(now) };
})();
