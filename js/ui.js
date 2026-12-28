/*
 * Menara Meong: render dan input. Ilustrasinya ada di art.js.
 * Setiap bagian layar dirender ke string HTML lalu ditambal (patch) ke DOM yang ada,
 * sehingga elemen tidak pernah diganti selama masih sama: tap aman, animasi tidak berkedip.
 */
(function () {
  'use strict';

  const E = window.Engine;
  const { tales, clues, reveals, reviews, photoLines, postcards, napLines, neighborLines, giftLines, dramas, dramaLine, findLines, kidLines, dreamLines, anticLines, rasiLines } = window.Stories;
  const SAVE_KEY = 'menara-meong-v1';
  const INK = '#25263c';
  const $ = (id) => document.getElementById(id);
  const calmMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let state = null;
  let selected = null; // id tamu yang sedang dipilihkan kamar
  let sheet = null; // { kind, id }
  let sheetOpener = null;
  let offlineReport = null;
  let ranks = new Map(); // rekomendasi kamar untuk tamu terpilih, per id kamar
  let spot = null; // satu-satunya hal yang tampil mencolok, dari E.spotlight
  let party = null; // perayaan yang sedang tampil
  let parties = []; // perayaan yang menunggu giliran
  let tip = null; // petunjuk sekali pakai dari baris misi: { target, until }
  let backFromAway = false; // baru kembali dan mendapat koin: pelajaran "ditinggal" menunggu giliran
  let infoKey = ''; // sorotan panduan yang sedang dibaca
  let infoAt = 0;
  let focusNext = null; // selector yang difokuskan setelah render
  let lastFrame = 0;
  let lastSave = 0;
  let written = null; // simpanan terakhir yang dibaca atau ditulis tab ini
  let asleep = false; // hotelnya sedang dimainkan di tab lain
  /** Jeda pendek memakai jam yang tidak pernah mundur; jam perangkat bisa diubah saat game terbuka. */
  const clock = () => performance.now();

  // ================================================================ Format

  const Lang = window.Lang; // terjemahan Inggris, diam saja dalam mode Indonesia
  const LOCALE = Lang.on ? 'en-US' : 'id-ID';
  const UNIT = Lang.on ? { rb: 'K', jt: 'M', m: 'B' } : { rb: ' rb', jt: ' jt', m: ' M' };
  const number = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
  const decimal = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
  function fmt(n) {
    if (n >= 1e9) return decimal.format(n / 1e9) + UNIT.m;
    if (n >= 1e6) return decimal.format(n / 1e6) + UNIT.jt;
    return number.format(n);
  }
  /** Bentuk pendek untuk HUD, dibulatkan ke bawah supaya tidak menjanjikan koin yang tidak ada. */
  function fmtShort(n) {
    if (n < 1e5) return number.format(n);
    const [unit, name] = n >= 1e9 ? [1e9, UNIT.m] : n >= 1e6 ? [1e6, UNIT.jt] : [1e3, UNIT.rb];
    return decimal.format(Math.floor(n / unit * 10) / 10) + name;
  }
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const percent = (n) => Math.round(n * 100) + '%';
  function duration(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h) return h + ' jam' + (m ? ' ' + m + ' menit' : '');
    return Math.max(1, m) + ' menit';
  }

  // ================================================================ Ikon

  const S = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
  const LINE = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
  const ICONS = {
    gosip: `<path d="M3 4h18v12H11l-5 5v-5H3z" fill="#fff6df" ${S}/><path d="M12 13.500c-4-2.500-2-5 0-3.300 2-1.700 4 .8 0 3.300z" fill="#eb5260"/>`,
    hadiah: `<path d="M4 10h16v10H4z" fill="#ffcf56" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M3 7h18v4H3z" fill="#ef5662" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M12 7v13M12 7c-5 0-5-5-2-4 1 0 2 2 2 4 0-2 1-4 2-4 3-1 3 4-2 4" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
    ikan: `<path d="M15.500 12L21.500 7v10z" fill="#ff9f43" ${S}/><path d="M2.500 12c3-7 11-7 14 0-3 7-11 7-14 0z" fill="#ffbf69" ${S}/><circle cx="7" cy="11" r="1.300" fill="${INK}"/><path d="M11 9.500q1.500 2.500 0 5" fill="none" ${S}/>`,
    saran: `<path d="M8 15.500c-3-2-4-4-4-6.500a8 8 0 0 1 16 0c0 2.500-1 4.500-4 6.500v2H8z" fill="#ffcf56" ${S}/><path d="M8.500 20.800h7" ${S}/><path d="M9.500 10l2.500 2 2.500-2M12 12v5" fill="none" ${S}/>`,
    rusak: `<path d="M20.500 7.500a5.500 5.500 0 0 1-7.300 5.200L7 19a2.600 2.600 0 0 1-3.700-3.700l6.200-6.200a5.500 5.500 0 0 1 7-7L13.400 5.200l.6 3.600 3.600.6z" fill="#65c9f3" ${S}/>`,
    amplop: `<path d="M2.500 5.500h19v14h-19z" fill="#fff6df" ${S}/><path d="M3 6l9 7.500L21 6" fill="none" ${S}/><path d="M12 17.500c-4-2.500-2-5 0-3.300 2-1.700 4 .8 0 3.300z" fill="#eb5260"/>`,
    tamu: `<path d="M4 3h15v18H4Q2 21 2 19V5Q2 3 4 3Z" fill="#49baa6" ${S}/><path d="M6 3v18M3 17h16" ${S}/><path d="M4 18h14v2H4Z" fill="#fff6df"/><path d="M9 13q4-9 8 0q0 2-4 1-4 1-4-1" fill="#fff6df"/><circle cx="9" cy="9" r="1.4" fill="#fff6df"/><circle cx="13" cy="7" r="1.4" fill="#fff6df"/><circle cx="17" cy="9" r="1.4" fill="#fff6df"/><path d="M19 10l3-6-5 4-3 6Z" fill="#ffca47" ${S}/>`,
    kamera: `<path d="M3 7.500h4l1.500-3h7l1.500 3h4v12H3z" fill="#fff6df" ${S}/><circle cx="12" cy="13" r="4" fill="#65c9f3" ${S}/>`,
    orang: `<path d="M4 21c0-6 3-8 8-8s8 2 8 8zM6.500 9L6 2.500l4 2.500h4l4-2.500L17.500 9a5.500 5.500 0 0 1-11 0z" fill="#ff9f43" ${S}/>`,
    coin: `<circle cx="12" cy="12" r="9.5" fill="#ffca47" ${S}/><path d="M5.400 14a7 7 0 0 1 9.600-8.300" fill="none" stroke="#fff1b0" stroke-width="1.800" stroke-linecap="round"/><path d="M7.500 16.500V8l3 2.400h3l3-2.400v8.500q-4.500 2.800-9 0z" fill="#c9862a"/>`,
    heart: `<path d="M12 20.5C-1.5 11 5 2.5 12 8c7-5.5 13.5 3 0 12.500z" fill="#ff5b7f" ${S}/>`,
    makan: `<path d="M3 12c4-7 11-7 14-1l5-4v10l-5-4c-3 6-10 6-14-1z" fill="#ff9a4d" ${S}/><circle cx="7.5" cy="11" r="1.3" fill="${INK}"/><path d="M11.5 8.500q2 3.5 0 7" fill="none" ${S}/>`,
    bersih: `<rect x="3" y="11" width="15" height="9.5" rx="3" fill="#ff9fc0" ${S}/><path d="M7 15.500h7" ${S}/><circle cx="8" cy="7.5" r="3" fill="#d7f3ff" ${S}/><circle cx="16.5" cy="6" r="4" fill="#d7f3ff" ${S}/>`,
    main: `<circle cx="11" cy="12" r="8.5" fill="#7bc8f6" ${S}/><path d="M4 9.500q8-1 13.5 7.500M6 5.500q9 2 13 9M3.5 14q6 0 9 6" fill="none" ${S}/><path d="M18 17q2 4.5 4.5 2.5" fill="none" ${S}/>`,
    palu: `<path d="M10.5 9.500l3 3L6 21l-3.5-3.500z" fill="#d99a55" ${S}/><path d="M8 7l5-4.5 8.5 7-2.5 3-3-1-2 2z" fill="#b9c8d6" ${S}/>`,
    benang: `<path ${LINE} d="M19 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM4 9q8 0 13 8M7 5q8 2 12 9M4 14q6 0 9 6m4-3q2 5 5 3"/>`,
    lain: `<path ${LINE} d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>`,
    bangun: `<path ${LINE} d="M3 21h18M5 21V9h14v12M9 21v-5h6v5M8 12.500h.01M16 12.500h.01M3 9l3-5h12l3 5z"/>`,
    staf: `<path ${LINE} d="M5 20c0-5 3-7 7-7s7 2 7 7zM7.5 7.500L7 3l3 1.700h4L17 3l-.5 4.500a4.5 4.5 0 0 1-9 0z"/>`,
    album: `<path ${LINE} d="M5 3h13a1 1 0 0 1 1 1v17H6a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1zM4 18.500c0-1 1-1.5 2-1.500h13"/><path d="M11.5 14c-3 0-3-2 0-4.5 3 2.5 3 4.5 0 4.500z" fill="currentColor"/><circle cx="8.3" cy="9" r="1.1" fill="currentColor"/><circle cx="11.5" cy="7" r="1.1" fill="currentColor"/><circle cx="14.7" cy="9" r="1.1" fill="currentColor"/>`,
    misi: `<path ${LINE} d="M6 4h12v17H6zM9 2.500h6V6H9zM9 11l1.5 1.500L13.5 9.500M9 16.500h6"/>`,
    menu: `<path ${LINE} d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle ${LINE} cx="16" cy="7" r="2.7"/><circle ${LINE} cx="8" cy="17" r="2.7"/>`,
    buku: `<path fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" d="M7.500 8.500a4.500 4.500 0 1 1 6.600 4c-1.500.8-2.100 1.500-2.100 3"/><circle cx="12" cy="20" r="2.100" fill="currentColor"/>`,
    kiri: `<path ${LINE} d="M15 5.500L8.500 12l6.500 6.500"/>`,
    tutup: `<path ${LINE} d="M6 6l12 12M18 6L6 18"/>`,
    kanan: `<path ${LINE} d="M9 5.500l6.500 6.500L9 18.500"/>`,
    tapak: `<path d="M12 11c-3 0-6.500 3.500-6.500 6.500 0 2 1.300 3 3 3 1.300 0 2.200-.6 3.500-.6s2.200.6 3.500.6c1.700 0 3-1 3-3 0-3-3.500-6.500-6.500-6.500z" fill="currentColor"/><g fill="currentColor"><ellipse cx="4.200" cy="10.500" rx="2.200" ry="2.900"/><ellipse cx="9" cy="5.700" rx="2.300" ry="3.100"/><ellipse cx="15" cy="5.700" rx="2.300" ry="3.100"/><ellipse cx="19.800" cy="10.500" rx="2.200" ry="2.900"/></g>`,
    piala: `<path d="M7 5.500H3.500c0 4 1.500 6 4.500 6M17 5.500h3.500c0 4-1.500 6-4.500 6" fill="none" ${S}/><path d="M7 3h10v6c0 4-2 6-5 6s-5-2-5-6z" fill="#ffca47" ${S}/><path d="M12 15v3M8 21h8v-3H8z" fill="#ffca47" ${S}/>`,
    centang: `<path d="M5 12.500l4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
    hias: `<path d="M12 2v4" ${S}/><path d="M7 9c-3.500 2.500-3.500 6 0 8.500h10c3.500-2.500 3.500-6 0-8.500z" fill="#ff5b7f" ${S}/><path d="M7 6h10v3H7z" fill="#ffc93c" ${S}/><path d="M12 9v8.500M12 17.500V22" ${S}/>`,
    happy: `<circle cx="12" cy="12" r="10" fill="#7ed491" ${S}/><path d="M6.500 10.500q1.700-2.500 3.400 0M14.100 10.500q1.700-2.500 3.400 0" fill="none" ${S}/><path d="M7 14h10q-1 5-5 5t-5-5z" fill="#fff" ${S}/>`,
    ok: `<circle cx="12" cy="12" r="10" fill="#ffc93c" ${S}/><circle cx="8.500" cy="10" r="1.600" fill="${INK}"/><circle cx="15.500" cy="10" r="1.600" fill="${INK}"/><path d="M8 14.500q4 3 8 0" fill="none" ${S}/>`,
    meh: `<circle cx="12" cy="12" r="10" fill="#ff9a4d" ${S}/><circle cx="8.500" cy="10" r="1.600" fill="${INK}"/><circle cx="15.500" cy="10" r="1.600" fill="${INK}"/><path d="M8 16h8" ${S}/>`,
    sad: `<circle cx="12" cy="12" r="10" fill="#ff5b7f" ${S}/><path d="M6.500 8l4 2M17.500 8l-4 2M8 17.500q4-4 8 0" fill="none" ${S}/>`,
    kunci: `<rect x="5" y="10.5" width="14" height="10" rx="1.5" fill="#b9c8d6" ${S}/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.5" fill="none" ${S}/>`,
    viral: `<rect x="6" y="2" width="12" height="20" rx="2.5" fill="#fff" ${S}/><path d="M12 15.500c-5.5-3.5-3-7 0-4.5 3-2.5 5.5 1 0 4.500z" fill="#ff5b7f"/><path d="M10.5 19h3" ${S}/><path d="M2.5 8v5M21.5 8v5" ${S}/>`,
    inspektur: `<rect x="3" y="3" width="13" height="18" fill="#fff" ${S}/><path d="M6 8h7M6 12h4" ${S}/><circle cx="15" cy="14" r="4.5" fill="#d7f3ff" ${S}/><path d="M18.3 17.300L22 21" ${S}/>`,
    rakus: `<path d="M4 11h16c0 6-4 9-8 9s-8-3-8-9z" fill="#ffc93c" ${S}/><path d="M7 11q0-5 5-5t5 5z" fill="#fff" ${S}/>`,
    mager: `<path d="M3 8q9-4 18 0 1.5 5 0 10-9-3-18 0-1.5-5 0-10z" fill="#c9b8f5" ${S}/><path d="M10 9.500h4l-4 5h4" fill="none" ${S}/>`,
    barbar: `<path d="M12 2l2 5 5-2-1.5 5L22 13l-5 1.5.5 5.5-5-3-4.5 4L7 15.5 2 14l4-4-1.5-5L10 7z" fill="#ff6a4d" ${S}/>`,
    sultan: `<path d="M3 7l5 4 4-7 4 7 5-4-2 12H5z" fill="#ffc93c" ${S}/><circle cx="12" cy="14.5" r="1.8" fill="#d62f55"/>`,
    penakut: `<path d="M5 21V11a7 7 0 0 1 14 0v10l-3.5-2.500L12 21l-3.5-2.500z" fill="#d7e9ff" ${S}/><circle cx="9.5" cy="11" r="1.3" fill="${INK}"/><circle cx="14.5" cy="11" r="1.3" fill="${INK}"/><path d="M10.5 15.500q1.5-1.5 3 0" fill="none" ${S}/>`,
  };
  ICONS.bahasa = `<circle ${LINE} cx="12" cy="12" r="9"/><path ${LINE} d="M3 12h18M12 3c-6 5-6 13 0 18 6-5 6-13 0-18Z"/>`;
  ICONS.bintang = `<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200-5.600-3.100L6.400 20l1.200-6.200L3 9.500l6.300-.8z" fill="#ffca47" ${S}/>`;
  ICONS.unduh = `<path ${LINE} d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>`;
  ICONS.bagi = `<path ${LINE} d="M8.6 10.6l6.8-3.7M8.6 13.4l6.8 3.7"/><circle ${LINE} cx="6" cy="12" r="3"/><circle ${LINE} cx="18" cy="5.5" r="3"/><circle ${LINE} cx="18" cy="18.5" r="3"/>`;
  ICONS.pamer = '<rect x="3" y="4" width="18" height="17" rx="3" fill="#ffe3a8" stroke="#25263c" stroke-width="2"/><path d="M6 17l4-5 3 3 2-2 3 4Z" fill="#2f9e8f"/><circle cx="16" cy="9" r="2" fill="#eb5260"/>';
  const icon = (name) => `<svg class="ico${name === 'tapak' ? ' tapak' : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

  // ================================================================ Ilustrasi

  /**
   * Di dalam string HTML, ilustrasi hanya berupa penanda `data-art`. Isinya dipasang satu kali
   * saat elemennya masuk ke DOM (lihat dress), jadi kamar yang tidak berubah tidak digambar ulang.
   */
  const art = (cls, kind, ...args) => `<span class="${cls}" data-art="${[kind, ...args].map((x) => x || '').join('/')}"></span>`;

  const fotoPolos = (latar, pose, a, b) => StudioArt.polaroid(latar, Number(pose), { type: a }, b ? { type: b } : null).replace(/<text[\s\S]*?<\/text>/g, '');
  const PAINTERS = {
    place: Art.place,
    treat: Art.treat,
    nap: (id, type, warm) => Art.napping(id, type, Boolean(warm)),
    neighbor: Art.neighbor,
    gamecard: Art.gamecard, fest: Art.fest, garland: Art.garland, drama: Art.drama,
    cat: (type, mood, pose, hat, still) => Art.cat(type, { mood, pose, hat, still: Boolean(still) }),
    room: (level, floor, lantai, dinding, pojok, cat) => Art.room(level, floor, { lantai, dinding, pojok, cat }),
    front: (level, broken, liked) => Art.front(level, Boolean(broken), liked),
    facility: (floor, level) => Art.facility(floor, level),
    decor: (id) => Art.decor(id),
    paint: (id) => Art.paint(id),
    gift: (open) => Art.gift(Boolean(open)),
    unbox: (kind, id, cat) => Art.unbox(kind, id, cat),
    festival: Art.festival, trim: Art.trim, weather: Art.weather, pavement: Art.pavement,
    decal: Art.decal, memory: Art.memory, trophy: Art.trophy, postcard: Art.postcard,
    // place = 'pantai' atau 'gunung' di cabang, kosong di Hotel Kota
    roof: (place, name) => Art.roof(place, name),
    lot: (place) => Art.lot(place),
    sky: (place) => Art.sky(place) + Art.clouds(),
    street: (place) => Art.street(place),
    antic: Art.antic, fallstar: () => Art.fallstar(), comet: () => Art.comet(), rasi: Art.rasi, wish: Art.wish,
    dream: (id) => Art.dream(id), dreambubble: () => Art.dreamBubble(), rainbow: () => Art.rainbowBit(), stamp: Art.stamp, stamper: Art.stamper, badge: (tier) => Art.levelBadge(Number(tier)),
    latar: (id) => StudioArt.latar(id), pasangan: (pose, a, b) => StudioArt.pasangan(Number(pose), a, b), pajang: (id) => BonekaKamar.pajang(id), peluk: (type, id) => BonekaKamar.peluk(type, id), sandar: (type, id) => BonekaKamar.sandar(type, id),
    kue: () => UltahArt.kue(true), pesta: (type) => UltahArt.pestaKartu(type), malam: () => TahunBaru.LANGIT, penonton: () => TahunBaru.PENONTON, topipesta: () => TahunBaru.IKON, letusan: () => TahunBaru.LETUSAN, kosong: () => '', papan: () => DindingArt.papan(), fotokosong: () => DindingArt.kosong(),
    // Foto di dinding: tanpa tulisan untuk yang kecil, lengkap untuk yang besar. Nama dikirim ter-encode karena pemisahnya garis miring.
    foto: (latar, pose, a, b) => fotoPolos(latar, pose, a, b), bingkai: (latar, pose, a, b) => DindingArt.bingkaiLobi(fotoPolos(latar, pose, a, b)),
    polaroid: (latar, pose, a, b, na, nb, hari) => StudioArt.polaroid(latar, Number(pose), { name: decodeURIComponent(na), type: a }, b ? { name: decodeURIComponent(nb), type: b } : null, decodeURIComponent(hari)),
    trampolin: Art.trampolin, capit: Art.capit, ransel: Art.ransel, tos: Art.tos, komik: (id) => Komik.panel(id), sampul: (id) => Komik.cover(id), foton: (n) => Komik.foto(Number(n) || 0),
    find: (id) => Art.find(id), branch: (id, name) => Art.branch(id, name), kitten: (type, trick) => Art.kitten(type, trick), jar: (full) => Art.jar(Boolean(full)),
  };
  const prints = new Map(); // hasil urai per penanda, tinggal disalin

  /** Mengisi semua penanda ilustrasi di sebuah elemen, termasuk dirinya sendiri. */
  function dress(root) {
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    const list = root.dataset.art ? [root] : root.querySelectorAll('[data-art]');
    list.forEach((el) => {
      const key = el.dataset.art;
      if (!prints.has(key)) {
        const [kind, ...args] = key.split('/');
        const box = document.createElement('template');
        box.innerHTML = PAINTERS[kind](...args);
        Lang.dom(box.content, true);
        prints.set(key, box.content);
      }
      el.replaceChildren(document.importNode(prints.get(key), true));
    });
  }

  /** mood: happy | ok | meh | sad, pose: sit | sleep | play */
  /** Kucing misterius yang belum dikenal selalu tampil sebagai bayangan, di mana pun dia digambar. */
  const catSVG = (type, { mood = 'ok', pose = 'sit', hat = '', still = false } = {}) => art('cat ' + pose + (state && E.isHidden(state, type) ? ' bayang' : ''), 'cat', type, mood, pose, hat, still ? 1 : '');
  const roomArt = (level, floor, decor = {}) => art('bg', 'room', level, floor, decor.lantai, decor.dinding, decor.pojok, decor.cat);
  /** Lantai untuk digambar: tiap cabang punya kamar dan ruangannya sendiri ('p1' = lantai 1 pantai, 'g1' = lantai 1 gunung). */
  const floorPic = (floor, place) => (place && place !== 'kota' ? place[0] + floor : floor);
  const roomPic = (room) => floorPic(room.floor, room.place);
  const herePic = (floor) => floorPic(floor, state.place);
  /** Cabang yang sedang dikunjungi, kosong di Hotel Kota. */
  const branchHere = () => (E.atBranch(state) ? state.place : '');
  const myBranches = () => E.BRANCH_IDS.filter((id) => E.owns(state, id));
  const branchCats = () => myBranches().flatMap((id) => E.BRANCHES[id].cats);
  /** Teks khas tiap cabang. face = tamu dan loot = harta untuk ilustrasinya. */
  const PLACES = {
    pantai: {
      short: 'Pantai', face: 'pelampung', loot: 'kerang', hello: 'Selamat datang di pantai!', pitch: 'Hotel di tepi laut dengan tamu baru.',
      full: 'Cabangnya sudah lengkap. Kepiting tetangga mulai iri.', guests: 'Tamu pantai', finds: 'Titipan ombak', gain: 'Harta ombak',
      note: 'Kadang ada harta terdampar di pasir. Tap sebelum terbawa ombak lagi.', none: 'Belum terdampar',
      seen: 'Ada yang terdampar di pasir. Tap untuk mengambil.', how: 'Harta terdampar di pasir',
    },
    gunung: {
      short: 'Gunung', face: 'pemainski', loot: 'lonceng', hello: 'Selamat datang di gunung!', pitch: 'Penginapan bersalju dengan pemandian air panas.',
      full: 'Cabangnya sudah lengkap. Boneka salju di depan minta kamar.', guests: 'Tamu gunung', finds: 'Titipan salju', gain: 'Harta salju',
      note: 'Kadang ada yang tersembul dari salju. Tap sebelum tertimbun lagi.', none: 'Masih tertimbun',
      seen: 'Ada yang tersembul dari salju. Tap untuk mengambil.', how: 'Harta tersembul dari salju',
    },
  };
  const look = (room) => ({ ...room.decor, cat: room.paint }); // dekorasi dan cat sebuah kamar untuk digambar
  /** Nama hotel dari pemain, atau kosong kalau masih nama bawaan. */
  const ownName = (place) => state.names[place] || '';
  const branchArt = (place) => art('view', 'branch', place, ownName(place));
  const petSVG = (pet, options) => catSVG(E.petType(pet.look), options);
  const kittenArt = (type, trick) => art('kitten', 'kitten', type, trick);
  /** Lapisan di depan kucing: kardus, kerusakan, dan tanda suka di dekorasi kesukaan. */
  const frontArt = (level, broken, liked) => art('front', 'front', level, broken ? 1 : '', liked && E.getDecor(liked).slot);
  const facilityArt = (floor, level = 1) => art('bg', 'facility', floor, level);
  const decorThumb = (id) => art('pict', 'decor', id);

  const kindName = (type) => (E.isHidden(state, type) ? 'Tamu misterius' : E.catType(type).name);

  const BUBBLE = `<svg class="shape" viewBox="0 0 50 54" aria-hidden="true"><path d="M25 2a22 22 0 1 1-9 42l-9 8 2-13A22 22 0 0 1 25 2z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`;

  // ================================================================ Penambal DOM

  function patch(el, html) {
    if (el.patched === html) return false;
    el.patched = html;
    const next = document.createElement('template');
    next.innerHTML = html;
    Lang.dom(next.content);
    patchChildren(el, next.content);
    return true;
  }

  const keyOf = (node) => (node.getAttribute ? node.getAttribute('data-key') + '|' + node.getAttribute('data-art') : null);

  function patchChildren(from, to) {
    const old = Array.from(from.childNodes);
    const fresh = Array.from(to.childNodes);
    for (let i = 0; i < Math.max(old.length, fresh.length); i++) {
      const a = old[i];
      const b = fresh[i];
      if (!b) a.remove();
      else if (!a) { dress(b); from.appendChild(b); } else if (a.nodeName !== b.nodeName || keyOf(a) !== keyOf(b)) { dress(b); a.replaceWith(b); }
      else if (a.nodeType === Node.TEXT_NODE) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; } else patchElement(a, b);
    }
  }

  function patchElement(a, b) {
    if (a.isEqualNode(b)) return;
    Array.from(a.attributes).forEach((at) => { if (!b.hasAttribute(at.name)) a.removeAttribute(at.name); });
    Array.from(b.attributes).forEach((at) => { if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value); });
    if (!a.hasAttribute('data-art')) patchChildren(a, b); // isi ilustrasi milik dress
  }

  // ================================================================ Render: layar utama

  const NEED_TEXT = {
    makan: { label: 'Kenyang', act: 'Beri makan' },
    bersih: { label: 'Bersih', act: 'Mandikan' },
    main: { label: 'Terhibur', act: 'Ajak main' },
  };
  const MOOD_TEXT = { happy: 'Bahagia', ok: 'Betah', meh: 'Manyun', sad: 'Ngambek' };

  /** Tombol beli: menyebut hasil dan harga, atau kurangnya berapa. */
  function buyButton(act, id, label, cost, lock) {
    const short = cost - state.coins;
    const off = lock || short > 0;
    const detail = lock || (short > 0 ? `${fmt(cost)} koin <span class="shortfall">Kurang ${fmt(short)}</span>` : `${icon('coin')} ${fmt(cost)} koin`);
    return `<button class="btn${off ? ' off' : ''}" data-act="${act}" data-id="${id}"${off ? ' aria-disabled="true"' : ''}><span>${label}</span><small>${detail}</small></button>`;
  }

  const SKY_NAME = { salju: 'Salju', pelangi: 'Pelangi' };
  function renderHud() {
    const { day, hour, minute, phase } = E.clock(state);
    const app = $('app');
    if (app.dataset.waktu !== phase) app.dataset.waktu = phase;
    const theme = E.themeId(state);
    const season = E.seasonId(state) || '';
    if ((app.dataset.musim || '') !== season) app.dataset.musim = season;
    const fest = E.festId(state);
    if ((app.dataset.pesta || '') !== (fest || '')) app.dataset.pesta = fest || '';
    const weather = E.weatherId(state) || '';
    if ((app.dataset.tema || '') !== weather) app.dataset.tema = weather;
    const clock = $('clock-text');
    const time = `${fest ? E.FESTS[fest].short : theme ? SKY_NAME[weather] || E.THEMES[theme].short : `Hari ${day}`} · ${String(hour).padStart(2, '0')}${Lang.on ? ':' : '.'}${String(minute).padStart(2, '0')}`;
    if (clock.textContent !== time) clock.textContent = time;
    patch($('coins'), `${icon('coin')}<div><span class="sr">Koin</span><span class="num">${fmtShort(state.coins)}</span></div>`);
    const rank = E.levelInfo(state);
    patch($('level'), `${art('lv', 'badge', rank.tier)}<b>${rank.level}</b><i class="xp"><i style="width:${percent(rank.part)}"></i></i>`);
    $('level').setAttribute('aria-label', `Level ${rank.level}, ${rank.title}`);
    const goal = E.nextGoal(state);
    const count = goal ? `${fmtShort(state.hearts)}<i>/${fmt(goal.at)}</i>` : fmtShort(state.hearts);
    const hint = !goal ? 'lengkap' : goal.kind === 'floor' ? `ke lantai ${goal.floor}` : goal.kind === 'branch' ? `ke ${PLACES[goal.branch].short.toLowerCase()}` : 'kucing baru';
    patch($('hearts'), `${icon('heart')}<div><span class="sr">Hati</span><span class="num">${count}</span><small>${hint}</small></div>`);
  }

  const isSpot = (kind) => Boolean(spot && spot.kind === kind);

  const dua = (n) => String(n).padStart(2, '0');
  const sisaWaktu = (ms) => { const s = Math.ceil(ms / 1e3); return [[Math.floor(s / 86400), 'hari'], [dua(Math.floor(s / 3600) % 24), 'jam'], [dua(Math.floor(s / 60) % 60), 'menit'], [dua(s % 60), 'detik']].slice(s >= 86400 ? 0 : 1); };
  /** Papan acara di bawah misi, hanya selama acaranya berlangsung. */
  function acaraHTML() {
    const x = state.guide ? null : E.newYear(waktu());
    if (!x) return '';
    const gift = E.newYearGift(state, waktu());
    const [day, ...jam] = x.left >= 864e5 ? sisaWaktu(x.left) : [null, ...sisaWaktu(x.left)];
    const side = gift ? '<b class="ambil">Ada hadiah!</b>' : x.phase === 'baru' ? '<b>Kembang api</b>' : `<b class="jam">${day ? `<span>${day[0]} hari</span> ` : ''}<span>${jam.map((y) => y[0]).join(Lang.on ? ':' : '.')}</span></b>`;
    return `<button class="acara${gift ? ' hadiah' : ''}" data-key="acara" data-act="sheet" data-id="tahunbaru">${art('ikon', 'topipesta')}<span>${x.phase === 'baru' ? `Selamat Tahun Baru ${x.year}!` : `Menuju ${x.year}`}</span>${side}${icon('kanan')}</button>`;
  }
  function renderMission() {
    const m = E.currentMission(state);
    const side = m.done
      ? `<span class="side take">Ambil ${icon('coin')} <span class="num">${fmt(m.reward)}</span></span>`
      : `<span class="side"><span class="num">${fmt(m.progress)}/${m.goal}</span><br>hadiah ${fmt(m.reward)}</span><span class="go">${icon('kanan')}<span class="sr">Tunjukkan tempatnya</span></span>`;
    patch($('mission'), `<button class="mission${m.done ? ' done' : ''}${isSpot('misi') ? ' top' : ''}" data-act="${m.done ? 'claim' : 'goMission'}">
      <span class="txt"><span class="sr">Misi: </span>${m.done ? '<b>Misi beres!</b><br>' : ''}${m.text}</span>${side}<i class="fill" style="width:${percent(m.progress / m.goal)}"></i></button>${acaraHTML()}`);
  }

  function catPose(cat) {
    if (caring.has(cat)) return 'sit';
    if (E.urgentNeed(cat) || E.moodFace(cat.mood) === 'sad') return 'sit';
    const beat = Math.floor(state.t / 9 + cat.id) % 4;
    if (cat.trait === 'mager') return beat === 0 ? 'sit' : 'sleep';
    if (cat.trait === 'barbar') return beat === 0 ? 'sit' : 'play';
    return ['sit', 'play', 'sit', 'sleep'][beat];
  }

  const LIKE_TIME = 5; // detik; tanda suka hanya menyambut tamu yang baru masuk

  /** Dekorasi kesukaan yang tandanya tampil sekarang: saat tamu baru masuk, atau saat sedang ditunjuk pelajaran. */
  function shownLike(room) {
    if (!E.isHome(room)) return null;
    const pointed = tip && tip.target.look === 'like' && tip.target.roomId === room.id;
    return pointed || room.cat.stay - room.cat.left < LIKE_TIME ? E.likedDecor(room, room.cat.type) : null;
  }

  /** Alasan singkat sebuah kamar cocok atau tidak untuk tamu terpilih. */
  const rankNote = (rank) => (rank.issue ? rank.issue.text : rank.liked ? 'Kamar favorit' : rank.best ? 'Paling cocok' : '');

  const birthdayIn = (room) => Boolean(state.birthday && state.birthday.roomId === room.id && E.isHome(room) && room.cat.id === state.birthday.catId);
  const dreaming = (room) => Boolean(state.dream && state.dream.roomId === room.id && E.isHome(room));

  /** Kucing cilik di pojok kamar. Bisa di-tap selama tamunya menginap; .kid-body yang bergerak, gambarnya berganti di dalamnya. */
  function kidHTML(room, cat, placing) {
    const now = kidPlay.get(cat);
    const body = `<span class="kid-body">${kittenArt(cat.type, now ? now.pose : '')}</span>`;
    if (placing) return `<span class="kid" data-key="kiddiam">${body}</span>`;
    return `<button class="kid${cat.kid === 'baru' ? ' new' : ''}" data-key="kid" data-act="kid" data-id="${room.id}" aria-label="Ajak main anak ${cat.name}">${body}</button>`;
  }

  /** Boneka yang dipajang. Tamu yang senang kadang memeluknya, dan yang tidur bersandar padanya; selebihnya bonekanya duduk di sebelah. */
  function dollIn(room, pose, face, plain) {
    const { cat, doll } = room;
    const how = !doll || !cat || cat.away || plain || E.isHidden(state, cat.type) ? '' : pose === 'sleep' ? 'sandar' : pose === 'sit' && face === 'happy' ? 'peluk' : '';
    return { cat: how && art('cat ' + pose + ' dengan-boneka', how, cat.type, doll), toy: doll && !how ? art('boneka-kamar', 'pajang', doll) : '' };
  }

  function roomHTML(room) {
    const cat = room.cat;
    const placing = selected !== null;
    const party = birthdayIn(room);
    const rank = placing ? ranks.get(room.id) : null;
    // Level hanya ditulis saat memilih kamar; selebihnya ada di lembar kamar dan di label pembaca layar.
    const plate = placing ? `<span class="plate-no">${room.id} Lv ${room.level}</span>` : '';
    let label = `Kamar ${room.id}, ${E.ROOM_LEVELS[room.level].name}, level ${room.level}`;
    let inside = '';
    let over = '';
    let toy = dollIn(room).toy;
    if (cat && cat.away) {
      label += `, ${cat.name} kabur`;
      over = `<div class="gone"><span>${cat.name} kabur!</span></div>`;
    } else if (cat) {
      const face = E.moodFace(cat.mood);
      label += `, ${cat.name} ${MOOD_TEXT[face].toLowerCase()}`;
      const pose = party ? 'sit' : dreaming(room) && !E.urgentNeed(cat) ? 'sleep' : catPose(cat); // yang ulang tahun duduk manis menunggu kuenya
      const hat = party ? 'ultah' : (!E.isHidden(state, cat.type) && E.festId(state)) || '';
      const held = dollIn(room, pose, face, hat || cat.kid || E.urgentNeed(cat));
      toy = held.toy;
      inside = `<div data-key="cat${cat.id}">${held.cat || catSVG(cat.type, { mood: face, pose, hat })}</div>`;
      over = `<div class="tag">${icon(face)}<span>${cat.name}</span></div><div class="stay"><i style="width:${percent(Math.round((1 - cat.left / cat.stay) * 25) / 25)}"></i></div>`;
    } else {
      label += room.broken ? ', rusak' : ', kosong';
      const word = !rank ? (room.broken ? 'Rusak' : 'Kosong') : rankNote(rank) || 'Bisa di sini';
      if (rank) label += `, ${word}`;
      over = `<div class="vacant"><span>${word}</span></div>`;
    }
    const need = E.urgentNeed(cat);
    const asleep = dreaming(room) && !need && !placing;
    let bubble = '';
    const loud = isSpot('balon') && spot.roomId === room.id ? ' top' : '';
    if (room.broken) bubble = `<button class="bubble${loud}" data-key="palu" data-act="repair" data-id="${room.id}" aria-label="Perbaiki kamar ${room.id}">${BUBBLE}${icon('palu')}</button>`;
    else if (need) bubble = `<button class="bubble${loud}" data-key="${need}" data-act="care" data-id="${room.id}" data-need="${need}" aria-label="${NEED_TEXT[need].act} ${cat.name}">${BUBBLE}${icon(need)}</button>`;
    const snap = state.snap && state.snap.roomId === room.id && !placing ? `<button class="snap" data-key="snap" data-act="snap" aria-label="Foto ${cat ? cat.name : 'momen'}">${icon('kamera')}</button>` : '';
    const kid = cat && !cat.away && cat.kid ? kidHTML(room, cat, placing) : '';
    const dream = asleep ? `<button class="dream" data-key="dream" data-act="dream" aria-label="Intip mimpi ${cat.name}">${art('puff', 'dreambubble')}</button>` : '';
    const cake = party && !placing ? `<button class="kue" data-key="kue" data-act="cake" aria-label="Tiup lilin ulang tahun ${cat.name}">${art('kue-pic', 'kue')}</button>` : '';
    const mark = !placing ? '' : !rank ? ' dim' : rank.best ? ' target best' : rank.issue ? ' target warn' : ' target';
    return `<div class="room lv${room.level}${mark}${bubble ? ' art-busy' : ''}" id="room-${room.id}" data-key="${room.id}">
      ${roomArt(room.level, roomPic(room), look(room))}<div>${inside}</div><div${room.decor.pojok || party || (cat && cat.kid) ? ' class="geser"' : ''}>${toy}</div>${frontArt(room.level, room.broken, shownLike(room))}
      <button class="room-tap" data-act="room" data-id="${room.id}" aria-label="${label}"></button>
      <div>${over}${plate}</div><div>${kid}</div><div>${bubble}</div><div>${snap}${dream}${cake}</div></div>`;
  }

  function floorHTML(floor) {
    const info = E.floorList(state)[floor];
    const level = info.facility ? state.facilities[info.facility] : 0;
    const rooms = state.rooms.filter((r) => r.floor === floor).map(roomHTML).join('');
    let runaway = '';
    const e = state.event;
    if (e && e.kind === 'kabur' && e.floor === floor) {
      const cat = E.getRoom(state, e.room).cat;
      runaway = `<button class="runaway" style="left:${[2, 30, 72][e.spot]}%" data-act="found" aria-label="Tangkap ${cat.name}">${catSVG(cat.type, { mood: 'happy' })}</button>`;
    }
    const spot = state.nap && !runaway && selected === null && E.NAPS.find((n) => n.id === state.nap.id);
    const nap = spot && spot.floor === floor ? `<button class="nap" data-key="nap${spot.id}" data-act="nap" aria-label="${state.nap.warm ? 'Kucing ini sudah diselimuti' : 'Selimuti kucing yang ketiduran'}">${napArt(spot.id, state.nap.type, state.nap.warm)}</button>` : '';
    return `<div class="floor" data-key="f${floor}">
      <button class="fac" data-act="sheet" data-id="bangun" aria-label="Lantai ${floor}, ${info.name}${level ? ` Lv ${level}` : ''}">${facilityArt(herePic(floor), level || 1)}<span class="plate"><b>${floor}</b> ${info.name}</span></button>
      ${rooms}<div class="visitors">${floor === 1 && !E.atBranch(state) && state.wall.length ? `<button class="bingkai" data-key="bingkai" data-act="dinding" aria-label="Buka dinding foto">${fotoArt('bingkai', state.wall[state.wallTop])}</button>` : ''}${runaway}${nap}${E.petFloor(state) === floor && selected === null ? petHTML() : ''}</div></div>`;
  }

  const duoArt = (id, pal = state.pal) => art('antic', 'antic', id, E.petType(petNow()), E.petType(pal ? pal.look : E.petLook({ bentuk: 'lebat', warna: 'krem', corak: 'topeng', kalung: 'syal' })));
  /** Kucing milik pemain, sedang mampir di ruang sebelah kiri. */
  function petHTML() {
    const ready = E.petReady(state);
    const antic = E.anticNow(state);
    if (antic) return `<button class="mypet duo" data-key="duo" data-act="pet" aria-label="Elus ${state.pet.name} dan ${state.pal.name}">${duoArt(antic)}${ready ? `<span class="say">${icon('heart')}</span>` : ''}</button>`;
    const pose = ready ? 'sit' : ['sit', 'play', 'sleep'][Math.floor(state.t / 8) % 3];
    return `<button class="mypet" data-key="mypet" data-act="pet" aria-label="Elus ${state.pet.name}">${petSVG(state.pet, { mood: 'happy', pose })}${ready ? `<span class="say">${icon('heart')}</span>` : ''}</button>`;
  }

  const napArt = (id, type, warm) => art('napping', 'nap', id, type, warm ? 1 : '');

  /** Raut tetangga menurut seberapa sering dia disapa. */
  const neighborLook = (met) => (met >= E.NEIGHBOR.friends ? 'betah' : met >= 4 ? 'senyum' : met >= 2 ? 'lirik' : 'cuek');
  function neighborHTML() {
    if (E.atBranch(state)) return waveHTML();
    const n = state.neighbor;
    const home = E.neighborHome(state);
    if (state.guide || selected !== null || (!home && n.left <= 0)) return '';
    const gift = E.giftReady(state);
    const label = gift ? `Ambil hadiah dari ${E.NEIGHBOR.name}` : home ? `Elus ${E.NEIGHBOR.name}` : `Sapa ${n.met ? E.NEIGHBOR.name : 'kucing tetangga'}`;
    return `<button class="neighbor${home ? ' home' : n.hi ? ' bye' : ''}" data-key="tetangga" data-act="neighbor" aria-label="${label}">${art('pal', 'neighbor', neighborLook(n.met))}${gift ? `<span class="say">${icon('hadiah')}</span>` : home || n.hi ? '' : `<span class="say">${icon('tapak')}</span>`}</button>`;
  }

  /** Harta yang muncul di depan cabang. */
  const waveHTML = () => (state.wave && selected === null ? `<button class="wave" data-key="ombak${state.wave.id}" data-act="wave" aria-label="Ambil ${PLACES[state.place].finds.toLowerCase()}">${art('loot', 'find', state.wave.id)}</button>` : '');

  /** Langit dan jalan hanya diganti saat pindah hotel. */
  function renderPlace() {
    const { place } = state;
    if ($('app').dataset.tempat === place) return;
    $('app').dataset.tempat = place;
    ['sky', 'street'].forEach((kind) => {
      const el = $('stage').querySelector('.' + kind);
      el.dataset.art = kind + (branchHere() && '/' + place);
      dress(el);
    });
  }

  /** Setiap lantai punya wadah sendiri supaya penambalan murah dan urutannya stabil. */
  function renderTower() {
    renderPlace();
    const prizes = E.ornaments(state).map((o) => o.id);
    const season = E.seasonId(state);
    const theme = E.themeId(state);
    patch($('weather'), art('atmosphere', 'weather', E.weatherId(state)));
    patch($('pavement'), theme && !branchHere() ? art('parade', 'pavement', theme) : '');
    patch($('neighbor'), neighborHTML() + visitorHTML() + (E.rainbowReady(state) && selected === null ? `<button class="rainbow" data-key="pelangi" data-act="rainbow" aria-label="Tap pelangi">${art('bow', 'rainbow')}</button>` : '')
      + (E.starReady(state) && selected === null ? `<button class="rainbow fallen" data-key="bintang" data-act="star" aria-label="Buat permintaan ke bintang jatuh">${art('bow', 'fallstar')}</button>` : ''));
    patch($('roof'), (prizes.length ? art('festival', 'festival', ...prizes) : '') +
      art('roof', 'roof', branchHere(), ownName(state.place)) + (E.festId(state) ? art('garland', 'garland', E.festId(state)) : '') + (season ? art('trim', 'trim', season) : '') +
      (state.guide ? '' : '<button class="sign" data-act="sheet" data-id="nama" aria-label="Ganti nama hotel"></button>'));
    const next = E.floorCost(state);
    const lock = next && state.hearts < next.hearts ? `Kurang ${fmt(next.hearts - state.hearts)} dari ${fmt(next.hearts)} hati` : '';
    const loud = isSpot('panduan'); // saat mampu membangun, yang menyala hanya titik di tab: papan ini bisa tergulir keluar layar
    patch($('lot'), next ? `<div class="lot${loud ? ' top' : ''}">${art('bg', 'lot', branchHere())}${buyButton('floor', '', `Bangun lantai ${state.floors + 1}: ${next.name}`, next.cost, lock)}</div>` : '');
    const box = $('floors');
    while (box.children.length > state.floors) box.firstChild.remove();
    while (box.children.length < state.floors) box.prepend(document.createElement('div'));
    for (let f = 1; f <= state.floors; f++) patch(box.children[state.floors - f], floorHTML(f));
  }

  function guestCard(guest) {
    const kind = kindName(guest.type);
    const trait = E.TRAITS[guest.trait];
    const regular = E.regularOf(state, guest);
    const pay = E.guestPay(state, guest);
    const wait = Math.max(0, Math.round((guest.patience / guest.maxPatience) * 25) / 25);
    return `<button class="guest${regular ? ' regular' : ''}" data-key="g${guest.id}" data-act="pick" data-id="${guest.id}" aria-label="${regular ? 'Langganan' : 'Tamu'} ${guest.name}, ${kind}, ${trait.name}, bayar sekitar ${pay} koin. Pilih kamar">
      ${catSVG(guest.type, { mood: wait < 0.3 ? 'meh' : 'ok' })}
      <span class="pay">bayar<span class="num">${fmt(pay)}</span></span>
      <span class="who"><b>${regular ? icon('tapak') + guest.name : kind}</b><span class="trait">${icon(guest.trait)} ${trait.name}</span></span>
      <i class="wait${wait < 0.3 ? ' low' : ''}" style="width:${percent(wait)}"></i></button>`;
  }

  const MAX_CHIPS = 3; // muat di layar 360px tanpa digeser

  function roomChip(rank) {
    const note = rankNote(rank) || `Lv ${rank.level}`;
    return `<button class="chip${rank.issue ? ' warn' : rank.best ? ' best' : ''}" data-key="${rank.roomId}" data-act="place" data-id="${rank.roomId}" aria-label="Taruh di kamar ${rank.roomId}, ${note}">${rank.roomId}<small>${note}</small></button>`;
  }

  function fullText() {
    const next = E.nextVacancy(state);
    if (!next) return 'Tangkap dulu kucing yang kabur.';
    if (next.kind === 'repair') return `Perbaiki kamar <b>${next.roomId}</b> dulu, tap palunya.`;
    return `<b>${next.roomId}</b> paling cepat kosong, sekitar <b class="num">${next.seconds} detik</b> lagi.`;
  }

  function renderLobby() {
    const guest = state.queue.find((g) => g.id === selected);
    ranks = new Map();
    if (!guest) {
      selected = null;
      const cards = state.queue.map(guestCard);
      while (cards.length < E.MAX_QUEUE) cards.push(`<div class="seat" data-key="seat${cards.length}">Menunggu tamu berikutnya</div>`);
      patch($('lobby'), `<div class="guests" data-key="list">${cards.join('')}</div>`);
      return;
    }
    const trait = E.TRAITS[guest.trait];
    const list = E.rankRooms(state, guest);
    list.forEach((r) => ranks.set(r.roomId, r));
    const rooms = list.length ? list.slice(0, MAX_CHIPS).map(roomChip).join('') : `<span class="full">${fullText()}</span>`;
    patch($('lobby'), `<div class="pick" data-key="pick${guest.id}"><div class="info">${catSVG(guest.type)}
      <p><b class="ask">${!list.length ? 'Kamar penuh' : list[0].issue ? `${guest.name} kurang pas, tapi boleh` : `${E.regularOf(state, guest) ? icon('tapak') : ''}Taruh ${guest.name} di mana?`}</b><br>${icon(guest.trait)} <b>${trait.name}.</b> ${trait.desc}</p>
      <button class="icon-btn" data-act="unpick" aria-label="Kembali ke daftar tamu">${icon('tutup')}</button></div>
      <div class="chips"><div class="rooms">${rooms}</div><button class="chip deny" data-act="reject" data-id="${guest.id}">Tolak<small>tamu ini</small></button></div></div>`);
  }

  function renderBanner() {
    const e = state.event;
    if (!e) return patch($('banner'), '');
    const time = `<i class="time" style="width:${percent(e.left / E.EVENT_TIME[e.kind])}"></i>`;
    let inside = '';
    if (e.kind === 'viral') inside = `<svg class="big" viewBox="0 0 24 24" aria-hidden="true">${ICONS.viral}</svg><p><b>Kucingmu viral!</b>Tamu datang ${E.VIRAL_SPEED} kali lebih cepat dan bayar ${percent(E.VIRAL_PAY - 1)} lebih banyak.</p>`;
    if (e.kind === 'inspektur') {
      const clean = Math.round(E.averageClean(state));
      inside = `<svg class="big" viewBox="0 0 24 24" aria-hidden="true">${ICONS.inspektur}</svg><p><b>Inspektur datang!</b>Kebersihan ${clean}%, minimal ${E.INSPECT.pass}%. ${clean >= E.INSPECT.pass ? 'Aman, pertahankan.' : 'Cepat mandikan kucing!'}</p>`;
    }
    if (e.kind === 'kabur') {
      const cat = E.getRoom(state, e.room).cat;
      inside = `${catSVG(cat.type, { mood: 'happy' })}<p><b>${cat.name} kabur!</b>Dia mengintip di lantai lain. Geser menara, lalu tap.</p>`;
    }
    if (e.kind === 'rusuh') inside = `${catSVG('oren', { mood: 'sad', hat: 'rusuh' })}<p><b>Kerusuhan!</b>Oren protes soal porsi. Kamar ${e.rooms.join(', ')} berantakan.</p><button class="btn red" data-act="calm">Tenangkan<small>${e.taps}/${E.RIOT_TAPS} tap</small></button>`;
    return patch($('banner'), `<div class="event ${e.kind}${isSpot('kejadian') ? ' top' : ''}" data-key="${e.kind}">${inside}${time}</div>`);
  }

  /** Tanggal di perangkat sebagai nomor hari, berganti tepat tengah malam setempat. */
  /** Waktu nyata untuk hadiah harian dan penghasilan selama ditinggal: menurut server kalau sudah diketahui. */
  const waktu = () => Akun.waktu();
  const today = () => { const d = new Date(waktu()); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const stampNow = () => E.stampReady(state, today());
  const branchNew = () => E.BRANCH_IDS.some((id) => E.branchReady(state, id));
  const TABS = [['bangun', 'Bangun'], ['staf', 'Staf'], ['album', 'Album'], ['misi', 'Misi'], ['lain', 'Menu']];
  const MENU_PAGES = ['mini', 'kamarhias', 'cabang', 'kucingku', 'pamer', 'saran', 'teman', 'kunjung', 'rekor', 'komik', 'studio', 'dinding']; // halaman yang dibuka dari tab Menu, jadi tabnya tetap menyala
  const activeTab = () => sheet && (MENU_PAGES.includes(sheet.kind) ? 'lain' : sheet.kind);

  /** Kabar sekali saat sebuah album baru saja penuh. Yang sudah penuh sejak game dibuka cukup ditandai titik di tab. */
  let fullAlbums = null;
  function tellAlbums() {
    const now = E.albumsReady(state);
    const fresh = fullAlbums && now.find((id) => !fullAlbums.includes(id));
    fullAlbums = now;
    if (fresh) toast(`Album ${ALBUM[fresh].title} penuh! Hadiahnya ada di Album`, 'kabar');
  }

  function renderTabs() {
    const news = E.tabNews(state);
    patch($('tabs'), TABS.map(([id, label]) => {
      const lock = E.tabLock(state, id === 'lain' ? 'main' : id);
      return `<button data-key="${id}" class="tab${lock ? ' locked' : ''}" data-act="tab" data-id="${id}" aria-expanded="${activeTab() === id}"${lock ? ` aria-disabled="true" aria-label="${label}, terkunci. ${lock}"` : ''}>${icon(id)}${label}${id === 'lain' && (E.boxReady(state) || branchNew() || stampNow() || newLetters().length || Akun.ajakan() || fishWaiting().length || tosWaiting().length || E.newComics(state).length) ? `<i class="dot"></i><span class="sr">, ada ${branchNew() ? 'cabang baru' : 'hadiah'}</span>` : ''}${id === 'album' && E.albumsReady(state).length ? '<i class="dot"></i><span class="sr">, ada hadiah</span>' : ''}${news.includes(id) ? `<i class="dot${isSpot('tab') && spot.tab === id ? ' top' : ''}"></i><span class="sr">, ada yang bisa dibeli</span>` : ''}</button>`;
    }).join(''));
  }

  function renderCareAll() {
    const c = E.careAllStatus(state);
    const show = c.unlocked && selected === null && (c.wait > 0 || c.count >= E.CARE_ALL_MIN);
    // Amplop muncul hanya saat ada kartu pos, di antara menara dan lobi.
    const mail = state.mail && selected === null && !state.guide ? `<button class="mail" data-key="mail" data-act="mail" aria-label="Buka kartu pos dari ${state.mail.name}">${icon('amplop')}<span>Kartu pos</span></button>` : '';
    const news = state.drama && state.drama.ready && !mail && selected === null && !state.guide ? `<button class="mail" data-key="drama" data-act="drama" aria-label="Baca kabar ${state.drama.a.name} dan ${state.drama.b.name}">${icon('gosip')}<span>Kabar baru</span></button>` : '';
    const box = E.boxReady(state) && !mail && !news && selected === null ? `<button class="mail" data-key="box" data-act="box">${art('gift', 'gift')}<span>Kado gratis</span></button>` : '';
    patch($('careall'), mail + news + box + (show ? `<button class="btn careall${c.ready ? '' : ' off'}" data-act="careAll"${c.ready ? '' : ' aria-disabled="true"'}><span>Rawat semua</span><small>${c.wait > 0 ? `${c.wait} detik` : `${c.count} kucing`}</small></button>` : ''));
  }

  /** Potongan kamar kecil untuk ilustrasi. */
  const miniRoom = (floor, level, cat, broken, decor) => `<div class="mini">${roomArt(level, floor, decor)}${cat ? catSVG(cat, { mood: 'happy', still: true }) : ''}${frontArt(level, broken)}</div>`;
  const SAMPLE = { lantai: 'tikar', dinding: 'lampion', pojok: 'tanaman' }; // contoh untuk ilustrasi
  const facilityThumb = (floor, level) => `<div class="thumb">${facilityArt(floor, level)}</div>`;

  const cardHTML = (key, pic, title, body, buttons) => `<div class="card" data-key="${key}"><div class="awning"></div><div class="burst">${pic}</div><h2 id="party-title">${title}</h2>${body}<div class="choices">${buttons}</div></div>`;

  /** Kartu pagi tiap tema: jenis kucing, mood, pose, dan kalimatnya. */
  const THEME_TEXT = {
    hujan: ['kecap', 'meh', 'sit', () => `Tamu datang basah kuyup dan cepat kotor. Mereka bayar ${percent(E.THEMES.hujan.pay - 1)} lebih. Sorenya ada pelangi.`],
    pasar: ['belang', 'happy', 'sit', () => 'Jalanan ramai! Tamu datang lebih cepat, siapkan kamar kosong.'],
    purnama: ['astro', 'happy', 'play', () => `Semua minta diajak main. Kucing malam bayar ${percent(E.THEMES.purnama.nightPay - 1)} lebih.`],
    malas: ['persia', 'happy', 'sleep', () => 'Semua mengantuk dan jarang minta apa-apa. Hari ini boleh santai.'],
    gajian: ['siam', 'happy', 'sit', () => `Tamu Sultan lebih sering datang. Siapkan kamar Lv ${E.SULTAN_LEVEL} ke atas.`],
  };

  const FEST_TEXT = {
    piyama: () => 'Semua mengantuk dan jarang minta apa-apa.',
    ikan: () => `Tip merawat jadi ${E.FESTS.ikan.tip} kali lipat.`,
    dansa: () => `Semua mau main, bayaran naik ${percent(E.FESTS.dansa.pay - 1)}.`,
    topeng: () => `Tamu lebih ramai, dan yang pulang senang memberi +${E.FESTS.topeng.hearts} hati.`,
  };
  const dramaText = (d, text) => dramaLine(text, d.a.name, d.b.name);
  const dramaArt = (id, part, d) => art('scene', 'drama', id, part, d.a.type, d.b.type);

  const SEASON_TEXT = {
    kemarau: ['oren', 'happy', 'sit', () => 'Udara kering, bulu tidak gampang kotor.'],
    hujan: ['kecap', 'ok', 'sit', () => `Tamu betah di dalam dan bayar ${percent(E.SEASONS.hujan.pay - 1)} lebih.`],
    lebaran: ['telon', 'happy', 'sit', () => `Semua sedang murah hati dan bayar ${percent(E.SEASONS.lebaran.pay - 1)} lebih.`],
    tahunbaru: ['belang', 'happy', 'play', () => 'Banyak yang liburan, tamu datang lebih cepat.'],
  };

  // Putaran main, dipakai di kartu penutup panduan
  const LOOP = [['orang', 'Taruh', 'Tamu ke kamar kosong'], ['makan', 'Rawat', 'Tap balonnya'], ['coin', 'Pulang', 'Dapat koin dan hati'], ['palu', 'Bangun', 'Kamar dan lantai baru']];

  function nextAim() {
    const next = E.floorCost(state);
    if (!next) return 'naikkan semua kamar sampai level tertinggi';
    return `bangun lantai ${state.floors + 1} dengan ${fmt(next.hearts)} hati dan ${fmt(next.cost)} koin`;
  }

  /** Kartu panduan dan pelajaran memakai bingkai yang sama dengan perayaan, jadi tidak mungkin bertumpuk. */
  const Kabar = Lang.on ? window.Kabar.map((k) => ({ ...k, ...k.en })) : window.Kabar;
  const plain = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const freshList = (list) => `<ul class="fresh">${list.slice(0, 5).map((x) => `<li>${icon('centang')}<span>${plain(x)}</span></li>`).join('')}</ul>`;
  /**
   * Perkenalan fitur baru: [NEWS saat fiturnya terbit, kunci, gambar, judul, kalimat].
   * Tambahkan di atas dan naikkan NEWS di engine.js. Pemain yang melewatkan satu versi melihat semua yang belum dikenalnya.
   */
  const WHATS_NEW = [
    [11, 'trampolin', () => art('cover', 'gamecard', 'trampolin'), 'Minigame Trampolin Kucing', () => 'Geser trampolinnya supaya kucing yang jatuh memantul lagi. Makin lama kucingnya makin banyak, dari siang sampai ke atas awan.'],
    [11, 'dinding', () => art('foto-besar bersih', 'polaroid', 'pantai', 1, E.petType(petNow()), E.petType(E.petLook({ warna: 'krem', corak: 'topeng', kalung: 'pita' })), encodeURIComponent(state.pet ? state.pet.name : 'Milo'), 'Mochi', ''), 'Dinding foto', () => `Pajang sampai ${E.WALL.max} hasil Studio foto. Foto favorit dibingkai di lobi, dan temanmu bisa melihatnya saat main ke hotelmu.`],
    [11, 'ultah', () => art('cover', 'kue'), 'Langganan ulang tahun', () => 'Kadang langganan yang menginap memakai topi pesta. Tap kuenya untuk meniup lilin dan dapat hati.'],
    [10, 'pulang', () => art('cover', 'gamecard', 'pulang'), 'Minigame Pulang ke Kandang', () => 'Tap untuk maju, geser untuk menghindar. Antar kucing lewat lobi, dapur, pantai, dan gunung salju sampai ke kandangnya.'],
    [10, 'ikan', () => art('cover', 'gamecard', 'ikan') + art('cover', 'gamecard', 'kandang'), 'Minigame tanpa batas', () => 'Semua minigame sekarang jalan terus selama nyawamu masih ada, dan makin lama makin seru. Di Tangkap Ikan ada bom, koin, dan hati.'],
    [10, 'studio', () => art('cover foto-cover', 'pasangan', '1', E.petType(petNow()), E.petType(E.petLook({ warna: 'krem', corak: 'topeng', kalung: 'pita' }))), 'Studio foto', () => 'Foto Kucingku bareng kucing temanmu. Pilih latar dan posenya, jepret, lalu simpan atau bagikan. Ada di Menu.'],
    [10, 'boneka', () => art('cover', 'peluk', 'oren', 'onigiri'), 'Boneka di kamar', () => 'Boneka dari Mesin Capit sekarang bisa dipajang. Tap sebuah kamar, lalu pilih bonekanya. Tamu suka memeluknya.'],
    [10, 'jaga', () => art('cover', 'jar', 1) + guardPic(), 'Penjaga cabang', () => `Bayar sekali, dan celengan hotel yang kamu tinggal terisi ${E.GUARD.rate} kali lebih cepat. Ada di Menu, bagian Cabang.`],
    [9, 'komik', () => art('foto-besar', 'foton', '1'), 'Komik hotel', () => 'Siapa N, kucing bersyal merah di foto sobek itu? Ceritanya terbuka bab demi bab di Menu, seiring hotelmu bertambah lantai dan cabang.'],
    [9, 'capit', () => art('cover', 'gamecard', 'capit'), 'Minigame Mesin Capit', () => 'Geser capitnya, lalu lepas untuk menjepit boneka. Ada 12 boneka untuk dikumpulkan di Album.'],
    [9, 'mampir', () => duoCat(), 'Kucing teman mampir', () => 'Kalau punya teman, kucingnya mampir ke depan hotelmu sekali sehari. Tap untuk tos, kalian berdua dapat hati.'],
    [8, 'album', () => ['bebek', 'penyihir', 'awan'].map((baju) => wearPic(baju)).join(''), 'Hadiah album', () => 'Tiap album yang penuh sekarang ada hadiahnya, dan enam di antaranya baju baru untuk Kucingku. Hadiahnya tertulis di kartu albumnya.'],
    [7, 'akun', () => catSVG('oren', { mood: 'happy' }) + badge('heart'), 'Akun', () => 'Simpan hotelmu dengan nickname dan password, lalu buka di HP lain. Tanpa email. Buat di Pengaturan. Tanpa akun pun tetap bisa main.'],
    [6, 'kandang', () => art('cover', 'gamecard', 'kandang'), 'Minigame Kucing Sekandang', () => 'Kumpulkan empat kucing yang sama dalam satu kandang. Tap satu kandang, lalu tap tujuannya.'],
    [5, 'inggris', () => catSVG('turis', { mood: 'happy' }), 'Bahasa Inggris', () => 'Game ini sekarang bisa dimainkan dalam bahasa Inggris. Ganti bahasanya kapan saja di Pengaturan, atau di bagian bawah Menu.'],
    [4, 'seluncur', () => art('cover', 'gamecard', 'seluncur'), 'Minigame Kucing Seluncur', () => 'Meluncur di salju naik kardus. Geser ke kiri dan kanan untuk mengambil ikan. Kalau kamu punya Kucingku, dia yang meluncur.'],
    [3, 'teman', () => duoArt('jilat'), 'Teman untuk Kucingku', () => `Mulai Level ${E.PAL.level}, Kucingku bisa punya teman. Buat di Menu, bagian Kucingku, lalu lihat tingkah mereka berdua.`],
    [3, 'bintang', () => art('sky-card', 'rasi', 'tapak'), 'Bintang jatuh', () => 'Beberapa malam ada bintang jatuh di depan hotel. Tap, buat satu permintaan, dan tunggu pagi.'],
    [3, 'mini', () => art('cover', 'gamecard', 'menara') + art('cover', 'gamecard', 'cuci'), 'Minigame lebih seru', () => 'Kucing sekarang digosok, dibilas, lalu dilap. Menara yang terlalu miring bisa goyang. Semuanya ada di tombol Minigame di Menu.'],
    [2, 'stempel', () => art('capper', 'stamper'), 'Stempel harian', () => 'Tiap hari ada satu stempel berhadiah. Bolong sehari tidak apa-apa, stempelnya tidak hangus.'],
    [2, 'cuci', () => art('cover', 'gamecard', 'cuci'), 'Minigame Cuci Kucing', () => 'Gosok pakai spons, bilas pakai air, lalu lap pakai handuk. Alatnya berganti sendiri.'],
    [2, 'baju2', () => ['piyama', 'dino', 'hiu'].map((baju) => catSVG(E.petType({ ...petNow(), baju }), { mood: 'happy' })).join(''), 'Baju dari stempel', () => 'Kartu yang penuh menghadiahkan baju yang tidak bisa didapat dari level.'],
    [1, 'level', () => `<span class="lv-big">${art('lv', 'badge', E.levelInfo(state).tier)}<b>${state.level}</b></span>`, 'Level dan XP', () => `Merawat tamu sekarang menaikkan levelmu. ${state.level > 1 ? `Kamu langsung di <b>Level ${state.level}</b>! ` : ''}Tap lencana di kiri atas untuk melihatnya.`],
    [1, 'baju', () => ['pita', 'jashujan', 'mahkota'].map((baju) => catSVG(E.petType({ ...petNow(), baju }), { mood: 'happy' })).join(''), 'Baju untuk Kucingku', () => 'Ada 12 baju yang terbuka lewat level. Pakaikan di Menu, bagian Kucingku.'],
    [1, 'mimpi', () => art('vision', 'dream', 'super'), 'Intip mimpi kucing', () => `Ada gelembung bulan di atas tamu yang tidur? Tap untuk mengintip. Ada ${E.DREAMS.length} mimpi untuk dikumpulkan.`],
    [1, 'cuaca', () => art('postcard', 'weather', 'pelangi'), 'Pelangi dan salju', () => 'Sore di Hari Hujan ada pelangi di depan hotel. Tap untuk hadiahnya. Di gunung, hujannya jadi salju.'],
  ];

  const newsPages = () => WHATS_NEW.filter(([at]) => (state.news < E.NEWS ? at > state.news : at === E.NEWS)).slice(0, 6); // paling banyak enam halaman

  /** Tombol kecil ke bahasa yang satunya, selalu ditulis dalam bahasa tujuannya. */
  const langLink = () => `<button class="link lang-link" data-key="bahasa" data-act="lang" data-id="${Lang.on ? 'id' : 'en'}" lang="${Lang.on ? 'id' : 'en'}">${icon('bahasa')}<span>${Lang.on ? 'Bahasa Indonesia' : 'English'}</span></button>`;

  const CARDS = {
    sambut: () => cardHTML('sambut', catSVG('oren', { mood: 'happy' }), 'Selamat datang, Bos!',
      `<p>Kamu pemilik hotel kucing. Terima tamu, rawat mereka, lalu bangun menara sampai ${E.MAX_FLOORS} lantai.</p>`,
      '<button class="btn" data-act="guideNext">Mulai panduan</button><button class="link" data-act="skipGuide">Lewati</button>' + (Akun.ada && !Akun.siapa() ? '<button class="link" data-act="akun" data-id="masuk">Sudah punya akun? Masuk</button>' : '') + langLink()),
    ajak: () => cardHTML('ajak', catSVG('oren', { mood: 'happy' }) + badge('heart'), 'Simpan hotelmu, yuk!',
      '<p>Sekarang hotelmu cuma ada di perangkat ini. Buat akun supaya tidak hilang dan bisa dibuka di HP lain. Cukup nickname dan password.</p>',
      '<button class="btn" data-act="akun" data-id="daftar">Buat akun</button><button class="btn plain" data-act="closeParty">Nanti saja</button><button class="link" data-act="akun" data-id="masuk">Sudah punya akun? Masuk</button>'),
    undang: ({ nama }) => cardHTML('undang', `${duoCat()}`, 'Ada yang mengajak!',
      `<p><b class="own">${nama}</b> mau berteman denganmu. Kalian bisa saling main ke hotel dan titip ikan.</p>${Akun.siapa() ? '' : '<p>Buat akun dulu, cukup nickname dan password.</p>'}`,
      (Akun.siapa() ? `<button class="btn" data-act="undangTerima" data-id="${nama}">Berteman</button>` : '<button class="btn" data-act="akun" data-id="daftar">Buat akun</button>') + '<button class="btn plain" data-act="undangLewat">Nanti saja</button>'),
    notif: ({ ios }) => cardHTML('notif', Notif.GAMBAR.kabar, 'Mau dikabari?',
      `<p>Kalau ada ikan dari teman, langganan ulang tahun, atau kucingmu kangen, kami kirim notifikasi. Tidak akan sering, dan bisa dimatikan kapan saja.</p>`,
      `<button class="btn" data-act="${ios ? 'notifBuka' : 'notifMau'}">${ios ? 'Lihat caranya' : 'Mau'}</button><button class="btn plain" data-act="closeParty">Nanti saja</button>`),
    surat: ({ letter, more }) => cardHTML('surat' + letter.id, `<span class="letter-pic">${icon('amplop')}</span>`, letter.pilihan ? 'Ikut polling, yuk!' : 'Ada surat!',
      `<p class="ver own">${plain(letter.judul)}</p>${letterGain(letter)}${more ? `<p>Dan ${more} surat lagi di Kotak Surat.</p>` : ''}`,
      '<button class="btn" data-act="suratBuka">Buka Kotak Surat</button><button class="btn plain" data-act="closeParty">Nanti saja</button>'),
    tutup: () => cardHTML('tutup', catSVG('oren', { mood: 'happy' }), 'Kamu sudah bisa!',
      `<ol class="loop">${LOOP.map(([ic, name, text]) => `<li>${icon(ic)}<b>${name}</b><span>${text}</span></li>`).join('')}</ol>
      <p><b>Tujuan berikutnya:</b> ${nextAim()}.</p><p>Bingung? Tap tanda <b>?</b> di kanan atas.</p>`,
      '<button class="btn" data-act="guideNext">Mulai main</button>'),
    regular: ({ regular }) => cardHTML('regular' + regular.name, catSVG(regular.type, { mood: 'happy' }) + badge('tapak'), `${regular.name} jadi langganan!`,
      `<p>Dia akan sering datang lagi dan bayar +${percent(E.bondOf(regular).pay)}.</p>${likeLine(regular.type)}`,
      '<button class="btn" data-act="closeParty">Lanjut</button>'),
    bond({ regular, level }) {
      const bond = E.BONDS[level - 1];
      const top = level === E.BONDS.length;
      return cardHTML(`bond${level}${regular.name}`, catSVG(regular.type, { mood: 'happy' }), top ? `${regular.name} Belahan Jiwamu!` : `${regular.name} makin akrab`,
        `<div class="center">${paws(level)}</div>${taleHTML(tales[regular.type][level - 2])}<p class="gain">${bond.name}: bayar +${percent(bond.pay)}</p>`,
        '<button class="btn" data-act="closeParty">Lanjut</button>');
    },
    clue: ({ id, n }) => cardHTML(`clue${id}${n}`, catSVG(id, { still: true }), `Petunjuk ${n} dari ${E.SECRET.visits}`,
      `<p class="clue">${clues[id][n - 1]}</p><p>${n === E.SECRET.visits - 1 ? 'Sekali lagi pulang bahagia, rahasianya terbuka.' : 'Siapa dia, ya? Petunjuknya tersimpan di Album.'}</p>`,
      '<button class="btn" data-act="closeParty">Lanjut</button>'),
    reveal: ({ id, regular }) => cardHTML('reveal' + id, catSVG(id, { mood: 'happy' }), `Ternyata ${regular.name}!`,
      `<p>${reveals[id]}</p><p class="gain">Sekarang dia langganan istimewa: bayar +${percent(E.BONDS[0].pay)}</p>`,
      '<button class="btn" data-act="closeParty">Lanjut</button>'),
    morning({ theme, season }) {
      const snow = theme === 'hujan' && state.place === 'gunung';
      const [type, mood, pose, text] = snow ? ['selimut', 'happy', 'sit', () => `Seharian turun salju! Tamu datang basah dan cepat kotor. Mereka bayar ${percent(E.THEMES.hujan.pay - 1)} lebih.`] : theme ? THEME_TEXT[theme] : SEASON_TEXT[season];
      const extra = season ? `<p class="gain">${theme ? `${E.SEASONS[season].name} dimulai! ` : ''}${SEASON_TEXT[season][3]()}</p>` : '';
      return cardHTML(`morning${snow ? 'salju' : theme || season}`, (snow ? art('postcard', 'weather', 'salju') : art('postcard', 'postcard', theme || season)) + catSVG(type, { mood, pose }), snow ? 'Hari Bersalju' : theme ? E.THEMES[theme].name : E.SEASONS[season].name, (theme ? `<p>${text()}</p>` : '') + extra,
        '<button class="btn" data-act="closeParty">Buka hotel</button>');
    },
    postcard: ({ id, name, type, coins, hearts }) => cardHTML('postcard' + id, postcardHTML(id, type), `Kartu pos dari ${name}`,
      `<p>${postcards[id]}</p><p class="gain">${icon('coin')} +${fmt(coins)} ${icon('heart')} +${hearts}</p>`, '<button class="btn" data-act="closeParty">Simpan</button>'),
    photo: ({ id, count }) => cardHTML('photo' + id, photoHTML(id), E.MOMENTS.find((m) => m.id === id).name,
      `<p>${photoLines[id]}</p><p class="gain">Foto ${count} dari ${E.MOMENTS.length} tersimpan di Album</p>`, '<button class="btn" data-act="closeParty">Simpan</button>'),
    fest: ({ offer }) => cardHTML('fest' + offer.join(''), offer.map((id) => art('fete', 'fest', id)).join(''), 'Hari ini pesta apa?',
      `<ul class="fests">${offer.map((id) => `<li><b>${E.FESTS[id].name}.</b> ${FEST_TEXT[id]()}</li>`).join('')}</ul>`,
      offer.map((id) => `<button class="btn" data-act="fest" data-id="${id}">${E.FESTS[id].name}</button>`).join('')),
    drama: (d) => cardHTML(`drama${d.id}${d.end === undefined ? d.step : 'ab'[d.end]}`, dramaArt(d.id, d.end === undefined ? d.step : 'ab'[d.end], d), E.DRAMAS.find((x) => x.id === d.id).name,
      `<p>${dramaText(d, d.end === undefined ? dramas[d.id].scenes[d.step - 1] : dramas[d.id].ends[d.end])}</p>` + (d.end === undefined ? (d.last ? '' : '<p class="gain">Bersambung beberapa hari lagi</p>') : `<p class="gain">Tamat! ${icon('heart')} +${d.hearts}. Ceritanya tersimpan di Album</p>`),
      d.last ? dramas[d.id].choices.map((text, i) => `<button class="btn" data-act="dramaEnd" data-id="${i}">${dramaText(d, text)}</button>`).join('') : '<button class="btn" data-act="closeParty">' + (d.end === undefined ? 'Lanjut nanti' : 'Simpan') + '</button>'),
    nap: ({ id, type, count }) => cardHTML('nap' + id, napHTML(id, type), E.NAPS.find((n) => n.id === id).name,
      `<p>${napLines[id]}</p><p class="gain">Tempat tidur aneh ${count} dari ${E.NAPS.length} tersimpan di Album</p>`, '<button class="btn" data-act="closeParty">Sst, biarkan tidur</button>'),
    tos: (r) => cardHTML('tos', art('tos-pic', 'tos', E.petType(petNow()), E.petType(r.look)), `Tos dengan kucing <span class="own">${r.nama}</span>!`,
      `<p class="gain">${icon('heart')} +${r.hearts} untuk kalian berdua</p>`, '<button class="btn" data-act="closeParty">Asyik!</button>'),
    neighbor: () => cardHTML('tetangga', art('pal', 'neighbor', 'betah'), `${E.NEIGHBOR.name} pindah ke sini!`,
      `<p>${neighborLines[E.NEIGHBOR.friends - 1]}</p><p class="gain">Tiap pagi dia membawakan sesuatu. Tap dia di depan hotel.</p>`, '<button class="btn" data-act="closeParty">Selamat datang</button>'),
    sticker({ id, count, ornament }) {
      const x = E.STICKERS.find((y) => y.id === id);
      const prize = ornament && E.ORNAMENTS.find((o) => o.id === ornament);
      return cardHTML('sticker' + id, stickerArt(x) + (prize ? art('trophy', 'trophy', ornament) : ''), prize ? `${count} stiker!` : 'Stiker pertamamu!',
        `<p><b>${x.name}.</b> ${x.how}.</p><p class="gain">${prize ? `Hiasan baru di menara: ${prize.name}` : `Stiker lain menunggu di Album. ${E.ORNAMENTS[0].at} stiker membuka hiasan menara.`}</p>`,
        '<button class="btn" data-act="closeParty">Tempel</button>');
    },
    box({ item, id, cat, coins, hearts, left }) {
      const thing = item === 'paint' ? E.getPaint(id) : item === 'decor' ? E.getDecor(id) : null;
      const text = !thing ? 'Isinya koin, dan seekor kucing yang tidak mau keluar.' : item === 'paint' ? 'Cat dinding baru, bisa dipakai di semua kamar.' : 'Hiasan yang tidak dijual di toko, bisa dipasang di semua kamar.';
      return cardHTML(`box${item}${id || ''}`, art('unbox', 'unbox', item, id, cat), thing ? `${thing.name}!` : 'Koin!',
        `<p>${text}</p><p class="gain">${icon('coin')} +${fmt(coins)} ${icon('heart')} +${hearts}</p>${thing && !left ? '<p>Semua isi kado sudah terkumpul!</p>' : ''}`,
        (thing ? `<button class="btn" data-act="tryGift" data-id="${item === 'paint' ? 'cat' : thing.slot}">Pasang di kamar</button><button class="link" data-act="closeParty">Nanti saja</button>` : '<button class="btn" data-act="closeParty">Asyik</button>'));
    },
    pet: () => cardHTML('mypet', petSVG(state.pet, { mood: 'happy' }), `${state.pet.name} sudah di rumah!`,
      `<p>Dia jalan-jalan di menara, di ruang sebelah kiri. Elus tiap hari untuk +${E.PET.hearts} hati.</p>`, '<button class="btn" data-act="closeParty">Halo!</button>'),
    pal: () => cardHTML('mypal', duoArt('jilat'), `${state.pal.name} datang!`,
      `<p>${state.pet.name} sekarang punya teman. Mereka jalan berdua di menara, dan tingkahnya ganti-ganti. Tap untuk melihatnya.</p>`, '<button class="btn" data-act="closeParty">Halo!</button>'),
    antic: ({ id, count }) => cardHTML('antic' + id, duoArt(id), E.ANTICS.find((x) => x.id === id).name,
      `<p>${anticLines[id]}</p><p class="gain">Tingkah berdua ${count} dari ${E.ANTICS.length} tersimpan di Album</p>`, '<button class="btn" data-act="closeParty">Gemas!</button>'),
    star: () => cardHTML('bintang', art('fall', 'fallstar'), 'Bintang jatuh!',
      `<p>Buat satu permintaan. Besok pagi terkabul.</p><div class="wishes">${Object.entries(E.WISHES).map(([id, w]) => `<button data-act="wish" data-id="${id}">${art('hope', 'wish', id)}<b>${w.name}</b></button>`).join('')}</div>`, '<button class="link" data-act="closeParty">Nanti saja</button>'),
    granted: ({ id, coins, hearts, rasi, count }) => cardHTML('kabul', art('sky-card', 'rasi', rasi || ''), 'Permintaanmu terkabul!',
      `<p>${rasi ? `Di langit muncul <b>${E.RASI.find((r) => r.id === rasi).name}</b>. ${rasiLines[rasi]}` : 'Bintangnya mampir lagi dan titip salam.'}</p><p class="gain">${icon('coin')} +${fmt(coins)} ${icon('heart')} +${hearts}</p>${rasi ? `<p>Rasi ${count} dari ${E.RASI.length} tersimpan di Album</p>` : ''}`, '<button class="btn" data-act="closeParty">Terima kasih!</button>'),
    kid: ({ id, trick, count }) => cardHTML('kid' + id, kittenArt(id, trick), `${E.catType(id).name} cilik!`,
      `<p>${kidLines[id]}</p><p class="gain">Kucing cilik ${count} dari ${kidTypes().length} tersimpan di Album</p>`, '<button class="btn" data-act="closeParty">Gemas!</button>'),
    ultah: ({ name, cat, hearts }) => cardHTML('ultah', art('pesta', 'pesta', cat), `Selamat ulang tahun, ${name}!`,
      `<p>${name} meniup lilin sambil memejamkan mata. Semua tamu bersorak!</p><p class="gain">${icon('heart')} +${hearts}</p>`, '<button class="btn" data-act="closeParty">Hore!</button>'),
    dream: ({ id, name, count }) => cardHTML('dream' + id, art('vision', 'dream', id), E.DREAMS.find((d) => d.id === id).name,
      `<p>${dreamLines[id]}</p><p class="gain">Mimpi ${name}. ${count} dari ${E.DREAMS.length} tersimpan di Album</p>`, '<button class="btn" data-act="closeParty">Sst, lanjut tidur</button>'),
    level: ({ level, coins, wear, title }) => cardHTML('level' + level, `<span class="lv-big">${art('lv', 'badge', E.levelInfo(state).tier)}<b>${level}</b></span>${wear ? catSVG(E.petType({ ...petNow(), baju: wear }), { mood: 'happy' }) : ''}`, `Naik ke Level ${level}!`,
      `${title ? `<p>Sekarang kamu <b>${title}</b>.</p>` : ''}${wear ? `<p>Baju baru untuk kucingmu: <b>${E.clothes(wear)[1]}</b>.</p>` : ''}<p class="gain">${icon('coin')} +${fmt(coins)}</p>`,
      '<button class="btn" data-act="closeParty">Lanjut</button>' + (wear && E.petOpen(state) ? '<button class="btn plain" data-act="tryWear">Pakaikan</button>' : '')),
    album: ({ id, coins, hearts, wear }) => cardHTML('album' + id, wear ? wearPic(wear) : art('unbox', 'unbox', 'coins', '', 'oren'), `Album ${ALBUM[id].title} penuh!`,
      `${wear ? `<p>Baju baru untuk kucingmu: <b>${E.clothes(wear)[1]}</b>.</p>` : '<p>Koleksinya lengkap. Ini hadiahmu.</p>'}<p class="gain">${icon('coin')} +${fmt(coins)} ${icon('heart')} +${hearts}</p>`,
      wear && E.petOpen(state) ? '<button class="btn" data-act="tryWear">Pakaikan</button><button class="btn plain" data-act="toAlbum">Kembali ke Album</button>' : '<button class="btn" data-act="toAlbum">Asyik</button>'),
    /** Perkenalan isi baru, satu halaman sekali tap. Bisa dilewati, dan bisa dibuka lagi dari Pengaturan. */
    news({ step = 0 }) {
      const pages = newsPages();
      const [, key, pic, title, text] = pages[step];
      const last = step === pages.length - 1;
      const dots = `<div class="dots" role="img" aria-label="Halaman ${step + 1} dari ${pages.length}">${pages.map((_, i) => `<i${i === step ? ' class="on"' : ''}></i>`).join('')}</div>`;
      return cardHTML('news' + key, `<span class="new-tag">Versi ${Kabar[0].versi}</span>${pic()}`, title, `<p>${text()}</p>${dots}`,
        last ? '<button class="btn" data-act="closeParty">Main sekarang</button>' : '<button class="btn" data-act="newsNext">Lanjut</button><button class="link" data-act="closeParty">Lewati</button>');
    },
    /** Kartu stempel: sebelum dicap ada satu tombol, sesudahnya hadiahnya. got = hasil stampDaily. */
    stamp({ got }) {
      const c = E.stampCard(state, today());
      const ready = stampNow();
      const slots = Array.from({ length: c.size }, (_, i) => {
        const look = i < c.filled ? 'sudah' : ready && i === c.filled ? 'siap' : 'nanti';
        const pic = art('cap', 'stamp', i + 1, look);
        return look === 'siap' ? `<button class="${look}" data-act="stampDay" aria-label="Cap hari ke-${i + 1}">${pic}<small>Hari ${i + 1}</small></button>`
          : `<span class="${look}${got && i === got.slot ? ' baru' : ''}">${pic}<small>Hari ${i + 1}${look === 'sudah' ? '<span class="sr"> sudah dicap</span>' : ''}</small></span>`;
      }).join('');
      const wear = got && got.wear;
      const prize = c.wear ? `Kartu penuh: baju <b>${E.clothes(c.wear)[1]}</b>` : 'Kartu penuh: hadiah besar';
      const text = got ? `<p class="gain">${icon('coin')} +${fmt(got.coins)} ${icon('heart')} +${got.hearts}</p><p>${wear ? `Baju baru untuk kucingmu: <b>${E.clothes(wear)[1]}</b>!` : got.full ? 'Kartunya penuh! Besok mulai kartu baru.' : 'Sampai jumpa besok!'}</p>` : `<p>${ready ? prize : `Sudah dicap hari ini. ${prize}`}</p>`;
      const buttons = ready ? '<button class="btn" data-act="stampDay">Cap hari ini</button>'
        : wear && E.petOpen(state) ? '<button class="btn" data-act="tryWear">Pakaikan</button><button class="btn plain" data-act="closeParty">Nanti saja</button>' : '<button class="btn" data-act="closeParty">Oke</button>';
      return cardHTML('stamp', wear ? catSVG(E.petType({ ...petNow(), baju: wear }), { mood: 'happy' }) : art('capper', 'stamper'), got && got.full ? 'Kartu penuh!' : 'Stempel harian', `<div class="caps">${slots}</div>${text}`, buttons);
    },
    tab: () => cardHTML('tab', catSVG('oren', { pose: 'sleep' }), 'Hotelmu terbuka di tab lain', '<p>Supaya progresmu tidak tertimpa, hotel di tab ini istirahat dulu.</p>', '<button class="btn" data-act="playHere">Main di sini</button>'),
    tahunbaru: ({ year }) => cardHTML('tahunbaru', `${art('letus', 'letusan')}${wearPic('kembang')}`, 'Selamat Tahun Baru!',
      `<p class="ver">${year}</p><p>Terima kasih sudah merawat kucing-kucing di sini. Semoga tahun ini penuh ikan!</p>`,
      '<button class="btn" data-act="thBuka">Lihat kembang api</button><button class="btn plain" data-act="closeParty">Nanti saja</button>'),
    branch: ({ place }) => cardHTML('cabang' + place, art('view', 'branch', place), PLACES[place].hello,
      '<p>Cara mainnya sama, tamunya baru. Hotelmu yang lain aman, dan koinnya menunggu di celengan.</p>', '<button class="btn" data-act="closeParty">Buka hotel</button>'),
    find: ({ id, count, place }) => cardHTML('harta' + id, art('loot', 'find', id), E.BRANCHES[place].finds.find((x) => x.id === id).name,
      `<p>${findLines[id]}</p><p class="gain">${PLACES[place].gain} ${count} dari ${E.BRANCHES[place].finds.length} tersimpan di Album</p>`, '<button class="btn" data-act="closeParty">Simpan</button>'),
    lesson: ({ lesson }) => cardHTML('l' + lesson.id, lessonArt(lesson.id), lesson.title, `<p>${lesson.text}</p>`,
      '<button class="btn" data-act="closeParty">Mengerti</button>'),
  };

  const badge = (name) => `<svg class="big" data-key="${name}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

  /** Tapak keakraban, 5 paling akrab. */
  const paws = (level) => `<span class="paws" role="img" aria-label="Keakraban ${level} dari ${E.BONDS.length}">${E.BONDS.map((b, i) => `<i${i < level ? ' class="on"' : ''}>${icon('tapak')}</i>`).join('')}</span>`;

  /** Gambar dan nama dekorasi kesukaan sebuah jenis. */
  function likeLine(type) {
    const d = E.getDecor(E.catType(type).like);
    return `<div class="fav"><span class="photo">${decorThumb(d.id)}</span><span>Kesukaannya<b>${d.name}</b></span></div>`;
  }

  const taleHTML = ({ title, text }) => `<div class="tale"><b>${title}</b><p>${text}</p></div>`;

  function lessonArt(id) {
    if (E.BRANCHES[id]) return art('view', 'branch', id);
    if (id === 'cilik') return kittenArt((state.rooms.find((r) => r.cat && r.cat.kid) || { cat: { type: 'oren' } }).cat.type, 'guling');
    if (id === 'kucingku') return catSVG(E.petType(E.petLook({ corak: 'loreng', kalung: 'pita' })), { mood: 'happy' }) + badge('heart');
    if (id === 'foto') return catSVG('telon', { mood: 'happy' }) + badge('kamera');
    if (id === 'misterius') return catSVG((E.nextSecret(state) || E.SECRETS[0]).id);
    if (E.TRAITS[id]) {
      const guest = state.queue.find((g) => g.id === selected);
      return catSVG(guest ? guest.type : 'oren', { mood: id === 'penakut' ? 'meh' : 'ok', pose: id === 'mager' ? 'sleep' : 'sit' }) + badge(id);
    }
    if (E.FACILITIES[id]) return facilityThumb(E.FLOORS.findIndex((f) => f && f.facility === id));
    if (id === 'lantai2') return facilityThumb(2);
    if (id === 'staf') return catSVG('persia', { hat: 'perawat' });
    if (id === 'istirahat') return catSVG('persia', { hat: 'perawat', pose: 'sleep' });
    if (id === 'rusuh') return catSVG('oren', { mood: 'sad', hat: 'rusuh' });
    if (id === 'penuh') return miniRoom(1, 1, 'oren');
    if (id === 'hias') return miniRoom(2, 2, 'oren', false, SAMPLE);
    if (id === 'langganan') {
      const guest = state.queue.find((g) => E.regularOf(state, g));
      return catSVG(guest ? guest.type : 'oren', { mood: 'happy' }) + badge('tapak');
    }
    if (id === 'suka') {
      const room = state.rooms.find((r) => E.isHome(r) && E.likedDecor(r, r.cat.type));
      return catSVG(room ? room.cat.type : 'oren', { mood: 'happy' }) + badge('heart');
    }
    if (id === 'rusak') return miniRoom(1, 1, null, true) + badge('palu');
    if (id === 'jenis') {
      const guest = state.queue.find((g) => state.album[g.type] === 0);
      return catSVG(guest ? guest.type : 'belang', { mood: 'happy' });
    }
    const [mood, extra] = { kabur: ['ok'], viral: ['happy', 'viral'], inspektur: ['meh', 'inspektur'], sabar: ['meh'], rawatSemua: ['happy', 'makan'], offline: ['happy', 'coin'] }[id];
    return catSVG('oren', { mood }) + (extra ? badge(extra) : '');
  }

  function renderParty() {
    if (!party) return;
    const { kind, id } = party;
    if (CARDS[kind]) { patch($('party'), CARDS[kind](party)); return; }
    let pic = '';
    let title = '';
    let text = '';
    if (kind === 'cat') {
      const cat = E.catType(id);
      pic = catSVG(id, { mood: 'happy' });
      title = `Tamu baru: ${cat.name}`;
      text = `${cat.blurb} Bayar sekitar ${fmt(cat.pay)} koin.`;
    } else {
      const floor = E.floorList(state)[id];
      const unlock = branchHere() ? '' : id === E.STAFF.perawat.floor ? ' Tab Staf juga terbuka.' : id === E.CARE_ALL_FLOOR ? ' Tombol Rawat semua juga terbuka.' : '';
      pic = facilityThumb(herePic(id));
      title = `Lantai ${id} dibuka!`;
      text = `${floor.name} dan 2 kamar baru. ${facilityEffect(floor.facility, 1)}${unlock}`;
    }
    patch($('party'), `<div class="card" data-key="${kind}${id}${branchHere()}"><div class="awning"></div><div class="burst">${pic}</div><h2 id="party-title">${title}</h2><p>${text}</p><button class="btn" data-act="closeParty">Lanjut</button></div>`);
  }

  // ================================================================ Render: lembar bawah

  const pips = (level, max) => `<span class="pips" role="img" aria-label="Level ${level} dari ${max}">${Array.from({ length: max }, (_, i) => `<i${i < level ? ' class="on"' : ''}></i>`).join('')}</span>`;
  const maxed = '<span class="full-label">Sudah maksimal</span>';

  function facilityEffect(id, level) {
    const f = E.FACILITIES[id];
    if (id === 'klinik') return `Mood semua tamu +${f.mood[level]}, bayaran +${percent(f.pay[level])}.`;
    return `Semua kucing ${SLOW_WORD[id]} ${percent(f.slow[level])} lebih lambat.`;
  }
  const SLOW_WORD = { dapur: 'lapar', salon: 'kusam', mainan: 'bosan' };

  function facilityNext(id, level) {
    const gain = E.facilityGain(id, level);
    if (gain.slow) return `Semua kucing ${SLOW_WORD[id]} ${gain.slow}% lebih lambat dari sekarang`;
    return `Semua kucing lebih bahagia, tamu bayar ${gain.pay}% lebih banyak`;
  }

  function roomUpgradeRow(room, compact = false) {
    const cost = E.roomUpgradeCost(room);
    const now = E.ROOM_LEVELS[room.level];
    const next = E.ROOM_LEVELS[room.level + 1];
    if (compact) {
      const action = next ? buyButton('upRoom', room.id, `Naik ke Lv ${room.level + 1}`, cost) : maxed;
      return `<div class="row suite" data-key="${room.id}">${miniRoom(roomPic(room), room.level, room.cat?.type, room.broken, look(room))}<b>${room.id} · Lv ${room.level}</b><small>${next ? `Bayaran +${E.roomGain(room.level)}%` : now.name}</small>${action}</div>`;
    }
    const text = next ? `Tamu bayar ${E.roomGain(room.level)}% lebih banyak` : 'Kamar terbaik di hotel ini';
    return `<div class="row" data-key="${room.id}"><div class="no">${room.id}<small>Lv ${room.level}</small></div><div class="body"><b>${(next || now).name}</b><span>${text}</span></div>${cost === null ? maxed : buyButton('upRoom', room.id, `Naik ke Lv ${room.level + 1}`, cost)}</div>`;
  }

  function facilityRow(floor) {
    const { facility: id, name } = E.floorList(state)[floor];
    if (!id) return `<div class="row">${facilityThumb(herePic(floor), 1)}<b>Lantai ${floor} · ${name}</b></div>`;
    const level = state.facilities[id];
    const cost = E.facilityCost(state, id);
    return `<div class="row" data-key="${id}">${facilityThumb(herePic(floor), level)}<div class="body"><b>Lantai ${floor} · ${name}</b><span>Lv ${level}</span><span>${cost === null ? facilityEffect(id, level) : facilityNext(id, level)}</span></div>${cost === null ? maxed : buyButton('upFacility', id, `Naik ke Lv ${level + 1}`, cost)}</div>`;
  }

  function floorCard() {
    const next = E.floorCost(state);
    if (!next) return '';
    const lock = state.hearts < next.hearts ? `Kurang ${fmt(next.hearts - state.hearts)} dari ${fmt(next.hearts)} hati` : '';
    return `<div class="next-floor" data-key="floor"><div class="row">${facilityThumb(herePic(state.floors + 1))}<div class="body"><b>Lantai ${state.floors + 1}: ${next.name}</b><span>2 kamar baru. ${facilityEffect(next.facility, 1)}</span><span>${lock ? `${fmt(state.hearts)} dari ${fmt(next.hearts)} hati, lalu ${fmt(next.cost)} koin` : `Hati cukup. ${fmt(Math.min(state.coins, next.cost))} dari ${fmt(next.cost)} koin`}</span><div class="bar"><i style="width:${percent(Math.min(1, lock ? state.hearts / next.hearts : state.coins / next.cost))}"></i></div></div></div>${buyButton('floor', '', `Bangun lantai ${state.floors + 1}`, next.cost, lock)}</div>`;
  }

  function buildFloorGroup(floor) {
    const rooms = state.rooms.filter((r) => r.floor === floor);
    return `<section class="build-group" data-key="level-${floor}">${facilityRow(floor)}<div class="pair">${rooms.map((r) => roomUpgradeRow(r, true)).join('')}</div></section>`;
  }

  function causeHTML(cause, room) {
    if (!cause.action) return `<p class="issue${cause.id === 'pulih' ? ' good' : ''}">${cause.text}.</p>`;
    const { act, need } = cause.action;
    const cost = act === 'upRoom' ? E.roomUpgradeCost(room) : 0;
    const off = cost > state.coins;
    const label = { care: need && NEED_TEXT[need].act, upRoom: `Naik ke Lv ${room.level + 1}`, repair: 'Perbaiki', calm: 'Tenangkan' }[act];
    const why = cause.id === 'penakut' ? 'Rawat dia supaya lebih tenang.' : off ? `Butuh ${fmt(cost)} koin untuk naik level.` : 'Kucing bahagia bayar lebih banyak.';
    return `<div class="issue"><p><b>${cause.text}.</b> ${why}</p><button class="btn${off ? ' off' : ''}" data-act="${act}" data-id="${room.id}"${need ? ` data-need="${need}"` : ''}${off ? ' aria-disabled="true"' : ''}>${label}</button></div>`;
  }

  /** Keterangan main tanpa internet, hanya di alamat web yang gamenya sudah tersimpan utuh (lihat offline.js). */
  function offlineRow() {
    const o = window.Offline;
    if (!o || !o.ready) return '';
    if (o.fresh) return '<div class="row"><div class="body"><b>Versi baru sudah siap</b><span>Terpasang sendiri setelah menu ini ditutup</span></div></div>';
    return `<div class="row"><div class="body"><b>Siap tanpa internet</b><span>${o.installed ? 'Game tersimpan di perangkat ini' : 'Supaya mudah dibuka, pasang dari menu browser: Instal aplikasi atau Tambah ke Layar Utama. Di iPhone, bawa progresmu dengan Pindahkan.'}</span></div></div>`;
  }

  const tosWaiting = () => (state.guide ? [] : Akun.tos().filter((x) => E.fishReady(state, x[0], x[1], 'tos')));
  // Kucing teman yang mampir: satu teman sehari, bergiliran, hanya kalau ada internet.
  const VISIT = { after: 20e3 }; // milidetik setelah game dibuka
  function visitor() {
    if (clock() < VISIT.after || state.guide || selected !== null || E.atBranch(state) || navigator.onLine === false || Akun.sudahTos() || state.tosDay >= Akun.hari()) return null;
    const list = pals();
    return list.length ? list[Akun.hari() % list.length] : null;
  }
  const visitorHTML = () => {
    const x = visitor();
    return x ? `<button class="mampir" data-key="mampir${x.nama}" data-act="tos" data-id="${x.nama}" aria-label="Tos dengan kucing ${x.nama}"><span class="papan-nama"><b class="own">${x.nama}</b><span>Kucingnya mampir!</span></span>${petSVG({ look: E.petLook(x.rupa) }, { mood: 'happy' })}${art('ransel', 'ransel')}</button>` : '';
  };
  const COMIC_PLACE = { kota: 'Kota', pantai: 'Pantai', gunung: 'Gunung' };
  /** Bab sesudah id yang sudah bisa dibaca, atau kosong. */
  const nextComic = (id) => { const c = E.COMICS[E.COMICS.findIndex((x) => x.id === id) + 1]; return c && E.comicOpen(state, c.id) ? c.id : ''; };
  const SHEETS = {
    bangun() {
      const floors = Array.from({ length: state.floors }, (_, i) => buildFloorGroup(i + 1));
      return ['Bangun', floorCard() + floors.join('') + (E.floorCost(state) ? '' : (branchHere() ? `<p>${PLACES[state.place].full}</p>` : '<p>Menara sudah setinggi 5 lantai. Satpol PP mulai melirik.</p>'))];
    },

    staf() {
      const wage = E.totalWage(state);
      let html = `<p>${wage ? `Total gaji ${fmt(wage)} koin per menit. Kalau kas kurang, staf istirahat dulu lalu kerja lagi sendiri.` : 'Staf bekerja otomatis dan digaji tiap menit. Mengajak main tetap tugasmu.'}</p>`;
      E.STAFF_IDS.forEach((id) => {
        const info = E.STAFF[id];
        const m = state.staff[id];
        const cost = E.staffCost(state, id);
        const lock = E.grown(state) < info.floor ? `Butuh lantai ${info.floor}` : '';
        const speed = (level) => `${decimal.format(E.STAFF_INTERVAL[level])} detik/kamar<br>Gaji ${fmt(E.staffWage(id, level))}/menit`;
        const status = m.level
          ? `<span>${speed(m.level)}</span>${m.level < E.MAX_STAFF_LEVEL ? `<span class="upnext">Lv ${m.level + 1}: ${speed(m.level + 1)}</span>` : ''}${m.resting ? '<span><b>Istirahat, gaji belum terbayar</b></span>' : ''}`
          : `<span>${speed(1)}</span>`;
        html += `<div class="row staff-row" data-key="${id}"><div class="portrait">${catSVG(STAFF_CAT[id], { mood: m.resting ? 'meh' : 'ok', pose: m.resting ? 'sleep' : 'sit', hat: id })}</div><div class="body"><b>${info.name}</b>${pips(m.level, E.MAX_STAFF_LEVEL)}<span>${info.job}</span>${status}</div>${cost === null ? maxed : buyButton('hire', id, m.level ? `Latih ke Lv ${m.level + 1}` : `Rekrut<span class="sr"> ${info.name}</span>`, cost, lock)}</div>`;
      });
      return ['Staf', html];
    },

    album: (id) => (ALBUM[id] ? [ALBUM[id].title, prizeBanner(id) + ALBUM[id].body(), sheet.fromMenu ? TO_MENU : { act: 'album', label: 'Kembali ke isi album' }] : albumIndex()),

    friend: (name) => friendSheet(name),

    lepas(name) {
      const r = state.regulars.find((x) => x.name === name);
      return [`Lepas ${name}?`, `<p>Dia tidak datang lagi sebagai langganan, dan keakraban <b>${E.bondOf(r).name}</b> dengannya hilang. Tempatnya bisa diisi langganan baru.</p><div class="actions"><button class="btn plain" data-act="sheet" data-id="friend" data-arg="${name}">Tidak jadi</button><button class="btn red" data-act="release" data-id="${name}">Lepas ${name}</button></div>`];
    },

    hias: (id) => decorSheet(id),

    /** Semua yang tidak punya tab sendiri: minigame, cabang, petak harian, lalu akun dan versi. */
    lain() {
      const left = E.gamesPaid(state);
      const peek = E.GAMES.slice(-4).map((g) => `<i class="play-${g.id}">${art('gamecard', 'gamecard', g.id)}</i>`).join('');
      const fresh = E.newComics(state);
      const read = Object.keys(state.comics).length;
      const comic = `<button class="komik-kartu${fresh.length ? ' ready' : ''}" data-key="komik" data-act="sheet" data-id="komik">${art('k-cover', 'sampul', (fresh[0] || E.COMICS.filter((c) => state.comics[c.id]).pop() || E.COMICS[0]).id)}<b>Komik</b><small>${fresh.length ? 'Bab baru!' : `${read} dari ${E.COMICS.length} bab`}</small></button>`;
      const arcade = `<button class="arcade" data-key="mini" data-act="sheet" data-id="mini"><span class="peek" aria-hidden="true">${peek}</span><b>Minigame</b><small>${left ? `${left} kali berhadiah` : 'Kejar rekormu'}</small></button>`;
      return ['Menu', `<div class="menu-rapi" data-key="menu"><section class="menu-part games" data-key="games">${arcade}${comic}</section>${menuGroups()}</div>`];
    },

    /** Komik hotel: semua bab per hotel, dan foto N yang makin utuh. */
    komik() {
      const parts = E.photoParts(state);
      const all = E.COMICS.filter((c) => c.photo).length;
      const row = (c, i) => {
        const open = E.comicOpen(state, c.id);
        const place = c.place === 'kota' ? '' : E.BRANCHES[c.place].name;
        const need = c.at > 1 && (!place || E.owns(state, c.place)) ? `Terbuka di lantai ${c.at}` : `Terbuka setelah ${place} dibuka`;
        return `<li data-key="${c.id}"><button class="bab${open ? '' : ' shut'}" data-act="bab" data-id="${c.id}"${open ? '' : ' aria-disabled="true"'}>${art('k-cover', 'sampul', c.id)}<span><b>${i + 1}. <span>${c.name}</span></b>${open ? '' : `<small>${need}</small>`}</span>${!open ? icon('kunci') : state.comics[c.id] ? `<span class="tamat">${icon('centang')} Dibaca</span>` : '<i class="new">Baru</i>'}</button></li>`;
      };
      return ['Komik hotel', `<div class="foto-n" data-key="foto">${art('foto', 'foton', String(parts))}<div><b>${parts < all ? 'Foto milik N' : 'Foto Nenek'}</b>${parts < all ? `${parts} dari ${all} potongan ketemu` : 'Sudah utuh lagi!'}<span class="bits" aria-hidden="true">${Array.from({ length: all }, (_, i) => `<i${i < parts ? ' class="on"' : ''}></i>`).join('')}</span></div></div>`
        + E.PLACE_IDS.map((place) => `<h3 class="bagian">${COMIC_PLACE[place]}</h3><ul class="bab-list">${E.COMICS.filter((c) => c.place === place).map(row).join('')}</ul>`).join(''), TO_MENU];
    },

    /** Satu bab, sehalaman penuh. */
    bab(id) {
      const c = E.COMICS.find((x) => x.id === id);
      const lines = Komik.NASKAH[id];
      const panel = (i, cls) => `<div class="${cls}">${art('art', 'komik', `${id}-${i + 1}`)}${lines[i].map((x, n) => (n % 2 ? '' : `<div class="${x}">${lines[i][n + 1]}</div>`)).join('')}</div>`;
      const next = nextComic(id);
      const last = E.COMICS[E.COMICS.length - 1].id === id;
      return [`<small>${COMIC_PLACE[c.place]} • Bab ${id.slice(-1)}</small>${c.name}`, `<div class="komik km-${id}" data-key="bab${id}"><div class="k-comic">${panel(0, 'k-frame')}<div class="k-pair">${panel(1, 'k-panel')}${panel(2, 'k-panel')}</div>${panel(3, 'k-frame')}</div>
        <div class="k-foot"><button class="k-list" data-act="sheet" data-id="komik">${icon('kiri')}Daftar</button>${sheet.gain ? `<span class="gain">${icon('heart')} +${sheet.gain}</span>` : ''}<button class="btn" data-act="${next ? 'bab' : 'sheet'}" data-id="${next || 'komik'}">${next ? 'Lanjut' : last ? 'Tamat' : 'Selesai'}</button></div></div>`];
    },

    /** Surat dari pengelola game. */
    surat() {
      const list = letters();
      return ['Kotak Surat', list.length ? `<div class="letters">${list.map(letterHTML).join('')}</div>` : `<div class="no-letter">${icon('amplop')}<p>Belum ada surat.</p></div>`, TO_MENU];
    },

    /** Teman: ikan titipan, ajakan yang masuk, daftar teman, lalu cara mengajak. */
    teman() {
      const card = `<button class="mailbox" data-key="pamer" data-act="sheet" data-id="pamer"><span class="art">${icon('pamer')}</span><b>Kartu pamer</b><small>Kirim gambar hotelmu ke teman</small>${icon('kanan')}</button>`;
      const pesan = `<p class="akun-pesan" role="alert">${sheet.pesan || ''}</p>`;
      const me = Akun.siapa();
      if (!me) return ['Teman', `<div class="saran-usai">${duoCat()}<h3>Main ke hotel teman, yuk!</h3><p>Buat akun dulu supaya temanmu bisa menemukanmu.</p></div>${sheet.pesan ? pesan : ''}<div class="pair-btn"><button class="btn plain" data-act="akun" data-id="masuk">Masuk</button><button class="btn" data-act="akun" data-id="daftar">Buat akun</button></div>${card}`, TO_MENU];
      const all = Akun.teman();
      if (!all) return ['Teman', `${sheet.pesan ? `${pesan}<div class="pair-btn"><button class="btn" data-act="teman">Coba lagi</button></div>` : '<p class="note">Memuat...</p>'}${card}`, TO_MENU];
      const by = (status) => all.filter((x) => x.status === status);
      const fish = fishWaiting();
      const names = fish.map(([n]) => (all.find((x) => x.nama.toLowerCase() === n) || { nama: n }).nama);
      const gift = fish.length ? `<section class="letter ready ikan-datang" data-key="ikan"><header><span class="art">${icon('ikan')}</span><div><b>${fish.length} ikan titipan</b><small>Dari <span class="own">${names.slice(0, 2).join(', ')}</span>${names.length > 2 ? ` dan ${names.length - 2} teman lagi` : ''}</small></div><button class="btn" data-act="ikanAmbil">Ambil ${icon('heart')} ${fish.length * E.FISH.hearts}</button></header></section>` : '';
      const five = tosWaiting();
      const hi = five.map(([n]) => (all.find((x) => x.nama.toLowerCase() === n) || { nama: n }).nama);
      const tos = five.length ? `<section class="letter ready ikan-datang" data-key="tos"><header><span class="art">${icon('tapak')}</span><div><b>Kucingmu diajak tos!</b><small>Dari <span class="own">${hi.slice(0, 2).join(', ')}</span>${hi.length > 2 ? ` dan ${hi.length - 2} teman lagi` : ''}</small></div><button class="btn" data-act="tosAmbil">Ambil ${icon('heart')} ${five.length * E.FISH.hearts}</button></header></section>` : '';
      const ask = by('m').map((x) => `<li class="teman ajakan" data-key="m${x.nama}"><div class="who"><b class="own">${x.nama}</b><small>Mau berteman denganmu</small></div><button class="btn plain" data-act="temanTolak" data-id="${x.nama}">Tolak</button><button class="btn" data-act="temanTerima" data-id="${x.nama}">Terima</button></li>`);
      const pals = by('y').map((x) => `<li class="teman" data-key="y${x.nama}"><button class="who" data-act="kunjung" data-id="${x.nama}"><span class="art">${petSVG({ look: E.petLook(x.rupa) }, { mood: 'happy', still: true })}</span><b class="own">${x.nama}</b><small>Level ${x.level}, ${x.lantai} lantai</small></button>${fishButton(x.nama, x.dititipi)}</li>`);
      const wait = by('k').map((x) => `<li class="teman" data-key="k${x.nama}"><div class="who"><b class="own">${x.nama}</b><small>Menunggu jawaban</small></div><button class="btn plain" data-act="temanTolak" data-id="${x.nama}">Batal</button></li>`);
      const none = !pals.length && !ask.length ? `<div class="saran-usai kecil">${duoCat()}<p>Belum ada teman. Ajak yang juga main Menara Meong!</p></div>` : '';
      return ['Teman', `${gift}${tos}${ask.length ? `<ul class="teman-list">${ask.join('')}</ul>` : ''}${none}${pals.length ? `<ul class="teman-list">${pals.join('')}</ul>` : ''}
        <section class="ajak-teman" data-key="ajak"><h3>Ajak teman</h3><div class="field"><input id="teman-nama" type="text" maxlength="16" placeholder="Nickname temanmu" aria-label="Nickname temanmu" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="send"><button class="btn${sheet.sibuk ? ' off' : ''}" data-act="temanAjak">Ajak</button></div>${pesan}
        ${sheet.link ? `<input class="code" id="teman-link" readonly value="${inviteLink(me.nama)}" aria-label="Link ajakan">` : ''}<button class="btn plain link-ajak" data-act="temanLink">${navigator.share ? 'Bagikan link ajakan' : 'Salin link ajakan'}</button></section>
        ${wait.length ? `<h3>Sudah diajak</h3><ul class="teman-list">${wait.join('')}</ul>` : ''}${card}`, TO_MENU];
    },

    /** Hotel Kota milik teman, hanya untuk dilihat. */
    /** Malam Tahun Baru: hitung mundur dan kembang api. Tap langitnya untuk meluncurkan. */
    tahunbaru() {
      const x = E.newYear(waktu());
      if (!x) return ['Tahun Baru', '<p>Pestanya sudah selesai. Sampai jumpa tahun depan!</p>'];
      const gift = E.newYearGift(state, waktu());
      const last = x.phase === 'malam' && x.left <= 10e3;
      const count = x.phase === 'baru' ? `<div class="th-hitung baru"><b>${x.year}</b><span>Selamat Tahun Baru!</span></div>`
        : last ? `<div class="th-hitung akhir"><b data-key="${Math.ceil(x.left / 1e3)}">${Math.ceil(x.left / 1e3)}</b></div>`
          : `<div class="th-hitung"><span>Menuju ${x.year}</span><div class="th-kotak" role="timer">${sisaWaktu(x.left).map(([n, name]) => `<i><b>${n}</b><small>${name}</small></i>`).join('')}</div></div>`;
      const foot = gift ? `<p>${icon('coin')} ${fmt(x.year)}, ${icon('heart')} ${E.NEW_YEAR.hearts}, dan baju <b>${E.clothes(E.NEW_YEAR.wear)[1]}</b> untuk kucingmu.</p><div class="actions"><button class="btn" data-act="thHadiah">Ambil hadiah</button></div>`
        : x.phase === 'tunggu' ? `<div class="th-janji">${wearPic(E.NEW_YEAR.wear, { still: true })}<p><b>31 Desember ada hadiah!</b><span>Baju ${E.clothes(E.NEW_YEAR.wear)[1]}, koin, dan hati. Kembang apinya juga berubah jadi kucing, ikan, dan hati.</span></p></div>` : '';
      return ['Tahun Baru', `<div class="th" data-key="th"><div class="th-adegan">${art('th-malam', 'malam')}${art('th-penonton', 'penonton')}<span class="th-aku">${petSVG({ look: { ...petNow(), ...(E.clothesOpen(state, E.NEW_YEAR.wear) ? { baju: E.NEW_YEAR.wear } : {}) } }, { mood: 'happy' })}</span></div>${art('th-api', 'kosong')}${count}<button class="th-tap" data-act="thLuncur">Tap langit untuk kembang api</button></div><div class="th-kaki">${foot}</div>`];
    },

    kunjung(nama) {
      const back = { act: 'teman', id: '', label: 'Kembali ke Teman' };
      const h = sheet.hotel;
      if (!h) return ['Hotel teman', sheet.pesan ? `<p class="akun-pesan" role="alert">${sheet.pesan}</p>` : '<p class="note">Sedang jalan ke sana...</p>', back];
      const pic = h.wall[sheet.foto];
      if (pic) return ['Foto teman', `<div class="foto-hasil" data-key="besar">${fotoArt('polaroid', pic)}</div>`, { act: 'intipFoto', id: '', label: 'Kembali ke hotel teman' }];
      const floor = (n) => {
        const info = E.floorList(h)[n];
        const level = info.facility ? h.facilities[info.facility] : 0;
        const rooms = h.rooms.filter((r) => r.floor === n).map((r) => `<div class="room lv${r.level}" data-key="${r.id}">${roomArt(r.level, n, look(r))}${friendCat(r, ['sit', 'play', 'sleep'][(n + r.id.charCodeAt(1)) % 3])}${frontArt(r.level, false)}</div>`).join('');
        return `<div class="floor" data-key="f${n}"><div class="fac">${facilityArt(n, level || 1)}<span class="plate"><b>${n}</b> ${info.name}</span>${n === 1 && h.wall.length ? `<div class="bingkai">${fotoArt('bingkai', h.wall[h.wallTop])}</div>` : ''}${n === 1 && h.pet ? `<div class="mypet">${petSVG(h.pet, { mood: 'happy' })}</div>` : ''}</div>${rooms}</div>`;
      };
      return ['Hotel teman', `<div class="tuan"><span class="art">${petSVG(h.pet || { look: E.petLook({}) }, { mood: 'happy', still: true })}</span><div><b class="own">${nama}</b><small>Level ${h.level}, ${h.floors} lantai</small></div>${fishButton(nama, sheet.dititipi)}</div>
        <div class="hotel-teman">${art('roof', 'roof', '', h.names.kota || '')}${Array.from({ length: h.floors }, (_, i) => floor(h.floors - i)).join('')}</div>
        ${h.wall.length ? `<h3>Dinding foto</h3>${wallBoard(h.wall, h.wallTop, 'intipFoto')}` : ''}
        <button class="link akun-link" data-act="temanHapus" data-id="${nama}">${sheet.yakin ? 'Yakin? Tap sekali lagi' : 'Berhenti berteman'}</button>`, back];
    },

    /** Saran untuk pengelola game. id = terkirim sesudah berhasil. */
    saran(id) {
      if (id === 'terkirim') return ['Kirim saran', `<div class="saran-usai">${petSVG({ look: petNow() }, { mood: 'happy' })}<h3>Terima kasih!</h3><p>Saranmu sudah sampai. Kalau dibalas, suratnya masuk ke Kotak Surat.</p></div><div class="actions"><button class="btn" data-act="sheet" data-id="lain">Selesai</button></div>`, TO_MENU];
      const pesan = `<p class="akun-pesan" role="alert">${sheet.pesan || ''}</p>`;
      if (!Akun.siapa()) return ['Kirim saran', `<div class="saran-usai">${petSVG({ look: petNow() }, { mood: 'happy' })}<h3>Punya ide buat hotel ini?</h3><p>Buat akun dulu supaya balasannya bisa sampai ke kamu.</p></div>${sheet.pesan ? pesan : ''}<div class="actions"><button class="btn plain" data-act="akun" data-id="masuk">Masuk</button><button class="btn" data-act="akun" data-id="daftar">Buat akun</button></div>`, TO_MENU];
      const [, , , contoh] = SARAN.find((x) => x[0] === saranku.jenis);
      return ['Kirim saran', `<div class="saran-jenis" role="group" aria-label="Jenis saran">${SARAN.map(([jenis, gambar, nama]) => `<button data-act="saranJenis" data-id="${jenis}" aria-pressed="${jenis === saranku.jenis}">${icon(gambar)}<b>${nama}</b></button>`).join('')}</div>
        <label class="akun-isian" data-key="saran"><span class="saran-hitung">Ceritakan singkat saja<small>${saranku.isi.length}/300</small></span><textarea id="saran-isi" class="own" maxlength="300" rows="5" placeholder="${contoh}">${plain(saranku.isi)}</textarea></label>
        <p class="note">Versi game dan jenis HP ikut terkirim, supaya gampang diperiksa.</p>${pesan}
        <div class="actions"><button class="btn${sheet.sibuk ? ' off' : ''}" data-act="saranKirim">${sheet.sibuk ? 'Sebentar...' : 'Kirim'}</button></div>`, TO_MENU];
    },

    /** Semua minigame. Permainan baru cukup ditambah di GAMES (engine), halamannya memanjang sendiri. */
    mini() {
      const left = E.gamesPaid(state);
      const games = E.GAMES.map((g) => `<button class="play-card play-${g.id}" data-key="${g.id}" data-act="game" data-id="${g.id}" aria-label="Main ${g.name}. ${g.how}. ${state.games.best[g.id] ? `Rekor ${fmt(state.games.best[g.id])}` : 'Baru!'}"><span class="art">${art('gamecard', 'gamecard', g.id)}</span><b>${g.name}</b><span class="how">${g.how}</span><small>${state.games.best[g.id] ? `Rekor ${fmt(state.games.best[g.id])}` : 'Baru!'}</small>${rivalLine(g.id)}</button>`);
      return ['Minigame', `<p class="note arcade-note">${left ? `${icon('coin')} ${left} permainan lagi berhadiah hari ini` : 'Hadiah hari ini sudah habis. Besok ada lagi, rekornya tetap dihitung.'}</p>${rekorCard()}<div class="play-grid">${games.join('')}</div>`, TO_MENU];
    },

    /** Urutan rekor antar teman di satu permainan. */
    rekor(id) {
      const back = sheet.dari === 'lain' ? TO_MENU : { act: 'sheet', id: 'mini', label: 'Kembali ke Minigame' };
      const all = pals();
      if (!Akun.siapa() || (Akun.teman() && !all.length)) return ['Rekor teman', `<div class="saran-usai">${duoCat()}<h3>Belum ada lawannya</h3><p>Ajak teman dulu, lalu lihat siapa yang paling jago.</p></div><div class="actions"><button class="btn" data-act="teman">Ajak teman</button></div>`, back];
      const game = E.GAMES.find((g) => g.id === id);
      const chips = `<div class="rekor-pilih" role="group" aria-label="Pilih permainan">${E.GAMES.map((g) => `<button class="play-${g.id}" data-act="rekor" data-id="${g.id}" aria-pressed="${g.id === id}" aria-label="${g.name}">${art('gamecard', 'gamecard', g.id)}</button>`).join('')}</div>`;
      if (!Akun.teman()) return ['Rekor teman', `${chips}${sheet.pesan ? `<p class="akun-pesan" role="alert">${sheet.pesan}</p>` : '<p class="note">Memuat...</p>'}`, back];
      const list = board(id);
      const rows = list.map((x, i) => `<li class="teman${x.me ? ' aku' : ''}" data-key="${x.me ? 'aku' : 'y' + x.nama}"><b class="urut${x.score && i < 3 ? ` juara${i + 1}` : ''}">${x.score ? i + 1 : '-'}</b><span class="art">${petSVG({ look: x.look }, { mood: 'happy', still: true })}</span><b class="nama${x.me ? '' : ' own'}">${x.me ? 'Kamu' : x.nama}</b><span class="nilai">${x.score ? `<b>${fmt(x.score)}</b> ${game.unit}` : 'Belum main'}</span></li>`);
      return ['Rekor teman', `${chips}<h3 class="rekor-judul">${game.name}</h3><ol class="teman-list papan">${rows.join('')}</ol><div class="actions"><button class="btn" data-act="game" data-id="${id}">Main</button></div>`, back];
    },

    level() {
      const info = E.levelInfo(state);
      const list = E.PET_LOOK.baju.list.filter((x) => x[3]).map(([id, name, , at]) => `<div class="tile wear${at > info.level ? ' locked' : ''}" data-key="${id}">${catSVG(E.petType({ ...petNow(), baju: id }), { still: true })}<b>${name}</b><small>${at > info.level ? `Level ${at}` : 'Punyamu'}</small></div>`);
      return ['Level', `<div class="lv-head"><span class="lv-big">${art('lv', 'badge', info.tier)}<b>${info.level}</b></span><div><h3>${info.title}</h3><span class="bar"><i style="width:${percent(info.part)}"></i></span><small>${info.top ? 'Level tertinggi!' : `${fmt(info.have)} dari ${fmt(info.need)} XP ke Level ${info.level + 1}`}</small></div></div>
        <p class="note">XP datang sendiri dari merawat tamu, memulangkan mereka bahagia, dan menemukan hal baru.</p><h3>Baju untuk kucingmu</h3><div class="tiles wears">${list.join('')}</div>`];
    },

    kucingku() {
      const draft = petDraft();
      const pal = sheet.who === 'pal';
      const mine = pal ? state.pal : state.pet;
      const hint = pal ? (mine ? `Teman ${state.pet.name}` : `Elusan harian jadi +${E.PET.hearts + E.PAL.hearts} hati`) : mine ? `Sudah dielus ${fmt(mine.pats)} hari` : `Dielus sekali sehari, +${E.PET.hearts} hati`;
      const part = sheet.slot || E.PET_PARTS[0];
      const options = E.PET_LOOK[part].list.map(([id, name, color, at, card, album, event]) => {
        const lock = part === 'baju' && !E.clothesOpen(state, id);
        const on = draft.look[part] === id;
        const pic = color ? `<i class="swatch" style="background:${color}"></i>` : catSVG(E.petType({ ...draft.look, [part]: id }), { still: true });
        return `<button class="tile${on ? ' on' : ''}${lock ? ' locked' : ''}" data-key="${part}${id}" data-act="petLook" data-id="${id}" aria-pressed="${on}"${lock ? ' aria-disabled="true"' : ''}>${pic}<b>${lock ? `${icon('kunci')} ${event ? event : album ? 'Album' : card ? `Kartu ${card}` : `Lv ${at}`}` : name}</b></button>`;
      });
      return ['Kucingku', `${state.pet ? segment('petWho', [['pet', state.pet.name], ['pal', state.pal ? state.pal.name : E.palOpen(state) ? 'Tambah teman' : `Teman, Level ${E.PAL.level}`]], pal ? 'pal' : 'pet') : ''}<div class="pet-head"><div class="pet-pic">${catSVG(E.petType(draft.look), { mood: 'happy' })}</div><div class="pet-name"><label for="pet-name">Namanya</label><div class="field"><input id="pet-name" type="text" maxlength="${E.PET.letters}" value="${draft.name}" autocomplete="off" spellcheck="false" enterkeyhint="done"><button class="btn plain" data-act="petName" aria-label="Acak nama">Acak</button></div><small>${hint}</small></div></div>`
        + segment('petPart', E.PET_PARTS.map((id) => [id, E.PET_LOOK[id].name]), part)
        + `<div class="tiles looks">${options.join('')}</div><div class="actions"><button class="btn" data-act="adopt">${mine ? 'Simpan' : 'Bawa pulang'}</button></div>`, TO_MENU];
    },

    nama() {
      const { place } = state;
      return ['Nama hotel', `<div class="sign-pic">${art('roof', 'roof', branchHere(), sheet.draft === undefined ? ownName(place) : sheet.draft)}</div>
        <div class="field"><input id="hotel-name" type="text" maxlength="${E.HOTEL_LETTERS}" value="${ownName(place)}" placeholder="${branchHere() ? E.BRANCHES[place].name : 'Menara Meong'}" aria-label="Nama hotel" autocomplete="off" spellcheck="false" enterkeyhint="done"><button class="btn plain" data-act="hotelIdea">Ide nama</button></div>
        <p class="note">Paling panjang ${E.HOTEL_LETTERS} huruf. Kosongkan untuk kembali ke nama asli.</p>
        <div class="actions"><button class="btn" data-act="rename">Pasang papan</button></div>`];
    },

    pamer(from) {
      return ['Kartu pamer', `<div class="share-pic">${shareCard ? `<img src="${shareCard.url}" alt="Kartu pamer ${hotelTitle(state.place)}">` : `<p>${shareFail ? 'Gambarnya gagal dibuat. Coba buka lagi.' : 'Menggambar hotelmu...'}</p>`}</div>
        <div class="actions"><button class="btn plain" data-act="sheet" data-id="nama">Ganti nama</button><button class="btn${shareCard ? '' : ' off'}" data-act="share"${shareCard ? '' : ' aria-disabled="true"'}>${canShare() ? 'Bagikan' : 'Simpan gambar'}</button></div>`, Akun.ada && from !== 'lain' ? { act: 'teman', id: '', label: 'Kembali ke Teman' } : TO_MENU];
    },

    /** Dinding foto. sheet.pilih = foto yang sedang diatur, sheet.ganti = foto baru yang menunggu tempat karena dindingnya penuh. */
    dinding() {
      const { wall, wallTop } = state;
      const p = wall[sheet.pilih];
      if (p) {
        const back = { act: 'fotoPilih', id: '', label: 'Kembali ke Dinding foto' };
        if (sheet.turun) return ['Turunkan foto?', `<div class="foto-hasil kecil" data-key="besar">${fotoArt('polaroid', p)}</div><p class="note tengah">Foto ini akan hilang dari dinding.</p><div class="actions"><button class="btn plain" data-act="fotoTurun" data-id="ya">Turunkan</button><button class="btn" data-act="fotoTurun" data-id="batal">Batal</button></div>`, back];
        return ['Atur foto', `<div class="foto-hasil b-${photoShape}" data-key="besar${photoShape}">${photoShape === 'polaroid' ? fotoArt('polaroid', p) : photo ? `<img src="${photo.url}" alt="Foto ${fotoWho(p)}">` : `<p>${photoFail ? 'Fotonya gagal dibuat. Coba jepret lagi.' : 'Mencetak foto...'}</p>`}</div>
          <div class="actions">${sheet.pilih === wallTop ? `<p class="favorit">${icon('bintang')} Terpajang di lobi</p>` : `<button class="btn" data-act="fotoStar">${icon('bintang')} Jadikan favorit</button>`}</div>
          ${photoButtons()}
          <button class="btn plain foto-lagi" data-act="fotoTurun">Turunkan foto</button>`, back];
      }
      if (sheet.ganti) return ['Dinding penuh', `<p class="note tengah">Tap foto lama yang mau diganti.</p>${wallBoard(wall, wallTop, 'fotoGanti')}<div class="actions"><button class="btn plain" data-act="fotoPilih" data-id="">Tidak jadi</button></div>`, { act: 'sheet', id: 'studio', label: 'Kembali ke Studio foto' }];
      return ['Dinding foto', `<div class="lobi-info">${wall.length ? fotoArt('bingkai', wall[wallTop]) : icon('kamera')}<p>${wall.length ? `Foto favorit tampil di lobi.${Akun.ada ? ' Teman bisa melihat semua fotonya.' : ''}` : 'Foto pertamamu akan tampil di lobi.'}</p><b>${wall.length}/${E.WALL.max}</b></div>
        ${wallBoard(wall, wallTop, 'fotoPilih', true)}<p class="note tengah">${wall.length ? 'Tap foto untuk menjadikannya favorit atau menurunkannya.' : 'Dindingnya masih kosong. Foto dulu, yuk!'}</p>
        <div class="actions"><button class="btn" data-act="studioDari">${icon('kamera')} Foto baru</button></div>`, { act: 'sheet', id: 'studio', label: 'Kembali ke Studio foto' }];
    },

    /** Studio foto: Kucingku sendirian, atau bareng temannya dan kucing teman pemain. */
    studio() {
      const f = studioNow();
      const pet = { name: state.pet.name, type: E.petType(state.pet.look) };
      if (sheet.jepret) {
        return ['Hasil foto', `<div class="foto-hasil b-${photoShape}" data-key="hasil">${photo ? `<img src="${photo.url}" alt="Foto ${f.mates[f.b] ? `${pet.name} dan ${f.mates[f.b].name}` : pet.name}">` : `<p>${photoFail ? 'Fotonya gagal dibuat. Coba jepret lagi.' : 'Mencetak foto...'}</p>`}</div>
          <button class="btn${photo && !sheet.pajang ? '' : ' plain'} foto-pajang" data-act="fotoPajang"${photo ? '' : ' aria-disabled="true"'}>${icon('kamera')} ${sheet.pajang ? 'Lihat dinding foto' : 'Pajang di dinding'}</button>
          ${photoButtons()}
          <button class="btn plain foto-lagi" data-act="fotoLagi">Foto lagi</button>`, TO_MENU];
      }
      const mate = f.mates[f.b];
      const pose = (i) => art('duo', 'pasangan', String(i), pet.type, mate ? mate.type : '');
      const tile = (part, i, on, pic, label, name = '') => `<button class="tile${on ? ' on' : ''}" data-key="${part}${i}" data-act="foto" data-id="${part}${i}" aria-pressed="${on}" aria-label="${label}">${pic}${name}</button>`;
      const head = (title, text) => `<h3 class="foto-judul"><span>${title}</span><small>${text}</small></h3>`;
      return ['Studio foto', `${state.wall.length ? `<button class="ke-dinding" data-key="kedinding" data-act="dinding">${fotoArt('bingkai', state.wall[state.wallTop])}<b>Dinding foto</b><small>${state.wall.length}/${E.WALL.max}</small>${icon('kanan')}</button>` : ''}<div class="foto-bingkai" data-key="bingkai">${art('latar', 'latar', PHOTO.latar[f.a][0])}${pose(f.k)}</div>
        ${head('Bareng siapa?', mate ? `<span class="own">${pet.name}</span> dan <span class="own">${mate.name}</span>` : `<span class="own">${pet.name}</span> sendiri`)}<div class="foto-baris">${f.mates.map((m, i) => tile('b', i, i === f.b, catSVG(m ? m.type : pet.type, { mood: 'happy', still: true }), m ? `Bareng ${m.name}` : 'Foto sendiri', `<b${m ? ' class="own"' : ''}>${m ? m.name : 'Sendiri'}</b>`)).join('')}${f.mates.length < 2 ? `<button class="tile ajak" data-key="ajak" data-act="${Akun.ada ? 'teman' : 'sheet'}" data-id="${Akun.ada ? '' : 'kucingku'}"><b>Ajak teman</b><small>Kucingnya ikut difoto</small></button>` : ''}</div>
        ${head('Latar', PHOTO.latar[f.a][1])}<div class="foto-baris latar">${PHOTO.latar.map(([id, name], i) => tile('a', i, i === f.a, art('latar', 'latar', id), name)).join('')}</div>
        ${head('Pose', PHOTO.pose[f.k])}<div class="foto-baris pose">${PHOTO.pose.map((name, i) => tile('k', i, i === f.k, pose(i), name)).join('')}</div>
        <div class="foto-kaki"><button class="btn" data-act="jepret">${icon('kamera')} Jepret!</button></div>`, TO_MENU];
    },

    /** Pindah hotel: cukup satu tap, dan yang ditinggal selalu aman. */
    cabang() {
      const next = E.nextBranch(state);
      const need = { floors: () => 'Lantai Hotel Kota', after: (n) => `Lantai ${E.BRANCHES[n.at].name}`, hearts: () => 'Hati terkumpul' };
      const row = (place) => {
        const on = place === state.place;
        const mine = E.owns(state, place);
        const jar = mine && !on ? Math.floor(state.others[place].jar) : 0;
        const left = on || !mine ? '' : `<button class="jar-btn${jar ? '' : ' empty'}" data-act="jar" data-id="${place}"${jar ? '' : ' aria-disabled="true"'}>${art('jar', 'jar', jar ? 1 : '')}<span><b>${fmt(jar)} koin</b><small>${jar ? 'Tap untuk ambil' : 'Celengan kosong'}</small></span></button>`;
        const guard = on || !mine ? '' : state.guards[place]
          ? `<p class="jaga ada">${guardPic()}<span><b>Dijaga</b>+${fmt(Math.floor(E.jarRate(state, place) * 3600))} koin per jam, muat ${E.GUARD.cap / 3600} jam</span></p>`
          : `<div class="jaga">${guardPic()}<span><b>+${fmt(Math.floor(E.jarRate(state, place) * 3600))} koin per jam</b>Dijaga: ${E.GUARD.rate} kali lebih cepat, muat ${E.GUARD.cap / 3600} jam</span>${buyButton('guard', place, 'Bayar penjaga', E.GUARD.cost[place])}</div>`;
        const text = on ? '<p class="here">Kamu di sini</p>' : mine ? '' : `<ul class="needs">${E.branchNeeds(state, place).map((n) => `<li${n.ok ? ' class="ok"' : ''}>${icon(n.ok ? 'centang' : 'kunci')}<span>${need[n.id](n)}</span><b>${fmt(n.have)}/${fmt(n.need)}</b></li>`).join('')}</ul>`;
        return `<section class="branch${on ? ' on' : ''}" data-key="${place}">${branchArt(place)}<h3>${hotelName(place)}</h3>${mine ? '' : `<p class="pitch">${PLACES[place].pitch}</p>`}<div class="foot">${text}${left}${on ? '' : mine ? `<button class="btn" data-act="visit" data-id="${place}">Kunjungi</button>` : buyButton('visit', place, 'Buka cabang', E.BRANCHES[place].cost, E.branchOpen(state, place) ? '' : 'Lengkapi syaratnya dulu')}</div>${guard}</section>`;
      };
      const places = E.PLACE_IDS.filter((id) => E.owns(state, id));
      if (next) places[branchNew() ? 'unshift' : 'push'](next); // yang siap dibuka langsung terlihat paling atas
      return ['Pindah hotel', `<p class="note">${myBranches().length ? 'Hotel yang ditinggal berhenti sebentar. Kucingnya aman, dan celengannya terus terisi.' : 'Cabang dibayar sekali, lalu milikmu selamanya.'}</p>${places.map(row).join('')}`, TO_MENU];
    },

    kamarhias() {
      return ['Hias kamar', `<p class="note">Pilih kamar yang mau dihias.</p><div class="tiles rooms">${state.rooms.map((r) => `<button class="tile" data-key="${r.id}" data-act="hiasDari" data-id="${r.id}">${miniRoom(roomPic(r), r.level, r.cat && !r.cat.away ? r.cat.type : null, r.broken, look(r))}<b>Kamar ${r.id}<small>${E.roomDecor(r).length} dari ${E.SLOT_IDS.length} hiasan</small></b></button>`).join('')}</div>`, TO_MENU];
    },

    misi() {
      const m = E.currentMission(state);
      let html = `<div class="next-floor"><div class="row"><div class="body"><b>${m.text}</b><span>${fmt(m.progress)} dari ${m.goal}. Hadiah ${fmt(m.reward)} koin.</span><div class="bar"><i style="width:${percent(m.progress / m.goal)}"></i></div></div></div>${m.done ? `<button class="btn" data-act="claim"><span>Ambil ${fmt(m.reward)} koin</span></button>` : ''}</div>`;
      const upcoming = [1, 2, 3].map((i) => E.MISSIONS[m.index + i]).filter(Boolean);
      if (upcoming.length) html += '<h3>Setelah ini</h3>' + upcoming.map((n, i) => `<div class="quest" data-key="quest-${m.index + i + 1}">${n.text}<b>${icon('coin')} ${fmt(n.reward)} koin</b></div>`).join('');
      const stats = [
        ['served', 'tapak', 'Tamu pulang'], ['happy', 'heart', 'Tamu bahagia'],
        ['cared', 'makan', 'Kali merawat'], ['earned', 'coin', 'Total koin'],
      ];
      html += '<h3>Catatan hotel</h3><div class="pair">' + stats.map(([key, pic, label]) => `<div class="stat" data-key="${key}">${icon(pic)}<strong>${fmt(state.stats[key])}</strong>${label}</div>`).join('') + '</div>';
      return ['Misi', html];
    },

    room(id) {
      const room = E.getRoom(state, id);
      const cat = room.cat;
      let html = '';
      if (room.broken) html += `<p class="issue">Kamar rusak. Tamu baru belum bisa masuk.</p><button class="btn red" style="width:100%" data-act="repair" data-id="${id}"><span>Perbaiki gratis</span><small>tap ${E.REPAIR_TAPS - room.repair} kali lagi</small></button>`;
      if (cat) {
        const trait = E.TRAITS[cat.trait];
        const face = E.moodFace(cat.mood);
        html += `<div class="cat-head">${catSVG(cat.type, { mood: face })}<div><p class="name">${cat.name}${E.regularOf(state, cat) ? ` ${paws(E.bondOf(E.regularOf(state, cat)).level)}` : ''}</p><p>${kindName(cat.type)}, mood <b>${MOOD_TEXT[face]}</b></p><p>${icon(cat.trait)} <b>${trait.name}.</b> ${trait.desc}</p><p>${cat.away ? 'Sedang kabur, cari di lantai lain' : `Pulang ${Math.ceil(cat.left)} detik lagi, bayar ${fmt(E.payout(state, room))}`}</p>${E.decorOpen(state) ? `<p>${icon('heart')} Suka <b>${E.getDecor(E.catType(cat.type).like).name}</b>${E.likedDecor(room, cat.type) ? ', ada di sini' : ''}</p>` : ''}</div></div>`;
        const cause = E.moodCause(state, room);
        if (cause) html += causeHTML(cause, room);
        if (!cat.away) {
          html += E.NEEDS.map((need) => {
            const value = Math.round(cat.needs[need]);
            const full = value > 92;
            return `<div class="need">${icon(need)}<div class="bar-wrap">${NEED_TEXT[need].label} ${value}%<div class="bar"><i class="${value < E.URGENT ? 'low' : ''}" style="width:${value}%"></i></div></div><button class="btn${full ? ' off' : ''}" data-act="care" data-id="${id}" data-need="${need}"${full ? ' aria-disabled="true"' : ''}>${full ? 'Masih penuh' : NEED_TEXT[need].act}</button></div>`;
          }).join('');
        }
      } else if (!room.broken) {
        html += state.queue.length ? '<h3>Taruh tamu di sini</h3>' : '<p>Kamar siap. Tamu berikutnya sebentar lagi sampai di lobi.</p>';
        html += state.queue.map((g) => `<div class="row" data-key="q${g.id}"><div style="width:50px;flex:none">${catSVG(g.type)}</div><div class="body"><b>${E.regularOf(state, g) ? icon('tapak') + ' ' : ''}${E.isHidden(state, g.type) ? kindName(g.type) : g.name + (g.name === kindName(g.type) ? '' : ', ' + kindName(g.type))}</b><span>${E.TRAITS[g.trait].name}, bayar ${fmt(E.guestPay(state, g))}</span></div><button class="btn" data-act="placeHere" data-id="${g.id}" data-room="${id}">Masukkan</button></div>`).join('');
      }
      if (E.decorOpen(state)) {
        const n = E.roomDecor(room).length;
        const sum = cat ? E.decorMood(room, cat.type) : n * E.DECOR_MOOD;
        html += `<div class="row deco" data-key="deco"><div class="no">${icon('hias')}</div><div class="body"><b>Dekorasi ${n}/${E.SLOT_IDS.length}</b><span>${n ? `Mood tamu di sini +${sum}` : 'Bikin tamu lebih bahagia'}</span></div><button class="btn plain" data-act="hias" data-id="${id}">Hias kamar</button></div>`;
      }
      html += dollPicker(room) + `<h3>${E.roomUpgradeCost(room) === null ? 'Kamar' : 'Naikkan kamar jadi'}</h3>` + roomUpgradeRow(room);
      return ['Kamar ' + id, html];
    },

    book: (id) => (BOOK[id] ? bookChapter(id) : bookList()),

    menu() {
      return ['Pengaturan', `<div class="row lang-row"><div class="body"><b>Bahasa</b></div>${segment('lang', [['id', 'Indonesia'], ['en', 'English']], Lang.on ? 'en' : 'id')}</div>
        <div class="row"><div class="body"><b>Buku Panduan</b><span>Semua penjelasan, dari dasar sampai fitur lanjutan</span></div><button class="btn" data-act="book">Buka buku</button></div>
        <div class="row"><div class="body"><b>Musik</b><span>${state.music ? 'Lagunya ikut waktu dan tempat' : 'Sedang mati'}</span></div><button class="btn plain" data-act="music">${state.music ? 'Matikan musik' : 'Nyalakan musik'}</button></div>
        <div class="row"><div class="body"><b>Efek suara</b><span>${state.mute ? 'Sedang mati' : 'Sedang menyala'}</span></div><button class="btn plain" data-act="mute">${state.mute ? 'Nyalakan efek' : 'Matikan efek'}</button></div>
        ${notifRow()}<div class="row"><div class="body"><b>Tips saat main</b><span>${state.tips ? 'Kartu singkat saat ada hal baru' : 'Sedang mati'}</span></div><button class="btn plain" data-act="tips">${state.tips ? 'Matikan tips' : 'Nyalakan tips'}</button></div>
        <div class="row"><div class="body"><b>Panduan awal</b><span>Mulai dari nol, semua tips juga muncul lagi. Hotelmu tetap aman.</span></div><button class="btn plain" data-act="replay">Ulangi panduan</button></div>
        <h3>Simpanan</h3>${akunRow()}<div class="row"><div class="body"><b>${saveOk ? 'Tersimpan otomatis' : 'Tidak bisa menyimpan'}</b><span>${saveOk ? 'Di browser perangkat ini' : 'Browser memblokir penyimpanan. Salin kodenya sebelum keluar.'}</span></div><button class="btn plain" data-act="sheet" data-id="pindah">Pindahkan</button></div>${offlineRow()}<div class="row"><div class="body"><b>Versi ${Kabar[0].versi}</b><span>${Kabar[0].nama}</span></div><button class="btn plain" data-act="sheet" data-id="versi">Riwayat versi</button></div>
        <div class="actions"><button class="btn plain" data-act="sheet" data-id="reset">Mulai dari awal</button></div>`];
    },

    notif() {
      const status = Notif.status();
      const pesan = `<p class="akun-pesan" role="alert">${sheet.pesan || ''}</p>`;
      const pic = `<div class="notif-pic">${Notif.GAMBAR.kabar}</div>`;
      const off = Notif.sibuk() ? ' off' : '';
      let isi;
      if (status === 'nyala') {
        const list = Notif.JENIS.map((id) => { const on = Notif.mau(id); const [name, text] = NOTIF_TEXT[id]; return `<button class="saklar" role="switch" aria-checked="${on}" data-key="${id}" data-act="notifJenis" data-id="${id}"><span><b>${name}</b><small>${text}</small></span><i></i></button>`; }).join('');
        isi = `<p class="note">Notifikasi menyala. Kabar otomatis paling banyak satu sehari, siang atau sore.</p><div class="saklar-list">${list}</div>${pesan}<div class="actions"><button class="btn plain${off}" data-act="notifMati">Matikan semua</button></div>`;
      } else if (status === 'pasang') {
        isi = `<p class="note">Di iPhone, game perlu dipasang dulu ke Layar Utama.</p><ol class="langkah">${NOTIF_IOS.map((text, i) => `<li>${Notif.GAMBAR['langkah' + (i + 1)]}<span>${text}</span></li>`).join('')}</ol><p class="note">Hotelmu tidak ikut pindah sendiri. ${Akun.siapa() ? 'Di game yang baru dipasang, masuk ke akunmu lagi.' : 'Buat akun dulu di sini, lalu masuk di game yang baru dipasang.'}</p>${Akun.siapa() ? '' : '<div class="actions"><button class="btn" data-act="akun" data-id="daftar">Buat akun</button></div>'}`;
      } else if (status === 'luar') isi = '<p>Browser di dalam aplikasi lain tidak bisa mengirim notifikasi. Buka menu di pojok layar, lalu pilih <b>Buka di browser</b>.</p>';
      else if (status === 'blokir') isi = '<p>Notifikasi game ini diblokir di browser. Buka <b>Setelan situs</b> di browser, pilih <b>Notifikasi</b>, lalu <b>Izinkan</b>. Sesudah itu buka gamenya lagi.</p>';
      else if (status === 'tidak') isi = '<p>Browser ini belum bisa menerima notifikasi. Coba buka gamenya di Chrome.</p>';
      else isi = `<p>Kamu dikabari kalau ada ikan dari teman, langganan ulang tahun, kucingmu kangen, atau surat baru. Tidak akan sering, dan bisa dimatikan kapan saja.</p>${pesan}<div class="actions"><button class="btn${off}" data-act="notifMau">${Notif.sibuk() ? 'Sebentar...' : 'Nyalakan notifikasi'}</button></div>`;
      return ['Notifikasi', pic + isi, { act: 'sheet', id: 'menu', label: 'Kembali ke Pengaturan' }];
    },

    /** Jejak semua versi. Dibuka dari Menu (from = 'lain') atau Pengaturan. */
    versi(from) {
      const list = Kabar.map((k, i) => `<li data-key="v${k.versi}"><div class="ver-head"><b>Versi ${k.versi}</b>${i ? '' : '<span class="prize">Terpasang</span>'}<small>${k.tanggal}</small></div><h3>${k.nama}<span class="kind ${k.jenis}">${k.jenis === 'besar' ? 'Update besar' : 'Perbaikan'}</span></h3>${freshList(k.isi)}</li>`);
      return ['Riwayat versi', `<div class="actions"><button class="btn" data-act="news">Lihat perkenalan versi ini</button></div><ol class="versions">${list.join('')}</ol>`, from === 'lain' ? TO_MENU : { act: 'sheet', id: 'menu', label: 'Kembali ke Pengaturan' }];
    },

    /** id: daftar, masuk, atau pulih. Kalau sudah masuk, isinya keterangan akun. */
    akun(id) {
      const isi = Akun.siapa();
      const pesan = `<p class="akun-pesan" role="alert">${sheet.pesan || ''}</p>`;
      const tombol = (act, arg, label) => `<button class="btn${sheet.sibuk ? ' off' : ''}" data-act="${act}" data-id="${arg}">${sheet.sibuk ? 'Sebentar...' : label}</button>`;
      const balik = { act: 'sheet', id: 'menu', label: 'Kembali ke Pengaturan' };
      if (isi && id === 'hapus') return ['Hapus akun?', `<p>Hotel yang tersimpan di akun <b class="own">${isi.nama}</b> akan dihapus dan tidak bisa dikembalikan. Hotel di perangkat ini tetap ada.</p>${sandiRow('Password', 'current-password')}${pesan}<div class="actions"><button class="btn plain" data-act="akun">Tidak jadi</button>${tombol('akunHapus', '', 'Hapus akun')}</div>`, { act: 'akun', id: '', label: 'Kembali ke Akun' }];
      if (isi && isi.blokir) return ['Akun diblokir', `<div class="akun-siapa">${catSVG(state.pet ? E.petType(state.pet.look) : 'oren', { mood: 'sad', still: true })}<div><b class="own">${isi.nama}</b><span>${sebabBlokir(isi.blokir)}</span></div></div>
          <p>Kamu tetap bisa main di perangkat ini. Selama diblokir, hotelmu tidak tersimpan ke akun, dan teman, ikan titipan, serta saran tidak bisa dipakai.</p>${pesan}
          <div class="actions"><button class="btn plain" data-act="akunKeluar">Keluar dari akun</button><button class="btn" data-act="close">Mengerti</button></div>`, balik];
      if (isi) {
        return ['Akun', `<div class="akun-siapa">${catSVG(state.pet ? E.petType(state.pet.look) : 'oren', { mood: 'happy', still: true })}<div><b class="own">${isi.nama}</b><span>${Akun.pilihan() ? 'Menunggu kamu memilih hotel' : isi.at ? `Terakhir tersimpan ${sejak(isi.at)}` : 'Belum tersimpan'}</span></div></div>
          <p>Hotelmu tersimpan otomatis ke akun ini. Di perangkat lain, masuk dengan nickname dan password yang sama.</p>${pesan}
          <div class="actions"><button class="btn plain" data-act="akunKeluar">Keluar</button>${tombol('akunSimpan', '', 'Simpan sekarang')}</div>${isi.admin ? '<a class="btn plain admin-link" href="admin.html">Panel admin</a>' : ''}<button class="link akun-link" data-act="akun" data-id="hapus">Hapus akun</button>`, balik];
      }
      const baru = id !== 'masuk' && id !== 'pulih';
      const pilih = segment('akunBagian', [['daftar', 'Buat akun'], ['masuk', 'Masuk']], baru ? 'daftar' : 'masuk');
      if (id === 'pulih') return ['Lupa password', `<p>Pakai kode pemulihan yang kamu simpan saat membuat akun, lalu buat password baru.</p>${namaRow()}
        <label class="akun-isian" data-key="kode"><span>Kode pemulihan</span><input id="akun-kode" type="text" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX"></label>${sandiRow('Password baru', 'new-password')}${pesan}
        <div class="actions"><button class="btn plain" data-act="akunBagian" data-id="masuk">Kembali</button>${tombol('akunKirim', 'pulih', 'Ganti password')}</div>`, balik];
      return ['Akun', `${pilih}<p>${baru ? 'Simpan hotelmu supaya tidak hilang dan bisa dibuka di perangkat lain. Tanpa email.' : 'Buka hotelmu di perangkat ini.'}</p>${namaRow()}${sandiRow('Password', baru ? 'new-password' : 'current-password')}${pesan}
        <div class="actions">${tombol('akunKirim', baru ? 'daftar' : 'masuk', baru ? 'Buat akun' : 'Masuk')}</div>${baru ? '' : '<button class="link akun-link" data-act="akunLupa">Lupa password?</button>'}`, balik];
    },

    akunKode(id) {
      return ['Simpan kode ini', `<p>Kalau lupa password, hanya kode ini yang bisa membuka akunmu. Tangkap layarnya atau salin ke catatan.</p>
        <input class="code akun-kode" id="akun-kode-baru" readonly value="${kodePulih}" aria-label="Kode pemulihan">
        <div class="actions"><button class="btn plain" data-act="akunSalin">Salin kode</button><button class="btn" data-act="akunSudah" data-id="${id}">Sudah saya simpan</button></div>`];
    },

    akunPilih() {
      const lain = hotelAkun();
      if (!lain) return ['Akun', '<p>Tidak ada yang perlu dipilih.</p><div class="actions"><button class="btn" data-act="close">Tutup</button></div>'];
      const kotak = (judul, s, saat, act, label) => `<div class="akun-hotel"><h3>${judul}</h3><b>Level ${s.level}, ${E.grown(s)} lantai</b><span>${fmt(s.coins)} koin, ${fmt(s.hearts)} hati</span><small>${saat}</small><button class="btn" data-act="${act}">${label}</button></div>`;
      return ['Pilih hotelmu', `<p>Hotel di akun dan di perangkat ini berbeda. Yang tidak dipilih akan diganti dan tidak bisa dikembalikan.</p><div class="akun-dua">${kotak('Di akun', lain, `Dimainkan ${sejak(Akun.pilihan().at)}`, 'akunPakai', 'Pakai yang ini')}${kotak('Di perangkat ini', state, 'Sedang dibuka', 'akunSini', 'Pakai yang ini')}</div>`];
    },

    pindah() {
      return ['Pindahkan progres', `<h3>1. Salin dari sini</h3><p>Kode ini berisi seluruh hotelmu.</p>
        <textarea class="code" id="code-out" readonly rows="3" aria-label="Kode hotelmu">${moveCode}</textarea><div class="actions"><button class="btn" data-act="copyCode">Salin kode</button></div>
        <h3>2. Tempel di perangkat baru</h3><p>Buka game di sana, masuk ke menu ini, lalu tempel kodenya.</p>
        <textarea class="code" id="code-in" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="MEONG2..." aria-label="Tempel kode hotel"></textarea><div class="actions"><button class="btn plain" data-act="checkCode">Periksa kode</button></div>`, { act: 'sheet', id: 'menu', label: 'Kembali ke Pengaturan' }];
    },

    timpa() {
      const line = (s) => `${E.grown(s)} lantai, ${branchNames(s)}${fmt(s.coins)} koin, ${fmt(s.hearts)} hati`;
      return ['Pakai hotel ini?', `<div class="row"><div class="body"><b>Dari kode</b><span>${line(incoming)}</span></div></div><div class="row"><div class="body"><b>Di perangkat ini</b><span>${line(state)}</span></div></div><p>Hotel di perangkat ini akan diganti dan tidak bisa dikembalikan.</p><div class="actions"><button class="btn plain" data-act="sheet" data-id="pindah">Tidak jadi</button><button class="btn red" data-act="useCode">Ganti hotel</button></div>`];
    },

    reset() {
      return ['Mulai dari awal?', `<p>${E.grown(state)} lantai, ${branchNames(state)}${fmt(state.coins)} koin, ${fmt(state.hearts)} hati, seluruh album, langganan, dan dekorasi akan dihapus.${Akun.siapa() ? ' Hotel di akunmu juga ikut mulai dari awal.' : ''} Ini tidak bisa dibatalkan.</p><div class="actions"><button class="btn plain" data-act="close">Tidak jadi</button><button class="btn red" data-act="reset">Hapus dan mulai ulang</button></div>`];
    },

    offline() {
      const r = offlineReport;
      return ['Selamat datang lagi', `<div class="center">${catSVG('oren', { mood: 'happy' })}<p>Hotel buka ${duration(r.seconds)} tanpa kamu.${r.capped ? ` Celengan penuh di ${E.OFFLINE_CAP / 3600} jam, jadi mampir lagi sebelum itu.` : ''}</p><p class="huge">${icon('coin')} +${fmt(r.coins)}</p>${r.jar ? `<p>Celengan ${Object.keys(state.others).length > 1 ? 'dua hotel lain' : hotelName(Object.keys(state.others)[0])} terisi ${fmt(r.jar)} koin.</p>` : ''}<p>Semua kucing aman dan kenyang.</p></div><div class="actions"><button class="btn" data-act="close">Lanjut jaga hotel</button></div>`];
    },
  };

  // ---------------------------------------------------------------- Langganan dan dekorasi

  /** Pemilih bagian di dalam lembar. items = [[id, label]] */
  const friendCat = (r, pose) => {
    const held = dollIn(r, pose, 'happy');
    return `<div>${r.cat ? held.cat || catSVG(r.cat.type, { mood: 'happy', pose }) : ''}</div><div${r.decor.pojok ? ' class="geser"' : ''}>${held.toy}</div>`;
  };

  /** Memilih boneka untuk dipajang di sebuah kamar: cukup satu tap, tap lagi untuk melepas. */
  function dollPicker(room) {
    if (E.tabLock(state, 'main')) return '';
    const mine = E.DOLLS.filter((d) => state.dolls[d.id]);
    const cat = room.cat && !room.cat.away ? room.cat : null;
    if (!mine.length) return `<h3>Pajang boneka</h3><div class="row" data-key="boneka"><div class="no boneka-no">${art('boneka-pic', 'pajang', 'tikus')}</div><div class="body"><b>Belum punya boneka</b><span>Jepit di Mesin Capit, lalu pajang di kamar ini</span></div><button class="btn plain" data-act="game" data-id="capit">Main</button></div>`;
    const now = E.DOLLS.find((d) => d.id === room.doll);
    const show = room.doll && cat && !E.isHidden(state, cat.type) ? art('cat', 'peluk', cat.type, room.doll) : (cat ? catSVG(cat.type, { mood: 'happy', still: true }) : '') + (room.doll ? art('boneka-kamar', 'pajang', room.doll) : '');
    const tiles = mine.map((d) => { const at = E.allRooms(state).find((r) => r.doll === d.id && r !== room); return `<button class="tile${room.doll === d.id ? ' on' : ''}" data-key="b${d.id}" data-act="doll" data-id="${d.id}" data-room="${room.id}" aria-pressed="${room.doll === d.id}">${art('boneka-pic', 'pajang', d.id)}<b>${d.name}</b>${at ? `<small>${at.place && at.place !== state.place || !at.place && state.place !== 'kota' ? 'Di hotel lain' : `Di ${at.id}`}</small>` : ''}</button>`; }).join('');
    const more = mine.length < E.DOLLS.length ? `<button class="tile cari" data-key="cari" data-act="game" data-id="capit">${art('boneka-pic', 'gamecard', 'capit')}<b>Cari lagi</b><small>${mine.length} dari ${E.DOLLS.length}</small></button>` : '';
    return `<h3>Pajang boneka</h3><div class="boneka-lihat" data-key="bonekalihat"><div class="mini lv${room.level}">${roomArt(room.level, roomPic(room), look(room))}${show}${frontArt(room.level, room.broken)}</div><p><b>${now ? now.name : 'Belum ada boneka'}</b><span>${now ? 'Tamu yang senang suka memeluknya. Tap lagi untuk melepas.' : 'Pilih satu untuk menemani tamu di kamar ini.'}</span></p></div><div class="boneka-pilih">${tiles}${more}</div>`;
  }

  const segment = (act, items, on) => `<div class="seg">${items.map(([id, label]) => `<button data-act="${act}" data-id="${id}" aria-pressed="${id === on}">${label}</button>`).join('')}</div>`;

  const bondNext = (bond) => (bond.next ? `${bond.left} kunjungan bahagia lagi ke ${bond.next}` : 'Sudah tingkat tertinggi');

  const sejak = (at) => { const s = Math.max(0, (Date.now() - at) / 1000); return s < 90 ? 'baru saja' : `${duration(s)} lalu`; };
  const namaRow = () => '<label class="akun-isian" data-key="nama"><span>Nickname</span><input id="akun-nama" type="text" maxlength="16" autocomplete="username" autocapitalize="none" spellcheck="false"></label>';
  const sandiRow = (label, auto) => `<label class="akun-isian" data-key="sandi"><span>${label}</span><span class="field"><input id="akun-sandi" type="${sheet.lihat ? 'text' : 'password'}" maxlength="72" autocomplete="${auto}" autocapitalize="none" spellcheck="false"><button class="btn plain" type="button" data-act="akunLihat">${sheet.lihat ? 'Sembunyikan' : 'Lihat'}</button></span></label>`;
  const NOTIF_TEXT = {
    kangen: ['Kucingmu kangen', 'Kalau kamu lama tidak mampir'],
    teman: ['Kabar teman', 'Ajakan, titipan ikan, dan tos'],
    ultah: ['Ulang tahun langganan', 'Supaya pestanya tidak terlewat'],
    surat: ['Surat baru', 'Hadiah dan kabar dari kami'],
  };
  const NOTIF_IOS = ['Di Safari, tap tombol <b>Bagikan</b>.', 'Geser ke bawah, lalu pilih <b>Tambah ke Layar Utama</b>.', 'Buka gamenya dari ikon baru, lalu nyalakan notifikasi di Pengaturan.'];
  const NOTIF_GAGAL = { izin: 'Izinnya belum diberikan, jadi notifikasi tetap mati.', internet: 'Tidak ada internet. Coba lagi.', browser: 'Browser menolak menyalakan notifikasi. Coba lagi nanti.', sibuk: 'Sebentar, masih diproses.' };
  /** Yang perlu diketahui server supaya kabarnya pas. */
  const notifIsi = () => ({ token: Akun.siapa() ? Akun.siapa().token : undefined, bhs: Lang.on ? 'en' : 'id', kucing: (state.pet || state.regulars[0] || {}).name || '' });
  /** Baris notifikasi di Pengaturan. */
  function notifRow() {
    const status = Notif.status();
    if (status === 'tidak') return '';
    return `<div class="row"><div class="body"><b>Notifikasi</b><span>${status === 'nyala' ? 'Menyala' : 'Dikabari saat kamu sedang tidak main'}</span></div><button class="btn${status === 'nyala' ? ' plain' : ''}" data-act="notifBuka">${status === 'nyala' ? 'Atur' : 'Nyalakan'}</button></div>`;
  }
  /** Mengerjakan sesuatu dengan server notifikasi, lalu menggambar ulang lembarnya. */
  function notifKerja(janji, beres) {
    const milik = sheet;
    if (milik) milik.pesan = '';
    janji.then((r) => {
      if (r.ok) beres();
      else if (sheet && sheet === milik && sheet.kind === 'notif') sheet.pesan = NOTIF_GAGAL[r.gagal] || pesanAkun('server');
      else toast(NOTIF_GAGAL[r.gagal] || pesanAkun('server'));
      render();
    });
  }
  // Kartu tawaran: sesudah sepuluh menit main dan paling cepat di kunjungan kedua, lalu makin jarang, paling banyak tiga kali.
  const TAWAR = { key: 'menara-meong-notif-tawar', detik: 600, hari: [5, 14] };
  let tawar = null;
  function hitungTawaran(dt) {
    const status = Notif.status();
    if ((status !== 'mati' && status !== 'pasang') || Notif.pernah()) return;
    const catat = () => { try { localStorage.setItem(TAWAR.key, JSON.stringify(tawar)); } catch (e) { /* ditawarkan lagi lain kali */ } };
    if (!tawar) {
      try { tawar = JSON.parse(localStorage.getItem(TAWAR.key)); } catch (e) { /* mulai dari nol */ }
      if (!tawar || !(tawar.detik >= 0) || !(tawar.kali >= 0) || !(tawar.lagi >= 0) || !(tawar.buka >= 0)) tawar = { detik: 0, kali: 0, lagi: 0, buka: 0 };
      tawar.buka++;
      catat();
    }
    const lama = tawar.detik;
    tawar.detik += dt;
    if (Math.floor(lama / 15) !== Math.floor(tawar.detik / 15)) catat();
    if (tawar.detik < TAWAR.detik || tawar.buka < 2 || tawar.kali > TAWAR.hari.length || Date.now() < tawar.lagi || navigator.onLine === false) return;
    if (state.guide || party || sheet || selected !== null || state.event || parties.length || Play.active() || clock() < 60e3) return;
    if (ajak && ajak.lagi > Date.now() && ajak.lagi - Date.now() > (AJAK.hari[ajak.kali - 1] || 0) * 864e5 - 36e5) return; // baru saja ditawari membuat akun
    tawar.lagi = Date.now() + (TAWAR.hari[tawar.kali] || 0) * 864e5;
    tawar.kali++;
    catat();
    celebrate({ kind: 'notif', ios: status === 'pasang' });
  }
  // Pesta yang harinya sudah diberitahukan lewat notifikasi, juga kalau game dibuka tanpa menekan notifnya.
  let pestaSaat = 0;
  function urusPesta() {
    if (clock() < pestaSaat || state.guide || party || selected !== null || Play.active() || state.birthday) return;
    pestaSaat = clock() + 3e3;
    const { siapa, baru } = Notif.ultah(state.regulars.map((r) => r.name));
    if (baru) Notif.segar(notifIsi(), true);
    if (!siapa) return;
    const hasil = E.startBirthday(state, siapa);
    if (hasil === 'datang') toast(`${siapa} datang merayakan ulang tahun! Beri dia kamar.`, 'kabar');
    if (hasil !== 'pesta') return;
    Notif.ultahSelesai();
    toast(`${siapa} di kamar ${state.birthday.roomId} ulang tahun! Tap kuenya.`, 'kabar');
  }
  // Game dibuka dari notifikasi: langsung ke halamannya begitu tidak ada kartu atau lembar lain.
  let dariNotif = null;
  function bukaDariNotif(jenis) {
    if (jenis !== 'teman' && jenis !== 'surat') return;
    dariNotif = { jenis, sampai: clock() + 8e3 };
    if (jenis === 'surat') { suratTerakhir = clock(); Akun.tengok(true).then(kabariSurat); }
  }
  function menujuNotif() {
    if (!dariNotif || state.guide || party || sheet || Play.active()) return false;
    const { jenis, sampai } = dariNotif;
    if (jenis === 'surat' && !newLetters().length && clock() < sampai) return true; // suratnya masih di jalan
    dariNotif = null;
    if (jenis === 'surat') { parties = parties.filter((x) => x.kind !== 'surat'); if (!letters().length) return false; }
    openSheet(jenis);
    render();
    return true;
  }
  /** Baris akun di Pengaturan. */
  const akunRow = () => {
    if (!Akun.ada) return '';
    const isi = Akun.siapa();
    return `<div class="row"><div class="body"><b>Akun</b><span>${isi ? `Masuk sebagai <i class="own">${isi.nama}</i>` : 'Supaya hotelmu tidak hilang dan bisa dibuka di perangkat lain'}</span></div><button class="btn${isi ? ' plain' : ''}" data-act="akun">${isi ? 'Buka akun' : 'Buat akun'}</button></div>`;
  };
  const guardPic = () => catSVG(E.petType(E.petLook({ warna: 'abu', corak: 'sepatu', baju: 'detektif' })), { mood: 'happy', still: true });
  const TO_MENU = { act: 'sheet', id: 'lain', label: 'Kembali ke Menu' };
  const placeName = (place, home) => ownName(place) || (E.BRANCHES[place] ? E.BRANCHES[place].name : home);
  const hotelName = (place) => placeName(place, 'Hotel Kota');
  const hotelTitle = (place) => placeName(place, 'Menara Meong');
  const branchNames = (s) => E.BRANCH_IDS.filter((id) => E.owns(s, id)).map((id) => E.BRANCHES[id].name + ', ').join('');
  const BRANCH_TEASE = 3; // mulai lantai ini cabangnya terlihat sebagai tujuan, lengkap dengan syaratnya
  /** Yang masih kurang untuk membuka cabang, paling awal dulu. */
  function branchNext(id) {
    const miss = E.branchNeeds(state, id).find((n) => !n.ok);
    if (miss) return miss.id === 'floors' ? `Butuh ${miss.need} lantai` : miss.id === 'after' ? `Butuh ${E.BRANCHES[miss.at].name} ${miss.need} lantai` : `Kurang ${fmt(miss.need - miss.have)} hati`;
    return state.coins < E.BRANCHES[id].cost ? `Kurang ${fmt(E.BRANCHES[id].cost - state.coins)} koin` : 'Siap dibuka!';
  }
  function branchTile() {
    const next = E.nextBranch(state);
    const away = Object.keys(state.others);
    if (!away.length && E.grown(state) < BRANCH_TEASE) return '';
    // Yang ditampilkan: cabang yang belum dibuka kalau itu tujuan berikutnya, selebihnya hotel dengan celengan terisi paling banyak.
    const goal = !away.length || branchNew();
    const to = goal ? next : away.reduce((a, b) => (state.others[b].jar > state.others[a].jar ? b : a));
    const jar = E.jarTotal(state);
    return tile('cabang', branchArt(to), 'Cabang', goal ? branchNext(next) : jar ? `${fmt(jar)} koin` : 'Pindah hotel', branchNew());
  }
  /** Satu petak Menu. Kuning hanya untuk yang bisa diambil sekarang. */
  const tile = (id, pic, name, small, ready = false, act = `data-act="sheet" data-id="${id}"`) => `<button class="quick${ready ? ' ready' : ''}" data-key="${id}" ${act}><span class="art">${pic}</span><b>${name}</b><small>${small}</small></button>`;
  /** Isi Menu per kelompok. Fitur baru cukup ditambah sebagai satu petak di kelompoknya; kelompok kosong tidak tampil. */
  function menuGroups() {
    const box = E.boxReady(state);
    const first = state.rooms[0];
    const stamp = stampNow();
    const card = E.stampCard(state, today());
    const gifts = E.albumsReady(state).length;
    const albums = Object.keys(ALBUM).filter((id) => !ALBUM[id].open || ALBUM[id].open()).map((id) => E.albumPrize(state, id)).filter(Boolean);
    const fresh = newLetters().length;
    const call = Akun.ajakan() ? 'Ada ajakan!' : fishWaiting().length ? 'Ada ikan!' : tosWaiting().length ? 'Ada tos!' : '';
    const me = Akun.ada && Akun.siapa();
    const to = Lang.on ? 'id' : 'en';
    const groups = [
      ['hari', 'Hari ini', [
        E.stampOpen(state) && tile('stempel', art('cap', 'stamp', stamp ? card.filled + 1 : card.filled, stamp ? 'siap' : 'sudah'), 'Stempel', stamp ? 'Cap hari ini!' : `${card.filled} dari ${card.size}`, stamp, 'data-act="stampCard"'),
        E.decorOpen(state) && tile('box', art('gift', 'gift', box ? '' : 1), 'Kado gratis', box ? 'Buka sekarang!' : 'Lagi jam 07.00', box, `data-act="box"${box ? '' : ' aria-disabled="true"'}`),
        letters().length > 0 && tile('surat', icon('amplop'), 'Kotak Surat', fresh ? `${fresh} surat baru` : 'Sudah dibaca', fresh > 0),
      ]],
      ['hotel', 'Hotelku', [
        tile('albumku', icon('album'), 'Album', gifts ? 'Ambil hadiah!' : `${albums.filter((p) => p.taken || p.have >= p.all).length} dari ${albums.length} penuh`, gifts > 0, 'data-act="album"'),
        E.petOpen(state) && tile('kucingku', petSVG(state.pet || { look: E.petLook({}) }, { mood: 'happy', still: true }), state.pet ? `<span class="own">${state.pet.name}</span>` : 'Kucingku', state.pet ? 'Kucingku' : 'Bawa pulang'),
        E.decorOpen(state) && tile('kamarhias', miniRoom(roomPic(first), first.level, null, false, look(first)), 'Hias kamar', 'Ganti suasana'),
        branchTile(),
      ]],
      ['teman', 'Teman', E.petOpen(state) ? [
        Akun.ada && tile('teman', duoCat(), 'Teman', call || 'Main ke hotelnya', Boolean(call), 'data-act="teman"'),
        Akun.ada && tile('rekor', icon('piala'), 'Rekor teman', 'Siapa paling jago?', false, 'data-act="rekor"'),
        state.pet && tile('studio', studioPic(), 'Studio foto', 'Foto bareng teman'),
        tile('pamer', icon('pamer'), 'Kartu pamer', 'Kirim gambar', false, 'data-act="sheet" data-id="pamer" data-arg="lain"'),
      ] : []],
      ['kaki', 'Lainnya', [
        Akun.ada && tile('akun', petSVG({ look: petNow() }, { mood: 'happy', still: true }), me ? `<span class="own">${me.nama}</span>` : 'Buat akun', me ? 'Akunmu' : 'Simpan hotelmu', false, 'data-act="akun"'),
        Akun.ada && tile('saran', icon('saran'), 'Kirim saran', 'Ide atau keluhan'),
        tile('bahasa', icon('bahasa'), `<span lang="${to}">${Lang.on ? 'Indonesia' : 'English'}</span>`, 'Ganti bahasa', false, `data-act="lang" data-id="${to}"`),
        tile('versi', '<i class="spark">✦</i>', `Versi ${Kabar[0].versi}`, 'Lihat yang baru', false, 'data-act="sheet" data-id="versi" data-arg="lain"'),
      ]],
    ];
    return groups.map(([id, name, all]) => { const list = all.filter(Boolean); return list.length ? `<section class="menu-part menu-${id}" data-key="g-${id}"><h3>${name}</h3><div class="petak n${Math.min(list.length, 4)}">${list.join('')}</div></section>` : ''; }).join('');
  }

  // ---------------------------------------------------------------- Kucingku, nama hotel, dan kartu pamer

  const PET_NAMES = ['Oyen', 'Mimi', 'Kopi', 'Bolu', 'Cilok', 'Tahu', 'Miko', 'Pukis', 'Ciko', 'Moci', 'Bubur', 'Kiko', 'Gembul', 'Lumpia', 'Dodol', 'Nasi'];
  const HOTEL_IDEAS = ['Istana Meong', 'Hotel Rebahan', 'Wisma Kumis', 'Graha Bulu', 'Puri Tapak', 'Hotel Bintang 9', 'Kos Kucing', 'Losmen Oyen', 'Villa Ngeong', 'Hotel Anti Mandi'];
  const other = (list, now) => { const rest = list.filter((x) => x !== now); return rest[Math.floor(Math.random() * rest.length)]; };
  /** Rancangan yang belum disimpan, hidup selama lembarnya terbuka. */
  /** Tampilan Kucingku, atau contohnya kalau belum punya. */
  const petNow = () => (state.pet ? state.pet.look : E.petLook({}));
  function petDraft() {
    const who = sheet.who || 'pet';
    const mine = state[who];
    if (!sheet.drafts) sheet.drafts = {};
    if (!sheet.drafts[who]) sheet.drafts[who] = mine ? { name: mine.name, look: { ...mine.look } } : { name: other(PET_NAMES, state.pet && state.pet.name), look: E.petLook(who === 'pal' ? { bentuk: 'lebat', warna: 'krem', corak: 'topeng', kalung: 'syal' } : {}) };
    return sheet.drafts[who];
  }

  // Studio foto. Pilihannya diingat selama permainan terbuka.
  const PHOTO = {
    latar: [['lobi', 'Lobi hotel'], ['pantai', 'Pantai senja'], ['salju', 'Gunung salju'], ['bintang', 'Malam bintang'], ['sakura', 'Taman sakura'], ['konser', 'Panggung konser']],
    pose: ['Berdampingan', 'Berpelukan', 'Tos', 'Gaya bebas'],
  };
  const photoPick = { a: 0, b: null, k: 0 };
  let photo = null; // { url, file }
  let photoFail = false;
  /** Pilihan sekarang, dan siapa saja yang bisa diajak: temannya Kucingku, lalu kucing teman pemain. null = sendirian. */
  function studioNow() {
    const mates = [null].concat(state.pal ? { name: state.pal.name, look: state.pal.look, type: E.petType(state.pal.look) } : [], pals().map((x) => ({ name: x.nama, look: E.petLook(x.rupa), type: E.petType(E.petLook(x.rupa)) })));
    const at = mates.findIndex((m) => m && m.name === photoPick.b);
    return { a: photoPick.a, k: photoPick.k, b: photoPick.b === null ? Math.min(1, mates.length - 1) : Math.max(0, at), mates };
  }

  // Dinding foto
  const fotoArt = (kind, p) => art('fd-' + kind, kind, p.latar, p.pose, E.petType(p.a.look), p.b ? E.petType(p.b.look) : '', ...(kind === 'polaroid' ? [p.a.name, p.b ? p.b.name : '', fotoDate(p.hari, { day: 'numeric', month: 'long', year: 'numeric' })].map(encodeURIComponent) : []));
  const fotoDate = (hari, format) => { const [y, m, d] = hari.split('-').map(Number); return d ? new Date(y, m - 1, d).toLocaleDateString(LOCALE, format) : ''; };
  const fotoWho = (p) => (p.b ? `${p.a.name} dan ${p.b.name}` : p.a.name);
  /** Papan berisi enam tempat. act = yang terjadi kalau sebuah foto di-tap; tanpa empty, tempat kosong tidak bisa ditekan. */
  function wallBoard(wall, top, act, empty) {
    const slot = (i) => {
      const p = wall[i];
      const at = `style="--x:${i % 3};--y:${Math.floor(i / 3)};--r:${[-5, 3, -3, 4, -3, 5][i]}deg"`;
      if (!p && !empty) return ''; // di hotel teman hanya fotonya yang tampil
      if (!p) return `<button class="slot" ${at} data-key="s${i}" data-act="studioDari" aria-label="Tambah foto">${art('fd-foto', 'fotokosong')}</button>`;
      return `<button class="slot" ${at} data-key="s${i}" data-act="${act}" data-id="${i}" aria-label="Foto ${i + 1}, ${fotoWho(p)}${i === top ? ', favorit' : ''}">${fotoArt('foto', p)}<small>${fotoDate(p.hari, { day: 'numeric', month: 'short' })}</small>${i === top ? `<i class="bintang" aria-hidden="true">${icon('bintang')}</i>` : ''}</button>`;
    };
    return `<div class="papan-foto" data-key="papan">${art('papan-pic', 'papan')}${Array.from({ length: E.WALL.max }, (_, i) => slot(i)).join('')}</div>`;
  }

  let shareCard = null; // { url, file }
  let shareFail = false;
  const canShare = (pic = shareCard) => Boolean(pic && navigator.canShare && navigator.canShare({ files: [pic.file] }));

  async function fontData(file) {
    const blob = await (await fetch(file)).blob();
    return new Promise((done, fail) => { const r = new FileReader(); r.onload = () => done(r.result); r.onerror = fail; r.readAsDataURL(blob); });
  }

  /** Gambar SVG jadi PNG, lengkap dengan hurufnya. */
  async function toPNG(svg, w, h, name) {
    let css = '';
    try {
      const [title, text] = await Promise.all(['fonts/bungee.woff2', 'fonts/plus-jakarta-sans.woff2'].map(fontData));
      css = `<style>@font-face{font-family:Bungee;src:url(${title})}@font-face{font-family:'Plus Jakarta Sans';font-weight:200 800;src:url(${text})}</style>`;
    } catch (e) { /* tanpa font sendiri gambarnya tetap terbaca */ }
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/<svg ([^>]*)>/, (all, rest) => `<svg width="${w}" height="${h}" ${rest}>${css}`));
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const pen = canvas.getContext('2d', { willReadFrequently: true });
    // Saat HP sibuk, gambar yang baru dimuat kadang belum tercetak: kanvasnya masih kosong, jadi dicetak lagi.
    const empty = () => !pen.getImageData(w >> 1, h >> 1, 1, 1).data[3];
    for (let i = 0; i < 6 && empty(); i++) {
      if (i) await new Promise((next) => { setTimeout(next, 80 * i); });
      pen.drawImage(img, 0, 0, w, h);
    }
    if (empty()) throw new Error('Foto tercetak kosong');
    const blob = await new Promise((done) => { canvas.toBlob(done, 'image/png'); });
    if (!blob) throw new Error('kosong');
    return { url: URL.createObjectURL(blob), file: new File([blob], name, { type: 'image/png' }) };
  }

  // Bentuk foto yang disimpan atau dibagikan: polaroid saja, tegak untuk story, atau mendatar.
  const SHAPES = { polaroid: { name: 'Polaroid', size: [1200, 1080], file: 'foto-meong.png' }, story: { name: 'Story', size: [1080, 1920], file: 'foto-meong-story.png' }, lebar: { name: 'Mendatar', size: [1920, 1080], file: 'foto-meong-mendatar.png' } };
  let photoShape = 'polaroid';
  /** Foto yang sedang dibuka: hasil jepretan, atau yang dipilih dari dinding. */
  const photoOpen = () => (sheet.kind === 'studio' ? sheet.entry : state.wall[sheet.pilih]);
  /** Simpan dan Bagikan untuk foto yang sedang dibuka. Bagikan hanya ada kalau HP-nya mendukung. */
  const photoButtons = () => `<div class="foto-bentuk" role="group" aria-label="Bentuk foto">${Object.entries(SHAPES).map(([id, x]) => `<button data-act="fotoBentuk" data-id="${id}" aria-pressed="${id === photoShape}"><i class="b-${id}" aria-hidden="true"></i>${x.name}</button>`).join('')}</div><div class="actions">${canShare(photo) ? `<button class="btn plain" data-act="fotoSimpan">${icon('unduh')} Simpan</button><button class="btn plain" data-act="fotoBagi">${icon('bagi')} Bagikan</button>` : `<button class="btn plain${photo ? '' : ' off'}" data-act="fotoSimpan"${photo ? '' : ' aria-disabled="true"'}>${icon('unduh')} Simpan</button>`}</div>`;
  let photoJob = 0; // foto yang terakhir diminta; cetakan sebelumnya yang baru selesai dibuang
  /** Mencetak satu foto (bentuknya sama dengan isi state.wall) jadi PNG, untuk disimpan atau dibagikan. */
  async function drawPhoto(p) {
    if (photo) URL.revokeObjectURL(photo.url);
    photo = null;
    photoFail = false;
    const mine = sheet;
    const job = ++photoJob;
    const cat = (x) => x && { name: x.name, type: E.petType(x.look) };
    const shape = SHAPES[photoShape];
    let pic = null;
    try {
      const plainPic = StudioArt.polaroid(p.latar, p.pose, cat(p.a), cat(p.b), fotoDate(p.hari, { day: 'numeric', month: 'long', year: 'numeric' }));
      pic = await toPNG(photoShape === 'polaroid' ? plainPic : StudioArt.bagikan(p.latar, plainPic, photoShape, Lang.t('Main bareng kucingku!'), 'menara-kucing.vercel.app'), ...shape.size, shape.file);
    } catch (e) { Catat.salah(e); /* ditandai gagal di bawah */ }
    if (sheet !== mine || job !== photoJob) { if (pic) URL.revokeObjectURL(pic.url); return; }
    photo = pic;
    photoFail = !pic;
    render();
  }

  /** Menggambar kartu pamer jadi PNG saat lembarnya dibuka, supaya tombol Bagikan langsung bekerja. */
  async function drawShare() {
    if (shareCard) URL.revokeObjectURL(shareCard.url);
    shareCard = null;
    shareFail = false;
    const { place } = state;
    const guests = [...new Set(state.rooms.filter(E.isHome).map((r) => r.cat.type).filter((t) => !E.isHidden(state, t)))];
    const known = E.CATS.filter((c) => state.album[c.id] > 0).map((c) => c.id).reverse();
    const best = state.regulars.slice().sort((a, b) => b.visits - a.visits)[0];
    const fav = state.pet ? { type: E.petType(state.pet.look), name: state.pet.name } : best || { type: 'oren', name: 'Oren' };
    try {
      shareCard = await toPNG(Lang.svg(Art.showcard({ place, name: hotelTitle(place), floors: state.floors, day: E.clock(state).day, happy: state.stats.happy, cats: [...new Set(guests.concat(known))].slice(0, 4), fav: fav.type, favName: fav.name })), 1080, 1350, 'menara-meong.png');
    } catch (e) { shareFail = true; Catat.salah(e); }
    if (sheet && sheet.kind === 'pamer') render();
  }

  /** Tamu dan harta sebuah cabang, tampil setelah cabangnya dibuka. */
  function branchAlbum(id) {
    const { name, cats, finds } = E.BRANCHES[id];
    return {
      title: name, art: () => catSVG(PLACES[id].face, { still: true }), open: () => E.owns(state, id),
      count: () => `${cats.filter((c) => state.album[c.id]).length + E.findCount(state, id)} dari ${cats.length + finds.length}`, body: () => branchPage(id),
    };
  }

  /** Bagian Album. open = syarat tampil, count = ringkasan di daftar isi. */
  const ALBUM = {
    jenis: {
      title: 'Jenis kucing', art: () => catSVG('oren', { still: true }), count: () => `${E.albumCount(state)} dari ${E.CATS.length}`,
      body: () => `<div class="stamps">${E.CATS.map(stampHTML).join('')}</div>`,
    },
    pantai: branchAlbum('pantai'),
    gunung: branchAlbum('gunung'),
    mimpi: {
      title: 'Mimpi', art: () => art('puff', 'dreambubble'), open: () => E.grown(state) >= E.DREAM.floor,
      count: () => `${E.dreamCount(state)} dari ${E.DREAMS.length}`, body: () => dreamList(),
    },
    berdua: {
      title: 'Tingkah berdua', art: () => duoArt('jilat'), open: () => E.palOpen(state),
      count: () => `${Object.keys(state.antics).length} dari ${E.ANTICS.length}`,
      body: () => foundList('Tap Kucingku dan temannya saat sedang bertingkah.', 'visions', E.ANTICS, state.antics, (id) => duoArt(id), anticLines, 'Belum terlihat'),
    },
    rasi: {
      title: 'Rasi bintang', art: () => art('fall', 'fallstar'), open: () => E.grown(state) >= E.STAR.floor,
      count: () => `${Object.keys(state.rasi).length} dari ${E.RASI.length}`,
      body: () => foundList('Muncul saat permintaanmu ke bintang jatuh terkabul.', 'visions', E.RASI, state.rasi, (id) => art('sky-card', 'rasi', id), rasiLines, 'Belum muncul'),
    },
    cilik: {
      title: 'Kucing cilik', art: () => kittenArt('oren'), open: () => E.grown(state) >= E.KID.floor,
      count: () => `${Object.keys(state.kids).length} dari ${kidTypes().length}`, body: () => kidList(),
    },
    langganan: {
      title: 'Langganan', art: () => icon('tapak'), count: () => `${state.regulars.length} dari ${E.MAX_REGULARS}`, body: () => friendList(),
    },
    misterius: {
      title: 'Kucing misterius', art: () => catSVG((E.nextSecret(state) || E.SECRETS[0]).id, { still: true }), open: () => E.grown(state) >= E.SECRET.floor,
      count: () => `${E.secretFriends(state).length} dari ${E.SECRETS.length} dikenal`, body: () => secretList(),
    },
    stiker: {
      title: 'Stiker', art: () => stickerArt(E.STICKERS.filter((x) => state.stickers[x.id]).pop()), open: () => E.grown(state) >= 2,
      count: () => `${E.stickerCount(state)} dari ${E.STICKERS.length}`, body: () => stickerList(),
    },
    pos: {
      title: 'Kartu pos', art: () => icon('amplop'), open: () => E.grown(state) >= E.TRIP.floor,
      count: () => `${Object.keys(state.cards).length} dari ${E.POSTCARDS.length}`, body: () => postcardList(),
    },
    foto: {
      title: 'Foto kenangan', art: () => icon('kamera'), open: () => E.grown(state) >= E.SNAP.floor,
      count: () => `${Object.keys(state.photos).length} dari ${E.MOMENTS.length}`, body: () => photoList(),
    },
    drama: {
      title: 'Drama hotel', art: () => icon('gosip'), open: () => E.grown(state) >= E.DRAMA.floor,
      count: () => `${Object.keys(state.dramas).length} dari ${E.DRAMAS.length} tamat`, body: () => dramaList(),
    },
    tidur: {
      title: 'Kucing ketiduran', art: () => catSVG('oren', { pose: 'sleep', still: true }), open: () => E.grown(state) >= E.NAP.floor,
      count: () => `${Object.keys(state.naps).length} dari ${E.NAPS.length} tempat`, body: () => napList(),
    },
    boneka: {
      title: 'Boneka capit', art: () => art('doll-pic', 'capit', 'boneka', 'sarden'), open: () => !E.tabLock(state, 'main'),
      count: () => `${Object.keys(state.dolls).length} dari ${E.DOLLS.length}`,
      body: () => `<p class="note">Jepit di minigame Mesin Capit. Kucing emas paling jarang muncul.</p><div class="dolls">${E.DOLLS.map((d) => `<div class="doll${state.dolls[d.id] ? '' : ' shut'}" data-key="${d.id}">${d.id === 'emas' ? '<i>Langka</i>' : ''}${art('boneka', 'capit', 'boneka', d.id)}<span>${d.name}</span></div>`).join('')}</div><div class="actions"><button class="btn" data-act="game" data-id="capit">Main Mesin Capit</button></div>`,
    },
    tetangga: {
      title: 'Kucing tetangga', art: () => art('pal still', 'neighbor', neighborLook(state.neighbor.met)), open: () => state.neighbor.met > 0,
      count: () => (E.neighborHome(state) ? 'Sudah menetap' : `Disapa ${state.neighbor.met} kali`), body: () => neighborPage(),
    },
    tamu: {
      title: 'Buku tamu', art: () => icon('tamu'), open: () => E.grown(state) >= 2,
      count: () => (state.rating.count ? `${starText(E.rating(state))} dari 5 bintang` : 'Belum ada ulasan'), body: () => reviewList(),
    },
  };

  /** Hadiah album dalam satu baris: baju lebih dulu karena tidak bisa didapat dari tempat lain. */
  const prizeText = (p) => (p.wear ? `Baju ${E.clothes(p.wear)[1]}` : `${icon('coin')}${fmt(p.coins)} ${icon('heart')}${p.hearts}`);
  const wearPic = (baju, more = {}) => catSVG(E.petType({ ...petNow(), baju }), { mood: 'happy', ...more });
  function prizeBanner(id) {
    const p = E.albumPrize(state, id);
    if (!p) return '';
    const pic = p.wear ? wearPic(p.wear, { still: true }) : art('gift', 'gift', p.taken ? 1 : '');
    const gain = `${p.wear ? `<b>Baju ${E.clothes(p.wear)[1]}</b>` : ''}<span class="gain">${icon('coin')} ${fmt(p.coins)} ${icon('heart')} ${p.hearts}</span>`;
    const text = p.taken ? `<small>Hadiah album</small><b>Sudah diambil</b>${p.wear ? `<span>Baju ${E.clothes(p.wear)[1]} ada di Kucingku</span>` : ''}` : `<small>${p.ready ? 'Album penuh!' : 'Hadiah kalau penuh'}</small>${gain}`;
    return `<div class="prize${p.ready ? ' ready' : ''}" data-key="prize"><span class="art">${pic}</span><div>${text}</div>${p.ready ? `<button class="btn" data-act="albumGift" data-id="${id}">Ambil</button>` : p.taken ? icon('centang') : ''}</div>`;
  }

  function albumIndex() {
    const cards = Object.entries(ALBUM).filter(([, item]) => !item.open || item.open()).map(([id, item]) => {
      const count = item.count();
      const ratio = count.match(/^(\d+(?:,\d+)?) dari (\d+)/);
      const bar = ratio ? `<span class="bar"><i style="width:${percent(Number(ratio[1].replace(',', '.')) / Number(ratio[2]))}"></i></span>` : '';
      const p = E.albumPrize(state, id);
      const prize = !p ? '' : p.ready ? '<span class="loot-line">Ambil hadiah!</span>' : p.taken ? `<span class="loot-line done">${icon('centang')} Hadiah diambil</span>` : `<span class="loot-line"><span class="sr">Hadiah: </span>${prizeText(p)}</span>`;
      return `<button class="chapter${p && p.ready ? ' ready' : ''}" data-key="${id}" data-act="${p && p.ready ? 'albumGift' : 'album'}" data-id="${id}"><span class="art">${item.art()}</span><b>${item.title}<small>${count}</small></b>${bar}${prize}</button>`;
    });
    return ['Album', `<p class="note">Tiap album yang penuh ada hadiahnya.</p><div class="pair album-grid">${cards.join('')}</div>`];
  }

  // ---------------------------------------------------------------- Kotak Surat

  const letters = () => (state.guide ? [] : Akun.surat());
  /** Polling baru dianggap selesai sesudah pemain memilih. */
  const letterDone = (x) => (x.pilihan ? E.voteOf(state, x.id) >= 0 : E.letterTaken(state, x.id));
  const newLetters = () => letters().filter((x) => !letterDone(x));
  /** Baju di suratnya, atau null. Bajunya bisa belum dikenal kalau gamenya masih versi lama. */
  const wearIn = (x) => (x.baju && x.baju !== 'polos' && E.clothes(x.baju)) || null;
  const hasGift = (x) => Boolean(x.koin || x.hati || wearIn(x));
  function letterGain(x) {
    const wear = wearIn(x);
    const parts = [x.koin && `<span>${icon('coin')} ${fmt(x.koin)}</span>`, x.hati && `<span>${icon('heart')} ${fmt(x.hati)}</span>`, wear && `<span>Baju ${wear[1]}</span>`].filter(Boolean);
    return parts.length ? `<p class="gain letter-gain">${parts.join(' ')}</p>` : '';
  }
  function pollHTML(x) {
    const mine = E.voteOf(state, x.id);
    if (mine < 0) return `<div class="poll">${x.pilihan.map((p, i) => `<button class="poll-pick" data-act="polling" data-id="${x.id}" data-arg="${i}"><span class="own">${plain(p)}</span></button>`).join('')}</div>`;
    const votes = x.hasil.map((n, i) => (i === mine ? Math.max(1, n) : n)); // hasil dari server bisa terlambat semenit
    const all = votes.reduce((a, b) => a + b, 0);
    return `<ul class="poll">${x.pilihan.map((p, i) => `<li class="poll-row${i === mine ? ' mine' : ''}"><i style="width:${(votes[i] / all) * 100}%"></i><span><b class="own">${plain(p)}</b>${i === mine ? `${icon('centang')}<span class="sr">Pilihanmu</span>` : ''}</span><b>${percent(votes[i] / all)}</b></li>`).join('')}</ul><small class="poll-all">${fmt(all)} pemain sudah memilih</small>`;
  }
  function letterHTML(x) {
    const poll = x.pilihan;
    const done = letterDone(x);
    const taken = E.letterTaken(state, x.id);
    const wear = wearIn(x);
    const gift = hasGift(x);
    const fresh = sheet.fresh && sheet.fresh.includes(x.id);
    return `<article class="letter${(gift || poll) && !done ? ' ready' : ''}" data-key="${x.id}"><header><span class="art">${wear ? wearPic(wear[0], { still: true }) : icon('amplop')}</span><div><b class="own">${plain(x.judul)}</b><small>${sejak(x.at)}</small></div>${fresh ? '<i class="new">Baru</i>' : ''}</header>${x.isi ? `<p class="own">${plain(x.isi)}</p>` : ''}${poll ? pollHTML(x) : ''}${gift ? `<footer>${letterGain(x)}${taken ? `<span class="done">${icon('centang')} Sudah diambil</span>` : poll ? '<span class="done">Pilih dulu, ya</span>' : `<button class="btn" data-act="suratAmbil" data-id="${x.id}">Ambil</button>`}</footer>` : ''}</article>`;
  }
  // ---------------------------------------------------------------- Teman

  /** Kucingku dan seekor kucing teman, untuk gambar yang berhubungan dengan berteman. */
  const studioPic = () => `<span class="studio-pic">${art('latar', 'latar', 'pantai')}${art('duo', 'pasangan', '1', E.petType(petNow()), E.petType(state.pal ? state.pal.look : E.petLook({ warna: 'krem', corak: 'topeng', kalung: 'pita' })))}</span>`;
  const duoCat = () => `<span class="duo-cat">${petSVG({ look: E.petLook({ warna: 'krem', corak: 'topeng', kalung: 'syal' }) }, { mood: 'happy', still: true })}${petSVG({ look: petNow() }, { mood: 'happy', still: true })}</span>`;
  const fishWaiting = () => (state.guide ? [] : Akun.ikan().filter((x) => E.fishReady(state, x[0], x[1])));
  const fishButton = (nama, sent) => `<button class="btn titip${sent ? ' off' : ''}" data-act="temanIkan" data-id="${nama}"${sent ? ' aria-disabled="true"' : ''}>${sent ? `${icon('centang')} Dititipi` : `${icon('ikan')} Titip ikan`}</button>`;
  let lastGame = ''; // permainan yang terakhir dibuka
  // Adu rekor: hanya antar teman. Yang nilainya sama, pemain sendiri ditaruh di atas.
  const pals = () => (Akun.siapa() && Akun.teman() ? Akun.teman().filter((x) => x.status === 'y') : []);
  const board = (id) => [{ me: true, score: state.games.best[id], look: petNow() }, ...pals().map((x) => ({ nama: x.nama, score: x.rekor[id] || 0, look: E.petLook(x.rupa) }))]
    .sort((a, b) => b.score - a.score || (b.me ? 1 : 0) - (a.me ? 1 : 0));
  /** Teman terdekat di atas pemain, atau kosong kalau pemain sudah paling atas. */
  const rivalOf = (id) => { const list = board(id); return list[list.findIndex((x) => x.me) - 1]; };
  function rivalLine(id) {
    if (!board(id).some((x) => !x.me && x.score)) return '';
    const rival = rivalOf(id);
    return rival ? `<span class="rival">${petSVG({ look: rival.look }, { mood: 'happy', still: true })}<span>Kejar <i class="own">${rival.nama}</i></span><b>${fmt(rival.score)}</b></span>` : `<span class="rival top">${icon('piala')} Nomor 1</span>`;
  }
  /** Di daftar yang panjang, baris pemain sendiri digulir sampai terlihat. */
  const lihatAku = () => { const el = $('sheet').querySelector('.papan .aku'); if (el) el.scrollIntoView({ block: 'nearest' }); };
  function rekorCard() {
    if (!Akun.ada) return '';
    const top = E.GAMES.filter((g) => state.games.best[g.id] && !rivalOf(g.id) && board(g.id).some((x) => !x.me && x.score)).length;
    return `<button class="mailbox rekor-kartu" data-key="rekor" data-act="rekor"><span class="art">${icon('piala')}</span><b>Rekor teman</b><small>${!pals().length ? 'Ajak teman, lalu adu rekor' : top ? `Kamu nomor 1 di ${top} permainan` : 'Lihat siapa yang paling jago'}</small>${icon('kanan')}</button>`;
  }
  /** Kalimat di kartu hasil: siapa yang baru disalip, atau berapa lagi untuk menyalip yang di atas. */
  function rivalResult(id, before, unit) {
    const now = state.games.best[id];
    const passed = board(id).filter((x) => !x.me && x.score >= Math.max(1, before) && x.score < now);
    if (passed.length) return `<p class="g-rival win">${icon('piala')}<span>Kamu menyalip <b class="own">${passed[0].nama}</b>${passed.length > 1 ? ` dan ${passed.length - 1} teman lagi` : ''}!</span></p>`;
    const rival = rivalOf(id);
    return rival ? `<p class="g-rival"><span class="cat">${Art.cat(E.petType(rival.look), { mood: 'happy', still: true })}</span><span>${fmt(rival.score - now + 1)} ${unit} lagi untuk menyalip <b class="own">${rival.nama}</b></span></p>` : '';
  }
  const inviteLink = (nama) => new URL('./?teman=' + nama, location.href).href;
  /** Nama pengajak dari link ajakan. Disimpan supaya tetap ada sesudah panduan dan pembuatan akun. */
  const UNDANG = 'menara-meong-undangan';
  let undangan = '';
  let undanganUntuk = ''; // sudah ditampilkan saat 'tamu' atau saat 'akun'
  function simpanUndangan(nama) {
    undangan = nama;
    try { if (nama) localStorage.setItem(UNDANG, nama); else localStorage.removeItem(UNDANG); } catch (e) { /* berlaku sampai halaman ditutup */ }
  }
  function bacaUndangan() {
    const benar = (x) => /^[A-Za-z0-9_]{3,16}$/.test(x || '');
    const link = new URLSearchParams(location.search).get('teman');
    if (link !== null) try { history.replaceState(null, '', location.pathname); } catch (e) { /* alamatnya dibiarkan */ }
    let lama = '';
    try { lama = localStorage.getItem(UNDANG); } catch (e) { /* tidak ada */ }
    if (benar(link)) simpanUndangan(link); else if (benar(lama)) undangan = lama;
  }
  function nextUndangan() {
    if (!undangan || !Akun.ada || state.guide || tip || selected !== null || state.event || Akun.pilihan()) return null;
    const me = Akun.siapa();
    if (me && me.nama.toLowerCase() === undangan.toLowerCase()) { simpanUndangan(''); return null; }
    const untuk = me ? 'akun' : 'tamu';
    if (undanganUntuk === untuk) return null;
    undanganUntuk = untuk;
    return { kind: 'undang', nama: undangan };
  }
  /** Mengambil isi lembar dari server; lembar yang sudah ditutup tidak diisi. */
  function isiLembar(kerja, beres) {
    const milik = sheet;
    milik.pesan = '';
    kerja().catch(() => ({ gagal: 'server' })).then((r) => {
      if (sheet !== milik) return;
      if (r.gagal) milik.pesan = pesanAkun(r.gagal); else beres(milik, r);
      render();
    });
  }
  function ajakTeman(nama, el) {
    akunTunggu(async () => { const r = await Akun.urusTeman('temanAjak', nama); if (!r.gagal) await Akun.muatTeman(); return r; }, (r) => {
      if (el) el.value = '';
      play(r.status === 'y' ? 'build' : 'tap');
      toast(r.status === 'y' ? `Kamu dan ${r.nama} sekarang berteman!` : `Ajakan terkirim ke ${r.nama}`);
    });
  }

  // ---------------------------------------------------------------- Kirim saran

  const SARAN = [
    ['ide', 'saran', 'Ide', 'Andai di hotelku ada...'],
    ['rusak', 'rusak', 'Ada yang rusak', 'Di bagian mana? Tadi sedang apa?'],
    ['suka', 'heart', 'Suka banget', 'Yang paling aku suka...'],
  ];
  let saranku = { jenis: 'ide', isi: '', id: '' }; // tetap ada walau lembarnya ditutup

  const branchPage = (id) => `<h3>${PLACES[id].guests}</h3><div class="stamps">${E.BRANCHES[id].cats.map(stampHTML).join('')}</div>
    <h3>${PLACES[id].finds}</h3><p class="note">${PLACES[id].note}</p><div class="photos loots">${collectedFirst(E.BRANCHES[id].finds, (x) => state.finds[x]).map((x) => (state.finds[x.id]
    ? `<figure data-key="${x.id}ok">${art('loot', 'find', x.id)}<b>${x.name}</b><figcaption>${findLines[x.id]}</figcaption></figure>`
    : `<figure class="shut" data-key="${x.id}"><span class="loot">?</span><b>???</b><figcaption>${PLACES[id].none}</figcaption></figure>`)).join('')}</div>`;

  /** Anak tamu cabang baru dihitung setelah cabangnya terbuka. */
  const kidTypes = () => E.CATS.concat(branchCats());
  /** Daftar koleksi umum: yang sudah ditemukan lengkap dengan ceritanya, sisanya tanda tanya. */
  const foundList = (note, cls, list, owned, pic, lines, none) => `<p class="note">${note}</p><div class="photos ${cls}">${collectedFirst(list, (id) => owned[id]).map((x) => (owned[x.id]
    ? `<figure data-key="${x.id}ok">${pic(x.id)}<b>${x.name}</b><figcaption>${lines[x.id]}</figcaption></figure>`
    : `<figure class="shut" data-key="${x.id}"><span class="${cls === 'loots' ? 'loot' : 'vision'}">?</span><b>???</b><figcaption>${none}</figcaption></figure>`)).join('')}</div>`;
  const dreamList = () => `<p class="note">Kadang tamu yang tidur sedang bermimpi. Tap gelembungnya untuk mengintip.</p><div class="photos visions">${collectedFirst(E.DREAMS, (id) => state.dreams[id]).map((d) => (state.dreams[d.id]
    ? `<figure data-key="${d.id}ok">${art('vision', 'dream', d.id)}<b>${d.name}</b><figcaption>${dreamLines[d.id]}</figcaption></figure>`
    : `<figure class="shut" data-key="${d.id}"><span class="vision">?</span><b>???</b><figcaption>Belum diintip</figcaption></figure>`)).join('')}</div>`;
  const kidList = () => `<p class="note">Kadang tamu membawa anaknya. Tap si kecil di kamar untuk melihat tingkahnya. Tap lagi, tingkahnya ganti.</p><div class="photos loots kids">${collectedFirst(kidTypes(), (id) => state.kids[id]).map((c) => (state.kids[c.id]
    ? `<figure data-key="${c.id}ok">${kittenArt(c.id, state.kids[c.id] > 1 ? E.TRICKS[(state.kids[c.id] - 1) % E.TRICKS.length] : '')}<b>${c.name} cilik</b><figcaption>${kidLines[c.id]}</figcaption></figure>`
    : `<figure class="shut" data-key="${c.id}"><span class="loot">?</span><b>???</b><figcaption>Belum ketemu</figcaption></figure>`)).join('')}</div>`;

  function stampHTML(c) {
    const visits = state.album[c.id];
    const night = c.night ? '<span class="count">Sering datang malam</span>' : '';
    const open = !c.hearts || state.hearts >= c.hearts;
    if (!visits) return `<div class="stamp unknown" data-key="${c.id}"><div class="pic">${catSVG(c.id, { still: true })}</div><b>???</b><span class="count">${open ? 'Sudah bisa datang' : `Datang mulai ${fmt(c.hearts)} hati`}</span>${night}</div>`;
    return `<div class="stamp" data-key="${c.id}ok"><div class="pic">${catSVG(c.id, { mood: 'happy' })}</div><b>${c.name}</b><span class="count">${fmt(visits)} kali menginap</span><span class="likes">${icon('heart')} ${E.getDecor(c.like).name}</span>${night}${c.blurb}</div>`;
  }

  /** Gambar tiap stiker: [jenis, mood, pose]. */
  const STICKER_CAT = {
    pertama: ['oren', 'happy'], rajin: ['belang', 'ok'], seratus: ['persia', 'happy', 'sleep'], begadang: ['kecap', 'meh'], raja: ['persia', 'happy'], puncak: ['belang', 'happy'],
    dekor: ['telon', 'happy'], kolektor: ['siam', 'happy'], geng: ['oren', 'happy', 'play'], jiwa: ['kecap', 'happy'], detektif: ['belang', 'meh'], terang: ['kunang', 'happy'],
    payung: ['payung', 'happy'], pasar: ['belang', 'happy', 'play'], lolong: ['astro', 'happy'], rebahan: ['oren', 'happy', 'sleep'], sultan: ['siam', 'ok'], kinclong: ['persia', 'ok'],
    rusak: ['telon', 'sad'], comblang: ['hantu', 'happy'], tolak: ['siam', 'meh'], dompet: ['sphynx', 'sad'], kembar: ['oren', 'ok'], ngambek: ['kecap', 'sad'],
  };
  function stickerArt(x) {
    if (!x) return '<span class="sticker shut">?</span>';
    let [type, mood, pose = 'sit'] = STICKER_CAT[x.id];
    if (E.isHidden(state, type)) type = 'telon'; // stiker tidak membocorkan wajah kucing misterius
    return `<span class="sticker s-${x.id}">${catSVG(type, { mood, pose, still: true })}${art('decal', 'decal', x.id)}</span>`;
  }

  /** Pose tiap momen: [mood, pose]. */
  const PHOTO_POSE = {
    mager: ['ok', 'sleep'], kenyang: ['happy', 'sit'], tersangka: ['meh', 'sit'], gemetar: ['sad', 'sit'], jatuhmiskin: ['sad', 'sit'], kembar: ['ok', 'sit'],
    sahabat: ['happy', 'sit'], istimewa: ['happy', 'sit'], basah: ['meh', 'sit'], melolong: ['happy', 'play'], rebah: ['happy', 'sleep'], tenar: ['happy', 'sit'],
  };
  function photoHTML(id) {
    const p = state.photos[id];
    const [mood, pose] = PHOTO_POSE[id];
    const subject = catSVG(p.type, { mood, pose, still: true });
    return `<span class="polaroid p-${id}"><span class="mini">${roomArt(p.level, p.floor)}${subject}${id === 'kembar' ? subject : ''}${frontArt(p.level, id === 'tersangka')}${art('memory', 'memory', id)}</span></span>`;
  }
  const photoList = () => `<p class="note">Kamera muncul sebentar saat ada momen lucu. Terlewat? Nanti ada lagi.</p><div class="photos">${collectedFirst(E.MOMENTS, (id) => state.photos[id]).map((m) => {
    const p = state.photos[m.id];
    if (!p) return `<figure class="shut" data-key="${m.id}"><span class="polaroid"><span class="mini">${icon('kamera')}</span></span><b>???</b><figcaption>${m.how}</figcaption></figure>`;
    return `<figure data-key="${m.id}ok">${photoHTML(m.id)}<b>${m.name}</b><figcaption>${p.name}, hari ${p.day}. ${photoLines[m.id]}</figcaption></figure>`;
  }).join('')}</div>`;

  const napHTML = (id, type) => `<span class="napcard">${napArt(id, type, true)}</span>`;
  const napList = () => `<p class="note">Kadang ada yang ketiduran di ruang sebelah kiri. Tap untuk menyelimutinya.</p><div class="photos">${collectedFirst(E.NAPS, (id) => state.naps[id]).map((n) => {
    const p = state.naps[n.id];
    if (!p) return `<figure class="shut" data-key="${n.id}"><span class="napcard">${icon('mager')}</span><b>???</b><figcaption>${n.floor <= E.grown(state) ? `Di ${E.FLOORS[n.floor].name}` : `Bangun lantai ${n.floor} dulu`}</figcaption></figure>`;
    return `<figure data-key="${n.id}ok">${napHTML(n.id, p.type)}<b>${n.name}</b><figcaption>${napLines[n.id]}</figcaption></figure>`;
  }).join('')}</div>`;

  function neighborPage() {
    const n = state.neighbor;
    const home = E.neighborHome(state);
    return `<div class="center">${art('pal', 'neighbor', neighborLook(n.met))}<p><b>${E.NEIGHBOR.name}</b></p><p>${home ? 'Resminya masih tetangga. Tidurnya di sini.' : 'Lewat sekali sehari di depan hotel. Sapa terus, lama-lama dia betah.'}</p></div>
      <h3>Catatan pertemuan</h3><ol class="meets">${neighborLines.map((text, i) => `<li${i < n.met ? '' : ' class="shut"'}>${i < n.met ? text : '???'}</li>`).join('')}</ol>`;
  }

  /** Yang sudah didapat tampil di depan, urutan lainnya tetap. */
  function collectedFirst(items, found) {
    const got = [], missing = [];
    items.forEach((item) => (found(item.id) ? got : missing).push(item));
    return got.concat(missing);
  }

  /** Cerita yang tamat bisa dibaca utuh; yang sedang berjalan hanya sampai adegan yang sudah dibaca. */
  function dramaList() {
    const now = state.drama;
    const story = (x, d, lines) => `<section class="drama" data-key="${x.id}">${dramaArt(x.id, d.end === undefined ? Math.max(1, lines.length) : 'ab'[d.end], d)}<b>${x.name}</b><small>${d.a.name} dan ${d.b.name}</small>${lines.map((text) => `<p>${dramaText(d, text)}</p>`).join('')}${d.end === undefined ? '<p class="note">Bersambung...</p>' : ''}</section>`;
    return `<p class="note">Dua langganan yang sudah ${E.BONDS[E.DRAMA.bond - 1].name} kadang punya cerita sendiri.</p>` + collectedFirst(E.DRAMAS, (id) => state.dramas[id] || now?.id === id).map((x) => {
      const done = state.dramas[x.id];
      if (now && now.id === x.id) return story(x, now, dramas[x.id].scenes.slice(0, now.step - (now.ready ? 1 : 0)));
      if (done) return story(x, done, dramas[x.id].scenes.concat(dramas[x.id].ends[done.end]));
      return `<section class="drama shut" data-key="${x.id}">${icon('gosip')}<b>???</b><small>Belum terjadi</small></section>`;
    }).join('');
  }

  const placeOf = (id) => E.POSTCARDS.find((c) => c.id === id).place;
  const postcardHTML = (id, type) => `<span class="mailcard">${art('place-art', 'place', placeOf(id), id.slice(-1))}${catSVG(type, { mood: 'happy', still: true })}</span>`;
  const postcardList = () => `<p class="note">Langganan yang sudah akrab kadang liburan sendiri. Kartu posnya datang besok paginya.</p><div class="photos">${collectedFirst(E.POSTCARDS, (id) => state.cards[id]).map((c) => {
    const from = state.cards[c.id];
    if (!from) return `<figure class="shut" data-key="${c.id}"><span class="mailcard">${icon('amplop')}</span><b>???</b><figcaption>Belum datang</figcaption></figure>`;
    return `<figure data-key="${c.id}ok">${postcardHTML(c.id, from.type)}<b>${from.name} di ${E.PLACES[c.place]}</b><figcaption>${postcards[c.id]}</figcaption></figure>`;
  }).join('')}</div>`;

  function stickerList() {
    const n = E.stickerCount(state);
    const next = E.ORNAMENTS.find((o) => o.at > n);
    const row = E.ORNAMENTS.map((o) => `<li class="${n >= o.at ? 'on' : ''}">${n >= o.at ? art('trophy', 'trophy', o.id) : ''}<b>${o.at}</b>${n >= o.at ? o.name : '???'}</li>`).join('');
    return `<p class="note">${next ? `${next.at - n} stiker lagi untuk hiasan menara berikutnya.` : 'Semua stiker terkumpul. Menaramu paling meriah!'}</p><ol class="ornaments">${row}</ol><div class="stickers">${collectedFirst(E.STICKERS, (id) => state.stickers[id]).map((x) => {
      const got = state.stickers[x.id];
      return `<div class="slot${got ? '' : ' shut'}" data-key="${x.id}${got ? 'ok' : ''}">${stickerArt(got && x)}<b>${got || !x.rare ? x.name : '???'}</b><span>${got || !x.rare ? x.how : 'Rahasia'}</span></div>`;
    }).join('')}</div>`;
  }

  const starText = (n) => (Lang.on ? n.toFixed(1) : n.toFixed(1).replace('.', ','));
  const stars = (n) => `<span class="stars" role="img" aria-label="${n} dari 5 bintang">${[1, 2, 3, 4, 5].map((i) => `<i${i <= n ? ' class="on"' : ''}>★</i>`).join('')}</span>`;
  /** Kalimat tiap ulasan, dari yang terlama. Kalimat yang sama baru dipakai lagi setelah yang lain di topik itu habis. */
  function reviewTexts() {
    const used = {};
    return state.reviews.slice().reverse().map((r) => {
      const lines = reviews[r.about];
      let left = (used[r.about] || []);
      if (!left.length) left = lines.map((_, i) => lines[(r.line + i) % lines.length]).filter((x) => lines.length < 2 || x !== used[r.about + ' akhir']);
      used[r.about + ' akhir'] = left[0];
      used[r.about] = left.slice(1);
      return left[0];
    }).reverse();
  }

  function reviewList() {
    if (!state.reviews.length) return `<div class="center empty">${catSVG('siam', { still: true })}<p><b>Bukunya masih kosong</b></p><p>Sebagian tamu menulis ulasan saat pulang. Tunggu saja, mereka jujur sekali.</p></div>`;
    const texts = reviewTexts();
    const score = E.rating(state);
    return `<div class="rating"><b>${starText(score)}</b><div>${stars(Math.round(score))}<span>dari ${fmt(state.rating.count)} ulasan</span></div>${catSVG('oren', { mood: score >= 4 ? 'happy' : score >= 2.5 ? 'ok' : 'sad', still: true })}</div>`
      + state.reviews.map((r, i) => {
        const hidden = E.isHidden(state, r.type);
        const special = E.SECRETS.find((c) => c.id === r.type);
        return `<div class="review" data-key="u${r.line}">${catSVG(r.type, { mood: { 5: 'happy', 4: 'ok', 2: 'meh', 1: 'sad' }[r.stars] || 'ok', still: true })}<div class="said"><b>${hidden ? 'Tamu misterius' : special ? special.name : r.name}</b><small>Hari ${r.day}</small>${stars(r.stars)}<p>${texts[i]}</p></div></div>`;
      }).join('');
  }

  function friendRow(r, note) {
    const bond = E.bondOf(r);
    return `<button class="chapter friend" data-key="${r.name}" data-act="sheet" data-id="friend" data-arg="${r.name}"><span class="art">${catSVG(r.type, { mood: 'happy', still: true })}</span><span class="body"><b>${r.name}</b><span class="line">${paws(bond.level)}${bond.name}</span><span>${bond.next ? `${bond.left} kali bahagia lagi ke ${bond.next}` : 'Sudah tingkat tertinggi'}</span><span>${note || `${icon('heart')} ${E.getDecor(E.catType(r.type).like).name}`}</span></span>${icon('kanan')}</button>`;
  }

  function friendList() {
    if (!state.regulars.length) {
      return `<div class="center empty">${catSVG('oren', { still: true })}<p><b>Belum ada langganan</b></p><p>Pulangkan tamu dengan mood bahagia. Mulai lantai ${E.REGULAR.floor}, kadang dia jadi langganan, lalu datang lagi dan bayar lebih banyak.</p></div>`;
    }
    const full = state.regulars.length >= E.MAX_REGULARS;
    return `<p class="note">${full ? 'Sudah penuh. Lepas satu supaya ada tempat untuk langganan baru.' : 'Tamu yang pulang bahagia kadang jadi langganan baru.'}</p>`
      + state.regulars.map((r) => friendRow(r)).join('');
  }

  /** Halaman rahasia: yang sudah dikenal bisa dibuka, yang sedang dicari menampilkan petunjuknya, sisanya menunggu giliran. */
  function secretList() {
    const now = E.nextSecret(state);
    return `<p class="note">${now ? 'Mereka datang satu per satu, paling banyak sekali sehari.' : 'Semua rahasia sudah terbuka!'}</p>` + E.SECRETS.map((c) => {
      if (!E.isHidden(state, c.id)) return friendRow(E.friendOf(state, c.name), `Datang ${c.when}`);
      const open = c === now;
      const n = state.secrets[c.id];
      const list = open ? clues[c.id].map((text, i) => `<li${i < n ? '' : ' class="shut"'}>${icon(i < n ? 'tapak' : 'kunci')}${i < n ? text : `Petunjuk ${i + 1} belum didapat`}</li>`).join('') : '';
      return `<div class="secret${open ? ' now' : ''}" data-key="${c.id}"><span class="art">${catSVG(c.id, { still: true })}</span><div class="body"><b>???</b><span>${open ? `Terlihat ${c.when}` : 'Datang setelah yang di atas dikenal'}</span></div>${open ? `<ol class="clues">${list}</ol>` : ''}</div>`;
    }).join('');
  }

  /** Empat cerita sebuah jenis. Yang belum terbuka menyebut tingkat yang dibutuhkan. */
  const taleList = (r) => {
    const { level } = E.bondOf(r);
    return '<h3>Ceritanya</h3>' + tales[r.type].map((t, i) => (i + 2 <= level ? taleHTML(t) : `<div class="tale shut">${icon("kunci")}<p>Terbuka di tingkat ${E.BONDS[i + 1].name}</p></div>`)).join('');
  };

  function friendSheet(name) {
    const r = E.friendOf(state, name);
    const special = !state.regulars.includes(r);
    const type = E.catType(r.type);
    const trait = E.TRAITS[r.trait];
    const bond = E.bondOf(r);
    const like = E.getDecor(type.like);
    const at = E.whereIs(state, name);
    const now = { room: `Menginap di kamar ${at.roomId}`, lobby: 'Menunggu di lobi', trip: 'Sedang liburan, besok pulang', branch: `Menginap di ${hotelName(at.at)}`, away: special ? `Biasanya datang ${type.when}` : 'Sedang di luar, nanti datang lagi' }[at.place];
    const pay = `Bayar +${percent(bond.pay)}${bond.next ? `, naik jadi +${percent(E.BONDS[bond.level].pay)} di tingkat ${bond.next}` : ''}`;
    return [name, `<div class="cat-head">${catSVG(r.type, { mood: 'happy' })}<div><p><b>${special ? 'Langganan istimewa' : type.name}</b></p><p>${icon(r.trait)} <b>${trait.name}.</b> ${trait.desc}</p><p>${now}.</p></div></div>
      <div class="row"><div class="art">${icon('tapak')}</div><div class="body"><b>${bond.name}</b>${paws(bond.level)}<span>${bondNext(bond)}</span></div></div>
      <div class="row"><div class="art">${icon('coin')}</div><div class="body"><b>Bonus bayaran</b><span>${pay}</span></div></div>
      <div class="row"><div class="art"><span class="photo">${decorThumb(like.id)}</span></div><div class="body"><b>Suka ${like.name}</b><span>Mood +${E.LIKE_MOOD} kalau ada di kamarnya. ${state.owned.includes(like.id) ? 'Kamu sudah punya.' : 'Kamu belum punya.'}</span></div></div>
      ${taleList(r)}${special ? '' : `<div class="actions"><button class="btn plain" data-act="sheet" data-id="lepas" data-arg="${name}">Lepas langganan</button></div>`}`, { act: 'sheet', id: 'album', arg: special ? 'misterius' : 'langganan', label: special ? 'Kembali ke kucing misterius' : 'Kembali ke daftar langganan' }];
  }

  function decorButton(room, d) {
    const status = E.decorStatus(state, room, d.id);
    if (status === 'on') return `<button class="btn plain" data-act="undecor" data-id="${d.slot}" aria-label="Lepas ${d.name}">Lepas</button>`;
    if (status === 'owned') return `<button class="btn" data-act="decor" data-id="${d.id}" aria-label="Pasang ${d.name}">Pasang</button>`;
    if (status === 'box') return '';
    if (status === 'locked') return buyButton('decor', d.id, 'Terkunci', d.cost, `Butuh ${fmt(d.hearts)} hati`);
    return buyButton('decor', d.id, 'Beli dan pasang', d.cost, state.coins < d.cost ? `Kurang ${fmt(d.cost - state.coins)} koin` : '');
  }

  function decorCard(room, d) {
    const status = E.decorStatus(state, room, d.id);
    const cat = room.cat;
    const loves = cat && E.catType(cat.type).like === d.id;
    const price = `<span>Harga ${fmt(d.cost)} koin</span>`;
    const note = { on: `<span class="set">${icon('centang')} Terpasang</span>`, owned: '<span>Sudah dimiliki</span>', box: `<span>${E.BOX_ONLY}</span>`, locked: price, shop: state.coins < d.cost ? price : '' }[status];
    return `<div class="choice${status === 'on' ? ' on' : ''}" data-key="${d.id}"><span class="photo">${decorThumb(d.id)}</span><div class="body"><b>${d.name}</b><span${loves ? ' class="loves"' : ''}>${loves ? `${icon('heart')} Mood +${E.LIKE_MOOD}<span class="sr">, kesukaan ${cat.name}</span>` : `Mood +${E.DECOR_MOOD}`}</span>${note}</div>${decorButton(room, d)}</div>`;
  }

  /** Pilihan cat dinding. id null = warna asli. */
  function paintCard(room, p) {
    const id = p ? p.id : null;
    const name = p ? p.name : 'Warna asli';
    const status = E.paintStatus(state, room, id);
    const note = { on: `<span class="set">${icon('centang')} Dipakai</span>`, owned: '<span>Sudah dimiliki</span>', box: `<span>${E.BOX_ONLY}</span>`, shop: p && `<span>Harga ${fmt(p.cost)} koin</span>` }[status];
    const button = status === 'owned' ? `<button class="btn" data-act="paint" data-id="${id || ''}" aria-label="Pakai ${name}">Pakai</button>`
      : status === 'shop' ? buyButton('paint', id, 'Beli dan pakai', p.cost, state.coins < p.cost ? `Kurang ${fmt(p.cost - state.coins)} koin` : '') : '';
    return `<div class="choice${status === 'on' ? ' on' : ''}" data-key="paint${id || ''}"><span class="photo">${art('pict', 'paint', id)}</span><div class="body"><b>${name}</b>${note}</div>${button}</div>`;
  }

  /** Bagian yang dibuka lebih dulu: tempat kesukaan tamu yang belum terpasang, lalu slot kosong pertama. */
  function firstSlot(room) {
    const like = room.cat && E.getDecor(E.catType(room.cat.type).like);
    if (like && room.decor[like.slot] !== like.id) return like.slot;
    return E.SLOT_IDS.find((slot) => !room.decor[slot]) || E.SLOT_IDS[0];
  }

  function decorSheet(id) {
    const room = E.getRoom(state, id);
    const cat = room.cat;
    if (!sheet.slot) sheet.slot = firstSlot(room);
    const liked = cat && !cat.away ? E.likedDecor(room, cat.type) : null;
    const mood = cat ? E.decorMood(room, cat.type) : E.roomDecor(room).length * E.DECOR_MOOD;
    const say = cat ? `${cat.name} suka <b>${E.getDecor(E.catType(cat.type).like).name}</b>` : 'Kamar sedang kosong';
    const tabs = E.SLOT_IDS.map((slot) => [slot, E.SLOTS[slot] + (room.decor[slot] ? icon('centang') + '<span class="sr">, terisi</span>' : '')]).concat([['cat', 'Cat']]);
    return [`Hias kamar ${id}`, `<div class="preview"><div class="side">${facilityArt(roomPic(room), state.facilities[E.floorList(state)[room.floor].facility])}</div><div class="mini lv${room.level}">${roomArt(room.level, roomPic(room), look(room))}${cat && !cat.away ? catSVG(cat.type, { mood: liked ? 'happy' : E.moodFace(cat.mood) }) : '<i></i>'}${frontArt(room.level, room.broken, liked)}</div></div>
      <p class="sum"><span>${say}</span><b${mood ? '' : ' class="none"'}>Mood +${mood}</b></p>${segment('slot', tabs, sheet.slot)}
      <div class="picks">${sheet.slot === 'cat' ? [null, ...E.PAINTS].map((p) => paintCard(room, p)).join('') : E.DECOR.filter((d) => d.slot === sheet.slot).map((d) => decorCard(room, d)).join('')}</div>`, sheet.fromMenu ? { act: 'sheet', id: 'kamarhias', label: 'Kembali ke pilihan kamar' } : { act: 'sheet', id: 'room', arg: id, label: `Kembali ke kamar ${id}` }];
  }

  // ---------------------------------------------------------------- Buku Panduan

  const NEED_WORD = { makan: 'Lapar', bersih: 'Mau mandi', main: 'Bosan' };
  const STAFF_CAT = { perawat: 'persia', groomer: 'belang', teknisi: 'oren' };
  const times = (n) => decimal.format(n) + ' kali';
  const price = (n) => `${icon('coin')} ${fmt(n)}`;
  const bookRow = (pic, title, text, side = '') => `<div class="row"><div class="art">${pic}</div><div class="body"><b>${title}</b><span>${text}</span></div>${side ? `<div class="side">${side}</div>` : ''}</div>`;
  const bookStep = (n, pic, title, text) => `<div class="row step"><i class="nth">${n}</i><div class="art">${pic}</div><div class="body"><b>${title}</b><span>${text}</span></div></div>`;
  const points = (...list) => `<ul class="list">${list.map((x) => `<li>${x}</li>`).join('')}</ul>`;

  /** Isi buku. Semua angka dibaca dari engine supaya tidak pernah berbeda dengan permainannya. */
  const BOOK = {
    taruh: {
      title: 'Cara memasukkan kucing',
      art: () => icon('orang'),
      body: () => bookStep(1, catSVG('oren', { still: true }), 'Tap kucing di lobi', 'Lobi ada di bagian bawah layar.')
        + bookStep(2, icon('sultan'), 'Lihat sifat dan bayarannya', 'Sifat menentukan kamar yang cocok.')
        + bookStep(3, miniRoom(1, 1), 'Tap kamar yang menyala', 'Kuning paling cocok, merah muda kurang pas.')
        + bookStep(4, miniRoom(1, 1, 'oren'), 'Kucing masuk', 'Dia menginap sebentar, lalu pulang dan bayar.')
        + points('Salah pilih kucing? Tap tanda silang untuk kembali.', 'Tidak cocok? Tap <b>Tolak</b>, tidak ada denda.', `Lobi muat ${E.MAX_QUEUE} tamu. Garis di bawah kartunya adalah sisa sabarnya.`, 'Kamar penuh? Tunggu garis kuning di bawah kamar selesai.'),
    },
    rawat: {
      title: 'Merawat dan balon',
      art: () => icon('makan'),
      body: () => {
        const text = { makan: 'Tap untuk memberi makan.', bersih: 'Tap untuk memandikan.', main: 'Tap untuk mengajak main.' };
        return '<p>Balon muncul di kamar saat kucing butuh sesuatu. Tap balonnya, beres.</p>'
          + E.NEEDS.map((n) => bookRow(icon(n), NEED_WORD[n], text[n])).join('')
          + bookRow(icon('palu'), 'Kamar rusak', `Tap palu ${E.REPAIR_TAPS} kali. Gratis.`)
          + points(`Balon muncul saat kebutuhan di bawah ${E.URGENT}%.`, 'Merawat memberi tip kecil dan menaikkan mood.', 'Tap kamarnya untuk melihat ketiga kebutuhan sekaligus.', `Mulai lantai ${E.CARE_ALL_FLOOR} ada tombol <b>Rawat semua</b>. Jedanya ${E.CARE_ALL_WAIT} detik.`);
      },
    },
    mood: {
      title: 'Mood, koin, dan hati',
      art: () => icon('happy'),
      body: () => '<p>Wajah di sudut kamar adalah moodnya. Saat pulang, mood menentukan bayaran dan hati.</p>'
        + E.MOODS.map((m, i) => bookRow(icon(m.id), MOOD_TEXT[m.id], i ? `Mood ${m.at} sampai ${E.MOODS[i - 1].at - 1}` : `Mood ${m.at} ke atas`, `${icon('heart')} +${m.hearts}`)).join('')
        + points(`Mood 100 dibayar ${times(E.moodMultiplier(100))} tarif, mood 0 hanya ${times(E.moodMultiplier(0))}.`, 'Koin dipakai belanja. Hati tidak pernah berkurang.', 'Hati membuka lantai dan jenis kucing baru.', 'Mood turun? Tap kamarnya, sebabnya tertulis di sana.'),
    },
    sifat: {
      title: 'Sifat kucing',
      art: () => icon('mager'),
      body: () => {
        const T = E.TRAITS;
        const text = {
          rakus: `Lapar ${times(T.rakus.speed)} lebih cepat. Sering beri makan.`,
          mager: 'Jarang minta main. Cocok di kamar mana saja.',
          barbar: 'Kadang merusak kamar. Jauhkan dari Penakut.',
          sultan: `Mau kamar Lv ${E.SULTAN_LEVEL} ke atas. Kalau tidak, dia ngambek.`,
          penakut: 'Takut kalau kamar sebelahnya berisi Barbar.',
        };
        return '<p>Sifat tertulis di kartu tamu. Ini artinya.</p>'
          + E.TRAIT_IDS.map((id) => bookRow(icon(id), T[id].name, text[id], T[id].pay > 1 ? `bayar +${percent(T[id].pay - 1)}` : 'bayar biasa')).join('');
      },
    },
    kamar: {
      title: 'Naikkan level kamar',
      art: () => miniRoom(1, 3),
      body: () => '<p>Makin tinggi level kamar, makin mahal bayaran tamu di sana.</p>'
        + E.ROOM_LEVELS.slice(1).map((l, i) => bookRow(miniRoom(1, i + 1), `Lv ${i + 1}: ${l.name}`, l.pay > 1 ? `Bayaran +${percent(l.pay - 1)} dari Lv 1` : 'Kamar awal', l.cost ? price(l.cost) : '')).join('')
        + points('Naikkan lewat tab <b>Bangun</b>, atau tap kamarnya. Titik di tab Bangun berarti koinmu cukup.', `Harga di atas untuk lantai 1. Di lantai ${E.MAX_FLOORS} harganya ${times(E.ROOM_FLOOR_FACTOR[E.MAX_FLOORS])} lipat.`, 'Di kamar level tinggi, kucing lebih lambat lapar, kusam, dan bosan.'),
    },
    lantai: {
      title: 'Lantai dan fasilitas',
      art: () => facilityThumb(2),
      body: () => '<p>Tiap lantai menambah 2 kamar dan satu fasilitas untuk seluruh hotel.</p>'
        + E.FLOORS.map((f, i) => (f && f.facility ? bookRow(facilityThumb(i), `Lantai ${i}: ${f.name}`, facilityEffect(f.facility, 1), `${icon('heart')} ${fmt(f.hearts)}<br>${price(f.cost)}`) : '')).join('')
        + points('Hati cukup dicapai, tidak dipotong. Koinnya dibayar.', `Fasilitas bisa naik sampai Lv ${E.MAX_FACILITY_LEVEL} di tab Bangun.`),
    },
    staf: {
      title: 'Staf dan gaji',
      art: () => catSVG('persia', { hat: 'perawat', still: true }),
      body: () => '<p>Staf bekerja sendiri, tapi digaji tiap menit.</p>'
        + E.STAFF_IDS.map((id) => {
          const f = E.STAFF[id];
          return bookRow(catSVG(STAFF_CAT[id], { hat: id, still: true }), f.name, `${f.job} Mulai lantai ${f.floor}.`, `${price(f.cost)}<br>gaji ${f.wage}/menit`);
        }).join('')
        + points('Koin kurang untuk gaji? Staf istirahat, lalu kerja lagi sendiri.', `Latih sampai Lv ${E.MAX_STAFF_LEVEL} supaya kerjanya lebih cepat. Gajinya ikut naik.`, 'Mengajak main tetap tugasmu.'),
    },
    hari: {
      title: 'Tema hari dan musim',
      art: () => catSVG('kecap', { mood: 'meh', still: true }),
      body: () => `<p>Mulai lantai ${E.THEME_FLOOR}, hampir tiap hari punya suasana sendiri. Satu hari sekitar ${E.DAY_LENGTH / 60} menit main, dan berganti saat hotel buka jam 7 pagi.</p>`
        + Object.keys(E.THEMES).map((id) => { const [type, mood, pose, text] = THEME_TEXT[id]; return bookRow(catSVG(type, { mood, pose, still: true }), E.THEMES[id].name, text()); }).join('')
        + points('Nama temanya tampil di sebelah jam.')
        + `<h3>Musim, berganti tiap ${E.SEASON_DAYS} hari</h3>`
        + Object.keys(E.SEASONS).map((id) => { const [type, mood, pose, text] = SEASON_TEXT[id]; return bookRow(catSVG(type, { mood, pose, still: true }), E.SEASONS[id].name, text()); }).join(''),
    },
    langganan: {
      title: 'Kucing langganan',
      art: () => icon('tapak'),
      body: () => '<p>Tamu yang pulang bahagia kadang jadi langganan. Dia datang lagi dengan nama dan sifat yang sama.</p>'
        + E.BONDS.map((b, i) => `<div class="row"><div class="body"><b>${b.name}</b>${paws(i + 1)}<span>${i ? `Setelah ${b.visits} kunjungan bahagia` : 'Baru jadi langganan'}</span></div><div class="side">bayar +${percent(b.pay)}</div></div>`).join('')
        + points(`Mulai muncul setelah lantai ${E.REGULAR.floor} dibangun.`, 'Di lobi, langganan ditandai tapak dan namanya.', 'Keakraban tidak pernah turun.', `Paling banyak ${E.MAX_REGULARS} langganan. Kalau penuh, lepas satu lewat tab <b>Album</b>, bagian Langganan.`, 'Tiap naik tingkat dia bercerita. Baca lagi dengan membuka namanya di Album.')
        + '<h3>Kucing misterius</h3>'
        + points(`Mulai lantai ${E.SECRET.floor}, ada tamu yang tampil sebagai bayangan. Dia datang paling banyak sekali sehari, pada jam tertentu.`, `Pulangkan dia bahagia ${E.SECRET.visits} kali. Tiap kali kamu dapat satu petunjuk, lalu rahasianya terbuka.`, 'Terlewat atau kurang bahagia? Tidak apa-apa, dia datang lagi besok.', 'Yang sudah dikenal jadi langganan istimewa, di luar batas langganan biasa.'),
    },
    hias: {
      title: 'Hias kamar',
      art: () => icon('hias'),
      body: () => `<p>Tap kamar, lalu <b>Hias kamar</b>. Terbuka setelah staf pertama direkrut, atau mulai lantai ${E.DECOR_FLOOR}.</p>`
        + bookRow(icon('happy'), `Dekorasi biasa: mood +${E.DECOR_MOOD}`, 'Untuk tamu mana pun di kamar itu.')
        + bookRow(icon('heart'), `Kesukaan tamu: mood +${E.LIKE_MOOD}`, 'Tiap jenis kucing punya satu. Tanda hati muncul sebentar saat dia masuk.')
        + points('Beli sekali, lalu pasang di semua kamar.', 'Tiap kamar muat 3: lantai, dinding, dan pojok.', 'Cat dinding bisa diganti kapan saja. Semua warna sama bagusnya, tidak mengubah mood atau bayaran.')
        + bookRow(art('gift', 'gift'), 'Kado gratis', 'Datang tiap jam 07.00 di jam hotel, ada di tab Menu. Tidak hangus kalau terlambat dibuka. Isinya koin dan hati, kadang ditambah cat atau hiasan yang tidak dijual.')
        + '<h3>Dekorasi dan yang menyukainya</h3>'
        + E.DECOR.map((d) => {
          const fan = E.CATS.concat(E.SECRETS, branchCats()).find((c) => c.like === d.id && !E.isHidden(state, c.id));
          return bookRow(`<span class="photo">${decorThumb(d.id)}</span>`, d.name, fan ? `Kesukaan ${fan.name}` : 'Cocok untuk siapa saja', `${d.box ? 'Dari kado' : price(d.cost)}${d.hearts ? `<br>${icon('heart')} ${fmt(d.hearts)}` : ''}`);
        }).join(''),
    },
    kejadian: {
      title: 'Kejadian',
      art: () => icon('viral'),
      body: () => {
        const prize = `Hadiah koin dan ${E.EVENT_HEARTS} hati.`;
        const info = {
          kabur: [catSVG('oren', { mood: 'happy', still: true }), 'Kucing kabur', `Cari dia di lantai lain, lalu tap. ${prize}`],
          viral: [icon('viral'), 'Hotel viral', `Tamu datang ${times(E.VIRAL_SPEED)} lebih cepat dan bayar +${percent(E.VIRAL_PAY - 1)}. Isi semua kamar!`],
          rusuh: [catSVG('oren', { mood: 'sad', hat: 'rusuh', still: true }), 'Kerusuhan', `Tap Tenangkan ${E.RIOT_TAPS} kali. ${prize}`],
          inspektur: [icon('inspektur'), 'Inspektur', `Kebersihan minimal ${E.INSPECT.pass}%. Lulus dapat koin dan ${E.INSPECT.hearts} hati. Gagal, denda paling banyak ${percent(E.INSPECT.fine)} koin.`],
        };
        return '<p>Muncul sesekali di atas menara dan ada batas waktunya.</p>'
          + E.EVENT_NAMES.map((id) => bookRow(...info[id], `${E.EVENT_TIME[id]} detik`)).join('')
          + points('Kucing kabur yang terlewat pulang sendiri, tapi moodnya turun.', 'Kerusuhan yang dibiarkan menahan mood kucing tetap rendah.', 'Viral yang terlewat tidak ada ruginya.');
      },
    },
    misi: {
      title: 'Misi dan album',
      art: () => icon('misi'),
      body: () => bookRow(icon('misi'), 'Misi', 'Tujuan kecil di baris atas layar. Tap untuk ditunjukkan tempatnya.')
        + bookRow(icon('coin'), 'Ambil hadiah', 'Kalau barisnya jadi kuning, tap untuk ambil koin.')
        + bookRow(catSVG('siam', { still: true }), `Album: ${E.albumCount(state)} dari ${E.CATS.length}`, 'Tiap jenis masuk album setelah pertama kali pulang.')
        + bookRow(stickerArt(null), `Stiker: ${E.stickerCount(state)} dari ${E.STICKERS.length}`, `Didapat dari hal hebat dan hal konyol. Tiap ${E.ORNAMENTS[0].at} stiker membuka satu hiasan menara.`)
        + bookRow(icon('kamera'), `Foto kenangan: ${Object.keys(state.photos).length} dari ${E.MOMENTS.length}`, `Kamera muncul ${E.SNAP.time} detik saat ada momen lucu. Tap sebelum hilang.`)
        + bookRow(catSVG('oren', { pose: 'sleep', still: true }), `Kucing ketiduran: ${Object.keys(state.naps).length} dari ${E.NAPS.length}`, 'Kadang ada yang tidur di ruang sebelah kiri. Tap untuk menyelimuti.')
        + bookRow(art('pal still', 'neighbor', 'lirik'), 'Kucing tetangga', `Lewat sekali sehari di depan hotel. Setelah ${E.NEIGHBOR.friends} kali disapa dia menetap.`)
        + bookRow(art('fete', 'fest', 'topeng'), 'Pesta', `Sekali tiap 6 hari mulai lantai ${E.FEST.floor}. Pilih satu dari dua, semuanya menguntungkan.`)
        + bookRow(icon('gosip'), `Drama hotel: ${Object.keys(state.dramas).length} dari ${E.DRAMAS.length}`, 'Cerita bersambung antara dua langganan. Kamu yang memilih penutupnya.')
        + bookRow(icon('main'), 'Minigame', `${E.GAMES.length} permainan kecil, buka lewat tombol Minigame di tab Menu. ${E.GAME.paid} permainan pertama tiap hari berhadiah koin. Contoh mainnya ada di tombol Cara main.`)
        + bookRow(icon('tamu'), 'Buku tamu', 'Sebagian tamu menulis ulasan. Bintangnya hanya untuk hiburan, tidak mengubah bayaran.')
        + '<h3>Jenis kucing, hati yang dibutuhkan, dan bayarannya</h3>'
        + `<div class="kinds">${E.CATS.map((c) => `<div>${catSVG(c.id, { still: true })}<b>${c.name}</b><span>${icon('heart')} ${fmt(c.hearts)}</span><span>${price(c.pay)}</span></div>`).join('')}</div>`,
    },
    milikmu: {
      title: 'Hotel milikmu',
      art: () => petSVG(state.pet || { look: E.petLook({}) }, { still: true }),
      body: () => bookRow(petSVG(state.pet || { look: E.petLook({}) }, { still: true }), 'Kucingku', `Buat di tab Menu mulai lantai ${E.PET.floor}. Dia jalan-jalan di ruang sebelah kiri. Elus sekali sehari untuk +${E.PET.hearts} hati.`)
        + bookRow(art('lv', 'badge', 2), 'Level', `Naik sendiri selama kamu merawat hotel. Hadiahnya koin, dan di beberapa level baju baru untuk Kucingku. Tap lencana di kiri atas.`)
        + bookRow(art('kue-pic', 'kue'), 'Ulang tahun', `Kadang langganan yang menginap berulang tahun. Tap kuenya untuk meniup lilin, +${E.BDAY.hearts} hati.`)
        + bookRow(icon('kamera'), 'Dinding foto', `Pajang sampai ${E.WALL.max} hasil Studio foto. Foto favorit dibingkai di lobi.`)
        + bookRow(art('puff', 'dreambubble'), 'Mimpi', `Tap gelembung di atas tamu yang tidur untuk mengintip mimpinya, +${E.DREAM.hearts} hati.`)
        + bookRow(art('bow', 'rainbow'), 'Pelangi', `Muncul sore di Hari Hujan. Tap sekali untuk koin dan +${E.RAINBOW.hearts} hati. Di gunung, hujannya jadi salju.`)
        + bookRow(duoArt('jilat'), 'Teman Kucingku', `Buat di halaman Kucingku mulai Level ${E.PAL.level}. Mereka jalan berdua, elusan harian jadi +${E.PET.hearts + E.PAL.hearts} hati, dan tingkahnya masuk Album.`)
        + bookRow(art('fall', 'fallstar'), 'Bintang jatuh', `Beberapa malam menunggu di depan hotel sampai pagi. Pilih satu permintaan, semuanya terkabul besok.`)
        + bookRow(kittenArt('oren', 'guling'), 'Kucing cilik', `Mulai lantai ${E.KID.floor}, tamu kadang membawa anaknya. Tap si kecil untuk +${E.KID.hearts} hati dan isi Album. Tap terus untuk melihat keenam tingkahnya.`)
        + bookRow(art('cap', 'stamp', 1, 'sudah'), 'Stempel harian', 'Satu cap tiap hari, hadiahnya makin besar sampai kotak ketujuh. Hari yang terlewat tidak menghanguskan apa pun. Kartunya ada di tab Menu.')
        + bookRow(icon('palu'), 'Nama hotel', 'Tap papan nama di atap, lalu tulis namamu sendiri.')
        + bookRow(icon('pamer'), 'Kartu pamer', 'Gambar hotelmu yang siap dikirim ke teman. Ada di tab Menu.'),
    },
    pantai: {
      title: 'Cabang hotel',
      art: () => art('jar', 'jar', 1),
      body: () => '<p>Hotel baru di tempat baru. Dibayar sekali, lalu milikmu selamanya. Hati syaratnya tidak dipotong.</p>'
        + E.BRANCH_IDS.map((id) => {
          const { name, from, after, hearts, cost } = E.BRANCHES[id];
          return bookRow(catSVG(PLACES[id].face, { still: true }), name, `Hotel Kota ${from} lantai, ${after ? `${E.BRANCHES[after.id].name} ${after.floors} lantai, ` : ''}dan ${fmt(hearts)} hati.`, price(cost));
        }).join('')
        + bookRow(icon('lain'), 'Pindah hotel', 'Buka tab Menu, lalu tap kartu hotelnya. Bisa kapan saja.')
        + bookRow(art('jar', 'jar', 1), 'Celengan', `Hotel yang ditinggal terus menabung, paling banyak setara ${E.OFFLINE_CAP / 3600} jam. Ambil di halaman yang sama, atau otomatis saat kamu datang.`)
        + bookRow(guardPic(), 'Penjaga cabang', `Dibayar sekali tiap hotel. Selama hotel itu ditinggal, celengannya terisi ${E.GUARD.rate} kali lebih cepat dan muat sampai ${E.GUARD.cap / 3600} jam.`)
        + E.BRANCH_IDS.map((id) => bookRow(art('loot', 'find', PLACES[id].loot), PLACES[id].finds, `${PLACES[id].how} selama ${E.WAVE.time} detik. Tap untuk mengambil. Terlewat? Nanti ada lagi.`)).join('')
        + points('Kucing di hotel yang ditinggal tidak lapar dan kamarnya tidak rusak.', 'Koin, hati, staf, dan hiasan dipakai bersama.', `Tiap cabang punya ${E.BRANCHES.pantai.cats.length} jenis tamu yang tidak datang ke tempat lain.`),
    },
    ditinggal: {
      title: 'Saat ditinggal',
      art: () => catSVG('oren', { still: true }),
      body: () => `<div class="center">${catSVG('oren', { pose: 'sleep', mood: 'happy' })}<p>Hotel tetap menabung saat game ditutup.</p><p class="huge">${icon('coin')} ${fmt(Math.floor(E.offlineRate(state) * 60))}/menit</p><p>Perkiraan untuk hotelmu sekarang.</p></div>`
        + points(`Menabung paling lama ${E.OFFLINE_CAP / 3600} jam, lalu berhenti.`, 'Kucing tidak kelaparan dan gaji staf tidak dipotong.', 'Kamar level tinggi membuat tabungan lebih cepat.', 'Hati hanya bertambah saat kamu main langsung.', 'Permainan tersimpan otomatis di perangkat ini.'),
    },
    tips: {
      title: 'Bingung harus apa?',
      art: () => icon('buku'),
      body: () => `<div class="now"><b>Sekarang, coba ini</b><p>${E.advice(state).text}.</p></div>`
        + '<h3>Urutan kalau ragu</h3><ol class="list"><li>Urus kejadian di atas menara.</li><li>Ambil hadiah misi.</li><li>Tap semua balon.</li><li>Isi kamar kosong.</li><li>Belanjakan koin di tab Bangun.</li></ol>'
        + '<h3>Tips cepat kaya</h3>'
        + points('Naikkan kamar termurah dulu.', `Punya satu kamar Lv ${E.SULTAN_LEVEL} supaya Sultan betah. Dia bayar +${percent(E.TRAITS.sultan.pay - 1)}.`, 'Jaga wajah tetap hijau supaya hati cepat terkumpul.', `Rekrut ${E.STAFF.perawat.name} begitu lantai ${E.STAFF.perawat.floor} jadi.`, 'Hati sudah cukup? Tabung koin untuk lantai baru.'),
    },
  };

  /** Bab "Bingung harus apa?" ditaruh paling atas karena paling sering dicari. */
  function bookList() {
    const link = (id, cls = '') => `<button class="chapter${cls}" data-key="${id}" data-act="book" data-id="${id}"><span class="art">${BOOK[id].art()}</span><b>${BOOK[id].title}</b>${icon('kanan')}</button>`;
    return ['Buku Panduan', link('tips', ' first') + Object.keys(BOOK).filter((id) => id !== 'tips').map((id) => link(id)).join('')];
  }

  function bookChapter(id) {
    const show = E.bookTarget(state, id) ? `<div class="actions"><button class="btn" data-act="showMe" data-id="${id}">Tunjukkan</button></div>` : '';
    return [BOOK[id].title, BOOK[id].body() + show, { act: 'bookList', label: 'Kembali ke daftar bab' }];
  }

  function renderSheet() {
    if (!sheet) return;
    const [title, body, back] = SHEETS[sheet.kind](sheet.id);
    patch($('sheet'), `<div class="awning"></div><div class="sheet-head${back ? ' has-back' : ''}">${back ? `<button class="icon-btn" data-key="back" data-act="${back.act}" data-id="${back.id || ''}" data-arg="${back.arg || ''}" aria-label="${back.label}">${icon('kiri')}</button>` : ''}<h2 id="sheet-title">${title}</h2><span class="paused"${paused() ? '' : ' hidden'}>Dijeda</span><button class="icon-btn" data-act="close" aria-label="Tutup">${icon('tutup')}</button></div><div class="sheet-body" data-key="${sheet.kind}${sheet.id || ''}">${body}</div>`);
  }

  /** Lembar kamar tetap berjalan karena dipakai merawat; lembar lain dan perayaan menghentikan waktu. */
  const paused = () => Boolean(Play.active() || party || reading() || (sheet && sheet.kind !== 'room'));

  /** Sorotan panduan yang sedang dibaca; layar di belakangnya tidak bisa di-tap. */
  const reading = () => (party || sheet ? null : E.guideInfo(state, selected));

  const isTabSheet = () => Boolean(sheet && TABS.some(([t]) => t === activeTab()));

  function syncInert() {
    const blocked = Boolean(party || reading() || Play.active());
    ['hud', 'mission', 'stage', 'careall', 'lobby'].forEach((part) => { $(part).inert = Boolean(sheet || blocked); });
    $('tabs').inert = Boolean(blocked || (sheet && !isTabSheet()));
    $('sheet').inert = Boolean(party || Play.active());
    $('sheet').setAttribute('aria-modal', String(!isTabSheet()));
  }

  /** Perayaan tampil satu per satu, dan menunggu sampai tidak ada lembar yang terbuka. */
  function celebrate(item, wait = 0) {
    parties.push({ ...item, at: clock() + wait });
    nextParty();
  }

  function nextParty() {
    if (party || sheet || Play.active() || menujuNotif()) return;
    const card = E.guideCard(state);
    // Perayaan tidak memotong pemain yang sedang memilih kamar.
    const next = card ? { kind: card } : (selected === null && parties.length && !(parties[0].at > clock()) && parties.shift()) || nextUndangan() || nextStamp() || nextMorning() || nextLesson();
    if (!next) return;
    party = Object.assign(next, { shownAt: clock() });
    $('party').hidden = false;
    $('fx').textContent = ''; // angka melayang tidak menutupi kartu
    try { render(); } catch (e) { // kartu yang gagal digambar dilewati, jangan sampai tinggal layar gelap yang menahan semua tombol
      console.error(e);
      hideParty();
      return;
    }
    syncInert();
    play(party.kind === 'lesson' ? 'care' : 'build');
    animate($('party').querySelector('.card'), [{ transform: 'scale(.8)', opacity: 0 }, { transform: 'scale(1.04)', opacity: 1, offset: 0.7 }, { transform: 'none' }], 260);
    $('party').querySelector('.btn, button').focus({ preventScroll: true });
  }

  /** Kartu tema hari ini, sekali tiap pagi. */
  let stampShown = 0; // tanggal kartu stempelnya sudah ditawarkan; ditutup berarti menunggu di Menu
  function nextStamp() {
    if (tip || selected !== null || state.event || !stampNow() || stampShown === today()) return null;
    stampShown = today();
    return { kind: 'stamp' };
  }

  function nextMorning() {
    if (tip || selected !== null || state.event) return null;
    if (E.wishReady(state)) {
      const got = E.grantWish(state, Math.random);
      save();
      return { kind: 'granted', ...got };
    }
    const card = E.morning(state);
    const offer = !card && E.festOffer(state);
    if (offer) return { kind: 'fest', offer };
    if (!card) return null;
    E.greet(state);
    save();
    return { kind: 'morning', ...card };
  }

  /** Pelajaran berikutnya. Menunggu penunjuk yang sedang tampil, supaya tidak saling menimpa. */
  function nextLesson() {
    if (tip) return null;
    const ctx = { selected, offline: backFromAway };
    const lesson = E.nextLesson(state, ctx);
    if (!lesson) return null;
    if (!lesson.note) return { kind: 'lesson', lesson, ctx };
    pointAt(E.learn(state, lesson.id, ctx));
    save();
    return null;
  }

  function hideParty() {
    party = null;
    $('party').hidden = true;
    syncInert();
  }

  function dismissParty() {
    const { kind, roomId, lesson, ctx, done } = party;
    if (kind === 'tab') return;
    hideParty();
    if (kind === 'news') { state.news = E.NEWS; save(); }
    if (kind === 'fest' && !done) { E.throwFest(state, null); save(); } // ditutup dengan Escape: hari ini tanpa pesta
    if (lesson) {
      const target = E.learn(state, lesson.id, ctx);
      if (lesson.id === 'offline') backFromAway = false;
      if (target) pointAt(target);
      save();
      render();
      focusOn(target ? selectorFor(target) : '#lobby .guest');
      return;
    }
    render();
    focusOn(kind === 'cat' ? `#room-${roomId} .room-tap` : '#mission .mission');
    nextParty();
  }

  const COMIC_PACE = { panel: 1400, bang: 900 }; // sama dengan --mulai dan jeda tulisan bunyi di index.html
  /** Bunyi komik, tepat saat tulisannya muncul. Batal kalau babnya ditutup, diganti, atau langsung ditampilkan semua. */
  function comicSound(mine) {
    const [at, name, wait = COMIC_PACE.bang] = Komik.BUNYI[mine.id] || [];
    if (!at || calmMotion.matches) return;
    setTimeout(() => { if (sheet === mine && !$('sheet').classList.contains('langsung')) play(name); }, (at - 1) * COMIC_PACE.panel + wait);
  }
  function openSheet(kind, id) {
    const wasOpen = Boolean(sheet);
    if (!wasOpen) sheetOpener = document.activeElement;
    sheet = { kind, id };
    Catat.buka(kind);
    if (kind === 'pindah') moveCode = E.toCode(state, waktu());
    if (kind === 'surat') { // surat tanpa hadiah cukup dibuka
      sheet.fresh = newLetters().map((x) => x.id);
      newLetters().filter((x) => !hasGift(x) && !x.pilihan).forEach((x) => E.takeLetter(state, x));
      parties = parties.filter((x) => x.kind !== 'surat');
      save();
    }
    if (kind === 'book') { toasts = []; showToast(); } // pesan lama tidak menutupi judul bab
    $('fx').textContent = ''; // angka melayang dari menara tidak ikut menutupi lembar
    $('sheet').hidden = false;
    $('scrim').hidden = false;
    // Lembar dari tab tetap menyisakan tab; lembar lain menutup sampai bawah.
    $('sheet').classList.toggle('over', !isTabSheet());
    $('sheet').classList.toggle('baca', kind === 'bab');
    $('sheet').classList.remove('langsung');
    if (kind === 'bab') comicSound(sheet);
    if (kind === 'pamer') drawShare();
    if ((kind === 'mini' || kind === 'rekor') && Akun.siapa() && Akun.temanBasi()) isiLembar(() => Akun.muatTeman(), () => {});
    if (kind === 'teman' && Akun.siapa()) isiLembar(() => Akun.muatTeman(), () => {});
    if (kind === 'kunjung') {
      isiLembar(() => Akun.urusTeman('temanKunjung', id), (milik, r) => {
        milik.hotel = E.peekHotel(r.hotel, Date.now());
        milik.dititipi = Boolean(r.dititipi);
        if (!milik.hotel) milik.pesan = pesanAkun('server');
      });
    }
    render();
    syncInert();
    if (!wasOpen) animate($('sheet'), [{ transform: 'translateY(40%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 200);
    const close = $('sheet').querySelector('.sheet-head .icon-btn');
    close.focus({ preventScroll: true });
  }

  function closeSheet() {
    if (!sheet) return;
    sheet = null;
    $('sheet').hidden = true;
    $('scrim').hidden = true;
    syncInert();
    if (sheetOpener && sheetOpener.isConnected) sheetOpener.focus({ preventScroll: true });
    render();
    nextParty();
  }

  /** Nama yang ditulis pemain sendiri, tidak ikut diterjemahkan. */
  function ownWords() {
    const own = Object.values(state.names).concat(state.pet ? state.pet.name : '', state.pal ? state.pal.name : '', sheet && sheet.draft ? sheet.draft : '');
    if (Akun.siapa()) own.push(Akun.siapa().nama);
    return own.concat(own.map((x) => String(x || '').toUpperCase()));
  }

  function render() {
    if (Lang.on) Lang.keep(ownWords());
    spot = E.spotlight(state, { selected, pointing: Boolean(tip) });
    renderHud();
    renderMission();
    renderLobby();
    renderTower();
    renderBanner();
    tellAlbums();
    renderTabs();
    renderCareAll();
    renderSheet();
    renderParty();
    $('app').classList.toggle('placing', selected !== null);
    $('app').classList.toggle('guiding', Boolean(state.guide));
    syncInert();
  }

  // ================================================================ Penunjuk

  const HAND = `<svg viewBox="0 0 44 52" aria-hidden="true"><path d="M16 5q5-5 10 0v18l9 2q6 1.500 6 7v6q0 11-11 11h-7q-6 0-9-5L4 31q-2-5 2-6 4-1 6 2l4 4z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M26 24v7M33.500 26v6" stroke="${INK}" stroke-width="2.500" stroke-linecap="round"/></svg>`;

  function selectorFor(t) {
    const room = `#room-${t.roomId}`;
    if (t.kind === 'look') {
      return {
        coins: '.balance', hearts: '#hearts', mission: '#mission .mission', lobby: '#lobby', room, bubble: `${room} .bubble`,
        mood: `${room} .tag`, like: `${room} .like`, book: '#help', guest: '#lobby .pick .info', trait: `#lobby [data-id="${t.guestId}"] .trait`,
      }[t.look];
    }
    return {
      guest: `#lobby [data-act="pick"][data-id="${t.guestId}"]`,
      room,
      care: `${room} .bubble`,
      repair: `${room} .bubble`,
      snap: `${room} .snap`,
      kid: `${room} .kid`,
      upgrade: '#tabs [data-id="bangun"]',
      lot: '#lot .btn',
      fac: `.floor[data-key="f${t.floor}"] .fac`,
      tab: `#tabs [data-id="${t.tab}"]`,
      careall: '#careall .btn',
      runaway: '.runaway',
      calm: '#banner [data-act="calm"]',
      book: '#help',
      mission: '#mission .mission',
      sheet: `#sheet [data-key="${t.row}"]`,
      wait: t.roomId ? room : '#lobby',
    }[t.kind];
  }

  const UP_TEXT = 'Tap untuk naikkan kamar';

  /** Sasaran panduan di dalam lembar yang sedang terbuka. */
  function guideInSheet(t) {
    if (t.info) return null;
    if (isTabSheet()) {
      if (sheet.kind === 'bangun' && t.kind === 'upgrade') {
        return { ...t, sel: `#sheet [data-act="upRoom"][data-id="${t.roomId}"]`, text: UP_TEXT };
      }
      if (sheet.kind === 'misi' && t.kind === 'mission') return { ...t, sel: '#sheet [data-act="claim"]' };
      return { ...t, kind: 'close', sel: '#sheet [data-act="close"]', text: 'Tutup ini untuk lanjut panduan' };
    }
    if (sheet.kind !== 'room' || t.kind === 'wait') return null;
    const here = sheet.id === t.roomId;
    if (here && t.kind === 'care') return { ...t, sel: `#sheet .need [data-need="${t.need}"]`, text: 'Tap untuk merawat' };
    if (here && t.kind === 'upgrade') return { ...t, sel: '#sheet .row [data-act="upRoom"]', text: UP_TEXT };
    if ((t.kind === 'guest' || t.kind === 'room') && $('sheet').querySelector('[data-act="placeHere"]')) {
      return { ...t, kind: 'place', sel: '#sheet [data-act="placeHere"]', text: 'Tap untuk memasukkan tamu ini' };
    }
    return { ...t, kind: 'close', sel: '#sheet [data-act="close"]', text: 'Tutup lembar ini dulu' };
  }

  /** Yang harus ditunjuk sekarang: petunjuk dari baris misi lebih dulu, lalu panduan. */
  function pointerTarget() {
    if (party) return null;
    if (tip && (clock() > tip.until || reading())) tip = null;
    if (tip) return { ...tip.target, sel: selectorFor(tip.target), once: true };
    const t = E.guideTarget(state, selected);
    if (!t) return null;
    return sheet ? guideInSheet(t) : { ...t, sel: selectorFor(t) };
  }

  function setStyle(el, name, value) { if (el.style[name] !== value) el.style[name] = value; }
  const move = (el, x, y) => setStyle(el, 'transform', `translate(${Math.round(x)}px, ${Math.round(y)}px)`);

  /** Isi balon teks: sorotan yang dibaca punya tombol Lanjut, langkah latihan cukup Lewati. */
  function tipHTML(t) {
    if (t.once || sheet) return `<span>${t.text}</span>`;
    const p = E.guideProgress(state);
    const mark = `<small>${p.part} ${p.at}/${p.of}</small>`;
    const skip = '<button data-act="skipGuide" aria-label="Lewati panduan">Lewati</button>';
    if (!t.info) return `<span>${t.text}${mark}</span>${skip}`;
    const legend = t.legend ? `<ul>${E.NEEDS.map((n) => `<li>${icon(n)}${NEED_WORD[n]}</li>`).join('')}</ul>` : '';
    return `<div class="say">${t.text}${legend}</div><div class="nav">${mark}${skip}<button class="next" data-act="guideNext">Lanjut</button></div>`;
  }

  /** Lembar kamar atau tab ditutup saat ada sorotan yang harus dibaca, supaya sasarannya terlihat. */
  function settleGuide() {
    if (sheet && (sheet.kind === 'room' || isTabSheet()) && (E.guideInfo(state, selected) || E.guideCard(state))) closeSheet();
  }

  const HAND_ROOM = 46; // jarak balon teks dari sasaran supaya tangan muat di antaranya
  let pointerKey = '';

  /** Dipanggil tiap frame supaya penunjuk menempel walau menara digulir, layar berubah, atau elemen pindah. */
  function trackPointer() {
    requestAnimationFrame(trackPointer);
    if (document.hidden) return;
    const target = pointerTarget();
    // Tidak ada yang ditunjuk dan tidak ada pesan: jangan mengukur layar tiap frame.
    if (!target && $('guide').hidden && !$('toasts').firstChild) return;
    const app = $('app').getBoundingClientRect();
    const stage = $('stage').getBoundingClientRect();
    const stageTop = stage.top - app.top;
    const stageBottom = stage.bottom - app.top;
    const el = target && document.querySelector(target.sel);
    const banner = $('banner').offsetHeight;
    const info = Boolean(target && target.info);
    // Sasaran sorotan hilang (seharusnya tidak terjadi): lewati saja daripada layar terkunci.
    if (info && !el) { E.guideNext(state); render(); return; }
    $('shield').hidden = !info;
    if (!info) infoKey = '';
    let toastTop = sheet ? $('mission').firstElementChild.getBoundingClientRect().top - app.top : stageTop + (banner ? banner + 16 : 8);
    if (el) {
      const key = target.kind + target.sel;
      if (key !== pointerKey) {
        pointerKey = key;
        if (target.text) $('guide-say').textContent = target.text;
        if (sheet && target.kind === 'upgrade') {
          const body = el.closest('.sheet-body');
          if (body) {
            const gap = el.getBoundingClientRect().bottom - body.getBoundingClientRect().bottom + 16;
            if (gap > 0) body.scrollTop += gap;
          }
        }
        if (target.roomId && !sheet) showRoom(target.roomId);
        else if (['lot', 'runaway', 'fac'].includes(target.kind)) scrollToEl(el);
      }
      const words = $('tip');
      const r = el.getBoundingClientRect();
      const box = { left: r.left - app.left, right: r.right - app.left, top: r.top - app.top, bottom: r.bottom - app.top };
      let away = 0; // -1: sasaran tergulir ke atas, 1: ke bawah
      if (el.closest('#stage')) {
        away = box.bottom < stageTop + 24 ? -1 : box.top > stageBottom - 24 ? 1 : 0;
        box.top = clamp(box.top, stageTop + 4, stageBottom - 4);
        box.bottom = clamp(box.bottom, stageTop + 4, stageBottom - 4);
      }
      if (away && target.text) target.text = `Geser menara, lihat ke ${away < 0 ? 'atas' : 'bawah'}`;
      patch(words, target.text ? tipHTML(target) : '');
      words.className = info ? 'read' : '';
      words.hidden = !target.text;

      const middle = (box.left + box.right) / 2;
      const noTap = ['wait', 'sheet', 'look'].includes(target.kind) && !away;
      const gap = noTap ? 8 : HAND_ROOM;
      const height = words.offsetHeight;
      const above = away ? away > 0 : box.top - height - gap > 60;

      const ring = $('ring');
      ring.hidden = Boolean(away);
      ring.className = !info && (target.once || ['wait', 'room', 'close'].includes(target.kind)) ? 'soft' : '';
      move(ring, box.left - 4, box.top - 4);
      setStyle(ring, 'width', Math.round(box.right - box.left + 8) + 'px');
      setStyle(ring, 'height', Math.round(box.bottom - box.top + 8) + 'px');

      const wordsTop = above ? box.top - gap - height : box.bottom + gap;
      // Di dalam lembar, tombol tutup di kanan atas dibiarkan terlihat.
      const edge = sheet ? 60 : 8;
      move(words, Math.max(8, Math.min(middle - words.offsetWidth / 2, app.width - words.offsetWidth - edge)), wordsTop);
      $('hand').hidden = noTap;
      $('hand').className = above ? 'down' : '';
      move($('hand'), Math.min(app.width - 46, middle - 21), above ? box.top - 44 : box.bottom - 6);
      if (target.text && wordsTop < toastTop + 60 && wordsTop + height > toastTop) toastTop = wordsTop + height + 6;
    } else pointerKey = '';
    $('guide').hidden = !el;
    if (info && infoKey !== state.guide) {
      infoKey = state.guide;
      infoAt = clock();
      $('tip').querySelector('.next').focus({ preventScroll: true });
    }
    setStyle($('toasts'), 'top', Math.round(toastTop) + 'px');
  }

  const showRoom = (id) => scrollToEl(roomEl(id));

  /** Menggulir menara hanya bila sasarannya tidak terlihat utuh. */
  function scrollToEl(el) {
    if (!el) return;
    const box = $('scroll');
    const view = box.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (r.top >= view.top && r.bottom <= view.bottom + 4) return;
    box.scrollTo({ top: box.scrollTop + r.top - view.top - (view.height - r.height) / 2, behavior: calmMotion.matches ? 'auto' : 'smooth' });
  }

  /** Mengantar pemain ke sebuah sasaran, dipakai baris misi. */
  function pointAt(target) {
    if (target.kind === 'sheet') {
      openSheet(target.sheet, target.id);
      const row = document.querySelector(selectorFor(target));
      const body = $('sheet').querySelector('.sheet-body');
      if (row) body.scrollTop += row.getBoundingClientRect().top - body.getBoundingClientRect().top - 40;
    }
    tip = { target, until: clock() + (target.kind === 'sheet' ? 2500 : 6000) };
    pointerKey = '';
  }

  // ================================================================ Umpan balik

  function animate(el, frames, ms, easing = 'ease-out') {
    if (!el || calmMotion.matches || !el.animate) return null;
    return el.animate(frames, { duration: ms, easing });
  }

  // Jadwal milik tamu, bukan SVG yang berganti tiap kali pose berubah.
  calmMotion.addEventListener('change', () => {
    if (calmMotion.matches) document.querySelectorAll('.cat').forEach((box) => {
      box.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    });
  });
  const gestures = new WeakMap();
  const kidRest = new WeakMap();
  const caring = new WeakMap();
  function moveCat(svg, part, steps, ms) {
    svg.querySelectorAll('.art-' + part).forEach((el) => {
      animate(el, steps.map((transform) => ({ transform })), ms, 'ease-in-out');
    });
  }

  function idleCat(svg, choice) {
    const move = (part, steps, ms) => moveCat(svg, part, steps, ms);
    const rest = 'none';
    const show = (part, opacity, ms) => svg.querySelectorAll('.art-' + part).forEach((el) => animate(el, { opacity }, ms));
    if (choice === 0 && ['payung', 'astro'].includes(svg.dataset.key)) choice = 1;
    if (choice === 0) {
      // Telinga menyatu dengan kepala. Selama berkedut, tekuk hanya bagian di atas mata.
      svg.querySelectorAll('.art-head').forEach((head) => {
        const ears = head.cloneNode(true);
        ears.removeAttribute('class');
        ears.style.cssText = 'clip-path:inset(-15% -15% 70% -15%);transform-origin:57px 37px';
        head.style.clipPath = 'inset(29% -15% -15%)';
        head.after(ears);
        const a = animate(ears, [0, -13, 4, -8, 0].map((d) => ({ transform: `skewX(${d}deg)` })), 420);
        const done = () => { head.style.clipPath = ''; ears.remove(); };
        if (a) a.onfinish = a.oncancel = done; else done();
        move('head', [rest, rest], 420);
      });
    } else if (choice === 1) {
      move('head', [rest, 'translateX(6px) rotate(7deg)', 'translateX(6px) rotate(7deg)', rest], 1050);
    } else if (choice === 2) {
      move('head', [rest, 'translateY(6px) rotate(-6deg)', 'rotate(5deg)', rest], 1420);
      show('lick', [0, 1, 1, 1, 0], 790);
      move('lick', ['scaleY(0)', rest, 'scaleY(.2)', rest, 'scaleY(0)'], 790);
      move('paw', [rest, 'translate(10px,-29px)', 'translate(10px,-29px)', 'translate(-8px,-64px)', 'translate(-9px,-38px)', rest], 1420);
      show('paw', [0, 1, 1, 1, 0], 1420);
      show('foot', [1, 0, 0, 0, 1], 1420);
    } else if (choice === 3) {
      move('head', [rest, 'translateY(-4px) rotate(4deg)', rest], 1260);
      show('mouth', [1, 0, 0, 1], 1260);
      show('yawn', [0, 1, 1, 0], 1260);
      move('yawn', ['scaleY(0)', rest, rest, 'scaleY(0)'], 1260);
      move('eyes', [rest, 'scaleY(.1)', 'scaleY(.1)', rest], 1260);
    } else {
      move('whole', [rest, 'scale(1.09,.89)', 'scale(.93,1.08) rotate(-3deg)', rest], 1380);
    }
  }

  function idleRooms() {
    if (calmMotion.matches || document.hidden) return;
    state.rooms.forEach(({ cat, id }) => {
      if (!cat || cat.away) return;
      if (cat.kid && cat.kid !== 'baru') { // sesekali beraksi sendiri, tanpa suara
        const wait = kidRest.get(cat);
        if (!wait || state.t >= wait) { kidRest.set(cat, state.t + 9 + Math.random() * 9); if (wait) kidAct(id, '', false); }
      }
      let g = gestures.get(cat);
      if (!g) {
        g = { next: state.t + 6 + Math.random() * 8, choice: Math.floor(Math.random() * 5) };
        gestures.set(cat, g);
      }
      if (state.t < g.next || caring.has(cat) || catPose(cat) !== 'sit') return;
      const svg = roomEl(id)?.querySelector('.cat:not(.bayang) .art-cat:not(.art-still)');
      if (svg) idleCat(svg, g.choice);
      g.next = state.t + 6 + Math.random() * 8;
      g.choice = (g.choice + 1) % 5;
    });
  }

  function reactCat(box, need) {
    const svg = box?.querySelector('.art-cat:not(.art-still)');
    if (!svg || !svg.animate || calmMotion.matches) return;
    box.querySelector('.art-treat')?.remove();
    box.insertAdjacentHTML('beforeend', PAINTERS.treat(need));
    const prop = box.lastElementChild;
    const play = need === 'main', bath = need === 'bersih';
    const steps = play ? [0, 12, 0, -12, 0] : [0, 0, 0, 0, 0];
    moveCat(svg, 'whole', [...steps.map((x) => `translateX(${x}px) rotate(${x / 2}deg)`),
      'scale(1.08,.9)', 'translateY(-17px) rotate(4deg)', 'none'], 1330);
    if (bath) {
      prop.querySelectorAll('.art-bubble').forEach((el, i) => {
        animate(el, { opacity: [0, 1, 1, 0], transform: ['translateY(25px)', `translateY(-${26 + i * 4}px)`] }, 660 + i * 50).onfinish = () => el.remove();
      });
      moveCat(svg, 'head', [0, -7, 7, -7, 7, 0].map((d) => `rotate(${d}deg)`), 820);
    } else if (play) {
      animate(prop, { transform: ['none', 'translate(58%,-16%)', 'translate(30%,0)', 'none'] }, 780, 'ease-in-out');
    } else {
      moveCat(svg, 'head', [0, 12, 2, 12, 2, 12, 0].map((y) => `translateY(${y}px)`), 860);
      moveCat(svg, 'mouth', [1, 2, 1, 2, 1, 2, 1].map((y) => `scaleY(${y})`), 860);
      moveCat(prop, 'crumb', ['none', 'translateY(-12px)', 'none', 'translateY(-14px)', 'none'], 790);
    }
    const fade = animate(prop, { opacity: [0, 1, 1, 1, 0] }, 990);
    if (fade) fade.onfinish = fade.oncancel = () => prop.remove(); else prop.remove();
  }

  function careMotion(id, need) {
    const cat = E.getRoom(state, id)?.cat;
    if (!cat || calmMotion.matches) return;
    clearTimeout(caring.get(cat));
    const timer = setTimeout(() => caring.delete(cat), 1340);
    caring.set(cat, timer);
    // Tunggu render dari tap agar pose baru tidak memutus gerak.
    queueMicrotask(() => {
      if (caring.get(cat) !== timer) return;
      reactCat(roomEl(id)?.querySelector('.cat'), need);
      if (sheet?.kind === 'room' && sheet.id === id) reactCat($('sheet').querySelector('.cat-head .cat'), need);
    });
  }

  function leaveRoom(e, mood) {
    const bg = roomEl(e.roomId)?.querySelector('.bg');
    if (!bg || calmMotion.matches) return;
    bg.insertAdjacentHTML('beforeend', catSVG(e.cat.type, { mood }));
    const box = bg.lastElementChild;
    dress(box);
    animate(roomEl(e.roomId).querySelector('.vacant'), { opacity: [0, 0, 1] }, 520, 'ease-in');
    const jump = animate(box.firstElementChild, [
      { transform: 'none' }, { transform: 'translate(10%,-12%) rotate(7deg)', opacity: 1 },
      { transform: 'translate(31%,8%) scale(.6)', opacity: 0 },
    ], 520, 'ease-in');
    if (jump) jump.onfinish = jump.oncancel = () => box.remove(); else box.remove();
  }

  const pop = (el) => animate(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 220);
  const shake = (el) => animate(el, [0, -5, 5, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })), 240);

  let toasts = []; // [0] sedang tampil, sisanya menunggu; aturannya di E.queueToast
  let toastTimer = 0;

  function toast(text, rank = 'jawab') {
    const shown = toasts[0];
    toasts = E.queueToast(toasts, { text, rank });
    if (toasts[0] !== shown) showToast();
  }

  /** Selalu hanya satu pesan di layar. */
  function showToast() {
    clearTimeout(toastTimer);
    const box = $('toasts');
    box.textContent = '';
    if (!toasts.length) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = toasts[0].text;
    box.appendChild(el);
    animate(el, [{ transform: 'translateY(-12px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 160);
    toastTimer = setTimeout(() => { toasts = toasts.slice(1); showToast(); }, 2200 + el.textContent.length * 45);
  }

  // Tingkah kucing cilik. pose = [detik ke berapa (ms), gambarnya], go = gerak badannya, say = yang melayang di atasnya, mama = gerak induknya.
  // Tidak ada putaran penuh: si kecil tidak pernah tampil terbalik.
  const turnAt = (at, side) => [[at, 1.25], [at + 0.055, 0.45], [at + 0.06, -0.45], [at + 0.115, -1.25]].map(([offset, w]) => ({ offset, transform: `translateX(${w * side > 0 ? -10 : -22}px) scale(${w * side},1.25)` })); // berbalik badan tanpa sempat menipis habis
  const KID_ACTS = {
    guling: { ms: 2100, pose: [[160, 'guling'], [1650, '']], go: ['none', 'scale(1.2,.8)', 'translateX(-16px) rotate(-16deg) scale(1.3)', 'translateX(-40px) rotate(14deg) scale(1.3)', 'translateX(-22px) rotate(-16deg) scale(1.3)', 'translateX(-4px) rotate(12deg) scale(1.3)', 'translateY(-15px) scale(1.15)', 'scale(1.18,.84)', 'none'] },
    kejar: { ms: 2900, pose: [[60, 'kejar'], [1750, 'jatuh'], [2650, '']], go: ['none', ...[0.08, 0.2, 0.32, 0.44].flatMap((at, i) => turnAt(at, i % 2 ? -1 : 1)), { transform: 'translateX(-10px) scale(1.25)', offset: 0.6 }, 'translateX(-10px) scale(1.25) rotate(-7deg)', 'translateX(-10px) scale(1.25) rotate(7deg)', 'scale(1.2) rotate(-4deg)', 'none'] },
    jatuh: { ms: 2700, pose: [[880, 'jatuh'], [2150, '']], go: ['none', 'scale(1.2,.76)', 'translate(-18px,-50px) rotate(-10deg) scale(1.1,1.25)', 'translateX(-32px) scale(1.5,.7)', 'translateX(-32px) scale(1.25)', 'translateX(-32px) rotate(-7deg) scale(1.25)', 'translateX(-32px) rotate(7deg) scale(1.25)', 'translateX(-32px) scale(1.25)', 'translate(-14px,-18px) scale(1.1)', 'none'] },
    peluk: { ms: 2500, say: () => icon('heart').repeat(2), mama: ['none', 'none', 'scale(1.05,.95) rotate(3deg)', 'rotate(-2deg)', 'scale(1.05,.95) rotate(3deg)', 'none', 'none'], go: ['none', 'translate(-20px,-18px) scale(1.15)', 'translateX(-40px) scale(1.2)', 'translateX(-50px) rotate(-12deg) scale(1.2)', 'translateX(-42px) rotate(4deg) scale(1.2)', 'translateX(-50px) rotate(-12deg) scale(1.2)', 'translateX(-42px) scale(1.2)', 'translate(-20px,-18px) scale(1.15)', 'none'] },
    joget: { ms: 2500, say: () => '♪ ♫', go: ['none', 'translate(-6px,-10px) rotate(-14deg) scale(1.2)', 'translateX(-12px) scale(1.3,1.05)', 'translate(-18px,-10px) rotate(14deg) scale(1.2)', 'translateX(-12px) scale(1.3,1.05)', 'translate(-6px,-10px) rotate(-14deg) scale(1.2)', 'translateX(-12px) scale(1.3,1.05)', 'translate(-18px,-10px) rotate(14deg) scale(1.2)', 'none'] },
    meong: { ms: 1900, say: () => 'MEONG!', tune: 'meong', mama: ['none', 'none', 'translateY(-14px) scale(.96,1.05)', 'scale(1.06,.93)', 'none', 'none'], go: ['none', 'scale(1.2,.74)', 'translateX(-10px) scale(1.65,1.75)', 'translateX(-14px) scale(1.65)', 'translateX(-8px) scale(1.65)', 'translateX(-12px) scale(1.6)', 'scale(.94,1.05)', 'none'] },
  };
  const kidPlay = new WeakMap(); // tamu -> { name, pose } selama si kecil beraksi; name tetap diingat untuk giliran berikutnya

  /** Menjalankan satu tingkah. Tanpa name, tingkah berikutnya dalam urutan. Ditekan saat masih beraksi: dibiarkan selesai dulu. */
  function kidAct(id, name = '', loud = true) {
    const cat = E.getRoom(state, id)?.cat;
    const was = cat && kidPlay.get(cat);
    if (!cat || !cat.kid || (was && was.busy)) return;
    // Yang tidak berganti pose tidak akan terlihat kalau perangkatnya meminta tanpa gerak.
    const names = Object.keys(KID_ACTS).filter((x) => !calmMotion.matches || KID_ACTS[x].pose);
    const next = name || names[(names.indexOf(was ? was.name : cat.kid) + 1) % names.length];
    const act = KID_ACTS[next];
    const now = { name: next, pose: '', busy: true };
    kidPlay.set(cat, now);
    (act.pose || []).forEach(([at, pose]) => setTimeout(() => { now.pose = pose; render(); }, at));
    setTimeout(() => { now.busy = false; now.pose = ''; render(); }, act.ms);
    const box = roomEl(id);
    if (!box) return;
    animate(box.querySelector('.kid-body'), act.go.map((x) => (typeof x === 'string' ? { transform: x } : x)), act.ms, 'ease-in-out');
    const mama = act.mama && box.querySelector('.cat .art-cat');
    if (mama) moveCat(mama, 'whole', act.mama, act.ms);
    if (!loud) return;
    play(act.tune || 'cilik');
    if (act.say) floatFrom(box.querySelector('.kid'), act.say(), { delay: 350, ms: 1500 });
  }

  /** Angka atau ikon melayang dari sebuah elemen. */
  function floatFrom(el, html, { delay = 0, ms = 1300, cls = '' } = {}) {
    if (!el || (sheet && el.closest('#stage'))) return; // menara sedang tertutup lembar
    const app = $('app').getBoundingClientRect();
    const stage = $('stage').getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const y = r.top + r.height * 0.45;
    if (y < stage.top || y > app.bottom || (el.closest('#stage') && y > stage.bottom)) return;
    const node = document.createElement('div');
    node.className = 'float ' + cls;
    node.innerHTML = html;
    Lang.dom(node); // sebelum lebarnya diukur
    $('fx').appendChild(node);
    node.style.left = Math.min(app.width - node.offsetWidth - 6, Math.max(6, r.left - app.left + r.width / 2 - node.offsetWidth / 2)) + 'px';
    node.style.top = y - app.top + 'px';
    const still = calmMotion.matches || !node.animate;
    if (!still) {
      node.style.opacity = 0;
      node.animate([
        { transform: 'translateY(8px) scale(.6)', opacity: 0 }, { transform: 'translateY(-8px) scale(1.1)', opacity: 1, offset: 0.2 },
        { transform: 'translateY(-34px)', opacity: 1, offset: 0.75 }, { transform: 'translateY(-54px)', opacity: 0 },
      ], { duration: ms, delay, easing: 'ease-out' });
    }
    setTimeout(() => node.remove(), ms + delay);
  }

  let audio = null;
  let band = null; // pemutar musik
  const TUNES = { // [frekuensi, mulai, lama]
    cilik: [[880, 0, 0.06], [1175, 0.08, 0.08], [1397, 0.18, 0.1]], meong: [[698, 0, 0.1], [1047, 0.08, 0.16], [784, 0.24, 0.2]],
    klik: [[1200, 0, 0.03], [700, 0.05, 0.05]], tok: [[220, 0, 0.07], [330, 0, 0.04], [220, 0.22, 0.07], [330, 0.22, 0.04]], byur: [[300, 0, 0.12], [420, 0.08, 0.14], [260, 0.18, 0.28]],
    kembang: [[420, 0, 0.12], [640, 0.1, 0.16], [120, 0.5, 0.2], [1320, 0.54, 0.1], [1760, 0.62, 0.14]], kembang2: [[380, 0, 0.12], [580, 0.1, 0.16], [100, 0.5, 0.24], [1175, 0.55, 0.1], [1568, 0.64, 0.16]],
    bruk: [[110, 0, 0.22], [160, 0.03, 0.12], [90, 0.12, 0.3]], blup: [[330, 0, 0.07], [520, 0.09, 0.1]],
    kring: [[1568, 0, 0.5], [2093, 0.01, 0.6], [1568, 0.16, 0.5], [2093, 0.17, 0.7]],
    tap: [[520, 0, 0.05]], care: [[660, 0, 0.07], [880, 0.07, 0.09]], coin: [[988, 0, 0.06], [1319, 0.06, 0.14]],
    buy: [[523, 0, 0.08], [659, 0.08, 0.08], [784, 0.16, 0.16]], no: [[196, 0, 0.12]],
    alert: [[740, 0, 0.1], [587, 0.12, 0.1], [740, 0.24, 0.14]], build: [[392, 0, 0.1], [523, 0.1, 0.1], [659, 0.2, 0.1], [1047, 0.3, 0.25]],
  };
  function play(name) {
    // Konteks audio baru dibuat dari tap pertama; lihat onClick.
    if (!audio || state.mute) return;
    try {
      TUNES[name].forEach(([freq, at, len]) => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        const t = audio.currentTime + at;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.09, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
        osc.connect(gain).connect(audio.destination);
        osc.start(t);
        osc.stop(t + len + 0.02);
      });
    } catch (e) { /* suara hanya pelengkap */ }
  }
  function wakeAudio() {
    if (state.mute && !state.music) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!audio && Ctx) audio = new Ctx();
      // Selain 'suspended', iPhone memakai 'interrupted' setelah ada telepon.
      if (audio && audio.state !== 'running') audio.resume().catch(() => {});
    } catch (e) { audio = null; }
  }
  /** Pesta punya lagunya sendiri, kecuali Pesta Piyama yang memakai lagu tidur. */
  function tune() {
    if (Play.active()) return 'pesta';
    const fest = E.festId(state);
    if (fest) return fest === 'piyama' ? 'malam' : 'pesta';
    const { phase } = E.clock(state);
    return E.atBranch(state) ? state.place + (phase === 'malam' ? 'malam' : '') : phase;
  }
  /** Dipanggil tiap putaran. Musik mengecil saat ada kartu atau lembar yang dibaca. */
  function playMusic() {
    if (!audio || audio.state !== 'running') return;
    try {
      if (!band) band = Music.player(audio);
      band.update(state.music ? tune() : null, paused() && !Play.active() ? 0.45 : 1);
    } catch (e) { /* musik hanya pelengkap */ }
  }
  /** Tab disembunyikan atau layar mati: semua suara ikut berhenti. */
  function sleepAudio() {
    if (audio && audio.state === 'running') audio.suspend().catch(() => {});
  }

  const roomEl = (id) => $('room-' + id);

  const BILL_TIME = 1500; // bayarannya sempat terbaca sebelum kartu perayaan menutupi menara

  function showEvents(events) {
    events.forEach((e) => {
      if (e.type === 'checkout') {
        const face = E.moodFace(e.cat.mood);
        leaveRoom(e, face);
        const hearts = e.hearts ? `${icon('heart')}+${e.hearts}` : '';
        floatFrom(roomEl(e.roomId), `${icon(face)}${MOOD_TEXT[face]}${icon('kanan')}${icon('coin')}+${fmt(e.coins)} ${hearts}`, { delay: 360, ms: 2240, cls: 'bill' });
        pop($('coins'));
        play('coin');
        if (e.firstHearts) {
          toast('Hati membuka lantai dan kucing baru', 'kabar');
          pop($('hearts'));
        } else if (E.isHidden(state, e.cat.type) && face !== 'happy') toast('Tamu misterius pulang tanpa bercerita. Besok dia datang lagi.', 'kabar');
        else if (e.firstVisit) toast(`${E.catType(e.cat.type).name} masuk album!`, 'obrolan');
      } else if (e.type === 'regular') celebrate({ kind: 'regular', regular: e.regular }, BILL_TIME);
      else if (e.type === 'bond') {
        const bond = E.bondOf(e.regular);
        if (e.top || !e.told) celebrate({ kind: 'bond', regular: e.regular, level: e.level }, BILL_TIME);
        else toast(`${e.regular.name} sekarang ${bond.name}, bayar +${percent(bond.pay)}`, 'kabar');
      } else if (e.type === 'trip') toast(`${e.name} pergi liburan. Besok pulang.`, 'obrolan');
      else if (e.type === 'mail') toast(`Ada kartu pos dari ${e.name}`, 'kabar');
      else if (e.type === 'snap') $('live').textContent = `Ada momen lucu di kamar ${e.roomId}. Tap kameranya.`;
      else if (e.type === 'drama') toast(`Ada kabar soal ${state.drama.a.name} dan ${state.drama.b.name}`, 'kabar');
      else if (e.type === 'nap') toast(`Ada yang ketiduran di ${E.FLOORS[e.floor].name}. Tap untuk menyelimuti.`, 'obrolan');
      else if (e.type === 'birthday') toast(`${e.name} di kamar ${e.roomId} ulang tahun! Tap kuenya.`, 'kabar');
      else if (e.type === 'dream') $('live').textContent = `Ada yang bermimpi di kamar ${e.roomId}. Tap gelembungnya.`;
      else if (e.type === 'level') {
        if (e.wear || e.title) celebrate({ ...e, kind: 'level' }, BILL_TIME);
        else toast(`Naik ke Level ${e.level}! +${fmt(e.coins)} koin`, 'kabar');
        pop($('level'));
      }
      else if (e.type === 'wave') {
        const text = PLACES[state.place].seen;
        if (E.findCount(state, state.place) < 2) toast(text, 'obrolan'); else $('live').textContent = text; // setelah kenal, cukup terlihat di depan hotel
      }
      else if (e.type === 'neighbor') toast(e.met ? `${E.NEIGHBOR.name} lewat lagi. Sapa, yuk.` : 'Ada kucing tetangga lewat di depan. Coba sapa.', 'obrolan');
      else if (e.type === 'sticker') {
        if (e.count === 1 || e.ornament) celebrate({ ...e, kind: 'sticker' }, BILL_TIME);
        else toast(`Stiker baru di Album: ${E.STICKERS.find((x) => x.id === e.id).name}`, 'kabar');
      } else if (e.type === 'clue' || e.type === 'reveal') celebrate({ ...e, kind: e.type }, BILL_TIME);
      else if (e.type === 'guestLeft') {
        if (E.isHidden(state, e.guest.type)) toast('Tamu misterius keburu pergi. Besok dia datang lagi.', 'kabar');
      } else if (e.type === 'broken') toast(`${e.name} merusak kamar ${e.roomId}. Tap palu 3 kali.`, 'kabar');
      else if (e.type === 'staffWork') floatFrom(roomEl(e.roomId), icon(e.id === 'teknisi' ? 'palu' : E.STAFF[e.id].need));
      else if (e.type === 'staffRest') toast(`Kas kurang untuk gaji. ${E.STAFF[e.id].name} istirahat dulu.`, 'kabar');
      else if (e.type === 'staffBack') toast(`${E.STAFF[e.id].name} kembali bekerja`, 'obrolan');
      else if (e.type === 'event') { play('alert'); $('live').textContent = $('banner').textContent; }
      else if (e.type === 'eventEnd') toast({ kabur: 'Kucingnya pulang sendiri, agak kesal', viral: 'Sudah tidak viral. Tenang lagi.', rusuh: 'Massa bubar sendiri' }[e.kind], 'obrolan');
      else if (e.type === 'inspection') {
        toast(e.passed ? `Lulus inspeksi ${e.score}%: +${fmt(e.coins)} koin, +${e.hearts} hati` : `Kebersihan ${e.score}%, denda ${fmt(e.coins)} koin`, 'kabar');
        play(e.passed ? 'buy' : 'no');
      }
    });
  }

  // ================================================================ Input

  /** Menjalankan aksi engine: kalau ditolak, jelaskan alasannya. */
  function attempt(result, el) {
    if (!result.ok) { toast(result.reason); shake(el); play('no'); }
    else lastSave = -Infinity; // yang baru dibeli atau diambil disimpan di putaran berikutnya
    return result.ok;
  }

  function place(guestId, roomId, el) {
    const guest = state.queue.find((g) => g.id === guestId);
    const result = E.accept(state, guestId, roomId);
    if (!attempt(result, el)) return;
    selected = null;
    play('care');
    if (sheet) closeSheet(); else render();
    roomEl(roomId).querySelector('.bg .cat')?.remove();
    animate(roomEl(roomId).querySelector('.art-cat'), [
      { transform: 'translate(-27%,8%) scale(.65)', opacity: 0 },
      { transform: 'translate(-10%,-13%) rotate(-6deg)', opacity: 1 },
      { transform: 'scale(1.07,.93)' }, { transform: 'none' },
    ], 540);
    focusNext = `#room-${roomId} .room-tap`;
    // Di tengah panduan perayaan ditahan supaya alurnya tidak terpotong.
    if (result.firstStay && !state.guide) celebrate({ kind: 'cat', id: guest.type, roomId });
  }

  const ACTIONS = {
    pick(id, el) {
      const guest = state.queue.find((g) => g.id === Number(id));
      if (!guest) { attempt({ ok: false, reason: 'Tamunya sudah pergi' }, el); return; }
      selected = guest.id;
      E.guidePick(state);
      play('tap');
      const top = E.rankRooms(state, guest)[0];
      if (top) showRoom(top.roomId);
      focusNext = '#lobby .chip';
    },
    unpick() { selected = null; focusNext = '#lobby .guest'; },
    reject(id, el) {
      const guest = state.queue.find((g) => g.id === Number(id));
      if (!attempt(E.reject(state, Number(id)), el)) return;
      selected = null;
      focusNext = '#lobby .guest';
      toast(guest && E.isHidden(state, guest.type) ? 'Tamu misterius pamit. Besok dia datang lagi.' : 'Tamu pamit, tidak apa-apa');
    },
    place(id, el) { place(selected, id, el); },
    placeHere(id, el) { place(Number(id), el.dataset.room, el); },
    room(id, el) {
      const room = E.getRoom(state, id);
      if (selected !== null) { place(selected, id, el); return; }
      play('tap');
      openSheet('room', id);
    },
    care(id, el) {
      const result = E.care(state, id, el.dataset.need);
      if (!attempt(result, el)) return;
      play('care');
      floatFrom(el, result.tip ? `${icon('coin')}+${result.tip}` : icon(el.dataset.need));
      careMotion(id, el.dataset.need);
    },
    careAll(id, el) {
      const result = E.careAll(state);
      if (!attempt(result, el)) return;
      play('care');
      result.cared.forEach((c, i) => {
        careMotion(c.roomId, c.need);
        floatFrom(roomEl(c.roomId), icon(c.need), { delay: i * 60 });
      });
      toast(`${result.count} kucing dirawat${result.tip ? `, tip +${fmt(result.tip)} koin` : ''}`);
    },
    repair(id, el) {
      const result = E.repair(state, id);
      if (!attempt(result, el)) return;
      play(result.done ? 'buy' : 'tap');
      shake(roomEl(id));
      if (result.done) toast(`Kamar ${id} beres`);
      else floatFrom(el, `${result.left}x lagi`);
    },
    floor(id, el) {
      if (!attempt(E.buildFloor(state), el)) return;
      closeSheet();
      render();
      const box = $('floors');
      const scroll = $('scroll');
      scroll.scrollTo({ top: Math.max(0, box.offsetTop - 150), behavior: calmMotion.matches ? 'auto' : 'smooth' });
      animate(box.firstChild, [{ transform: 'translateY(-40px) scaleY(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420);
      celebrate({ kind: 'floor', id: state.floors });
    },
    upRoom(id, el) {
      const learning = state.guide === 'upgrade';
      if (!attempt(E.upgradeRoom(state, id), el)) return;
      play('buy');
      const room = E.getRoom(state, id);
      const gain = E.roomGain(room.level - 1);
      toast(learning
        ? `Bayaran kamar ${id} naik ${gain}%!`
        : `Kamar ${id} jadi ${E.ROOM_LEVELS[room.level].name}, bayaran naik ${gain}%`);
      pop(sheet ? el : roomEl(id));
    },
    upFacility(id, el) {
      if (!attempt(E.upgradeFacility(state, id), el)) return;
      play('buy');
      pop(el);
      toast(`${E.facilityName(state, id)} naik ke Lv ${state.facilities[id]}`);
    },
    hire(id, el) {
      if (!attempt(E.hireStaff(state, id), el)) return;
      play('buy');
      pop(el);
      toast(state.staff[id].level === 1 ? `${E.STAFF[id].name} mulai bekerja` : `${E.STAFF[id].name} naik ke Lv ${state.staff[id].level}`);
    },
    claim(id, el) {
      const result = E.claimMission(state);
      if (!attempt(result, el)) return;
      play('buy');
      floatFrom(el, `${icon('coin')}+${fmt(result.reward)}`);
      pop($('coins'));
    },
    calm(id, el) {
      const result = E.calmRiot(state, Math.random);
      if (!attempt(result, el)) return;
      play(result.done ? 'buy' : 'tap');
      if (result.done) toast(`Damai! +${fmt(result.coins)} koin, +${result.hearts} hati`);
      else pop(el);
    },
    found(id, el) {
      floatFrom(el, `${icon('heart')}+2`);
      const result = E.findRunaway(state, Math.random);
      if (!attempt(result, el)) return;
      play('buy');
      toast(`Ketemu! +${fmt(result.coins)} koin, +${result.hearts} hati`);
    },
    mail(id, el) {
      const result = E.openMail(state);
      if (!attempt(result, el)) return;
      play('buy');
      celebrate({ ...result, kind: 'postcard' });
      save();
    },
    fest(id, el) {
      if (!party || clock() - party.shownAt < 350 || !attempt(E.throwFest(state, id), el)) return;
      play('build');
      party.done = true;
      dismissParty();
      toast(`${E.FESTS[id].name} dimulai!`);
      save();
    },
    drama(id, el) {
      const result = E.readDrama(state);
      if (!attempt(result, el)) return;
      play('care');
      celebrate({ ...result, kind: 'drama' });
      save();
    },
    dramaEnd(id, el) {
      if (!party || clock() - party.shownAt < 350) return;
      const result = E.endDrama(state, Number(id));
      if (!attempt(result, el)) return;
      play('buy');
      hideParty();
      celebrate({ ...result, kind: 'drama' });
      save();
    },
    game(id) {
      const game = E.GAMES.find((g) => g.id === id);
      if (E.tabLock(state, 'main')) return;
      play('tap');
      Catat.main(id);
      lastGame = id;
      toasts = []; // pesan dari hotel tidak menutupi permainan
      showToast();
      const known = E.CATS.filter((c) => state.album[c.id] > 0).map((c) => c.id);
      Play.start({
        box: $('game'), id, title: game.name, icon, sound: play, best: () => state.games.best[id] && fmt(state.games.best[id]),
        types: (known.length >= 3 ? known : E.CATS.slice(0, 3).map((c) => c.id)).concat(state.pet ? E.petType(state.pet.look) : []),
        rider: state.pet ? E.petType(state.pet.look) : '',
        paint: (kind, ...args) => (kind === 'cat' ? Art.cat(args[0], { mood: args[1], pose: args[2], still: true }) : Art[kind](...args)),
        hand: HAND, fresh: () => E.gameNew(state, id), taught: () => { state.games.seen[id] = true; save(); },
        end(score, far, got) {
          const before = state.games.best[id];
          const r = E.finishGame(state, id, score, got);
          const rival = rivalResult(id, before, game.unit);
          Akun.tandai();
          save();
          play(r.record ? 'build' : 'coin');
          const left = E.gamesPaid(state);
          const fan = known[Math.floor(Math.random() * known.length)] || 'oren';
          return `<div class="card${r.record ? ' record' : ''}"><div class="g-cheer" aria-hidden="true">${Art.cat(fan, { mood: r.record ? 'happy' : 'ok', still: true })}</div><div class="g-result"><h2>${r.record ? 'Rekor baru!' : 'Selesai!'}</h2><p class="total">${fmt(score)} <small>${game.unit}</small></p>${far ? `<p>Meluncur sejauh ${fmt(far)} m</p>` : ''}${r.tips ? `<p>Koin yang tertadah: ${icon('coin')} +${fmt(r.tips)}</p>` : ''}${r.dolls.length ? `<p class="g-dolls">${r.dolls.slice(0, 5).map((d) => Art.capit('boneka', d)).join('')}<span>${r.dolls.length} boneka baru!</span></p>` : ''}${r.record ? (rival ? '' : '<p>Nilai terbaikmu sejauh ini.</p>') : `<p>Rekormu ${fmt(r.best)} ${game.unit}</p>`}${rival}
            <p class="gain">${r.coins ? `${icon('coin')} +${fmt(r.coins + r.tips)} ${icon('heart')} +${r.hearts}` : 'Hadiah hari ini sudah habis, rekornya tetap dihitung'}</p>${r.coins ? `<p class="g-left">${left ? `Masih ${left} kali berhadiah hari ini` : 'Itu hadiah terakhir hari ini'}</p>` : ''}</div>
            <div class="g-choices"><button class="btn" data-g="again">Main lagi</button><button class="btn plain" data-g="close">Selesai</button></div></div>`;
        },
        close() { lastFrame = Date.now(); syncInert(); render(); focusOn(`#sheet [data-act="game"][data-id="${id}"]`); },
      });
      syncInert();
    },
    nap(id, el) {
      const result = E.tuckIn(state);
      if (!attempt(result, el)) return;
      play('care');
      floatFrom(el, `${icon('heart')}+${result.hearts}`);
      if (result.first) celebrate({ kind: 'nap', id: result.id, type: result.type, count: result.count });
      save();
    },
    neighbor(id, el) {
      const result = E.greetNeighbor(state);
      if (!attempt(result, el)) return;
      play(result.gift === undefined ? 'care' : 'coin');
      if (result.purr) { floatFrom(el, 'Prrr'); return; }
      if (result.gift !== undefined) {
        floatFrom(el, `${icon('coin')}+${fmt(result.coins)}`);
        toast(giftLines[result.gift], 'kabar');
      } else {
        floatFrom(el, `${icon('heart')}+${result.hearts}`);
        if (result.home) celebrate({ kind: 'neighbor' }); else toast(neighborLines[result.met - 1], 'kabar');
      }
      save();
    },
    pet(id, el) {
      const result = E.patPet(state);
      if (!attempt(result, el)) return;
      play('care');
      pop(el);
      floatFrom(el, result.hearts ? `${icon('heart')}+${result.hearts}` : 'Prrr');
      if (result.first) celebrate({ kind: 'antic', id: result.antic, count: result.count }, 700);
      if (result.hearts || result.first) save();
    },
    petWho(id, el) {
      if (id === 'pal' && !E.palOpen(state)) { attempt({ ok: false, reason: `Temannya datang di Level ${E.PAL.level}` }, el); return; }
      play('tap'); keepName(); sheet.who = id; $('pet-name').value = petDraft().name; focusSegment('petWho');
    },
    star() { play('tap'); parties.unshift({ kind: 'star', at: 0 }); nextParty(); },
    wish(id, el) {
      if (!party || clock() - party.shownAt < 350 || !attempt(E.makeWish(state, id), el)) return;
      play('build');
      party.done = true;
      dismissParty();
      toast('Permintaan terkirim. Tunggu besok pagi!', 'kabar');
      save();
    },
    kid(id, el) {
      const { cat } = E.getRoom(state, id) || {};
      if (cat && cat.kid && cat.kid !== 'baru') { kidAct(id); return; } // hadiahnya sekali, mainnya sepuasnya
      const result = E.playKid(state, id);
      if (!attempt(result, el)) return;
      kidAct(id, result.trick);
      floatFrom(el, `${icon('heart')}+${result.hearts}`);
      if (result.first) celebrate({ kind: 'kid', id: result.type, trick: result.trick, count: result.count }, KID_ACTS[result.trick].ms + 200);
      save();
    },
    petPart(id) { play('tap'); keepName(); sheet.slot = id; focusSegment('petPart'); },
    petLook(id, el) {
      const slot = sheet.slot || E.PET_PARTS[0];
      if (slot === 'baju' && !E.clothesOpen(state, id)) { attempt({ ok: false, reason: `Baju ${E.clothes(id)[1]} ${E.clothes(id)[6] ? `hadiah acara ${E.clothes(id)[6]}` : E.clothes(id)[5] ? `hadiah album ${ALBUM[E.clothes(id)[5]].title}` : E.clothes(id)[4] ? `dari kartu stempel ke-${E.clothes(id)[4]}` : `terbuka di Level ${E.clothes(id)[3]}`}` }, el); return; }
      play('tap'); keepName(); petDraft().look[slot] = id; render(); pop($('sheet').querySelector('.pet-pic'));
    },
    petName() { play('tap'); petDraft().name = other(PET_NAMES, $('pet-name').value); $('pet-name').value = petDraft().name; },
    adopt(id, el) {
      const pal = sheet.who === 'pal';
      const result = E.adoptPet(state, $('pet-name').value, petDraft().look, sheet.who);
      if (!attempt(result, el)) return;
      play('build');
      closeSheet();
      $('scroll').scrollTop = $('scroll').scrollHeight;
      if (result.first) celebrate({ kind: pal ? 'pal' : 'pet' }); else toast(`${state[pal ? 'pal' : 'pet'].name} suka gaya barunya`);
      save();
    },
    hotelIdea() { play('tap'); $('hotel-name').value = other(HOTEL_IDEAS, $('hotel-name').value); sheet.draft = $('hotel-name').value; },
    rename(id, el) {
      const result = E.renameHotel(state, $('hotel-name').value);
      if (!attempt(result, el)) return;
      play('build');
      closeSheet();
      $('scroll').scrollTop = 0;
      toast(result.name ? `Papannya sekarang "${result.name}"` : 'Papannya kembali seperti semula');
      save();
    },
    dinding() { play('tap'); openSheet('dinding'); },
    /** Ke studio dari dinding; tanpa Kucingku belum ada yang difoto. */
    studioDari() { play('tap'); openSheet(state.pet ? 'studio' : 'kucingku'); },
    fotoPilih(id) { play('tap'); Object.assign(sheet, { pilih: id === '' ? undefined : Number(id), turun: false, ganti: null }); if (state.wall[sheet.pilih]) drawPhoto(state.wall[sheet.pilih]); render(); $('sheet').querySelector('.sheet-body').scrollTop = 0; },
    fotoStar(id, el) {
      if (!attempt(E.starPhoto(state, sheet.pilih), el)) return;
      play('buy');
      sheet.pilih = undefined;
      render();
      save();
    },
    /** Tap pertama bertanya, tap kedua menurunkan. */
    fotoTurun(id, el) {
      play('tap');
      if (id !== 'ya') { sheet.turun = id !== 'batal'; render(); return; }
      if (!attempt(E.dropPhoto(state, sheet.pilih), el)) return;
      Object.assign(sheet, { pilih: undefined, turun: false });
      render();
      save();
    },
    fotoGanti(id, el) {
      if (!attempt(E.hangPhoto(state, sheet.ganti, Number(id)), el)) return;
      play('coin');
      sheet.ganti = null;
      render();
      save();
    },
    fotoPajang(id, el) {
      if (sheet.pajang) { play('tap'); openSheet('dinding'); return; }
      if (!photo) { attempt({ ok: false, reason: 'Fotonya belum siap' }, el); return; }
      const now = sheet.entry;
      if (state.wall.length >= E.WALL.max) { play('tap'); openSheet('dinding'); sheet.ganti = now; render(); return; }
      if (!attempt(E.hangPhoto(state, now), el)) return;
      play('coin');
      sheet.pajang = true;
      toast('Terpajang di dinding foto', 'kabar');
      render();
      save();
    },
    /** Melihat satu foto teman dari dekat. */
    intipFoto(id) { play('tap'); sheet.foto = id === '' ? undefined : Number(id); render(); $('sheet').querySelector('.sheet-body').scrollTop = 0; },
    foto(id) {
      const f = studioNow();
      const i = Number(id.slice(1));
      if (id[0] === 'b') photoPick.b = i ? f.mates[i].name : ''; else photoPick[id[0]] = i;
      play('tap');
      render();
    },
    jepret() {
      play('buy');
      sheet.jepret = true;
      sheet.pajang = false;
      const f = studioNow();
      const now = new Date();
      const mate = f.mates[f.b];
      sheet.entry = { latar: PHOTO.latar[f.a][0], pose: f.k, hari: [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-'), a: { name: state.pet.name, look: { ...state.pet.look } }, b: mate ? { name: mate.name, look: { ...mate.look } } : null };
      drawPhoto(sheet.entry);
      render();
      $('sheet').querySelector('.sheet-body').scrollTop = 0;
      animate($('sheet').querySelector('.foto-hasil'), [{ filter: 'brightness(3)', opacity: 0.4 }, { filter: 'none', opacity: 1 }], 420);
    },
    fotoLagi() { play('tap'); sheet.jepret = false; render(); $('sheet').querySelector('.sheet-body').scrollTop = 0; },
    fotoBentuk(id) {
      if (id === photoShape || !photoOpen()) return;
      play('tap');
      photoShape = id;
      drawPhoto(photoOpen());
      render();
    },
    fotoSimpan(id, el) {
      if (!photo) { attempt({ ok: false, reason: 'Fotonya belum siap' }, el); return; }
      play('tap');
      const link = document.createElement('a');
      link.href = photo.url;
      link.download = photo.file.name;
      link.click();
    },
    fotoBagi() {
      if (!canShare(photo)) return;
      play('tap');
      navigator.share({ files: [photo.file], title: 'Menara Meong', text: Lang.t('Foto kucingku di Menara Meong! Main juga: https://menara-kucing.vercel.app') }).catch(() => {});
    },
    doll(id, el) {
      const result = E.placeDoll(state, el.dataset.room, id);
      if (!attempt(result, el)) return;
      play(result.on ? 'buy' : 'tap');
      render();
      save();
    },
    guard(id, el) {
      const result = E.hireGuard(state, id);
      if (!attempt(result, el)) return;
      play('build');
      toast(`${hotelName(id)} sekarang dijaga. Celengannya terisi ${E.GUARD.rate} kali lebih cepat`);
      render();
      save();
    },
    share(id, el) {
      if (!shareCard) { attempt({ ok: false, reason: 'Gambarnya belum siap' }, el); return; }
      play('tap');
      if (canShare()) {
        navigator.share({ files: [shareCard.file], title: hotelTitle(state.place), text: Lang.t('Ini hotel kucingku! Main juga: https://menara-kucing.vercel.app') }).catch(() => {});
        return;
      }
      const link = document.createElement('a');
      link.href = shareCard.url;
      link.download = 'menara-meong.png';
      link.click();
      toast('Gambarnya disimpan ke folder unduhan');
    },
    wave(id, el) {
      const result = E.pickWave(state);
      if (!attempt(result, el)) return;
      play('coin');
      floatFrom(el, `${icon('coin')}+${fmt(result.coins)} ${icon('heart')}+${result.hearts}`);
      if (result.first) celebrate({ kind: 'find', id: result.id, count: result.count, place: state.place });
      save();
    },
    jar(id, el) {
      const result = E.emptyJar(state, id);
      if (!attempt(result, el)) return;
      play('coin');
      pop($('coins'));
      toast(`Celengan dibuka: +${fmt(result.coins)} koin`);
      save();
    },
    visit(id, el) {
      const result = E.visit(state, id);
      if (!attempt(result, el)) return;
      play('build');
      if (band) band.update(null); // lagu hotel lama memudar, lagu hotel ini langsung mulai
      selected = null;
      tip = null;
      closeSheet();
      render();
      $('scroll').scrollTop = $('scroll').scrollHeight;
      animate($('stage'), [{ opacity: 0 }, { opacity: 1 }], 380);
      if (result.first) celebrate({ kind: 'branch', place: id });
      else toast(result.coins ? `Isi celengan ${hotelName(id)}: +${fmt(result.coins)} koin` : `Sampai di ${hotelName(id)}`);
      save();
    },
    dream(id, el) {
      const result = E.peekDream(state);
      if (!attempt(result, el)) return;
      play('care');
      floatFrom(el, `${icon('heart')}+${result.hearts}`);
      celebrate({ kind: 'dream', id: result.id, name: result.name, count: result.count });
      save();
    },
    cake(id, el) {
      const result = E.blowCake(state);
      if (!attempt(result, el)) return;
      play('buy');
      floatFrom(el, `${icon('heart')}+${result.hearts}`);
      celebrate({ kind: 'ultah', name: result.name, cat: result.cat, hearts: result.hearts });
      save();
    },
    rainbow(id, el) {
      const result = E.catchRainbow(state);
      if (!attempt(result, el)) return;
      play('coin');
      floatFrom(el, `${icon('coin')}+${fmt(result.coins)} ${icon('heart')}+${result.hearts}`);
      render();
      save();
    },
    /** Dari kartu naik level langsung ke lemari baju. */
    tryWear() { hideParty(); openSheet('kucingku'); sheet.slot = 'baju'; render(); },
    /** Bahasa dipasang saat halaman dimuat, jadi gantinya lewat muat ulang. Hotelnya disimpan dulu. */
    lang(id) {
      if (id === (Lang.on ? 'en' : 'id')) return;
      if (!Lang.choose(id)) { toast('Browser memblokir penyimpanan, jadi pilihan bahasa tidak tersimpan'); return; }
      save();
      location.reload();
    },
    playHere() { location.reload(); },
    snap(id, el) {
      const result = E.takePhoto(state);
      if (!attempt(result, el)) return;
      play('buy');
      floatFrom(el, `${icon('heart')}+${result.hearts}`);
      const m = E.MOMENTS.find((x) => x.id === result.id);
      celebrate({ kind: 'photo', id: result.id, count: result.count });
      $('live').textContent = `Foto ${m.name} tersimpan`;
      save();
    },
    goMission() {
      play('tap');
      selected = null;
      pointAt(E.missionTarget(state));
    },
    guideNext() {
      // Tap ganda tidak melompati kartu atau sorotan yang baru muncul.
      if (clock() - (party ? party.shownAt : infoAt) < 350) return;
      const done = state.guide === 'tutup';
      E.guideNext(state);
      play('tap');
      if (party) hideParty();
      const t = E.guideTarget(state, selected);
      if (!t || !t.info) focusNext = t && t.kind !== 'wait' ? selectorFor(t) : '#lobby .guest';
      if (done) toast('Selamat bekerja, Bos!');
      save();
    },
    skipGuide() {
      E.skipGuide(state);
      if (party) hideParty();
      toast('Panduan dilewati. Buka tanda ? kapan saja.');
      focusNext = '#lobby .guest';
      save();
    },
    replay() {
      selected = null;
      E.replayGuide(state);
      closeSheet();
      save();
    },
    tips() { state.tips = !state.tips; play('tap'); save(); },
    book(id) { play('tap'); openSheet('book', id); },
    bookList() {
      const from = sheet.id;
      play('tap');
      openSheet('book');
      const row = $('sheet').querySelector(`[data-act="book"][data-id="${from}"]`);
      row.scrollIntoView({ block: 'nearest' });
      row.focus({ preventScroll: true });
    },
    showMe(id) {
      const target = E.bookTarget(state, id);
      selected = null;
      closeSheet();
      if (target && !party) { pointAt(target); focusNext = selectorFor(target); }
    },
    stampCard() { play('tap'); stampShown = today(); closeSheet(); parties.unshift({ kind: 'stamp', at: 0 }); nextParty(); },
    stampDay(id, el) {
      if (!party || clock() - party.shownAt < 350) return;
      const result = E.stampDaily(state, today());
      if (!attempt(result, el)) return;
      party.got = result;
      party.shownAt = clock(); // tap ganda tidak langsung menutup hadiahnya
      play(result.full ? 'build' : 'coin');
      render();
      $('party').querySelector('.btn').focus({ preventScroll: true });
      save();
    },
    newsNext() { play('tap'); party.step = (party.step || 0) + 1; render(); $('party').querySelector('.btn').focus({ preventScroll: true }); },
    news() { play('tap'); closeSheet(); celebrate({ kind: 'news' }); },
    closeParty(id, el) {
      if (party && party.kind === 'fest' && !party.done && el === $('party')) return; // tap meleset tidak membatalkan pesta
      // Tap yang terlanjur meluncur saat perayaan muncul tidak langsung menutupnya.
      if (party && !E.guideCard(state) && clock() - party.shownAt >= 350) {
        dismissParty();
      }
    },
    tab(id, el) {
      const lock = E.tabLock(state, id === 'lain' ? 'main' : id);
      if (lock) { attempt({ ok: false, reason: lock }, el); return; }
      if (sheet && sheet.kind === id) closeSheet(); else openSheet(id);
      play('tap');
    },
    sheet(id, el) { play('tap'); openSheet(id, el.dataset.arg); },
    album(id) { play('tap'); openSheet('album', id || undefined); },
    slot(id) { play('tap'); sheet.slot = id; focusSegment(); },
    hias(id) { play('tap'); openSheet('hias', id); },
    /** Hadiah album yang penuh, sekali untuk selamanya. */
    albumGift(id, el) {
      const result = E.takeAlbum(state, id);
      if (!attempt(result, el)) return;
      play('buy');
      celebrate({ kind: 'album', ...result });
      selected = null;
      if (sheet) closeSheet(); // kartunya baru tampil setelah lembarnya tertutup
      save();
    },
    notifBuka() { play('tap'); if (party) hideParty(); openSheet('notif'); },
    notifMau() {
      if (Notif.sibuk()) return;
      const kerja = Notif.nyalakan(notifIsi()); // izinnya harus diminta langsung dari tap ini
      play('tap');
      if (party) hideParty();
      notifKerja(kerja, () => { play('build'); toast('Notifikasi menyala. Sampai ketemu nanti!'); });
    },
    notifMati() { if (Notif.sibuk()) return; play('tap'); notifKerja(Notif.matikan(), () => toast('Notifikasi dimatikan')); },
    notifJenis(id) { if (Notif.sibuk()) return; play('tap'); notifKerja(Notif.ganti(id, notifIsi()), () => {}); },
    suratBuka() { hideParty(); openSheet('surat'); render(); },
    suratAmbil(id, el) {
      const result = E.takeLetter(state, letters().find((x) => x.id === id));
      if (!attempt(result, el)) return;
      play('buy');
      toast(result.wear ? `Baju ${E.clothes(result.wear)[1]} ada di Kucingku` : `Hadiahnya sudah masuk ke hotelmu`);
      save();
    },
    polling(id, el) {
      const choice = Number(el.dataset.arg);
      const mine = state;
      akunTunggu(() => Akun.pilih(id, choice), (r) => {
        const result = mine === state && E.vote(state, letters().find((x) => x.id === id), r.pilihan);
        if (!result || !result.ok) return;
        play(result.coins || result.hearts || result.wear ? 'buy' : 'tap');
        toast(result.coins || result.hearts || result.wear ? 'Terima kasih! Hadiahnya sudah masuk ke hotelmu' : 'Terima kasih sudah memilih!');
        Akun.tandai();
        save();
      });
    },
    rekor(id) {
      play('tap');
      const game = id || (sheet && sheet.id) || lastGame || E.GAMES[0].id;
      if (sheet && sheet.kind === 'rekor') { sheet.id = game; render(); } else { const dari = sheet && sheet.kind; openSheet('rekor', game); sheet.dari = dari; render(); }
      lihatAku();
    },
    teman() { play('tap'); openSheet('teman'); },
    kunjung(id) { play('tap'); openSheet('kunjung', id); },
    thBuka() { play('tap'); hideParty(); openSheet('tahunbaru'); },
    thLuncur() { luncurkan(); },
    thHadiah(id, el) {
      const result = E.takeNewYear(state, waktu());
      if (!attempt(result, el)) return;
      play('buy');
      toast(result.wear ? `Baju ${E.clothes(result.wear)[1]} ada di Kucingku` : 'Hadiahnya sudah masuk ke hotelmu');
      save();
      rentetan(5);
    },
    temanAjak() {
      const el = $('teman-nama');
      const nama = el.value.trim();
      if (!/^[A-Za-z0-9_]{3,16}$/.test(nama)) { akunPesan('nama'); el.focus({ preventScroll: true }); return; }
      ajakTeman(nama, el);
    },
    temanTerima(id) { ajakTeman(id); },
    temanTolak(id) { akunTunggu(() => Akun.urusTeman('temanLepas', id), () => play('tap')); },
    temanHapus(id) {
      if (!sheet.yakin) { sheet.yakin = true; render(); return; }
      akunTunggu(() => Akun.urusTeman('temanLepas', id), () => { play('tap'); openSheet('teman'); });
    },
    temanIkan(id, el) {
      if (el.getAttribute('aria-disabled')) { toast(`Besok bisa titip ikan lagi ke ${id}`); return; }
      const milik = sheet;
      akunTunggu(() => Akun.urusTeman('temanIkan', id), () => { milik.dititipi = true; play('buy'); toast(`Ikannya dititipkan ke ${id}`); });
    },
    bab(id, el) {
      if (el.getAttribute('aria-disabled')) { toast('Bab ini belum terbuka'); return; }
      const result = E.readComic(state, id);
      if (!attempt(result, el)) return;
      play(result.first ? 'buy' : 'tap');
      openSheet('bab', id);
      if (result.first) { sheet.gain = result.hearts; render(); save(); }
      $('sheet').querySelector('.sheet-body').scrollTop = 0;
    },
    tos(id, el) {
      if (el.dataset.sibuk) return;
      el.dataset.sibuk = '1';
      const x = pals().find((y) => y.nama === id);
      const mine = state;
      Akun.urusTeman('temanTos', id).catch(() => ({ gagal: 'server' })).then((r) => {
        delete el.dataset.sibuk;
        if (mine !== state) return;
        if (r.gagal) { toast(pesanAkun(r.gagal)); return; }
        const result = r.sudah ? { ok: false } : E.greetVisitor(state, r.hari);
        if (result.ok) { play('build'); celebrate({ kind: 'tos', nama: id, look: E.petLook(x ? x.rupa : {}), hearts: result.hearts }); } else { state.tosDay = Math.max(state.tosDay, r.hari || 0); toast('Hari ini sudah tos'); }
        Akun.tandai();
        save();
        render();
      });
    },
    tosAmbil(id, el) {
      const result = E.takeFish(state, tosWaiting(), 'tos');
      if (!attempt(result, el)) return;
      play('buy');
      toast(`${result.count} tos jadi ${result.hearts} hati`);
      save();
    },
    ikanAmbil(id, el) {
      const result = E.takeFish(state, fishWaiting());
      if (!attempt(result, el)) return;
      play('buy');
      toast(`${result.count} ikan jadi ${result.hearts} hati`);
      save();
    },
    temanLink() {
      const link = inviteLink(Akun.siapa().nama);
      if (navigator.share) { navigator.share({ title: 'Menara Meong', text: Lang.t('Main Menara Meong bareng aku, yuk!'), url: link }).catch(() => {}); return; }
      sheet.link = true;
      render();
      salinKotak($('teman-link'), 'Link ajakan disalin', 'Linknya sudah dipilih. Salin sendiri, ya.');
    },
    undangTerima(id) { simpanUndangan(''); hideParty(); openSheet('teman'); render(); ajakTeman(id); },
    undangLewat() { simpanUndangan(''); ACTIONS.closeParty(); },
    saranJenis(id) { play('tap'); saranku.jenis = id; render(); },
    saranKirim() {
      const milik = sheet;
      if (milik.sibuk) return;
      if (saranku.isi.trim().length < 3) { akunPesan('saranPendek'); $('saran-isi').focus({ preventScroll: true }); return; }
      if (!saranku.id) saranku.id = Akun.idBaru();
      const { id, jenis, isi } = saranku;
      akunTunggu(async () => { const r = await Akun.saran({ id, jenis, isi, hp: await Catat.perangkat() }); return r.gagal === 'batas' ? { gagal: 'saranBatas' } : r; }, () => {
        if (saranku.id === id) saranku = { jenis: 'ide', isi: '', id: '' };
        play('build');
        if (sheet === milik) milik.id = 'terkirim'; else toast('Saranmu sudah terkirim');
      });
    },
    toAlbum() { hideParty(); openSheet('album'); render(); },
    hiasDari(id) { const want = sheet.want; play('tap'); openSheet('hias', id); sheet.fromMenu = true; if (want) sheet.slot = want.slot; render(); if (want) $('sheet').querySelector(`.choice[data-key="${want.key}"]`).scrollIntoView({ block: 'nearest' }); },
    box(id, el) {
      const result = E.openBox(state, Math.random);
      if (!attempt(result, el)) return;
      play('buy');
      const known = E.CATS.filter((c) => state.album[c.id]);
      celebrate({ kind: 'box', item: result.kind, id: result.id, coins: result.coins, hearts: result.hearts, left: result.left, cat: (known[Math.floor(Math.random() * known.length)] || E.CATS[0]).id });
      selected = null;
      if (sheet) closeSheet(); // kartunya baru tampil setelah Menu tertutup
      save();
    },
    /** Dari kartu kotak langsung ke pilihan kamar, dengan bagian barangnya sudah terbuka. */
    tryGift(slot) {
      if (!party || clock() - party.shownAt < 350) return;
      const want = { slot, key: slot === 'cat' ? `paint${party.id}` : party.id };
      play('tap');
      hideParty(); // kabar lain menunggu sampai lembarnya ditutup
      openSheet('kamarhias');
      sheet.want = want;
    },
    paint(id, el) {
      const result = E.paintRoom(state, sheet.id, id || null);
      if (!attempt(result, el)) return;
      play(result.bought ? 'buy' : 'care');
      if (result.bought) toast(`${E.getPaint(id).name} bisa dipakai di semua kamar`);
      render();
      pop($('sheet').querySelector('.preview'));
      save();
    },
    decor(id, el) {
      const result = E.placeDecor(state, sheet.id, id);
      if (!attempt(result, el)) return;
      play(result.bought ? 'buy' : 'care');
      if (result.bought) toast(`${E.getDecor(id).name} bisa dipasang di semua kamar`);
      render();
      pop($('sheet').querySelector('.preview'));
      save();
    },
    undecor(slot, el) {
      if (!attempt(E.removeDecor(state, sheet.id, slot), el)) return;
      play('tap');
      save();
    },
    release(name, el) {
      if (!attempt(E.releaseRegular(state, name), el)) return;
      toast(`${name} bukan langganan lagi`);
      openSheet('album', 'langganan');
      save();
    },
    close() { closeSheet(); },
    music() { state.music = !state.music; save(); wakeAudio(); playMusic(); },
    mute() { state.mute = !state.mute; save(); if (!state.mute) { wakeAudio(); play('care'); } },
    // Akun: layarnya di SHEETS.akun, aturannya di js/akun.js.
    akun(id) { play('tap'); if (party) hideParty(); openSheet('akun', id || undefined); },
    akunLihat() { sheet.lihat = !sheet.lihat; render(); $('akun-sandi').focus({ preventScroll: true }); },
    akunBagian(id) { play('tap'); sheet.id = id; sheet.pesan = ''; focusSegment('akunBagian'); },
    akunLupa() { play('tap'); sheet.id = 'pulih'; sheet.pesan = ''; render(); $('akun-kode').focus({ preventScroll: true }); },
    akunKirim(id) {
      const nama = $('akun-nama').value.trim();
      const sandi = $('akun-sandi').value;
      const jalan = id === 'daftar' ? () => Akun.daftar(nama, sandi, simpananTeks()) : id === 'pulih' ? () => Akun.pulih(nama, $('akun-kode').value, sandi) : () => Akun.masuk(nama, sandi);
      const salah = !/^[A-Za-z0-9_]{3,16}$/.test(nama) ? 'nama' : sandi.length < 6 && id !== 'masuk' ? 'sandi' : '';
      if (salah) { akunPesan(salah); return; }
      akunTunggu(jalan, (r) => {
        save();
        awanTerakhir = clock();
        if (r.kode) { kodePulih = r.kode; play('build'); openSheet('akunKode', id); return; }
        play('build');
        setelahMasuk();
      });
    },
    akunSalin() { salinKotak($('akun-kode-baru'), 'Kode disalin', 'Kodenya sudah dipilih. Salin sendiri, ya.'); },
    akunSudah(id) {
      kodePulih = '';
      play('tap');
      closeSheet();
      if (Akun.pilihan()) setelahMasuk(); else toast(id === 'daftar' ? 'Hotelmu tersimpan di akun' : 'Password sudah diganti');
    },
    akunSimpan() {
      if (Akun.pilihan()) { openSheet('akunPilih'); return; }
      akunTunggu(() => Akun.simpan(simpananTeks()), () => { play('coin'); awanTerakhir = clock(); toast('Hotelmu tersimpan di akun'); });
    },
    akunKeluar() {
      const lepas = () => { play('tap'); Akun.keluar(); Notif.segar(notifIsi(), true); closeSheet(); toast('Sudah keluar. Hotelnya tetap ada di perangkat ini.'); };
      const isi = Akun.siapa();
      if (!isi || !isi.kotor || isi.blokir || sheet.paksa || Akun.pilihan()) { lepas(); return; }
      akunTunggu(() => Akun.simpan(simpananTeks()), lepas, () => { sheet.paksa = true; }); // gagal menyimpan: tekan sekali lagi untuk tetap keluar
    },
    akunHapus() {
      akunTunggu(() => Akun.hapus($('akun-sandi').value), () => { play('tap'); closeSheet(); toast('Akun dihapus. Hotelnya tetap ada di perangkat ini.'); });
    },
    akunPakai() { play('build'); muatAkun(); },
    akunSini() {
      Akun.pakaiSini();
      closeSheet();
      Akun.simpan(simpananTeks()).then((r) => { awanTerakhir = clock(); toast(r.ok ? 'Hotelmu tersimpan di akun' : 'Belum tersimpan di akun. Nanti dicoba lagi.'); });
    },
    copyCode() { salinKotak($('code-out'), 'Kode disalin', 'Kodenya sudah dipilih. Salin sendiri, ya.'); },
    checkCode() {
      const kode = $('code-in').value;
      const found = E.fromCode(kode, waktu());
      if (!found && /^\s*MEONG1\./.test(kode)) { toast('Kode ini dari versi lama. Buat kode baru di HP lamamu.'); return; }
      if (!found) { toast('Kodenya belum lengkap. Salin ulang semuanya.'); return; }
      incoming = found;
      openSheet('timpa');
    },
    useCode() {
      if (!incoming) return;
      swapState(incoming);
      Akun.gantiHotel();
      incoming = null;
      toast('Hotelmu sudah pindah ke sini');
    },
    reset() {
      const { mute, music } = state;
      const next = freshState();
      next.mute = mute;
      next.music = music;
      swapState(next);
      toast('Hotel baru, kucing baru');
    },
  };

  function salinKotak(box, sudah, sendiri) {
    const done = () => toast(sudah);
    const manual = () => {
      box.focus();
      box.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { /* salin manual */ }
      if (ok) done(); else toast(sendiri);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(done, manual);
    else manual();
  }

  /** Nama yang sedang diketik ikut disimpan di rancangan sebelum lembarnya digambar ulang. */
  function keepName() { petDraft().name = E.cleanName($('pet-name').value, E.PET.letters); }

  /** Papan di lembar Nama hotel mengikuti ketikan. */
  function onInput(event) {
    if (event.target.id === 'saran-isi') {
      saranku.isi = event.target.value;
      saranku.id = ''; // isinya lain, jadi bukan kiriman ulang
      if (sheet) sheet.pesan = '';
      render();
      return;
    }
    if (!sheet || event.target.id !== 'hotel-name') return;
    sheet.draft = E.cleanName(event.target.value, E.HOTEL_LETTERS);
    render();
  }

  /** Mengganti seluruh hotel: sisa tampilan dari hotel lama dibersihkan. */
  function swapState(next, pergi = false) {
    state = next;
    parties = [];
    toasts = [];
    tip = null;
    selected = null;
    knownKinds = 0;
    closeSheet();
    if (pergi) comeBack(); else save(); // hotel dari akun mendapat penghasilan selama ditinggal
  }

  function onClick(event) {
    const el = event.target.closest('[data-act]');
    if (!el || !state) return;
    wakeAudio();
    tip = null;
    focusNext = null;
    const room = el.closest('.room');
    ACTIONS[el.dataset.act](el.dataset.id, el);
    if (!/^(akun|notif|saran|polling|teman|kunjung|rekor|undang|close|lang|news|suratBuka|(sheet|tab|album|book|slot|hias|hiasDari)$)/.test(el.dataset.act)) Akun.tandai(); // membuka menu belum dihitung bermain
    settleGuide();
    render();
    nextParty();
    // Elemen yang ditekan bisa hilang (balon, kartu tamu): fokus pindah ke tempat terdekat yang masuk akal.
    if (!focusNext && room && !el.isConnected) focusNext = `#${room.id} .room-tap`;
    if (focusNext && !sheet && !party) focusOn(focusNext);
  }

  /** Isi lembar diganti saat pindah bagian, jadi fokus dikembalikan ke tombol bagiannya. */
  function focusSegment(act) {
    render();
    $('sheet').querySelector(`.seg ${act ? `[data-act="${act}"]` : ''}[aria-pressed="true"]`).focus({ preventScroll: true });
  }

  function focusOn(selector) {
    const found = document.querySelector(selector);
    // Sasaran bisa berupa kamar atau bagian kartu: fokus ke tombol di dalam atau di luarnya.
    const el = (found && (found.closest('button') || found.querySelector('button'))) || $('lobby').querySelector('button') || $('tabs').querySelector('button');
    el.focus({ preventScroll: true });
  }

  function onKey(event) {
    if (Play.active()) return;
    if (event.key === 'Enter' && event.target.matches && event.target.matches('#sheet input')) {
      event.preventDefault();
      if (!event.isComposing) $('sheet').querySelector(event.target.id === 'teman-nama' ? '[data-act="temanAjak"]' : '.actions .btn:last-child').click();
      return;
    }
    if (event.key === 'Escape') {
      if (party && E.guideCard(state)) { ACTIONS[party.kind === 'sambut' ? 'skipGuide' : 'guideNext'](); render(); focusOn(focusNext || '#lobby .guest'); }
      else if (party) dismissParty();
      else if (sheet) closeSheet();
      else if (selected !== null) { selected = null; render(); focusOn('#lobby .guest'); }
    }
    const info = reading();
    if (event.key !== 'Tab' || !(sheet || party || info)) return;
    // Fokus berputar di dalam lembar selama terbuka; lembar dari tab ikut memutari baris tab.
    const items = document.querySelectorAll(party ? '#party button' : info ? '#tip button' : isTabSheet() ? '#sheet button, #sheet textarea, #sheet input, #tabs button' : '#sheet button, #sheet textarea, #sheet input');
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { last.focus(); event.preventDefault(); }
    else if (!event.shiftKey && document.activeElement === last) { first.focus(); event.preventDefault(); }
  }

  // ================================================================ Simpan, muat, putaran waktu

  // ---------------------------------------------------------------- Akun: menyimpan ke server di belakang layar

  let kodePulih = ''; // hanya di memori, tampil sekali
  let awanTerakhir = -1e9; // terakhir menyimpan ke akun, menurut clock()
  let awanJeda = 0; // jangan mencoba lagi sebelum ini
  let blokirTampil = false; // pemberitahuan blokir cukup sekali tiap game dibuka
  let urusan = ''; // 'muat' atau 'pilih': menunggu layarnya kosong
  const simpananTeks = () => E.toText(state, waktu());
  const AKUN_PESAN = {
    nama: 'Nickname 3 sampai 16 huruf atau angka, tanpa spasi.', sandi: 'Password paling sedikit 6 huruf atau angka.', dipakai: 'Nickname itu sudah dipakai. Coba yang lain.',
    salah: 'Nickname atau password salah.', kode: 'Nickname atau kode pemulihan salah.', batas: 'Terlalu banyak percobaan. Coba lagi nanti.', internet: 'Tidak ada internet. Coba lagi nanti.',
    sesi: 'Kamu sudah keluar dari akun ini. Masuk lagi, ya.', blokir: 'Akun ini sedang diblokir.', hpblokir: 'Perangkat ini sedang diblokir.', akunbanyak: 'Di perangkat ini sudah dibuat 2 akun hari ini. Besok bisa lagi.', cepat: 'Koin atau hatimu naik terlalu cepat, jadi belum bisa disimpan. Coba lagi nanti.', segel: 'Simpanan ini diubah dari luar game, jadi tidak bisa disimpan.', sibuk: 'Sedang menyimpan. Coba lagi sebentar.',
    sendiri: 'Itu nicknamemu sendiri.', takada: 'Nickname itu tidak ditemukan.', penuhteman: `Temanmu sudah penuh. Paling banyak 20.`, bukanteman: 'Kalian belum berteman.',
    selesai: 'Pollingnya sudah berakhir.', saranPendek: 'Tulis dulu saranmu, ya.', saranBatas: 'Hari ini sudah 3 saran. Besok kirim lagi, ya.',
  };
  /** Alasan blokir dari panel admin (BLOKIR di api/akun.js). */
  const SEBAB = { curang: 'Koin atau hatinya didapat dengan cara curang.', nama: 'Nicknamenya tidak pantas.', ganggu: 'Mengganggu pemain lain.', lain: 'Melanggar aturan bermain.' };
  const sebabBlokir = (x) => SEBAB[x] || SEBAB.lain;
  const pesanAkun = (gagal) => AKUN_PESAN[gagal] || 'Server akun sedang bermasalah. Coba lagi nanti.';
  function akunPesan(gagal) {
    if (!sheet || !/^(akun|saran|teman|kunjung)/.test(sheet.kind)) { toast(pesanAkun(gagal)); return; }
    sheet.pesan = pesanAkun(gagal);
    render();
  }
  /** Menjalankan permintaan akun sambil mengunci tombolnya. */
  function akunTunggu(kerja, beres, gagal) {
    if (sheet.sibuk) return;
    const milik = sheet;
    milik.sibuk = true;
    milik.pesan = '';
    kerja().catch(() => ({ gagal: 'server' })).then((r) => {
      milik.sibuk = false;
      urusKunci();
      if (r.gagal === 'bentrok') { openSheet('akunPilih'); return; }
      if (r.gagal) { play('no'); if (gagal) gagal(r); akunPesan(r.gagal); return; }
      beres(r);
      render();
    });
  }

  /** Hotel yang baru dimulai tidak perlu ditanyakan; langsung diganti hotel dari akun. */
  const baruMulai = () => E.grown(state) === 1 && (Boolean(state.guide) || state.stats.served < 10);
  function setelahMasuk() {
    if (baruMulai()) muatAkun(); else openSheet('akunPilih');
  }
  const hotelAkun = () => { const p = Akun.pilihan(); const s = p && E.restore(p.data, waktu()); if (s) E.trimWealth(s); return s; };
  function muatAkun() {
    const next = hotelAkun();
    if (!next) { toast(pesanAkun('server')); return; }
    Akun.pakaiAkun();
    next.mute = state.mute;
    next.music = state.music;
    swapState(next, true);
    awanTerakhir = clock();
    toast('Hotel dari akunmu sudah dimuat');
  }

  function hasilAkun(r) {
    urusKunci();
    if (r.gagal === 'bentrok') urusan = 'pilih';
    else if (r.muat) urusan = 'muat';
    else if (r.gagal === 'sesi') toast(pesanAkun('sesi'));
    else if (r.gagal === 'blokir') { awanJeda = clock() + 300e3; if (!blokirTampil) { blokirTampil = true; urusan = 'blokir'; } }
    else if (r.gagal && r.gagal !== 'sibuk') awanJeda = clock() + (r.gagal === 'internet' ? 60e3 : 300e3);
  }
  function lihatAkun() {
    if (asleep) return;
    if (Akun.siapa()) Akun.cek().then((r) => { hasilAkun(r); cocokkanJam(); kabariSurat(); });
    tengokSurat();
  }

  const SURAT = { key: 'menara-meong-surat', jeda: 10 * 60e3 };
  let suratTerakhir = -Infinity;
  function tengokSurat() {
    if (!Akun.ada || clock() - suratTerakhir < SURAT.jeda) return;
    suratTerakhir = clock();
    Akun.tengok().then(() => { cocokkanJam(); kabariSurat(); });
    Akun.periksaHp().then((r) => { if (r.ok) urusKunci(true); });
  }

  // Perangkat yang diblokir admin: layarnya tertutup sampai blokirnya dibuka. Diingat, jadi tetap tertutup tanpa internet.
  const KUNCI = 'menara-meong-kunci';
  let terkunci = false;
  function tampilKunci(x) {
    if (!terkunci) {
      save();
      terkunci = true;
      if (Play.active()) Play.stop();
      sleepAudio();
      $('app').inert = true;
    }
    const el = $('kunci');
    el.innerHTML = `<div class="kunci-kartu" tabindex="-1"><div class="kunci-gambar">${Art.cat(state.pet ? E.petType(state.pet.look) : 'oren', { mood: 'sad', still: true })}<svg class="gembok" viewBox="0 0 40 44" aria-hidden="true"><path d="M10 20v-6a10 10 0 0 1 20 0v6" fill="none" stroke="#25263c" stroke-width="9"/><path d="M10 20v-6a10 10 0 0 1 20 0v6" fill="none" stroke="#cfd8e2" stroke-width="4"/><rect x="4" y="18" width="32" height="23" rx="6" fill="#ffca47" stroke="#25263c" stroke-width="3"/><path d="M20 26v7" stroke="#25263c" stroke-width="4" stroke-linecap="round"/></svg></div>
      <h2 id="kunci-judul">Perangkat ini diblokir</h2>${x.nama ? `<b class="own">${x.nama}</b>` : ''}<p class="kunci-sebab">${sebabBlokir(x.sebab)}</p><p>Hotelmu tidak dihapus. Kalau menurutmu ini keliru, beri tahu pengelola game dan sebutkan nickname di atas.</p><p class="kunci-pesan" role="status"></p><button class="btn" id="kunci-cek">Periksa lagi</button></div>`;
    el.hidden = false;
    const tombol = $('kunci-cek');
    tombol.onclick = () => {
      if (tombol.disabled) return;
      tombol.disabled = true;
      Akun.periksaHp().then((r) => {
        if (r.ok && !Akun.kunci()) { urusKunci(true); return; }
        tombol.disabled = false;
        el.querySelector('.kunci-pesan').textContent = r.ok ? 'Masih diblokir.' : 'Tidak ada internet. Coba lagi nanti.';
      });
    };
    el.firstElementChild.focus({ preventScroll: true });
  }
  /** pasti = server baru saja menjawab, jadi kunci yang sudah dibuka boleh dilepas. */
  function urusKunci(pasti = false) {
    const x = Akun.kunci();
    if (x) {
      try { localStorage.setItem(KUNCI, JSON.stringify(x)); } catch (e) { /* ditanyakan lagi waktu dibuka */ }
      if (!terkunci) tampilKunci(x);
    } else if (pasti) {
      try { localStorage.removeItem(KUNCI); } catch (e) { /* tidak ada */ }
      if (terkunci) location.reload();
    }
  }
  function kunciLama() {
    let x = null;
    try { x = JSON.parse(localStorage.getItem(KUNCI)); } catch (e) { /* tidak ada */ }
    if (x && typeof x === 'object') tampilKunci({ sebab: x.sebab, nama: /^[A-Za-z0-9_]{3,16}$/.test(x.nama) ? x.nama : '' });
  }
  /** Begitu jam server diketahui, penghasilan dan stempel dari jam HP yang dimajukan diperhitungkan. */
  function cocokkanJam() {
    if (Akun.jamPasti() && state && !asleep) E.confirmTime(state, waktu(), today());
  }
  /** Kartu "Ada surat!" muncul sekali per surat; sesudah itu suratnya menunggu di Menu. */
  function kabariSurat() {
    let tahu = [];
    try { tahu = JSON.parse(localStorage.getItem(SURAT.key)) || []; } catch (e) { /* paling-paling dikabari lagi */ }
    if (!Array.isArray(tahu)) tahu = [];
    const baru = newLetters().filter((x) => !tahu.includes(x.id));
    if (!baru.length || (sheet && sheet.kind === 'surat')) return;
    try { localStorage.setItem(SURAT.key, JSON.stringify([...baru.map((x) => x.id), ...tahu].slice(0, 100))); } catch (e) { /* tidak wajib */ }
    parties = parties.filter((x) => x.kind !== 'surat');
    celebrate({ kind: 'surat', letter: baru[0], more: newLetters().length - 1 });
  }
  function kirimAkun() {
    if (asleep || !Akun.siapa() || Akun.pilihan() || Akun.sibuk()) return;
    awanTerakhir = clock();
    Akun.simpan(simpananTeks()).then(hasilAkun);
  }

  const AJAK = { key: 'menara-meong-ajak', detik: 300, hari: [1, 3, 7] }; // ajakan daftar: sesudah lima menit main, lalu makin jarang, paling banyak empat kali
  let ajak = null;
  function hitungAjakan(dt) {
    if (!Akun.ada || Akun.siapa()) return;
    if (!ajak) { try { ajak = JSON.parse(localStorage.getItem(AJAK.key)); } catch (e) { /* mulai dari nol */ } }
    if (!ajak || !(ajak.detik >= 0) || !(ajak.kali >= 0) || !(ajak.lagi >= 0)) ajak = { detik: 0, kali: 0, lagi: 0 };
    const catat = () => { try { localStorage.setItem(AJAK.key, JSON.stringify(ajak)); } catch (e) { /* tanpa penyimpanan, akun pun percuma */ } };
    const lama = ajak.detik;
    ajak.detik += dt;
    if (Math.floor(lama / 15) !== Math.floor(ajak.detik / 15)) catat();
    if (ajak.detik < AJAK.detik || ajak.kali > AJAK.hari.length || Date.now() < ajak.lagi || navigator.onLine === false) return;
    if (state.guide || party || sheet || selected !== null || state.event || parties.length || Play.active()) return;
    ajak.lagi = Date.now() + (AJAK.hari[ajak.kali] || 0) * 864e5;
    ajak.kali++;
    catat();
    celebrate({ kind: 'ajak' });
  }

  /** Dipanggil tiap putaran, juga saat permainan dijeda. */
  let temanDicari = false;
  function urusAkun(dt) {
    tengokSurat();
    // Daftar teman dimuat sekali, supaya kucing yang mampir punya nama dan rupa.
    if (!temanDicari && clock() > VISIT.after - 5e3 && Akun.siapa() && !Akun.sibuk() && !Akun.teman() && !state.guide && navigator.onLine !== false) {
      temanDicari = true;
      Akun.muatTeman().catch(() => {});
    }
    hitungAjakan(dt);
    hitungTawaran(dt);
    urusPesta();
    Notif.segar(notifIsi());
    if (!Akun.siapa()) { urusan = ''; return; }
    if (urusan && !party && !sheet && !Play.active()) {
      const muat = urusan === 'muat' && !Akun.siapa().kotor;
      const tutup = urusan === 'blokir';
      urusan = '';
      if (tutup) { if (Akun.siapa().blokir) openSheet('akun'); return; }
      if (Akun.pilihan()) { if (muat) muatAkun(); else openSheet('akunPilih'); }
      return;
    }
    if (clock() < awanJeda || clock() - awanTerakhir < 120e3) return;
    if (Akun.pilihan()) { awanTerakhir = clock(); urusan = 'pilih'; } else if (Akun.siapa().kotor) kirimAkun();
  }


  const CADANGAN = 'menara-meong-cadangan'; // salinan bersegel, dipakai kalau simpanan utamanya diubah dari luar
  let cadanganSaat = -Infinity;
  let saveOk = true;
  let moveCode = ''; // dibekukan saat lembar dibuka supaya tidak berubah ketika disalin
  let incoming = null; // hotel dari kode yang menunggu persetujuan
  let knownKinds = 0;

  /** Hati bisa datang dari tamu, kejadian, atau inspektur; semuanya bisa membuka jenis baru. */
  function announceKinds() {
    const kinds = E.unlockedCats(state);
    if (knownKinds) kinds.slice(knownKinds).forEach((c) => { toast(`Kabar hotel menyebar: ${c.name} mulai datang`, 'kabar'); play('build'); });
    knownKinds = kinds.length;
  }

  function save() {
    if (asleep || terkunci) return;
    if (takenOver()) { fallAsleep(); return; }
    const now = waktu();
    lastSave = clock();
    state.lastSeen = Math.max(state.lastSeen, now);
    const text = E.toText(state, now);
    if (clock() - cadanganSaat > 60e3) { cadanganSaat = clock(); try { localStorage.setItem(CADANGAN, text); } catch (e) { /* simpanan utamanya tetap ada */ } }
    try { localStorage.setItem(SAVE_KEY, text); written = text; saveOk = true; } catch (e) { saveOk = false; /* tetap bisa main, Pengaturan memberi tahu */ }
  }

  /** Tab lain sudah menulis simpanan yang lebih baru. Tab ini tidak boleh menimpanya. */
  function takenOver() {
    const now = readSave();
    return written !== null && now !== null && now !== written;
  }
  function fallAsleep() {
    asleep = true;
    sleepAudio();
  }
  function showAsleep() {
    if (Play.active() || (party && party.kind === 'tab')) return;
    if (sheet) closeSheet();
    party = { kind: 'tab', shownAt: clock() };
    $('party').hidden = false;
    render();
    syncInert();
    $('party').querySelector('.btn').focus({ preventScroll: true });
  }

  function readSave() {
    try { return localStorage.getItem(SAVE_KEY); } catch (e) { return null; }
  }

  function comeBack() {
    const report = E.applyOffline(state, waktu());
    lastFrame = Date.now();
    save();
    if (report.away >= 60 && report.coins > 0) {
      if (party) { // laporan dulu, perayaan menyusul; kartu panduan dan pelajaran dihitung ulang dari state
        if (!E.guideCard(state) && party.kind !== 'lesson') parties.unshift(party);
        hideParty();
      }
      offlineReport = report;
      backFromAway = true;
      openSheet('offline');
    } else render();
  }

  let hadBow = false;
  let hadStar = false;
  /** Bintang melintas sekali di atas menara sebelum mendarat. */
  function streak() {
    if (calmMotion.matches || party || sheet) return;
    const el = document.createElement('div');
    el.className = 'streak';
    el.innerHTML = Art.comet();
    $('fx').append(el);
    setTimeout(() => el.remove(), 1900);
  }
  // Malam Tahun Baru: layarnya SHEETS.tahunbaru, kembang apinya js/tahunbaru.js.
  let panggung = null;
  /** at = [x, y] di dalam langitnya, dari 0 sampai 1; kosong berarti tempatnya acak. */
  function luncurkan(at) {
    const wadah = $('sheet').querySelector('.th-api');
    const x = E.newYear(waktu());
    if (!wadah || !x) return;
    if (!panggung || panggung.wadah !== wadah) panggung = TahunBaru.panggung(wadah, () => calmMotion.matches);
    const [a, b] = at || [0.16 + Math.random() * 0.68, 0.36 + Math.random() * 0.18];
    if (panggung.luncur(a, Math.min(b, 0.62), x.phase !== 'tunggu')) play(Math.random() < 0.5 ? 'kembang' : 'kembang2');
  }
  const rentetan = (n) => { for (let i = 0; i < n; i++) setTimeout(() => { if (sheet && sheet.kind === 'tahunbaru') luncurkan(); }, 250 + i * 420); };
  let detikTahun = -1;
  let faseTahun = '';
  let tahunSapa = 0; // tahun yang ucapannya sudah tampil selama game terbuka
  const SAPA = 'menara-meong-tahun';
  /** Dipanggil tiap putaran, juga saat permainan dijeda, supaya hitung mundurnya tidak berhenti. */
  function urusTahun() {
    const x = E.newYear(waktu());
    const fase = x ? x.phase : '';
    const detik = x ? Math.ceil(x.left / 1e3) : 0;
    if (detik === detikTahun && fase === faseTahun) return;
    const tepat = faseTahun === 'malam' && fase === 'baru';
    detikTahun = detik;
    faseTahun = fase;
    if ($('app').dataset.acara !== fase) {
      $('app').dataset.acara = fase;
      $('kembang').innerHTML = fase === 'malam' || fase === 'baru' ? TahunBaru.LETUSAN.repeat(2) : '';
    }
    if (state.guide || !x) return;
    renderMission();
    const buka = sheet && sheet.kind === 'tahunbaru';
    // Sepuluh detik terakhir ditonton bersama kalau pemain sedang tidak mengerjakan apa pun.
    if (fase === 'malam' && detik <= 10 && !sheet && !party && !Play.active() && selected === null) { openSheet('tahunbaru'); return; }
    if (buka) { renderSheet(); if (fase === 'malam' && detik <= 10) play('tok'); }
    if (fase !== 'baru' || tahunSapa === x.year) return;
    tahunSapa = x.year;
    let sudah = 0;
    try { sudah = Number(localStorage.getItem(SAPA)); localStorage.setItem(SAPA, x.year); } catch (e) { /* paling-paling disapa lagi */ }
    if (buka && tepat) { play('build'); rentetan(14); } else if (sudah !== x.year) celebrate({ kind: 'tahunbaru', year: x.year });
  }

  // Versi baru memasang dirinya sendiri: halaman dimuat ulang begitu pemain sedang tidak berbuat apa-apa, atau saat kembali ke game.
  const SEGAR = { key: 'menara-meong-segar', diam: 12e3, jeda: 5 * 60e3 };
  let sentuhan = -Infinity; // belum disentuh sejak dibuka atau sejak kembali
  function perbaruiSendiri() {
    if (!window.Offline || !window.Offline.fresh || !saveOk || asleep || state.guide || party || parties.length || sheet || tip || selected !== null || Play.active()) return false;
    if (clock() - sentuhan < SEGAR.diam) return false;
    try { // jeda, supaya pembaruan yang gagal tidak memuat ulang terus-menerus
      if (Date.now() - Number(sessionStorage.getItem(SEGAR.key)) < SEGAR.jeda) return false;
      sessionStorage.setItem(SEGAR.key, Date.now());
    } catch (e) { return false; }
    save();
    if (asleep) return false; // tab lain sudah menulis simpanan yang lebih baru
    location.reload();
    return true;
  }
  /** Layar muat memudar setelah hotelnya siap, paling cepat sesudah sempat terbaca. */
  let menahan = Boolean($('loading')); // hotel belum berjalan selama layar muat mencari versi baru
  function hideLoading() {
    const cover = $('loading');
    if (!cover) { menahan = false; return; }
    cover.style.setProperty('--p', 1);
    const cek = (window.Offline && window.Offline.cek) || Promise.resolve();
    cek.then(() => setTimeout(() => { menahan = false; lastFrame = Date.now(); cover.classList.add('done'); setTimeout(() => cover.remove(), 300); }, Math.max(150, 1100 - performance.now())));
  }

  function loop() {
    if (document.hidden || menahan || terkunci) return;
    if (asleep) { showAsleep(); return; }
    playMusic();
    urusTahun();
    const now = Date.now();
    const dt = (now - lastFrame) / 1000;
    urusAkun(Math.min(5, Math.max(0, dt)));
    // Tab yang sempat tidur diperlakukan sebagai offline, bukan dikejar dengan simulasi.
    if (dt > 5) { comeBack(); suratTerakhir = -Infinity; tengokSurat(); return; }
    lastFrame = now;
    if (dt <= 0) return;
    // Saat dijeda waktu dibuang, tidak dikejar. Simpanan tetap diperbarui supaya jeda tidak dihitung offline.
    if (paused()) {
      if (clock() - lastSave > 5000) save();
      return;
    }
    const chosen = selected;
    const inLobby = $('lobby').contains(document.activeElement);
    const events = E.tick(state, dt, Math.random);
    // Kejadian selesai tampil dulu, supaya angka melayang punya kamar untuk ditumpangi.
    render();
    const lost = events.find((e) => e.type === 'guestLeft' && e.guest.id === chosen);
    settleGuide();
    if (lost && !E.isHidden(state, lost.guest.type)) toast(`${lost.guest.name} keburu pergi. Pilih tamu lain.`, 'kabar');
    if (inLobby && document.activeElement === document.body) focusOn('#lobby .guest');
    idleRooms();
    showEvents(events);
    announceKinds();
    const bow = E.rainbowReady(state);
    if (bow && !hadBow) toast('Hujannya reda. Ada pelangi di depan hotel!', 'kabar');
    hadBow = bow;
    const star = E.starReady(state);
    if (star && !hadStar) { toast('Ada bintang jatuh di depan hotel!', 'kabar'); streak(); }
    hadStar = star;
    if (perbaruiSendiri()) return;
    nextParty();
    if (clock() - lastSave > 5000) save();
  }

  function freshState() {
    const s = E.newState(Date.now());
    E.startGuide(s);
    return s;
  }

  function start(data) {
    if (state) return; // host boleh memanggil dua kali; permainan hanya dimulai sekali
    const hot = data && data.v ? E.restore(data, Date.now()) : null;
    const saved = readSave();
    written = saved;
    let spare = null;
    try { spare = localStorage.getItem(CADANGAN); } catch (e) { /* tidak ada */ }
    const opened = hot ? { state: hot } : E.openSave(saved, spare, Date.now());
    state = opened.state || freshState();
    const kabarUbah = () => { if (party || sheet) setTimeout(kabarUbah, 1000); else toast('Simpanan ini diubah dari luar game, jadi hotelmu kembali ke simpanan sebelumnya.', 'kabar'); };
    if (opened.changed) setTimeout(kabarUbah, 1500);
    patch($('menu'), icon('menu'));
    patch($('help'), icon('buku'));
    dress($('stage'));
    $('hand').innerHTML = HAND;
    render();
    $('scroll').scrollTop = $('scroll').scrollHeight;
    // Perkenalan versi baru tampil sebelum stempel harian.
    if (state.guide) state.news = E.NEWS; // pemain baru: semuanya memang baru
    else if (state.news < E.NEWS) parties.push({ kind: 'news', at: 0 });
    comeBack();
    Play.setup($('game'));
    kunciLama();
    lihatAkun();
    nextParty();
    $('app').addEventListener('click', onClick);
    // Tap di gambar komik: semua panel langsung tampil.
    $('sheet').addEventListener('click', (e) => { if (e.target.closest('.k-comic')) $('sheet').classList.add('langsung'); });
    const notif = new URLSearchParams(location.search).get('notif');
    if (notif !== null) { try { history.replaceState(null, '', location.pathname); } catch (e) { /* alamatnya dibiarkan */ } bukaDariNotif(notif); }
    if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && typeof e.data.notif === 'string') bukaDariNotif(e.data.notif); });
    bacaUndangan();
    // Kembang api meletus tepat di tempat yang ditekan.
    $('sheet').addEventListener('pointerdown', (e) => {
      const langit = e.target.closest('.th');
      if (!langit || e.target.closest('.th-tap')) return;
      const r = langit.getBoundingClientRect();
      wakeAudio();
      luncurkan([(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]);
    });
    ['pointerdown', 'keydown'].forEach((kind) => document.addEventListener(kind, () => { sentuhan = clock(); }, true));
    $('sheet').addEventListener('input', onInput);
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); Notif.segar(notifIsi()); if (Akun.siapa() && (Akun.siapa().kotor || clock() - awanTerakhir > 60e3)) kirimAkun(); sleepAudio(); } else if (asleep || takenOver()) { asleep = true; location.reload(); } else {
      sentuhan = -Infinity;
      if (terkunci) { suratTerakhir = -Infinity; tengokSurat(); return; }
      if (perbaruiSendiri()) return;
      if (audio) wakeAudio(); comeBack(); lihatAkun(); } });
    window.addEventListener('storage', (event) => { if (event.key === SAVE_KEY && !document.hidden && !asleep && takenOver()) fallAsleep(); });
    window.addEventListener('pagehide', save);
    window.addEventListener('resize', () => { pointerKey = ''; }); // sasaran yang terdorong keluar layar digulir lagi
    setInterval(loop, 200);
    trackPointer();
    window.menaraJalan = true; // dibaca pemulih berkas di index.html
    try { sessionStorage.removeItem('meong-pulih'); } catch (e) { /* tidak wajib */ }
    hideLoading();
  }

  const host = window.claude && window.claude.hot;
  if (host && host.snapshot) host.snapshot(() => (state ? E.toSave(state, Date.now()) : {}));
  if (host && host.ready) host.ready(start);
  else start((host && host.data) || {});
})();
