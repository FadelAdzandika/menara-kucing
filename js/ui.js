/*
 * Menara Meong: gambar, render, dan input.
 * Setiap bagian layar dirender ke string HTML lalu ditambal (patch) ke DOM yang ada,
 * sehingga elemen tidak pernah diganti selama masih sama: tap aman, animasi tidak berkedip.
 */
(function () {
  'use strict';

  const E = window.Engine;
  const SAVE_KEY = 'menara-meong-v1';
  const INK = '#1d2b44';
  const $ = (id) => document.getElementById(id);
  const calmMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let state = null;
  let selected = null; // id tamu yang sedang dipilihkan kamar
  let sheet = null; // { kind, id }
  let sheetOpener = null;
  let offlineReport = null;
  let ranks = new Map(); // rekomendasi kamar untuk tamu terpilih, per id kamar
  let upgrades = []; // kamar yang diberi penanda naik level
  let party = null; // perayaan yang sedang tampil
  let parties = []; // perayaan yang menunggu giliran
  let tip = null; // petunjuk sekali pakai dari baris misi: { target, until }
  let backFromAway = false; // baru kembali dan mendapat koin: pelajaran "ditinggal" menunggu giliran
  let infoKey = ''; // sorotan panduan yang sedang dibaca
  let infoAt = 0;
  let focusNext = null; // selector yang difokuskan setelah render
  let lastFrame = 0;
  let lastSave = 0;

  // ================================================================ Format

  const number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const decimal = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
  function fmt(n) {
    if (n >= 1e9) return decimal.format(n / 1e9) + ' M';
    if (n >= 1e6) return decimal.format(n / 1e6) + ' jt';
    return number.format(n);
  }
  /** Bentuk pendek untuk HUD, dibulatkan ke bawah supaya tidak menjanjikan koin yang tidak ada. */
  function fmtShort(n) {
    if (n < 1e5) return number.format(n);
    const [unit, name] = n >= 1e9 ? [1e9, ' M'] : n >= 1e6 ? [1e6, ' jt'] : [1e3, ' rb'];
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
    orang: `<path d="M4 21c0-6 3-8 8-8s8 2 8 8zM6.500 9L6 2.500l4 2.500h4l4-2.500L17.500 9a5.500 5.500 0 0 1-11 0z" fill="#ff9f43" ${S}/>`,
    coin: `<circle cx="12" cy="12" r="9.5" fill="#ffc93c" ${S}/><path d="M8 14.5c0 3 8 3 8 0M8.3 10.5L9 7l2.2 1.8h1.6L15 7l.7 3.5" fill="none" ${S}/>`,
    heart: `<path d="M12 20.5C-1.5 11 5 2.5 12 8c7-5.5 13.5 3 0 12.500z" fill="#ff5b7f" ${S}/>`,
    makan: `<path d="M3 12c4-7 11-7 14-1l5-4v10l-5-4c-3 6-10 6-14-1z" fill="#ff9a4d" ${S}/><circle cx="7.5" cy="11" r="1.3" fill="${INK}"/><path d="M11.5 8.500q2 3.5 0 7" fill="none" ${S}/>`,
    bersih: `<rect x="3" y="11" width="15" height="9.5" rx="3" fill="#ff9fc0" ${S}/><path d="M7 15.500h7" ${S}/><circle cx="8" cy="7.5" r="3" fill="#d7f3ff" ${S}/><circle cx="16.5" cy="6" r="4" fill="#d7f3ff" ${S}/>`,
    main: `<circle cx="11" cy="12" r="8.5" fill="#7bc8f6" ${S}/><path d="M4 9.500q8-1 13.5 7.500M6 5.500q9 2 13 9M3.5 14q6 0 9 6" fill="none" ${S}/><path d="M18 17q2 4.5 4.5 2.5" fill="none" ${S}/>`,
    palu: `<path d="M10.5 9.500l3 3L6 21l-3.5-3.500z" fill="#d99a55" ${S}/><path d="M8 7l5-4.5 8.5 7-2.5 3-3-1-2 2z" fill="#b9c8d6" ${S}/>`,
    bangun: `<path ${LINE} d="M3 21h18M5 21V9h14v12M9 21v-5h6v5M8 12.500h.01M16 12.500h.01M3 9l3-5h12l3 5z"/>`,
    staf: `<path ${LINE} d="M5 20c0-5 3-7 7-7s7 2 7 7zM7.5 7.500L7 3l3 1.700h4L17 3l-.5 4.500a4.5 4.5 0 0 1-9 0z"/>`,
    album: `<path ${LINE} d="M5 3h13a1 1 0 0 1 1 1v17H6a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1zM4 18.500c0-1 1-1.5 2-1.500h13"/><path d="M11.5 14c-3 0-3-2 0-4.5 3 2.5 3 4.5 0 4.500z" fill="currentColor"/><circle cx="8.3" cy="9" r="1.1" fill="currentColor"/><circle cx="11.5" cy="7" r="1.1" fill="currentColor"/><circle cx="14.7" cy="9" r="1.1" fill="currentColor"/>`,
    misi: `<path ${LINE} d="M6 4h12v17H6zM9 2.500h6V6H9zM9 11l1.5 1.500L13.5 9.500M9 16.500h6"/>`,
    menu: `<path ${LINE} d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle ${LINE} cx="16" cy="7" r="2.7"/><circle ${LINE} cx="8" cy="17" r="2.7"/>`,
    buku: `<path fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" d="M7.500 8.500a4.500 4.500 0 1 1 6.600 4c-1.500.8-2.100 1.500-2.100 3"/><circle cx="12" cy="20" r="2.100" fill="currentColor"/>`,
    kiri: `<path ${LINE} d="M15 5.500L8.500 12l6.500 6.500"/>`,
    tutup: `<path ${LINE} d="M6 6l12 12M18 6L6 18"/>`,
    naik: `<path d="M12 21V6M5.500 11.500L12 5l6.500 6.500" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>`,
    kanan: `<path ${LINE} d="M9 5.500l6.500 6.500L9 18.500"/>`,
    tapak: `<path d="M12 11c-3 0-6.500 3.500-6.500 6.500 0 2 1.300 3 3 3 1.300 0 2.200-.6 3.500-.6s2.200.6 3.500.6c1.700 0 3-1 3-3 0-3-3.500-6.500-6.500-6.500z" fill="currentColor"/><g fill="currentColor"><ellipse cx="4.200" cy="10.500" rx="2.200" ry="2.900"/><ellipse cx="9" cy="5.700" rx="2.300" ry="3.100"/><ellipse cx="15" cy="5.700" rx="2.300" ry="3.100"/><ellipse cx="19.800" cy="10.500" rx="2.200" ry="2.900"/></g>`,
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
  const icon = (name) => `<svg class="ico${name === 'tapak' ? ' tapak' : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

  // ================================================================ Kucing

  /** Semua yang membedakan satu jenis dari jenis lain ada di tabel ini. */
  const LOOKS = {
    oren: { fur: '#ff9f43', belly: '#ffe3bd', mark: '#d96a12', pattern: 'tabby', wear: 'lonceng' },
    belang: { fur: '#a9b6c4', belly: '#f4f7fa', mark: '#56667a', pattern: 'tabby', wear: 'bandana' },
    kecap: { fur: '#40405a', belly: '#565677', mark: '#40405a', pattern: 'polos', iris: '#ffdf3d', wear: 'dasi', socks: '#ffffff', line: '#171a2b' },
    telon: { fur: '#fffaf2', belly: '#ffffff', mark: '#f08a35', mark2: '#3d3a48', pattern: 'telon', wear: 'kamboja' },
    siam: { fur: '#f7e6cd', belly: '#fff6e8', mark: '#5e4138', pattern: 'topeng', iris: '#4db4ff', wear: 'kalung', socks: '#5e4138' },
    persia: { fur: '#e9e3fb', belly: '#ffffff', mark: '#c4b8ea', pattern: 'lebat', iris: '#f0a52e', wear: 'pita' },
    sphynx: { fur: '#f7bfb4', belly: '#fbd6cd', mark: '#d08d83', pattern: 'keriput', iris: '#7ed491', wear: 'sweter' },
    astro: { fur: '#9fe0c4', belly: '#dcf7ea', mark: '#4fae8a', pattern: 'tabby', wear: 'astronot' },
  };

  /** Kontur bergelombang untuk bulu lebat. */
  function fluff(cx, cy, rx, ry, bumps) {
    let d = '';
    for (let i = 0; i <= bumps; i++) {
      const a = (i / bumps) * Math.PI * 2 - Math.PI / 2;
      const x = (cx + Math.cos(a) * rx).toFixed(1);
      const y = (cy + Math.sin(a) * ry).toFixed(1);
      d += i ? `A7 7 0 0 1 ${x} ${y}` : `M${x} ${y}`;
    }
    return d + 'z';
  }

  const BODY = 'M42 62C29 80 26 102 31 114Q33 119 42 119H78Q87 119 89 114C94 102 91 80 78 62z';
  const HEAD = 'M60 21C40 21 25 32 25 50C25 67 41 76 60 76C79 76 95 67 95 50C95 32 80 21 60 21z';

  const catCache = {};
  function catBody(type, hat) {
    const key = type + '|' + (hat || '');
    if (catCache[key]) return catCache[key];
    const k = LOOKS[type];
    const line = k.line || INK;
    const o = `stroke="${line}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
    const mark = `fill="none" stroke="${k.mark}" stroke-width="4" stroke-linecap="round"`;
    const thin = `fill="none" stroke="${line}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"`;
    const suit = k.wear === 'astronot';
    const big = k.pattern === 'keriput';
    const furry = k.pattern === 'lebat';
    const masked = k.pattern === 'topeng';

    // Ekor
    const tailPath = big ? 'M84 111Q108 112 104 88Q101 76 108 70' : 'M82 110Q110 112 104 86Q100 72 109 64';
    const tailWidth = furry ? 22 : big ? 8 : 12;
    const tailColor = suit ? '#f4f7fb' : masked ? k.mark : k.fur;
    let tail = `<path d="${tailPath}" fill="none" stroke="${line}" stroke-width="${tailWidth + 6}" stroke-linecap="round"/>`
      + `<path d="${tailPath}" fill="none" stroke="${tailColor}" stroke-width="${tailWidth}" stroke-linecap="round"/>`;
    if (k.pattern === 'tabby' && !suit) tail += `<path d="M98 102l8 5M99 87l10-2M101 74l9 3" ${mark}/>`;
    if (k.pattern === 'telon') tail += `<path d="M104 86Q100 72 109 64" fill="none" stroke="${k.mark2}" stroke-width="12" stroke-linecap="round"/>`;

    // Badan
    const bodyPath = furry ? fluff(60, 92, 33, 27, 16) : BODY;
    let torso = `<path d="${bodyPath}" fill="${suit ? '#f4f7fb' : k.fur}" ${o}/>`;
    if (!suit) torso += `<ellipse cx="60" cy="98" rx="${furry ? 17 : 15}" ry="17" fill="${k.belly}"/>`;
    if (k.pattern === 'tabby' && !suit) torso += `<path d="M34 88l8 2M32 100l8 1M86 88l-8 2M88 100l-8 1" ${mark}/>`;
    if (k.pattern === 'telon') torso += `<path d="M77 64C88 78 91 90 90 101Q76 100 73 86Q72 74 77 64z" fill="${k.mark}"/><path d="M31 96Q42 97 41 108Q40 117 34 117Q29 110 31 96z" fill="${k.mark2}"/>`;
    if (big) torso += `<path d="M42 62C29 80 26 100 30 109H90C94 100 91 80 78 62z" fill="#3f8fd2" ${o}/><path d="M33 84h54M31 97h58" stroke="#fff" stroke-width="5"/><path d="M36 90l5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4 4-4" fill="none" stroke="#ffc93c" stroke-width="2.5"/>`;
    if (suit) torso += `<rect x="46" y="86" width="28" height="19" rx="3" fill="#c5d3e4" ${o}/><circle cx="53" cy="93" r="3" fill="#d62f55"/><circle cx="61" cy="93" r="3" fill="#ffc93c"/><path d="M51 100h18" ${thin}/><path d="M31 101h9M80 101h9" stroke="#ff7a3d" stroke-width="5"/>`;
    const paw = k.socks || (suit ? '#c5d3e4' : k.belly);
    torso += `<ellipse cx="48" cy="115" rx="10" ry="6.5" fill="${paw}" ${o}/><ellipse cx="72" cy="115" rx="10" ry="6.5" fill="${paw}" ${o}/>`;

    // Telinga
    const earL = big ? 'M29 45Q8 24 11 6Q32 7 50 27z' : furry ? 'M31 36Q26 20 30 13Q40 14 49 24z' : 'M29 41Q23 20 27 7Q42 11 52 24z';
    const inL = big ? 'M27 36Q16 22 17 12Q30 15 40 27z' : furry ? 'M34 30Q31 22 33 18Q39 19 43 24z' : 'M32 32Q29 20 31 14Q39 17 44 24z';
    const flip = 'transform="translate(120 0) scale(-1 1)"';
    const earColor = [masked ? k.mark : k.fur, masked ? k.mark : k.pattern === 'telon' ? k.mark2 : k.fur];
    const inner = masked ? '#8d6457' : '#ffb3ae';
    let head = `<path d="${earL}" fill="${earColor[0]}" ${o}/><path d="${inL}" fill="${inner}"/>`
      + `<g ${flip}><path d="${earL}" fill="${earColor[1]}" ${o}/><path d="${inL}" fill="${inner}"/></g>`;

    // Kepala dan corak
    const headPath = furry ? fluff(60, 50, 38, 28, 19) : HEAD;
    head += `<path d="${headPath}" fill="${k.fur}"/>`;
    if (k.pattern === 'tabby') head += `<path d="M60 25v10M50 26l2 8M70 26l-2 8M29 50h8M30 59l8-2M91 50h-8M90 59l-8-2" ${mark}/>`;
    if (k.pattern === 'telon') head += `<path d="M27 43Q32 24 52 22Q59 36 50 47Q38 56 26 53z" fill="${k.mark}"/><path d="M70 22Q88 26 93 43Q84 46 74 38Q69 31 70 22z" fill="${k.mark2}"/>`;
    if (masked) head += `<path d="M60 32C44 32 38 46 42 58C46 71 53 74 60 74S74 71 78 58C82 46 76 32 60 32z" fill="${k.mark}"/>`;
    if (big) head += `<path d="M47 29q13-5 26 0M50 35q10-4 20 0M31 62q5 4 9 4M89 62q-5 4-9 4" fill="none" stroke="${k.mark}" stroke-width="2.5" stroke-linecap="round"/>`;
    head += `<path d="${headPath}" fill="none" ${o}/>`;
    if (!suit && !big) head += `<path d="M22 56l-10-2M23 62l-10 2M98 56l10-2M97 62l10 2" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;

    // Wajah: satu grup per suasana, ditampilkan lewat CSS dari data-mood dan data-pose
    const faceInk = masked ? '#1a0f0c' : type === 'kecap' ? '#fff' : INK;
    const fl = `fill="none" stroke="${faceInk}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
    const eyeInk = masked ? '#fff' : faceInk;
    const el = `fill="none" stroke="${eyeInk}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"`;
    const eye = (x) => (k.iris
      ? `<ellipse cx="${x}" cy="49" rx="8" ry="8.5" fill="${k.iris}" stroke="${line}" stroke-width="2"/><ellipse cx="${x}" cy="49" rx="3.5" ry="6.5" fill="${INK}"/>`
      : `<ellipse cx="${x}" cy="49" rx="6" ry="7.5" fill="${INK}"/>`) + `<circle cx="${x + 2}" cy="45.5" r="2.3" fill="#fff"/>`;
    const eyes = `<g class="eyes">${eye(44)}${eye(76)}</g>`;
    const lid = (x) => `<path d="M${x - 10} 38h20v10h-20z" fill="${masked ? k.mark : k.fur}"/><path d="M${x - 9} 48.500h18" ${el}/>`;
    const noseY = furry ? 54 : 57;
    const nose = `<path d="M56 ${noseY}h8l-4 4.500z" fill="${masked ? '#e79c93' : '#e8677c'}" stroke="${faceInk}" stroke-width="1.5" stroke-linejoin="round"/>`;
    const blush = masked || type === 'kecap' ? '' : '<ellipse cx="34" cy="60" rx="5" ry="3" fill="#ff7d8f" opacity=".5"/><ellipse cx="86" cy="60" rx="5" ry="3" fill="#ff7d8f" opacity=".5"/>';
    const m = noseY + 5;
    const mouthStroke = masked ? `fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"` : fl;
    head += `<g class="face f-happy">${blush}<path d="M36 51q8-10 16 0M68 51q8-10 16 0" ${el}/><path d="M52 ${m}q8 3 16 0-1 10-8 10t-8-10z" fill="#8f1d3b" stroke="${faceInk}" stroke-width="2.5" stroke-linejoin="round"/><path d="M56 ${m + 7}q4-3 8 0-4 4-8 0z" fill="#ff8fa3"/>${nose}</g>`
      + `<g class="face f-ok">${eyes}<path d="M50 ${m + 1}q5 5 10 0 5 5 10 0" ${mouthStroke}/>${nose}</g>`
      + `<g class="face f-meh">${eye(44)}${eye(76)}${lid(44)}${lid(76)}<path d="M52 ${m + 4}h15" ${mouthStroke}/>${nose}</g>`
      + `<g class="face f-sad"><g class="eyes">${eye(44)}${eye(76)}</g><path d="M34 37l17 6M86 37l-17 6" ${el}/><path d="M51 ${m + 7}q9-8 18 0" ${mouthStroke}/>${nose}<path d="M87 26l5 4M94 21l-1 7M89 33l8-2" stroke="#d62f55" stroke-width="3" stroke-linecap="round"/></g>`
      + `<g class="face f-sleep">${blush}<path d="M36 49q8 7 16 0M68 49q8 7 16 0" ${el}/><path d="M55 ${m + 2}q5 4 10 0" ${mouthStroke}/>${nose}</g>`;

    // Aksesori
    const bow = (x, y, c) => `<path d="M${x} ${y}l-13-7v14zM${x} ${y}l13-7v14z" fill="${c}" ${o}/><circle cx="${x}" cy="${y}" r="3.5" fill="${c}" ${o}/>`;
    let neck = '';
    if (k.wear === 'lonceng') neck = `<path d="M40 74q20 11 40 0" fill="none" stroke="#17767a" stroke-width="6" stroke-linecap="round"/><circle cx="60" cy="82" r="6" fill="#ffc93c" ${o}/><path d="M60 83v3" ${thin}/>`;
    if (k.wear === 'bandana') neck = `<path d="M38 72q22 11 44 0l-22 25z" fill="#d62f55" ${o}/><path d="M50 80l5 5M60 80l5 6M70 79l-10 12M60 80l-6 8" stroke="#fff" stroke-width="2.5"/>`;
    if (k.wear === 'dasi') neck = bow(60, 80, '#d62f55');
    if (k.wear === 'kalung') neck = '<path d="M41 74q19 13 38 0" fill="none" stroke="#1d2b44" stroke-width="7" stroke-linecap="round"/><path d="M41 74q19 13 38 0" fill="none" stroke="#ffc93c" stroke-width="4" stroke-linecap="round" stroke-dasharray="4 5"/><path d="M60 80l6 6-6 8-6-8z" fill="#5fd3e8" stroke="#1d2b44" stroke-width="2.5" stroke-linejoin="round"/>';
    if (k.wear === 'sweter') neck = `<path d="M40 72q20 11 40 0v7q-20 10-40 0z" fill="#ffc93c" ${o}/>`;
    if (k.wear === 'pita') head += bow(84, 24, '#ff6f91');
    if (k.wear === 'kamboja') {
      let petals = '';
      for (let i = 0; i < 5; i++) petals += `<ellipse cx="32" cy="17" rx="5" ry="8" fill="#fff" ${o} stroke-width="2" transform="rotate(${i * 72} 32 25)"/>`;
      head += petals + '<circle cx="32" cy="25" r="4.5" fill="#ffc93c"/>';
    }
    if (suit) {
      head = `<g transform="translate(9 8) scale(.85)">${head}</g><circle cx="60" cy="47" r="42" fill="#bfeaff" fill-opacity=".28" ${o}/><path d="M28 36q6-17 22-22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M92 20l10-12" ${thin}/><circle cx="103" cy="7" r="5" fill="#d62f55" ${o}/>`;
      neck = `<path d="M34 82q26 12 52 0" fill="none" stroke="${line}" stroke-width="11" stroke-linecap="round"/><path d="M34 82q26 12 52 0" fill="none" stroke="#ff7a3d" stroke-width="6" stroke-linecap="round"/>`;
    }
    if (hat === 'perawat') head += `<path d="M42 24q-2-16 4-17h28q6 1 4 17-18-6-36 0z" fill="#fff" ${o}/><path d="M60 9v10M55 14h10" stroke="#d62f55" stroke-width="4"/>`;
    if (hat === 'groomer') head += `<path d="M34 27q-6-22 26-23 32 1 26 23-26-10-52 0z" fill="#8bd6ff" ${o}/><path d="M34 27q26-10 52 0" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="3 5"/>`;
    if (hat === 'teknisi') head += `<path d="M36 25q0-22 24-22t24 22z" fill="#ffc93c" ${o}/><path d="M28 27q32-10 64 0" fill="none" stroke="${line}" stroke-width="7" stroke-linecap="round"/><path d="M55 5h10v13H55z" fill="#fff" ${o}/>`;
    if (hat === 'rusuh') head += `<path d="M27 38q33-13 66 0v-8q-33-14-66 0z" fill="#d62f55" ${o}/><path d="M94 33l12-5-3 9 7 6-15-1z" fill="#d62f55" ${o}/>`;

    const zzz = '<g class="zzz" fill="none" stroke="#1d2b44" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M98 24h9l-9 11h9M110 6h7l-7 9h7"/></g>';
    const toy = `<g class="toy"><circle cx="16" cy="109" r="10" fill="#ff6f91" ${o}/><path d="M8 105q9 0 15 9M12 101q8 4 12 9" ${thin}/></g>`;
    catCache[key] = `<g class="whole"><g class="tail">${tail}</g><g class="torso">${torso}</g>${neck}<g class="head">${head}</g></g>${toy}${zzz}`;
    return catCache[key];
  }

  /** mood: happy | ok | meh | sad, pose: sit | sleep | play */
  function catSVG(type, { mood = 'ok', pose = 'sit', hat = '', still = false } = {}) {
    return `<svg class="cat${still ? ' still' : ''}" viewBox="0 0 120 124" data-key="${type}${hat}" data-mood="${mood}" data-pose="${pose}" aria-hidden="true">${catBody(type, hat)}</svg>`;
  }

  // ================================================================ Ruangan

  // wall = dinding, dado = bagian bawah dinding, tile/motif = tegel kunci
  const PAINT = [
    null,
    { wall: '#c4ead0', dado: '#8fcfae', tile: '#f7f3e4', motif: '#1f7a6d', dot: '#d62f55', trim: '#2f9c7d' },
    { wall: '#ffd0d6', dado: '#f7a3b2', tile: '#fff', motif: '#c4365c', dot: '#ffc93c', trim: '#e8607e' },
    { wall: '#c7e3fb', dado: '#8fc3ef', tile: '#f3f8ff', motif: '#2d62a8', dot: '#ffb52e', trim: '#4a90d6' },
    { wall: '#ffeaa0', dado: '#f7cb58', tile: '#fffdf2', motif: '#1a7f86', dot: '#e8607e', trim: '#f0a52e' },
    { wall: '#dccdf7', dado: '#b69fe6', tile: '#fdfaff', motif: '#5d3f9e', dot: '#ffc93c', trim: '#8a68cf' },
  ];

  function tiles(p, width, from = 0) {
    let out = `<rect x="${from}" y="98" width="${width - from}" height="22" fill="${p.tile}"/>`;
    for (let x = from; x < width; x += 25) {
      out += `<g transform="translate(${x} 98)"><path d="M0 0h8Q8 7 0 8zM25 0h-8q0 7 8 8zM0 22h8q0-7-8-8zM25 22h-8q0-7 8-8z" fill="${p.motif}"/><path d="M12.5 4l6 7-6 7-6-7z" fill="none" stroke="${p.motif}" stroke-width="2"/><circle cx="12.5" cy="11" r="2" fill="${p.dot}"/><path d="M0 0v22" stroke="${p.motif}" stroke-width=".7" opacity=".5"/></g>`;
    }
    return out + `<path d="M${from} 98H${width}" stroke="${INK}" stroke-width="2.5"/>`;
  }

  // ---------------------------------------------------------------- Dekorasi

  const OL = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
  const fishAt = (x, y, k, fill) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-7 0q6-7 12 0l5-4v8l-5-4q-6 7-12 0z" fill="${fill}"/>`;
  const starAt = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0-5l1.500 3.500L5 0 1.500 1.500 0 5l-1.500-3.500L-5 0l3.500-1.500z" fill="#ffc93c"/>`;
  const RAINBOW = ['#ff5b7f', '#ff9f43', '#ffc93c', '#4fbf7f', '#4a90d6'];

  /** Alas lantai digambar dua kali: di dalam kamar (x 0-150) dan dari atas untuk kartu (kotak 48). */
  const MATS = {
    tikar: {
      room: `<path d="M9 101h132l9 19H0z" fill="#e9c67c"/><path d="M6 107h138M3 113h144" stroke="#b9802f" stroke-width="2" stroke-dasharray="7 5"/><path d="M8 103.500h134M1 118h148" stroke="#2f9c7d" stroke-width="3"/><path d="M9 101h132l9 19H0z" fill="none" ${OL}/>`,
      top: `<path d="M5 9h38v30H5z" fill="#e9c67c"/><path d="M8 17h32M8 24h32M8 31h32" stroke="#b9802f" stroke-width="2.500" stroke-dasharray="6 4"/><path d="M9 9v30M39 9v30" stroke="#2f9c7d" stroke-width="4"/><path d="M5 9h38v30H5z" fill="none" ${OL}/>`,
    },
    ikan: {
      room: `<path d="M9 101h132l9 19H0z" fill="#ff7a4d"/><path d="M8 103.500h134M1 118h148" stroke="#ffe3bd" stroke-width="2.500"/>${[18, 41, 64, 87, 110, 133].map((x) => fishAt(x, 110.5, 1, '#fff')).join('')}<path d="M9 101h132l9 19H0z" fill="none" ${OL}/>`,
      top: `<rect x="5" y="9" width="38" height="30" rx="4" fill="#ff7a4d" ${OL}/>${[[15, 18], [33, 18], [24, 25], [15, 32], [33, 32]].map(([x, y]) => fishAt(x, y, 0.75, '#fff')).join('')}`,
    },
    pelangi: {
      room: RAINBOW.map((c, i) => `<path d="M${9 - i * 1.8} ${101 + i * 3.8}H${141 + i * 1.8}l1.800 3.800H${7.2 - i * 1.8}z" fill="${c}"/>`).join('') + `<path d="M9 101h132l9 19H0z" fill="none" ${OL}/>`,
      top: `${RAINBOW.map((c, i) => `<path d="M5 ${9 + i * 6}h38v6.200H5z" fill="${c}"/>`).join('')}<path d="M5 9h38v30H5z" fill="none" ${OL}/>`,
    },
  };

  /** Barang dinding (x 14-52, y 26-68) dan pojok (x 104-140, y 54-113). */
  const THINGS = {
    lampion: `<path d="M33 0v28" ${OL}/><circle cx="33" cy="45" r="21" fill="#fff6b8" opacity=".55"/><path d="M33 59v9" stroke="#ffc93c" stroke-width="4" stroke-linecap="round"/><ellipse cx="33" cy="45" rx="16" ry="13" fill="#f2435f" ${OL}/><path d="M33 32v26M25 33.500q-6 11.500 0 23M41 33.500q6 11.500 0 23" fill="none" stroke="#97173a" stroke-width="1.800"/><path d="M26 29h14v5H26zM26 56h14v5H26z" fill="#ffc93c" ${OL}/>`,
    lukisan: `<rect x="14" y="29" width="38" height="34" fill="#ffc93c" ${OL}/><rect x="19" y="34" width="28" height="24" fill="#d7f3ff" stroke="${INK}" stroke-width="1.500"/><path d="M20 52q6.500-4 13 0t13 0v5H20z" fill="#4a90d6"/>${fishAt(32, 44, 1.2, '#ff7a3d')}<circle cx="28" cy="43.500" r="1.200" fill="${INK}"/>`,
    bintang: `<circle cx="33" cy="46" r="19" fill="#fff" ${OL}/><circle cx="33" cy="46" r="14.500" fill="#2c2f73" stroke="${INK}" stroke-width="1.500"/><path d="M37 36.500a8.500 8.500 0 1 0 6 12.500 7 7 0 0 1-6-12.500z" fill="#fff1b8"/>${starAt(25, 41, 0.7)}${starAt(41, 41, 0.6)}`,
    tanaman: `<g fill="#3fae6c" ${OL}><path d="M122 98Q104 90 105 70q15 3 17 28z"/><path d="M122 98q18-8 17-28-15 3-17 28z"/><path d="M122 98q-11-20 0-42 11 22 0 42z" fill="#58c986"/></g><path d="M110 94h24l-3.500 19h-17z" fill="#ff8a5c" ${OL}/><path d="M108 91h28v6h-28z" fill="#ff8a5c" ${OL}/>`,
    garuk: `<path d="M116 62h11v46h-11z" fill="#ecca93" ${OL}/><path d="M116 70l11 4M116 78l11 4M116 86l11 4M116 94l11 4" stroke="${INK}" stroke-width="2"/><rect x="105" y="105" width="34" height="8" rx="2" fill="#17767a" ${OL}/><rect x="106" y="55" width="32" height="9" rx="4" fill="#17767a" ${OL}/><path d="M134 64v11" ${OL}/><circle cx="134" cy="79" r="5" fill="#ffc93c" ${OL}/>`,
    akuarium: `<path d="M107 93h30v20h-30z" fill="#b87a42" ${OL}/><path d="M122 93v20" stroke="${INK}" stroke-width="2"/><rect x="104" y="60" width="36" height="33" rx="3" fill="#e9fbff" ${OL}/><path d="M105.500 67q8.500-4 16.500 0t16.500 0v24.500h-33z" fill="#5fc3ef"/><path d="M110 91q-4-7 0-12t0-9" fill="none" stroke="#1f7a4d" stroke-width="3" stroke-linecap="round"/>${fishAt(125, 75, 0.85, '#ff7a3d')}${fishAt(121, 85, 0.65, '#ffc93c')}<rect x="104" y="60" width="36" height="33" rx="3" fill="none" ${OL}/>`,
  };

  const MAT_LIFT = 9; // perabot digeser ke belakang supaya alas lantainya kelihatan
  const LIKE_AT = { lantai: [79, 109], dinding: [21, 63], pojok: [131, 58] };
  const VIEW_OF = { dinding: '6 19 54 54', pojok: '92 54 60 60' };

  function decorThumb(id) {
    const { slot } = E.getDecor(id);
    return slot === 'lantai'
      ? `<svg viewBox="0 0 48 48" aria-hidden="true">${MATS[id].top}</svg>`
      : `<svg viewBox="${VIEW_OF[slot]}" aria-hidden="true">${THINGS[id]}</svg>`;
  }

  const heartMark = ([x, y]) => `<g class="like"><circle cx="${x}" cy="${y}" r="8" fill="#fff" stroke="${INK}" stroke-width="2"/><path transform="translate(${x - 6} ${y - 6}) scale(.5)" d="M12 20.500C-1.500 11 5 2.500 12 8c7-5.500 13.500 3 0 12.500z" fill="#ff3d68"/></g>`;

  const roomCache = {};
  /** decor = { lantai, dinding, pojok }. Barang bawaan level minggir kalau tempatnya dipakai dekorasi. */
  function roomBack(floor, level, decor = {}) {
    const key = [floor, level, decor.lantai, decor.dinding, decor.pojok].join('-');
    if (roomCache[key]) return roomCache[key];
    const p = PAINT[floor];
    const o = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"`;
    let a = `<rect x="-75" width="300" height="120" fill="${p.wall}"/><rect x="-75" y="66" width="300" height="32" fill="${p.dado}"/><path d="M-75 66h300" stroke="#fff" stroke-width="4"/>`;
    // Jendela krepyak
    if (!decor.dinding) a += `<rect x="20" y="24" width="26" height="34" fill="#e9fbff" ${o}/><path d="M33 24v34M20 41h26" ${o}/><g fill="${p.trim}" ${o}><rect x="9" y="22" width="11" height="38"/><rect x="46" y="22" width="11" height="38"/></g><path d="M11 29h7M11 35h7M11 41h7M11 47h7M11 53h7M48 29h7M48 35h7M48 41h7M48 47h7M48 53h7" stroke="${INK}" stroke-width="1.5"/>`;
    if (level >= 2 && !decor.pojok) a += `<rect x="112" y="60" width="26" height="21" fill="#fff" ${o}/><path d="M116 72q6-7 12-1l5-3v7l-5-3q-6 6-12 0z" fill="${p.dot}"/>`;
    if (level >= 3) a += `<path d="M75 0v11" ${o}/><path d="M63 21q0-10 12-10t12 10z" fill="#ffc93c" ${o}/><path d="M66 23h18l12 26H54z" fill="#fff6b8" opacity=".5"/>`;
    if (level >= 4 && !decor.pojok) a += `<path d="M134 78q-10-6-7-16 9 3 8 14 1-13 11-14 1 11-10 17" fill="#3fae6c" ${o}/><path d="M127 80h16l-3 18h-10z" fill="#fff" ${o}/><path d="M129 88h12" stroke="${p.trim}" stroke-width="3"/>`;
    if (level >= 5 && !decor.dinding) a += `<path d="M0 3q19 15 38 0 18 15 37 0 19 15 38 0 18 15 37 0" fill="none" ${o}/><g ${o} stroke-width="1.5"><path d="M12 9l7 2-4 8z" fill="#d62f55"/><path d="M49 9l7 2-4 8z" fill="#ffc93c"/><path d="M96 9l7 1-5 8z" fill="#4db4ff"/><path d="M130 9l7 1-5 8z" fill="#d62f55"/></g>`;
    a += tiles(p, 225, -75);
    if (decor.lantai) a += MATS[decor.lantai].room;
    if (decor.dinding && level < 5) a += THINGS[decor.dinding];
    // Alas tidur per level
    a += decor.lantai ? `<g transform="translate(0 ${-MAT_LIFT})">` : '<g>';
    if (level === 1) a += `<path d="M36 90l8-8h62l8 8z" fill="#a8733f" ${o}/>`;
    if (level === 2) a += `<path d="M30 113q-6-15 12-15h66q18 0 12 15-45 6-90 0z" fill="#7bc8f6" ${o}/><path d="M42 104q33-4 66 0" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 6"/>`;
    if (level === 3) a += `<path d="M30 74q45-14 90 0v28H30z" fill="#b87a42" ${o}/><rect x="24" y="98" width="102" height="17" rx="5" fill="#fff" ${o}/><path d="M36 99v15M50 99v15M64 99v15M78 99v15M92 99v15M106 99v15" stroke="#ff8fa3" stroke-width="4"/>`;
    if (level === 4) a += `<path d="M28 78q0-16 18-16h58q18 0 18 16v28H28z" fill="#d62f55" ${o}/><path d="M75 64v36M50 80h.1M100 80h.1" stroke="#97173a" stroke-width="4" stroke-linecap="round"/><path d="M17 87q0-8 9-8t9 8v28H17zM115 87q0-8 9-8t9 8v28h-18z" fill="#ef5478" ${o}/><rect x="33" y="100" width="84" height="14" rx="4" fill="#ef5478" ${o}/>`;
    // Kelambu dinaikkan supaya dekorasi dinding muat di bawahnya.
    const top = (decor.dinding ? -13 : 0) + (decor.lantai ? MAT_LIFT : 0);
    if (level === 5) a += `<path d="M22 ${32 + top}V116M128 ${32 + top}V116" stroke="${INK}" stroke-width="8"/><path d="M22 ${32 + top}V116M128 ${32 + top}V116" stroke="#ffc93c" stroke-width="4"/><g transform="translate(0 ${top})"><path d="M16 34q59-26 118 0v11q-10 8-20 0-10 8-20 0-9 8-19 0-10 8-20 0-9 8-19 0-10 8-20 0z" fill="#7a4fc9" ${o}/><path d="M66 20l3-11 6 6 6-6 3 11z" fill="#ffc93c" ${o}/></g><path d="M30 78q45-22 90 0v24H30z" fill="#ffc93c" ${o}/><rect x="25" y="98" width="100" height="17" rx="4" fill="#fff" ${o}/><path d="M26 107h98" stroke="#7a4fc9" stroke-width="5"/>`;
    a += '</g>';
    if (decor.dinding && level === 5) a += THINGS[decor.dinding];
    if (decor.pojok) a += THINGS[decor.pojok];
    roomCache[key] = a;
    return a;
  }

  /** Lapisan di depan kucing: dus, kerusakan, dan tanda suka di dekorasi kesukaan. */
  function roomFront(level, broken, decor = {}, liked = null) {
    let a = decor.lantai ? `<g transform="translate(0 ${-MAT_LIFT})">` : '<g>';
    if (level === 1) a += `<path d="M34 95h82l-4 23H38z" fill="#d9a066" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M34 95l-10 7 13 4M116 95l10 7-13 4" fill="#c48a50" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M62 107q6-6 12-1l5-3v8l-5-3q-6 5-12-1z" fill="${INK}"/>`;
    a += '</g>';
    if (broken) a += `<path d="M92 0l-8 16 11 9-9 14 10 11M95 25l13 6M86 39l-12 5" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M4 104l22-13 5 7-22 13zM10 92l18 17-5 5L5 97z" fill="#b87a42" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M128 116l6-12 8 4 5 9z" fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
    if (liked) a += heartMark(LIKE_AT[E.getDecor(liked).slot]);
    return a;
  }

  const svgScene = (cls, w, inside) => `<svg class="${cls}" viewBox="0 0 ${w} 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${inside}</svg>`;

  const facilityCache = {};
  function facilityArt(floor) {
    if (facilityCache[floor]) return facilityCache[floor];
    const p = PAINT[floor];
    const o = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
    let a = `<rect width="86" height="120" fill="${p.wall}"/><rect y="66" width="86" height="32" fill="${p.dado}"/><path d="M0 66h86" stroke="#fff" stroke-width="4"/>${tiles(p, 86)}`;
    if (floor === 1) { // meja resepsionis, rak kunci, bel
      a += `<rect x="20" y="37" width="46" height="24" fill="#b87a42" ${o}/><g ${o} fill="#ffc93c"><circle cx="30" cy="45" r="3"/><circle cx="43" cy="45" r="3"/><circle cx="56" cy="45" r="3"/></g><path d="M30 48v7M43 48v7M56 48v7" ${o}/>`
        + `<rect x="8" y="76" width="70" height="38" fill="#e8607e" ${o}/><rect x="4" y="70" width="78" height="9" fill="#fff" ${o}/><path d="M22 86v22M36 86v22M50 86v22M64 86v22" stroke="#97173a" stroke-width="3"/><path d="M50 70q0-10 9-10t9 10z" fill="#ffc93c" ${o}/><path d="M59 60v-3" ${o}/><rect x="13" y="62" width="22" height="8" fill="#7bc8f6" ${o}/>`;
    }
    if (floor === 2) { // kompor, panci mengepul, rak
      a += `<path d="M10 48h66" ${o}/><path d="M16 48v-9h12v9zM34 48v-12h9v12zM50 48q-2-9 7-9t7 9z" fill="#ffc93c" ${o}/><rect x="10" y="78" width="66" height="36" fill="#fff" ${o}/><rect x="17" y="88" width="26" height="20" fill="#40405a" ${o}/><circle cx="54" cy="86" r="2.5" fill="#d62f55"/><circle cx="64" cy="86" r="2.5" fill="#d62f55"/><path d="M50 98h20" ${o}/><path d="M20 62h34v16H20z" fill="#7bc8f6" ${o}/><path d="M16 62h42M34 57h6" ${o}/><path d="M66 78q-3-10 5-14 6 7 1 14z" fill="#ff7a3d" ${o}/>`;
    }
    if (floor === 3) { // bak mandi, pancuran, gelembung
      a += `<path d="M16 88V44q0-7 8-7h10v6" fill="none" ${o} stroke-width="4"/><path d="M26 43h16l3 8H23z" fill="#b9c8d6" ${o}/><path d="M28 56v5M34 56v8M40 56v5" stroke="#2d8fe0" stroke-width="3" stroke-linecap="round"/><g fill="#fff" ${o}><circle cx="24" cy="80" r="8"/><circle cx="38" cy="76" r="9"/><circle cx="54" cy="79" r="8"/><circle cx="66" cy="82" r="6"/></g><path d="M8 84h70q0 28-15 28H23Q8 112 8 84z" fill="#ff9fc0" ${o}/><path d="M23 112l-3 5M63 112l3 5" ${o}/><circle cx="62" cy="54" r="5" fill="#fff" ${o}/><circle cx="71" cy="44" r="3.5" fill="#fff" ${o}/>`;
    }
    if (floor === 4) { // pohon kucing dan bola
      a += `<path d="M38 56h10v58H38z" fill="#e8c58f" ${o}/><path d="M38 64l10 4M38 73l10 4M38 82l10 4M38 91l10 4" ${o}/><rect x="16" y="50" width="42" height="9" fill="#e8607e" ${o}/><rect x="36" y="76" width="40" height="8" fill="#17767a" ${o}/><path d="M66 84v12" ${o}/><circle cx="66" cy="100" r="5" fill="#ffc93c" ${o}/><rect x="16" y="108" width="54" height="8" fill="#e8607e" ${o}/><circle cx="18" cy="98" r="9" fill="#7bc8f6" ${o}/><path d="M11 95q8 0 13 8" fill="none" ${o}/><path d="M24 50V38h24v12" fill="#fff" ${o}/><path d="M31 50q0-8 5-8t5 8z" fill="${INK}"/>`;
    }
    if (floor === 5) { // lemari obat, ranjang periksa, tirai
      a += `<rect x="22" y="37" width="42" height="26" fill="#fff" ${o}/><path d="M43 42v16M35 50h16" stroke="#d62f55" stroke-width="6"/><path d="M10 90h66v10H10z" fill="#ffc93c" ${o}/><path d="M16 100v15M70 100v15" ${o} stroke-width="4"/><path d="M12 90q0-9 9-9h10v9z" fill="#fff" ${o}/><path d="M56 90V74q0-5 6-5t6 5v16" fill="#8fe0c0" ${o}/><path d="M58 80h8" ${o}/>`;
    }
    facilityCache[floor] = a;
    return a;
  }

  const ROOF = (() => {
    const o = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
    return `<div class="roof"><svg viewBox="0 0 370 112" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <path d="M26 58V26M16 30h20M19 37h14" fill="none" ${o}/>
      <path d="M10 60h32v38H10z" fill="#ff8a3d" ${o}/><path d="M14 60q0-9 12-9t12 9zM10 72h32M10 84h32" fill="#ff8a3d" ${o}/>
      <path d="M284 98V34M362 98V34" ${o} stroke-width="4"/><path d="M284 38q39 9 78 0" fill="none" ${o} stroke-width="2"/>
      <g><path class="cloth" d="M292 40l18 2-1 26-17-2z" fill="#fff" ${o}/><path class="cloth" d="M316 42l20 0 4 9-6 2v18h-16V53l-6-2z" fill="#7bc8f6" ${o}/><path class="cloth" d="M343 42l13-2 1 24-6-1v-11l-3 1v11l-6 1z" fill="#ffc93c" ${o}/></g>
      <path d="M4 112V96h66V80h34V62q81-34 162 0v18h34v16h66v16z" fill="#fff" ${o}/><path d="M4 112v-7h362v7z" fill="#e8607e" ${o}/>
    </svg><div class="sign">MENARA MEONG</div></div>`;
  })();

  const SCAFFOLD = `<svg viewBox="0 0 360 94" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0h360v94H0z" fill="#fff" opacity=".5"/><path d="M8 0v94M96 0v94M184 0v94M264 0v94M352 0v94M0 10h360M0 84h360M8 84L96 10M264 10l88 74" fill="none" stroke="#8a6a1c" stroke-width="7"/><path d="M8 0v94M96 0v94M184 0v94M264 0v94M352 0v94M0 10h360M0 84h360M8 84L96 10M264 10l88 74" fill="none" stroke="#e5bd4f" stroke-width="4"/></svg>`;

  const BUBBLE = `<svg class="shape" viewBox="0 0 50 54" aria-hidden="true"><path d="M25 2a22 22 0 1 1-9 42l-9 8 2-13A22 22 0 0 1 25 2z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`;

  // ================================================================ Penambal DOM

  function patch(el, html) {
    if (el.patched === html) return false;
    el.patched = html;
    const next = document.createElement('template');
    next.innerHTML = html;
    patchChildren(el, next.content);
    return true;
  }

  const keyOf = (node) => (node.getAttribute ? node.getAttribute('data-key') : null);

  function patchChildren(from, to) {
    const old = Array.from(from.childNodes);
    const fresh = Array.from(to.childNodes);
    for (let i = 0; i < Math.max(old.length, fresh.length); i++) {
      const a = old[i];
      const b = fresh[i];
      if (!b) a.remove();
      else if (!a) from.appendChild(b);
      else if (a.nodeName !== b.nodeName || keyOf(a) !== keyOf(b)) a.replaceWith(b);
      else if (a.nodeType === Node.TEXT_NODE) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; } else patchElement(a, b);
    }
  }

  function patchElement(a, b) {
    if (a.isEqualNode(b)) return;
    Array.from(a.attributes).forEach((at) => { if (!b.hasAttribute(at.name)) a.removeAttribute(at.name); });
    Array.from(b.attributes).forEach((at) => { if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value); });
    patchChildren(a, b);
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
    const detail = lock || (short > 0 ? `Kurang ${fmt(short)} dari ${fmt(cost)} koin` : `${icon('coin')} ${fmt(cost)} koin`);
    return `<button class="btn${off ? ' off' : ''}" data-act="${act}" data-id="${id}"${off ? ' aria-disabled="true"' : ''}><span>${label}</span><small>${detail}</small></button>`;
  }

  function renderHud() {
    patch($('coins'), `${icon('coin')}<div><span class="sr">Koin</span><span class="num">${fmtShort(state.coins)}</span></div>`);
    const goal = E.nextGoal(state);
    const count = goal ? `${fmtShort(state.hearts)}<i>/${fmt(goal.at)}</i>` : fmtShort(state.hearts);
    const hint = !goal ? 'Semua terbuka' : goal.kind === 'floor' ? `buka lantai ${goal.floor}` : 'buka kucing baru';
    patch($('hearts'), `${icon('heart')}<div><span class="sr">Hati</span><span class="num">${count}</span><small>${hint}</small></div>`);
  }

  function renderMission() {
    const m = E.currentMission(state);
    const side = m.done
      ? `<span class="side take">Ambil ${icon('coin')} <span class="num">${fmt(m.reward)}</span></span>`
      : `<span class="side"><span class="num">${fmt(m.progress)}/${m.goal}</span><br>hadiah ${fmt(m.reward)}</span><span class="go">${icon('kanan')}<span class="sr">Tunjukkan tempatnya</span></span>`;
    patch($('mission'), `<button class="mission${m.done ? ' done' : ''}" data-act="${m.done ? 'claim' : 'goMission'}">
      <span class="txt"><span class="sr">Misi: </span>${m.done ? '<b>Misi beres!</b><br>' : ''}${m.text}</span>${side}<i class="fill" style="width:${percent(m.progress / m.goal)}"></i></button>`);
  }

  function catPose(cat) {
    if (E.urgentNeed(cat) || E.moodFace(cat.mood) === 'sad') return 'sit';
    const beat = Math.floor(state.t / 9 + cat.id) % 4;
    if (cat.trait === 'mager') return beat === 0 ? 'sit' : 'sleep';
    if (cat.trait === 'barbar') return beat === 0 ? 'sit' : 'play';
    return ['sit', 'play', 'sit', 'sleep'][beat];
  }

  /** Alasan singkat sebuah kamar cocok atau tidak untuk tamu terpilih. */
  const rankNote = (rank) => (rank.issue ? rank.issue.text : rank.liked ? 'Kamar favorit' : rank.best ? 'Paling cocok' : '');

  function roomHTML(room) {
    const cat = room.cat;
    const placing = selected !== null;
    const rank = placing ? ranks.get(room.id) : null;
    const plate = `<span class="plate-no">${room.id} Lv ${room.level}</span>`;
    let label = `Kamar ${room.id}, ${E.ROOM_LEVELS[room.level].name}`;
    let inside = '';
    let over = '';
    if (cat && cat.away) {
      label += `, ${cat.name} kabur`;
      over = `<div class="gone"><span>${cat.name} kabur!</span></div>`;
    } else if (cat) {
      const face = E.moodFace(cat.mood);
      label += `, ${cat.name} ${MOOD_TEXT[face].toLowerCase()}`;
      inside = `<div data-key="cat${cat.id}">${catSVG(cat.type, { mood: face, pose: catPose(cat) })}</div>`;
      over = `<div class="tag">${icon(face)}<span>${cat.name}</span></div><div class="stay"><i style="width:${percent(Math.round((1 - cat.left / cat.stay) * 25) / 25)}"></i></div>`;
    } else {
      label += room.broken ? ', rusak' : ', kosong';
      const word = !rank ? (room.broken ? 'Rusak' : 'Kosong') : rankNote(rank) || 'Bisa di sini';
      if (rank) label += `, ${word}`;
      over = `<div class="vacant"><span>${word}</span></div>`;
    }
    const need = E.urgentNeed(cat);
    let bubble = '';
    if (room.broken) bubble = `<button class="bubble" data-key="palu" data-act="repair" data-id="${room.id}" aria-label="Perbaiki kamar ${room.id}">${BUBBLE}${icon('palu')}</button>`;
    else if (need) bubble = `<button class="bubble" data-key="${need}" data-act="care" data-id="${room.id}" data-need="${need}" aria-label="${NEED_TEXT[need].act} ${cat.name}">${BUBBLE}${icon(need)}</button>`;
    let up = '';
    const cost = E.roomUpgradeCost(room);
    if (upgrades.includes(room.id)) {
      up = `<button class="up" data-act="upRoom" data-id="${room.id}" aria-label="Naikkan kamar ${room.id} ke level ${room.level + 1}, ${fmt(cost)} koin"><span>${icon('naik')}${fmt(cost)}</span></button>`;
    }
    const mark = !placing ? '' : !rank ? ' dim' : rank.best ? ' target best' : rank.issue ? ' target warn' : ' target';
    return `<div class="room${mark}${room.decor.lantai ? ' mat' : ''}" id="room-${room.id}" data-key="${room.id}">
      <svg class="bg" data-key="bg${room.level}${E.roomDecor(room).join('')}" viewBox="0 0 150 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${roomBack(room.floor, room.level, room.decor)}</svg>
      <div>${inside}</div>${svgScene('front', 150, roomFront(room.level, room.broken, room.decor, E.isHome(room) ? E.likedDecor(room, cat.type) : null))}
      <button class="room-tap" data-act="room" data-id="${room.id}" aria-label="${label}"></button>
      <div>${over}${plate}</div><div>${bubble}</div><div>${up}</div></div>`;
  }

  function floorHTML(floor) {
    const info = E.FLOORS[floor];
    const level = info.facility ? ` Lv ${state.facilities[info.facility]}` : '';
    const rooms = state.rooms.filter((r) => r.floor === floor).map(roomHTML).join('');
    let runaway = '';
    const e = state.event;
    if (e && e.kind === 'kabur' && e.floor === floor) {
      const cat = E.getRoom(state, e.room).cat;
      runaway = `<button class="runaway" style="left:${[2, 30, 72][e.spot]}%" data-act="found" aria-label="Tangkap ${cat.name}">${catSVG(cat.type, { mood: 'happy' })}</button>`;
    }
    return `<div class="floor" style="--lis:${PAINT[floor].trim}" data-key="f${floor}">
      <button class="fac" data-act="sheet" data-id="bangun" aria-label="Lantai ${floor}, ${info.name}${level}">${svgScene('', 86, facilityArt(floor))}<span class="plate"><b>${floor}</b>${info.name} <span>${level}</span></span></button>
      ${rooms}<div class="hideout">${runaway}</div></div>`;
  }

  /** Setiap lantai punya wadah sendiri supaya penambalan murah dan urutannya stabil. */
  function renderTower() {
    // Penanda naik level disembunyikan saat memilih kamar dan selama panduan supaya layar tetap tenang.
    const calmNow = selected !== null || state.guide;
    upgrades = calmNow ? [] : E.suggestedUpgrades(state);
    patch($('roof'), ROOF);
    const next = E.floorCost(state);
    const lock = next && state.hearts < next.hearts ? `Kurang ${fmt(next.hearts - state.hearts)} dari ${fmt(next.hearts)} hati` : '';
    patch($('lot'), next ? `<div class="lot">${SCAFFOLD}${buyButton('floor', '', `Bangun lantai ${state.floors + 1}: ${next.name}`, next.cost, lock)}</div>` : '');
    const box = $('floors');
    while (box.children.length > state.floors) box.firstChild.remove();
    while (box.children.length < state.floors) box.prepend(document.createElement('div'));
    for (let f = 1; f <= state.floors; f++) patch(box.children[state.floors - f], floorHTML(f));
  }

  function guestCard(guest) {
    const type = E.catType(guest.type);
    const trait = E.TRAITS[guest.trait];
    const regular = E.regularOf(state, guest);
    const pay = E.guestPay(state, guest);
    const wait = Math.max(0, Math.round((guest.patience / guest.maxPatience) * 25) / 25);
    return `<button class="guest${regular ? ' regular' : ''}" data-key="g${guest.id}" data-act="pick" data-id="${guest.id}" aria-label="${regular ? 'Langganan' : 'Tamu'} ${guest.name}, ${type.name}, ${trait.name}, bayar sekitar ${pay} koin. Pilih kamar">
      ${catSVG(guest.type, { mood: wait < 0.3 ? 'meh' : 'ok' })}
      <span class="pay">bayar<span class="num">${fmt(pay)}</span></span>
      <span class="who"><b>${regular ? icon('tapak') + guest.name : type.name}</b><span class="trait">${icon(guest.trait)} ${trait.name}</span></span>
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
    return patch($('banner'), `<div class="event ${e.kind}" data-key="${e.kind}">${inside}${time}</div>`);
  }

  const TABS = [['bangun', 'Bangun'], ['staf', 'Staf'], ['album', 'Album'], ['misi', 'Misi']];

  function tabDot(id) {
    if (id === 'bangun') { const f = E.floorCost(state); return f && state.coins >= f.cost && state.hearts >= f.hearts; }
    if (E.tabLock(state, id)) return false;
    if (id === 'staf') return E.STAFF_IDS.some((s) => !state.staff[s].level && state.floors >= E.STAFF[s].floor && state.coins >= E.staffCost(state, s));
    if (id === 'misi') return E.currentMission(state).done;
    return false;
  }

  function renderTabs() {
    patch($('tabs'), TABS.map(([id, label]) => {
      const lock = E.tabLock(state, id);
      return `<button class="tab${lock ? ' locked' : ''}" data-act="tab" data-id="${id}" aria-expanded="${Boolean(sheet && sheet.kind === id)}"${lock ? ` aria-disabled="true" aria-label="${label}, terkunci. ${lock}"` : ''}>${icon(id)}${label}${tabDot(id) ? '<i class="dot"></i><span class="sr">, ada yang baru</span>' : ''}</button>`;
    }).join(''));
  }

  function renderCareAll() {
    const c = E.careAllStatus(state);
    const show = c.unlocked && selected === null && (c.wait > 0 || c.count >= E.CARE_ALL_MIN);
    patch($('careall'), show ? `<button class="btn careall${c.ready ? '' : ' off'}" data-act="careAll"${c.ready ? '' : ' aria-disabled="true"'}><span>Rawat semua</span><small>${c.wait > 0 ? `${c.wait} detik` : `${c.count} kucing`}</small></button>` : '');
  }

  /** Potongan kamar kecil untuk ilustrasi. */
  const miniRoom = (floor, level, cat, broken, decor) => `<div class="mini${decor ? ' mat' : ''}">${svgScene('', 150, roomBack(floor, level, decor))}${cat ? catSVG(cat, { mood: 'happy', still: true }) : ''}${svgScene('', 150, roomFront(level, broken, decor))}</div>`;
  const SAMPLE = { lantai: 'tikar', dinding: 'lampion', pojok: 'tanaman' }; // contoh untuk ilustrasi
  const facilityThumb = (floor) => `<div class="thumb">${svgScene('', 86, facilityArt(floor))}</div>`;

  const cardHTML = (key, art, title, body, buttons) => `<div class="card" data-key="${key}"><div class="awning"></div><div class="burst">${art}</div><h2 id="party-title">${title}</h2>${body}<div class="choices">${buttons}</div></div>`;

  // Putaran main, dipakai di kartu penutup panduan
  const LOOP = [['orang', 'Taruh', 'Tamu ke kamar kosong'], ['makan', 'Rawat', 'Tap balonnya'], ['coin', 'Pulang', 'Dapat koin dan hati'], ['palu', 'Bangun', 'Kamar dan lantai baru']];

  function nextAim() {
    const next = E.floorCost(state);
    if (!next) return 'naikkan semua kamar sampai level tertinggi';
    return `bangun lantai ${state.floors + 1} dengan ${fmt(next.hearts)} hati dan ${fmt(next.cost)} koin`;
  }

  /** Kartu panduan dan pelajaran memakai bingkai yang sama dengan perayaan, jadi tidak mungkin bertumpuk. */
  const CARDS = {
    sambut: () => cardHTML('sambut', catSVG('oren', { mood: 'happy' }), 'Selamat datang, Bos!',
      `<p>Kamu pemilik hotel kucing. Terima tamu, rawat mereka, lalu bangun menara sampai ${E.MAX_FLOORS} lantai.</p>`,
      '<button class="btn" data-act="guideNext">Mulai panduan</button><button class="link" data-act="skipGuide">Lewati</button>'),
    tutup: () => cardHTML('tutup', catSVG('oren', { mood: 'happy' }), 'Kamu sudah bisa!',
      `<ol class="loop">${LOOP.map(([ic, name, text]) => `<li>${icon(ic)}<b>${name}</b><span>${text}</span></li>`).join('')}</ol>
      <p><b>Tujuan berikutnya:</b> ${nextAim()}.</p><p>Bingung? Tap tanda <b>?</b> di kanan atas.</p>`,
      '<button class="btn" data-act="guideNext">Mulai main</button>'),
    regular: ({ regular }) => cardHTML('regular' + regular.name, catSVG(regular.type, { mood: 'happy' }) + badge('tapak'), `${regular.name} jadi langganan!`,
      `<p>Dia akan sering datang lagi dan bayar +${percent(E.bondOf(regular).pay)}.</p>${likeLine(regular.type)}`,
      '<button class="btn" data-act="closeParty">Lanjut</button>'),
    bond: ({ regular }) => cardHTML('bond' + regular.name, catSVG(regular.type, { mood: 'happy' }), `${regular.name} Belahan Jiwamu!`,
      `<div class="center">${paws(E.BONDS.length)}</div><p>Keakraban tertinggi. Mulai sekarang dia bayar +${percent(E.bondOf(regular).pay)}.</p>`,
      '<button class="btn" data-act="closeParty">Lanjut</button>'),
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

  function lessonArt(id) {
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
      const guest = state.queue.find((g) => !state.album[g.type]);
      return catSVG(guest ? guest.type : 'belang', { mood: 'happy' });
    }
    const [mood, extra] = { kabur: ['ok'], viral: ['happy', 'viral'], inspektur: ['meh', 'inspektur'], sabar: ['meh'], rawatSemua: ['happy', 'makan'], offline: ['happy', 'coin'] }[id];
    return catSVG('oren', { mood }) + (extra ? badge(extra) : '');
  }

  function renderParty() {
    if (!party) return;
    const { kind, id } = party;
    if (CARDS[kind]) { patch($('party'), CARDS[kind](party)); return; }
    let art = '';
    let title = '';
    let text = '';
    if (kind === 'cat') {
      const cat = E.catType(id);
      art = catSVG(id, { mood: 'happy' });
      title = `Tamu baru: ${cat.name}`;
      text = `${cat.blurb} Bayar sekitar ${fmt(cat.pay)} koin.`;
    } else {
      const floor = E.FLOORS[id];
      const unlock = id === E.STAFF.perawat.floor ? ' Tab Staf juga terbuka.' : id === E.CARE_ALL_FLOOR ? ' Tombol Rawat semua juga terbuka.' : '';
      art = `<div class="thumb">${svgScene('', 86, facilityArt(id))}</div>`;
      title = `Lantai ${id} dibuka!`;
      text = `${floor.name} dan 2 kamar baru. ${facilityEffect(floor.facility, 1)}${unlock}`;
    }
    patch($('party'), `<div class="card" data-key="${kind}${id}"><div class="awning"></div><div class="burst">${art}</div><h2 id="party-title">${title}</h2><p>${text}</p><button class="btn" data-act="closeParty">Lanjut</button></div>`);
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

  function roomUpgradeRow(room) {
    const cost = E.roomUpgradeCost(room);
    const now = E.ROOM_LEVELS[room.level];
    const next = E.ROOM_LEVELS[room.level + 1];
    const text = next ? `Tamu bayar ${E.roomGain(room.level)}% lebih banyak` : 'Kamar terbaik di hotel ini';
    return `<div class="row" data-key="${room.id}"><div class="no">${room.id}<small>Lv ${room.level}</small></div><div class="body"><b>${(next || now).name}</b><span>${text}</span></div>${cost === null ? maxed : buyButton('upRoom', room.id, `Naik ke Lv ${room.level + 1}`, cost)}</div>`;
  }

  function facilityRow(id) {
    const level = state.facilities[id];
    const cost = E.facilityCost(state, id);
    const floor = E.FLOORS.findIndex((f) => f && f.facility === id);
    return `<div class="row" data-key="${id}"><div class="thumb">${svgScene('', 86, facilityArt(floor))}</div><div class="body"><b>${E.FACILITIES[id].name} Lv ${level}</b><span>${cost === null ? facilityEffect(id, level) : facilityNext(id, level)}</span></div>${cost === null ? maxed : buyButton('upFacility', id, `Naik ke Lv ${level + 1}`, cost)}</div>`;
  }

  function floorCard() {
    const next = E.floorCost(state);
    if (!next) return '';
    const lock = state.hearts < next.hearts ? `Kurang ${fmt(next.hearts - state.hearts)} dari ${fmt(next.hearts)} hati` : '';
    return `<div class="next-floor" data-key="floor"><div class="row"><div class="thumb">${svgScene('', 86, facilityArt(state.floors + 1))}</div><div class="body"><b>Lantai ${state.floors + 1}: ${next.name}</b><span>2 kamar baru. ${facilityEffect(next.facility, 1)}</span><span>Syarat ${fmt(next.hearts)} hati dan ${fmt(next.cost)} koin</span></div></div>${buyButton('floor', '', `Bangun lantai ${state.floors + 1}`, next.cost, lock)}</div>`;
  }

  /**
   * Isi lembar Bangun: yang terjangkau di atas, lalu lantai berikutnya, lalu dari yang termurah.
   * Urutannya dikunci selama lembar terbuka supaya baris tidak pindah di bawah jari.
   */
  function buildOrder() {
    const next = E.floorCost(state);
    const items = state.rooms.map((r) => ({ key: r.id, cost: E.roomUpgradeCost(r) }));
    Object.keys(E.FACILITIES).forEach((id) => { if (state.facilities[id]) items.push({ key: id, cost: E.facilityCost(state, id) }); });
    if (next) items.push({ key: 'floor', cost: next.cost, lock: state.hearts < next.hearts });
    const group = (i) => (i.cost === null ? 2 : !i.lock && i.cost <= state.coins ? 0 : 1);
    const price = (i) => (i.key === 'floor' ? -1 : i.cost);
    return items.sort((a, b) => group(a) - group(b) || price(a) - price(b)).map((i) => i.key);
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

  const SHEETS = {
    bangun() {
      if (!sheet.order) sheet.order = buildOrder();
      const rows = sheet.order.map((key) => (key === 'floor' ? floorCard() : E.FACILITIES[key] ? facilityRow(key) : roomUpgradeRow(E.getRoom(state, key))));
      return ['Bangun', rows.join('') + (E.floorCost(state) ? '' : '<p>Menara sudah setinggi 5 lantai. Satpol PP mulai melirik.</p>')];
    },

    staf() {
      const wage = E.totalWage(state);
      let html = `<p>${wage ? `Total gaji ${fmt(wage)} koin per menit. Kalau kas kurang, staf istirahat dulu lalu kerja lagi sendiri.` : 'Staf bekerja otomatis dan digaji tiap menit. Mengajak main tetap tugasmu.'}</p>`;
      E.STAFF_IDS.forEach((id) => {
        const info = E.STAFF[id];
        const m = state.staff[id];
        const cost = E.staffCost(state, id);
        const lock = state.floors < info.floor ? `Butuh lantai ${info.floor}` : '';
        const speed = (level) => `1 kamar tiap ${decimal.format(E.STAFF_INTERVAL[level])} detik, gaji ${fmt(E.staffWage(id, level))}/menit`;
        const status = m.level
          ? `<span>${speed(m.level)}</span>${m.level < E.MAX_STAFF_LEVEL ? `<span>Lv ${m.level + 1}: ${speed(m.level + 1)}</span>` : ''}${m.resting ? '<span><b>Istirahat, gaji belum terbayar</b></span>' : ''}`
          : `<span>${speed(1)}</span>`;
        html += `<div class="row" data-key="${id}"><div style="width:62px;flex:none">${catSVG(STAFF_CAT[id], { mood: m.resting ? 'meh' : 'ok', pose: m.resting ? 'sleep' : 'sit', hat: id })}</div><div class="body"><b>${info.name}</b>${pips(m.level, E.MAX_STAFF_LEVEL)}<span>${info.job}</span>${status}</div>${cost === null ? maxed : buyButton('hire', id, m.level ? `Latih ke Lv ${m.level + 1}` : `Rekrut ${info.name}`, cost, lock)}</div>`;
      });
      return ['Staf', html];
    },

    album(id) {
      const friends = id === 'langganan';
      const tabs = segment('album', [['jenis', `Jenis ${E.albumCount(state)}/${E.CATS.length}`], ['langganan', `Langganan ${state.regulars.length}/${E.MAX_REGULARS}`]], friends ? 'langganan' : 'jenis');
      if (friends) return ['Album', tabs + friendList()];
      const cards = E.CATS.map((c) => {
        const visits = state.album[c.id];
        const open = state.hearts >= c.hearts;
        if (!visits) return `<div class="stamp unknown" data-key="${c.id}"><div class="pic still">${catSVG(c.id, { still: true })}</div><b>???</b><span class="count">${open ? 'Sudah bisa datang' : `Datang mulai ${fmt(c.hearts)} hati`}</span></div>`;
        return `<div class="stamp" data-key="${c.id}ok"><div class="pic">${catSVG(c.id, { mood: 'happy' })}</div><b>${c.name}</b><span class="count">${fmt(visits)} kali menginap</span><span class="likes">${icon('heart')} ${E.getDecor(c.like).name}</span>${c.blurb}</div>`;
      });
      return ['Album', `${tabs}<div class="stamps">${cards.join('')}</div>`];
    },

    friend: (name) => friendSheet(name),

    lepas(name) {
      const r = state.regulars.find((x) => x.name === name);
      return [`Lepas ${name}?`, `<p>Dia tidak datang lagi sebagai langganan, dan keakraban <b>${E.bondOf(r).name}</b> dengannya hilang. Tempatnya bisa diisi langganan baru.</p><div class="actions"><button class="btn plain" data-act="sheet" data-id="friend" data-arg="${name}">Tidak jadi</button><button class="btn red" data-act="release" data-id="${name}">Lepas ${name}</button></div>`];
    },

    hias: (id) => decorSheet(id),

    misi() {
      const m = E.currentMission(state);
      let html = `<div class="next-floor"><div class="row"><div class="body"><b>${m.text}</b><span>${fmt(m.progress)} dari ${m.goal}. Hadiah ${fmt(m.reward)} koin.</span><div class="bar"><i style="width:${percent(m.progress / m.goal)}"></i></div></div></div>${m.done ? `<button class="btn" data-act="claim"><span>Ambil ${fmt(m.reward)} koin</span></button>` : ''}</div>`;
      const upcoming = [1, 2, 3].map((i) => E.MISSIONS[m.index + i]).filter(Boolean);
      if (upcoming.length) html += '<h3>Setelah ini</h3><ul class="list">' + upcoming.map((n) => `<li>${n.text} (${fmt(n.reward)} koin)</li>`).join('') + '</ul>';
      html += `<h3>Catatan hotel</h3><ul class="list"><li>${fmt(state.stats.served)} tamu sudah pulang, ${fmt(state.stats.happy)} dengan mood bahagia</li><li>${fmt(state.stats.cared)} kali merawat</li><li>${fmt(state.stats.earned)} koin didapat sejak buka</li></ul>`;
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
        html += `<div class="cat-head">${catSVG(cat.type, { mood: face })}<div><p class="name">${cat.name}${E.regularOf(state, cat) ? ` ${paws(E.bondOf(E.regularOf(state, cat)).level)}` : ''}</p><p>${E.catType(cat.type).name}, mood <b>${MOOD_TEXT[face]}</b></p><p>${icon(cat.trait)} <b>${trait.name}.</b> ${trait.desc}</p><p>${cat.away ? 'Sedang kabur, cari di lantai lain' : `Pulang ${Math.ceil(cat.left)} detik lagi, bayar ${fmt(E.payout(state, room))}`}</p>${E.decorOpen(state) ? `<p>${icon('heart')} Suka <b>${E.getDecor(E.catType(cat.type).like).name}</b>${E.likedDecor(room, cat.type) ? ', ada di sini' : ''}</p>` : ''}</div></div>`;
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
        html += state.queue.map((g) => `<div class="row" data-key="q${g.id}"><div style="width:50px;flex:none">${catSVG(g.type)}</div><div class="body"><b>${E.regularOf(state, g) ? icon('tapak') + ' ' : ''}${g.name}, ${E.catType(g.type).name}</b><span>${E.TRAITS[g.trait].name}, bayar ${fmt(E.guestPay(state, g))}</span></div><button class="btn" data-act="placeHere" data-id="${g.id}" data-room="${id}">Masukkan</button></div>`).join('');
      }
      if (E.decorOpen(state)) {
        const n = E.roomDecor(room).length;
        const sum = cat ? E.decorMood(room, cat.type) : n * E.DECOR_MOOD;
        html += `<div class="row deco" data-key="deco"><div class="no">${icon('hias')}</div><div class="body"><b>Dekorasi ${n}/${E.SLOT_IDS.length}</b><span>${n ? `Mood tamu di sini +${sum}` : 'Bikin tamu lebih bahagia'}</span></div><button class="btn plain" data-act="hias" data-id="${id}">Hias kamar</button></div>`;
      }
      html += `<h3>${E.roomUpgradeCost(room) === null ? 'Kamar' : 'Naikkan kamar jadi'}</h3>` + roomUpgradeRow(room);
      return ['Kamar ' + id, html];
    },

    book: (id) => (BOOK[id] ? bookChapter(id) : bookList()),

    menu() {
      return ['Pengaturan', `<div class="row"><div class="body"><b>Buku Panduan</b><span>Semua penjelasan, dari dasar sampai fitur lanjutan</span></div><button class="btn" data-act="book">Buka buku</button></div>
        <div class="row"><div class="body"><b>Suara</b><span>${state.mute ? 'Sedang mati' : 'Sedang menyala'}</span></div><button class="btn plain" data-act="mute">${state.mute ? 'Nyalakan suara' : 'Matikan suara'}</button></div>
        <div class="row"><div class="body"><b>Tips saat main</b><span>${state.tips ? 'Kartu singkat saat ada hal baru' : 'Sedang mati'}</span></div><button class="btn plain" data-act="tips">${state.tips ? 'Matikan tips' : 'Nyalakan tips'}</button></div>
        <div class="row"><div class="body"><b>Panduan awal</b><span>Mulai dari nol, semua tips juga muncul lagi. Hotelmu tetap aman.</span></div><button class="btn plain" data-act="replay">Ulangi panduan</button></div>
        <h3>Simpanan</h3><div class="row"><div class="body"><b>${saveOk ? 'Tersimpan otomatis' : 'Tidak bisa menyimpan'}</b><span>${saveOk ? 'Di browser perangkat ini' : 'Browser memblokir penyimpanan. Salin kodenya sebelum keluar.'}</span></div><button class="btn plain" data-act="sheet" data-id="pindah">Pindahkan</button></div>
        <div class="actions"><button class="btn plain" data-act="sheet" data-id="reset">Mulai dari awal</button></div>`];
    },

    pindah() {
      return ['Pindahkan progres', `<h3>1. Salin dari sini</h3><p>Kode ini berisi seluruh hotelmu.</p>
        <textarea class="code" id="code-out" readonly rows="3" aria-label="Kode hotelmu">${moveCode}</textarea><div class="actions"><button class="btn" data-act="copyCode">Salin kode</button></div>
        <h3>2. Tempel di perangkat baru</h3><p>Buka game di sana, masuk ke menu ini, lalu tempel kodenya.</p>
        <textarea class="code" id="code-in" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="MEONG1..." aria-label="Tempel kode hotel"></textarea><div class="actions"><button class="btn plain" data-act="checkCode">Periksa kode</button></div>`, { act: 'sheet', id: 'menu', label: 'Kembali ke Pengaturan' }];
    },

    timpa() {
      const line = (s) => `${s.floors} lantai, ${fmt(s.coins)} koin, ${fmt(s.hearts)} hati`;
      return ['Pakai hotel ini?', `<div class="row"><div class="body"><b>Dari kode</b><span>${line(incoming)}</span></div></div><div class="row"><div class="body"><b>Di perangkat ini</b><span>${line(state)}</span></div></div><p>Hotel di perangkat ini akan diganti dan tidak bisa dikembalikan.</p><div class="actions"><button class="btn plain" data-act="sheet" data-id="pindah">Tidak jadi</button><button class="btn red" data-act="useCode">Ganti hotel</button></div>`];
    },

    reset() {
      return ['Mulai dari awal?', `<p>${state.floors} lantai, ${fmt(state.coins)} koin, ${fmt(state.hearts)} hati, seluruh album, langganan, dan dekorasi akan dihapus. Ini tidak bisa dibatalkan.</p><div class="actions"><button class="btn plain" data-act="close">Tidak jadi</button><button class="btn red" data-act="reset">Hapus dan mulai ulang</button></div>`];
    },

    offline() {
      const r = offlineReport;
      return ['Selamat datang lagi', `<div class="center">${catSVG('oren', { mood: 'happy' })}<p>Hotel buka ${duration(r.seconds)} tanpa kamu.${r.capped ? ` Celengan penuh di ${E.OFFLINE_CAP / 3600} jam, jadi mampir lagi sebelum itu.` : ''}</p><p class="huge">${icon('coin')} +${fmt(r.coins)}</p><p>Semua kucing aman dan kenyang.</p></div><div class="actions"><button class="btn" data-act="close">Lanjut jaga hotel</button></div>`];
    },
  };

  // ---------------------------------------------------------------- Langganan dan dekorasi

  /** Pemilih bagian di dalam lembar. items = [[id, label]] */
  const segment = (act, items, on) => `<div class="seg">${items.map(([id, label]) => `<button data-act="${act}" data-id="${id}" aria-pressed="${id === on}">${label}</button>`).join('')}</div>`;

  const bondNext = (bond) => (bond.next ? `${bond.left} kunjungan bahagia lagi ke ${bond.next}` : 'Sudah tingkat tertinggi');

  function friendList() {
    if (!state.regulars.length) {
      return `<div class="center empty">${catSVG('oren', { still: true })}<p><b>Belum ada langganan</b></p><p>Pulangkan tamu dengan mood bahagia. Kadang dia jadi langganan, lalu datang lagi dan bayar lebih banyak.</p></div>`;
    }
    const full = state.regulars.length >= E.MAX_REGULARS;
    return `<p class="note">${full ? 'Sudah penuh. Lepas satu supaya ada tempat untuk langganan baru.' : 'Tamu yang pulang bahagia kadang jadi langganan baru.'}</p>`
      + state.regulars.map((r) => {
        const bond = E.bondOf(r);
        return `<button class="chapter friend" data-key="${r.name}" data-act="sheet" data-id="friend" data-arg="${r.name}"><span class="art">${catSVG(r.type, { mood: 'happy', still: true })}</span><span class="body"><b>${r.name}</b><span class="line">${paws(bond.level)}${bond.name}</span><span>${bond.next ? `${bond.left} kali bahagia lagi ke ${bond.next}` : 'Sudah tingkat tertinggi'}</span><span>${icon('heart')} ${E.getDecor(E.catType(r.type).like).name}</span></span>${icon('kanan')}</button>`;
      }).join('');
  }

  function friendSheet(name) {
    const r = state.regulars.find((x) => x.name === name);
    const type = E.catType(r.type);
    const trait = E.TRAITS[r.trait];
    const bond = E.bondOf(r);
    const like = E.getDecor(type.like);
    const at = E.whereIs(state, name);
    const now = { room: `Menginap di kamar ${at.roomId}`, lobby: 'Menunggu di lobi', away: 'Sedang di luar, nanti datang lagi' }[at.place];
    const pay = `Bayar +${percent(bond.pay)}${bond.next ? `, naik jadi +${percent(E.BONDS[bond.level].pay)} di tingkat ${bond.next}` : ''}`;
    return [name, `<div class="cat-head">${catSVG(r.type, { mood: 'happy' })}<div><p><b>${type.name}</b></p><p>${icon(r.trait)} <b>${trait.name}.</b> ${trait.desc}</p><p>${now}.</p></div></div>
      <div class="row"><div class="art">${icon('tapak')}</div><div class="body"><b>${bond.name}</b>${paws(bond.level)}<span>${bondNext(bond)}</span></div></div>
      <div class="row"><div class="art">${icon('coin')}</div><div class="body"><b>Bonus bayaran</b><span>${pay}</span></div></div>
      <div class="row"><div class="art"><span class="photo">${decorThumb(like.id)}</span></div><div class="body"><b>Suka ${like.name}</b><span>Mood +${E.LIKE_MOOD} kalau ada di kamarnya. ${state.owned.includes(like.id) ? 'Kamu sudah punya.' : 'Kamu belum punya.'}</span></div></div>
      <div class="actions"><button class="btn plain" data-act="sheet" data-id="lepas" data-arg="${name}">Lepas langganan</button></div>`, { act: 'sheet', id: 'album', arg: 'langganan', label: 'Kembali ke daftar langganan' }];
  }

  function decorButton(room, d) {
    const status = E.decorStatus(state, room, d.id);
    if (status === 'on') return `<button class="btn plain" data-act="undecor" data-id="${d.slot}" aria-label="Lepas ${d.name}">Lepas</button>`;
    if (status === 'owned') return `<button class="btn" data-act="decor" data-id="${d.id}" aria-label="Pasang ${d.name}">Pasang</button>`;
    if (status === 'locked') return buyButton('decor', d.id, 'Terkunci', d.cost, `Butuh ${fmt(d.hearts)} hati`);
    return buyButton('decor', d.id, 'Beli dan pasang', d.cost, state.coins < d.cost ? `Kurang ${fmt(d.cost - state.coins)} koin` : '');
  }

  function decorCard(room, d) {
    const status = E.decorStatus(state, room, d.id);
    const cat = room.cat;
    const loves = cat && E.catType(cat.type).like === d.id;
    const price = `<span>Harga ${fmt(d.cost)} koin</span>`;
    const note = { on: `<span class="set">${icon('centang')} Terpasang</span>`, owned: '<span>Sudah dimiliki</span>', locked: price, shop: state.coins < d.cost ? price : '' }[status];
    return `<div class="choice${status === 'on' ? ' on' : ''}" data-key="${d.id}"><span class="photo">${decorThumb(d.id)}</span><div class="body"><b>${d.name}</b><span${loves ? ' class="loves"' : ''}>${loves ? `${icon('heart')} Mood +${E.LIKE_MOOD}<span class="sr">, kesukaan ${cat.name}</span>` : `Mood +${E.DECOR_MOOD}`}</span>${note}</div>${decorButton(room, d)}</div>`;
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
    const wide = (inside) => `<svg viewBox="-48 0 246 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${inside}</svg>`;
    const liked = cat && !cat.away ? E.likedDecor(room, cat.type) : null;
    const mood = cat ? E.decorMood(room, cat.type) : E.roomDecor(room).length * E.DECOR_MOOD;
    const say = cat ? `${cat.name} suka <b>${E.getDecor(E.catType(cat.type).like).name}</b>` : 'Kamar sedang kosong';
    const tabs = E.SLOT_IDS.map((slot) => [slot, E.SLOTS[slot] + (room.decor[slot] ? icon('centang') + '<span class="sr">, terisi</span>' : '')]);
    return [`Hias kamar ${id}`, `<div class="preview${room.decor.lantai ? ' mat' : ''}">${wide(roomBack(room.floor, room.level, room.decor))}${cat && !cat.away ? catSVG(cat.type, { mood: liked ? 'happy' : E.moodFace(cat.mood) }) : '<i></i>'}${wide(roomFront(room.level, room.broken, room.decor, liked))}</div>
      <p class="sum"><span>${say}</span><b${mood ? '' : ' class="none"'}>Mood +${mood}</b></p>${segment('slot', tabs, sheet.slot)}
      <div class="picks">${E.DECOR.filter((d) => d.slot === sheet.slot).map((d) => decorCard(room, d)).join('')}</div>`, { act: 'sheet', id: 'room', arg: id, label: `Kembali ke kamar ${id}` }];
  }

  // ---------------------------------------------------------------- Buku Panduan

  const NEED_WORD = { makan: 'Lapar', bersih: 'Mau mandi', main: 'Bosan' };
  const STAFF_CAT = { perawat: 'persia', groomer: 'belang', teknisi: 'oren' };
  const times = (n) => decimal.format(n) + ' kali';
  const price = (n) => `${icon('coin')} ${fmt(n)}`;
  const bookRow = (art, title, text, side = '') => `<div class="row"><div class="art">${art}</div><div class="body"><b>${title}</b><span>${text}</span></div>${side ? `<div class="side">${side}</div>` : ''}</div>`;
  const bookStep = (n, art, title, text) => `<div class="row step"><i class="nth">${n}</i><div class="art">${art}</div><div class="body"><b>${title}</b><span>${text}</span></div></div>`;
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
      title: 'Kamar dan upgrade',
      art: () => miniRoom(1, 3),
      body: () => '<p>Makin tinggi level kamar, makin mahal bayaran tamu di sana.</p>'
        + E.ROOM_LEVELS.slice(1).map((l, i) => bookRow(miniRoom(1, i + 1), `Lv ${i + 1}: ${l.name}`, l.pay > 1 ? `Bayaran +${percent(l.pay - 1)} dari Lv 1` : 'Kamar awal', l.cost ? price(l.cost) : '')).join('')
        + points('Naikkan lewat tab <b>Bangun</b>, atau tap tanda harga di kamar.', `Harga di atas untuk lantai 1. Di lantai ${E.MAX_FLOORS} harganya ${times(E.ROOM_FLOOR_FACTOR[E.MAX_FLOORS])} lipat.`, 'Di kamar level tinggi, kucing lebih lambat lapar, kusam, dan bosan.'),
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
    langganan: {
      title: 'Kucing langganan',
      art: () => icon('tapak'),
      body: () => '<p>Tamu yang pulang bahagia kadang jadi langganan. Dia datang lagi dengan nama dan sifat yang sama.</p>'
        + E.BONDS.map((b, i) => `<div class="row"><div class="body"><b>${b.name}</b>${paws(i + 1)}<span>${i ? `Setelah ${b.visits} kunjungan bahagia` : 'Baru jadi langganan'}</span></div><div class="side">bayar +${percent(b.pay)}</div></div>`).join('')
        + points('Di lobi, langganan ditandai tapak dan namanya.', 'Keakraban tidak pernah turun.', `Paling banyak ${E.MAX_REGULARS} langganan. Kalau penuh, lepas satu lewat tab <b>Album</b>, bagian Langganan.`),
    },
    hias: {
      title: 'Hias kamar',
      art: () => icon('hias'),
      body: () => `<p>Tap kamar, lalu <b>Hias kamar</b>. Terbuka mulai lantai ${E.DECOR_FLOOR}.</p>`
        + bookRow(icon('happy'), `Dekorasi biasa: mood +${E.DECOR_MOOD}`, 'Untuk tamu mana pun di kamar itu.')
        + bookRow(icon('heart'), `Kesukaan tamu: mood +${E.LIKE_MOOD}`, 'Tiap jenis kucing punya satu. Tandanya hati di kamar.')
        + points('Beli sekali, lalu pasang di semua kamar.', 'Tiap kamar muat 3: lantai, dinding, dan pojok.')
        + '<h3>Dekorasi dan yang menyukainya</h3>'
        + E.DECOR.map((d) => {
          const fan = E.CATS.find((c) => c.like === d.id);
          return bookRow(`<span class="photo">${decorThumb(d.id)}</span>`, d.name, fan ? `Kesukaan ${fan.name}` : 'Cocok untuk siapa saja', `${price(d.cost)}${d.hearts ? `<br>${icon('heart')} ${fmt(d.hearts)}` : ''}`);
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
        + '<h3>Jenis kucing, hati yang dibutuhkan, dan bayarannya</h3>'
        + `<div class="kinds">${E.CATS.map((c) => `<div>${catSVG(c.id, { still: true })}<b>${c.name}</b><span>${icon('heart')} ${fmt(c.hearts)}</span><span>${price(c.pay)}</span></div>`).join('')}</div>`,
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
  const paused = () => Boolean(party || reading() || (sheet && sheet.kind !== 'room'));

  /** Sorotan panduan yang sedang dibaca; layar di belakangnya tidak bisa di-tap. */
  const reading = () => (party || sheet ? null : E.guideInfo(state, selected));

  const isTabSheet = () => Boolean(sheet && TABS.some(([t]) => t === sheet.kind));

  function syncInert() {
    const blocked = Boolean(party || reading());
    ['hud', 'mission', 'stage', 'lobby'].forEach((part) => { $(part).inert = Boolean(sheet || blocked); });
    $('tabs').inert = Boolean(blocked || (sheet && !isTabSheet()));
    $('sheet').inert = Boolean(party);
    $('sheet').setAttribute('aria-modal', String(!isTabSheet()));
  }

  /** Perayaan tampil satu per satu, dan menunggu sampai tidak ada lembar yang terbuka. */
  function celebrate(item, wait = 0) {
    parties.push({ ...item, at: Date.now() + wait });
    nextParty();
  }

  function nextParty() {
    if (party || sheet) return;
    const card = E.guideCard(state);
    // Perayaan tidak memotong pemain yang sedang memilih kamar.
    const next = card ? { kind: card } : (selected === null && parties.length && parties[0].at <= Date.now() && parties.shift()) || nextLesson();
    if (!next) return;
    party = Object.assign(next, { shownAt: Date.now() });
    $('party').hidden = false;
    $('fx').textContent = ''; // angka melayang tidak menutupi kartu
    render();
    syncInert();
    play(party.kind === 'lesson' ? 'care' : 'build');
    animate($('party').querySelector('.card'), [{ transform: 'scale(.8)', opacity: 0 }, { transform: 'scale(1.04)', opacity: 1, offset: 0.7 }, { transform: 'none' }], 260);
    $('party').querySelector('.btn').focus({ preventScroll: true });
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
    const { kind, roomId, lesson, ctx } = party;
    hideParty();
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

  function openSheet(kind, id) {
    const wasOpen = Boolean(sheet);
    if (!wasOpen) sheetOpener = document.activeElement;
    sheet = { kind, id };
    if (kind === 'pindah') moveCode = E.toCode(state, Date.now());
    if (kind === 'book') $('toasts').textContent = ''; // pesan lama tidak menutupi judul bab
    $('fx').textContent = ''; // angka melayang dari menara tidak ikut menutupi lembar
    $('sheet').hidden = false;
    $('scrim').hidden = false;
    // Lembar dari tab tetap menyisakan tab; lembar lain menutup sampai bawah.
    $('sheet').classList.toggle('over', !isTabSheet());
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

  function render() {
    renderHud();
    renderMission();
    renderLobby();
    renderTower();
    renderBanner();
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
        coins: '#coins', hearts: '#hearts', mission: '#mission .mission', lobby: '#lobby', room, bubble: `${room} .bubble`,
        mood: `${room} .tag`, like: `${room} .like`, book: '#help', guest: '#lobby .pick .info', trait: `#lobby [data-id="${t.guestId}"] .trait`,
      }[t.look];
    }
    return {
      guest: `#lobby [data-act="pick"][data-id="${t.guestId}"]`,
      room,
      care: `${room} .bubble`,
      repair: `${room} .bubble`,
      upgrade: '#tabs [data-id="bangun"]',
      up: `${room} .up`,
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
    if (tip && (Date.now() > tip.until || reading())) tip = null;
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
    const app = $('app').getBoundingClientRect();
    const stage = $('stage').getBoundingClientRect();
    const stageTop = stage.top - app.top;
    const stageBottom = stage.bottom - app.top;
    const target = pointerTarget();
    const el = target && document.querySelector(target.sel);
    const banner = $('banner').offsetHeight;
    const info = Boolean(target && target.info);
    // Sasaran sorotan hilang (seharusnya tidak terjadi): lewati saja daripada layar terkunci.
    if (info && !el) { E.guideNext(state); render(); return; }
    $('shield').hidden = !info;
    if (!info) infoKey = '';
    let toastTop = sheet ? 58 : stageTop + (banner ? banner + 16 : 8);
    if (el) {
      const key = target.kind + target.sel;
      if (key !== pointerKey) {
        pointerKey = key;
        if (target.text) $('guide-say').textContent = target.text;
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
      infoAt = Date.now();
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
    tip = { target, until: Date.now() + (target.kind === 'sheet' ? 2500 : 6000) };
    pointerKey = '';
  }

  // ================================================================ Umpan balik

  function animate(el, frames, ms, easing = 'ease-out') {
    if (!el || calmMotion.matches || !el.animate) return null;
    return el.animate(frames, { duration: ms, easing });
  }

  const pop = (el) => animate(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 220);
  const shake = (el) => animate(el, [0, -5, 5, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })), 240);

  function toast(text) {
    const box = $('toasts');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    Array.from(box.children).forEach((old) => { if (old.textContent === text) old.remove(); });
    while (box.children.length >= 2) box.firstChild.remove();
    box.appendChild(el);
    animate(el, [{ transform: 'translateY(-12px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 160);
    setTimeout(() => el.remove(), 2600 + text.length * 55);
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
  const TUNES = { // [frekuensi, mulai, lama]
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
    if (state.mute) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!audio && Ctx) audio = new Ctx();
      if (audio && audio.state === 'suspended') audio.resume();
    } catch (e) { audio = null; }
  }

  const roomEl = (id) => $('room-' + id);

  const BILL_TIME = 1500; // bayarannya sempat terbaca sebelum kartu perayaan menutupi menara

  function showEvents(events) {
    events.forEach((e) => {
      if (e.type === 'checkout') {
        const face = E.moodFace(e.cat.mood);
        const hearts = e.hearts ? `${icon('heart')}+${e.hearts}` : '';
        floatFrom(roomEl(e.roomId), `${icon(face)}${MOOD_TEXT[face]}${icon('kanan')}${icon('coin')}+${fmt(e.coins)} ${hearts}`, { ms: 2600, cls: 'bill' });
        pop($('coins'));
        play('coin');
        if (e.firstHearts) {
          toast('Hati membuka lantai dan kucing baru');
          pop($('hearts'));
        } else if (e.firstVisit) toast(`${E.catType(e.cat.type).name} masuk album!`);
      } else if (e.type === 'regular') celebrate({ kind: 'regular', regular: e.regular }, BILL_TIME);
      else if (e.type === 'bond') {
        const bond = E.bondOf(e.regular);
        if (e.top) celebrate({ kind: 'bond', regular: e.regular }, BILL_TIME);
        else toast(`${e.regular.name} sekarang ${bond.name}, bayar +${percent(bond.pay)}`);
      } else if (e.type === 'broken') toast(`${e.name} merusak kamar ${e.roomId}. Tap palu 3 kali.`);
      else if (e.type === 'staffWork') floatFrom(roomEl(e.roomId), icon(e.id === 'teknisi' ? 'palu' : E.STAFF[e.id].need));
      else if (e.type === 'staffRest') toast(`Kas kurang untuk gaji. ${E.STAFF[e.id].name} istirahat dulu.`);
      else if (e.type === 'staffBack') toast(`${E.STAFF[e.id].name} kembali bekerja`);
      else if (e.type === 'event') { play('alert'); $('live').textContent = $('banner').textContent; }
      else if (e.type === 'eventEnd') toast({ kabur: 'Kucingnya pulang sendiri, agak kesal', viral: 'Sudah tidak viral. Tenang lagi.', rusuh: 'Massa bubar sendiri' }[e.kind]);
      else if (e.type === 'inspection') {
        toast(e.passed ? `Lulus inspeksi ${e.score}%: +${fmt(e.coins)} koin, +${e.hearts} hati` : `Kebersihan ${e.score}%, denda ${fmt(e.coins)} koin`);
        play(e.passed ? 'buy' : 'no');
      }
    });
  }

  // ================================================================ Input

  /** Menjalankan aksi engine: kalau ditolak, jelaskan alasannya. */
  function attempt(result, el) {
    if (!result.ok) { toast(result.reason); shake(el); play('no'); }
    return result.ok;
  }

  function place(guestId, roomId, el) {
    const guest = state.queue.find((g) => g.id === guestId);
    const result = E.accept(state, guestId, roomId);
    if (!attempt(result, el)) return;
    selected = null;
    play('care');
    if (sheet) closeSheet(); else render();
    pop(roomEl(roomId).querySelector('.cat'));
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
      if (!attempt(E.reject(state, Number(id)), el)) return;
      selected = null;
      focusNext = '#lobby .guest';
      toast('Tamu pamit, tidak apa-apa');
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
      if (!sheet) pop(roomEl(id).querySelector('.cat'));
    },
    careAll(id, el) {
      const result = E.careAll(state);
      if (!attempt(result, el)) return;
      play('care');
      result.cared.forEach((c, i) => floatFrom(roomEl(c.roomId), icon(c.need), { delay: i * 60 }));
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
      toast(`${E.FACILITIES[id].name} naik ke Lv ${state.facilities[id]}`);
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
    goMission() {
      play('tap');
      selected = null;
      pointAt(E.missionTarget(state));
    },
    guideNext() {
      // Tap ganda tidak melompati kartu atau sorotan yang baru muncul.
      if (Date.now() - (party ? party.shownAt : infoAt) < 350) return;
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
    closeParty() {
      // Tap yang terlanjur meluncur saat perayaan muncul tidak langsung menutupnya.
      if (party && !E.guideCard(state) && Date.now() - party.shownAt >= 350) dismissParty();
    },
    tab(id, el) {
      const lock = E.tabLock(state, id);
      if (lock) { attempt({ ok: false, reason: lock }, el); return; }
      if (sheet && sheet.kind === id) closeSheet(); else openSheet(id);
      play('tap');
    },
    sheet(id, el) { play('tap'); openSheet(id, el.dataset.arg); },
    album(id) { play('tap'); sheet.id = id; focusSegment(); },
    slot(id) { play('tap'); sheet.slot = id; focusSegment(); },
    hias(id) { play('tap'); openSheet('hias', id); },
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
    mute() { state.mute = !state.mute; save(); if (!state.mute) { wakeAudio(); play('care'); } },
    copyCode() {
      const box = $('code-out');
      const done = () => toast('Kode disalin');
      const manual = () => {
        box.focus();
        box.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { /* salin manual */ }
        if (ok) done(); else toast('Kodenya sudah dipilih. Salin sendiri, ya.');
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(done, manual);
      else manual();
    },
    checkCode() {
      const found = E.fromCode($('code-in').value, Date.now());
      if (!found) { toast('Kodenya belum lengkap. Salin ulang semuanya.'); return; }
      incoming = found;
      openSheet('timpa');
    },
    useCode() {
      if (!incoming) return;
      swapState(incoming);
      incoming = null;
      toast('Hotelmu sudah pindah ke sini');
    },
    reset() {
      const mute = state.mute;
      const next = freshState();
      next.mute = mute;
      swapState(next);
      toast('Hotel baru, kucing baru');
    },
  };

  /** Mengganti seluruh hotel: sisa tampilan dari hotel lama dibersihkan. */
  function swapState(next) {
    state = next;
    parties = [];
    tip = null;
    selected = null;
    knownKinds = 0;
    closeSheet();
    save();
  }

  function onClick(event) {
    const el = event.target.closest('[data-act]');
    if (!el || !state) return;
    wakeAudio();
    tip = null;
    focusNext = null;
    const room = el.closest('.room');
    ACTIONS[el.dataset.act](el.dataset.id, el);
    settleGuide();
    render();
    nextParty();
    // Elemen yang ditekan bisa hilang (balon, kartu tamu): fokus pindah ke tempat terdekat yang masuk akal.
    if (!focusNext && room && !el.isConnected) focusNext = `#${room.id} .room-tap`;
    if (focusNext && !sheet && !party) focusOn(focusNext);
  }

  /** Isi lembar diganti saat pindah bagian, jadi fokus dikembalikan ke tombol bagiannya. */
  function focusSegment() {
    render();
    $('sheet').querySelector('.seg [aria-pressed="true"]').focus({ preventScroll: true });
  }

  function focusOn(selector) {
    const found = document.querySelector(selector);
    // Sasaran bisa berupa kamar atau bagian kartu: fokus ke tombol di dalam atau di luarnya.
    const el = (found && (found.closest('button') || found.querySelector('button'))) || $('lobby').querySelector('button') || $('tabs').querySelector('button');
    el.focus({ preventScroll: true });
  }

  function onKey(event) {
    if (event.key === 'Escape') {
      if (party && E.guideCard(state)) { ACTIONS[party.kind === 'sambut' ? 'skipGuide' : 'guideNext'](); render(); focusOn(focusNext || '#lobby .guest'); }
      else if (party) dismissParty();
      else if (sheet) closeSheet();
      else if (selected !== null) { selected = null; render(); focusOn('#lobby .guest'); }
    }
    const info = reading();
    if (event.key !== 'Tab' || !(sheet || party || info)) return;
    // Fokus berputar di dalam lembar selama terbuka; lembar dari tab ikut memutari baris tab.
    const items = document.querySelectorAll(party ? '#party button' : info ? '#tip button' : isTabSheet() ? '#sheet button, #sheet textarea, #tabs button' : '#sheet button, #sheet textarea');
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { last.focus(); event.preventDefault(); }
    else if (!event.shiftKey && document.activeElement === last) { first.focus(); event.preventDefault(); }
  }

  // ================================================================ Simpan, muat, putaran waktu

  let saveOk = true;
  let moveCode = ''; // dibekukan saat lembar dibuka supaya tidak berubah ketika disalin
  let incoming = null; // hotel dari kode yang menunggu persetujuan
  let knownKinds = 0;

  /** Hati bisa datang dari tamu, kejadian, atau inspektur; semuanya bisa membuka jenis baru. */
  function announceKinds() {
    const kinds = E.unlockedCats(state);
    if (knownKinds) kinds.slice(knownKinds).forEach((c) => { toast(`Kabar hotel menyebar: ${c.name} mulai datang`); play('build'); });
    knownKinds = kinds.length;
  }

  function save() {
    lastSave = Date.now();
    state.lastSeen = lastSave;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(E.toSave(state, lastSave))); saveOk = true; } catch (e) { saveOk = false; /* tetap bisa main, Pengaturan memberi tahu */ }
  }

  function readSave() {
    try { return localStorage.getItem(SAVE_KEY); } catch (e) { return null; }
  }

  function comeBack() {
    const now = Date.now();
    const report = E.applyOffline(state, now);
    lastFrame = now;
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

  function loop() {
    if (document.hidden) return;
    const now = Date.now();
    const dt = (now - lastFrame) / 1000;
    // Tab yang sempat tidur diperlakukan sebagai offline, bukan dikejar dengan simulasi.
    if (dt > 5) { comeBack(); return; }
    lastFrame = now;
    if (dt <= 0) return;
    // Saat dijeda waktu dibuang, tidak dikejar. Simpanan tetap diperbarui supaya jeda tidak dihitung offline.
    if (paused()) {
      if (now - lastSave > 5000) save();
      return;
    }
    const chosen = selected;
    const inLobby = $('lobby').contains(document.activeElement);
    const events = E.tick(state, dt, Math.random);
    // Kejadian selesai tampil dulu, supaya angka melayang punya kamar untuk ditumpangi.
    render();
    const lost = events.find((e) => e.type === 'guestLeft' && e.guest.id === chosen);
    settleGuide();
    if (lost) toast(`${lost.guest.name} keburu pergi. Pilih tamu lain.`);
    if (inLobby && document.activeElement === document.body) focusOn('#lobby .guest');
    showEvents(events);
    announceKinds();
    nextParty();
    if (now - lastSave > 5000) save();
  }

  function freshState() {
    const s = E.newState(Date.now());
    E.startGuide(s);
    return s;
  }

  function start(data) {
    if (state) return; // host boleh memanggil dua kali; permainan hanya dimulai sekali
    const hot = data && data.v ? E.restore(data, Date.now()) : null;
    state = hot || E.restore(readSave(), Date.now()) || freshState();
    patch($('menu'), icon('menu'));
    patch($('help'), icon('buku'));
    $('hand').innerHTML = HAND;
    render();
    $('scroll').scrollTop = $('scroll').scrollHeight;
    comeBack();
    nextParty();
    $('app').addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else comeBack(); });
    window.addEventListener('pagehide', save);
    window.addEventListener('resize', () => { pointerKey = ''; }); // sasaran yang terdorong keluar layar digulir lagi
    setInterval(loop, 200);
    trackPointer();
  }

  const host = window.claude && window.claude.hot;
  if (host && host.snapshot) host.snapshot(() => (state ? E.toSave(state, Date.now()) : {}));
  if (host && host.ready) host.ready(start);
  else start((host && host.data) || {});
})();
