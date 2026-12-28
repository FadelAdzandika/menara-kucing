/*
 * Malam Tahun Baru: gambar latarnya dan panggung kembang apinya. Kapan acaranya berlangsung diatur engine.js (newYear), layarnya SHEETS.tahunbaru di ui.js.
 */
(function (root, factory) {
  const isi = factory();
  if (typeof module === 'object' && module.exports) module.exports = isi;
  else root.TahunBaru = isi;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const LANGIT = '<svg aria-hidden="true" viewBox="0 0 360 460" preserveAspectRatio="xMidYMax slice" stroke-linecap="round" stroke-linejoin="round"><defs><linearGradient id="th-night" x2="0" y2="1"><stop stop-color="#202c60"/><stop offset=".71" stop-color="#57518a"/><stop offset=".86" stop-color="#bd7597"/></linearGradient><radialGradient id="th-glow"><stop stop-color="#ffdf88" stop-opacity=".65"/><stop offset="1" stop-color="#ffc247" stop-opacity="0"/></radialGradient><path id="th-glint" d="M0-5Q1-1 4 0Q1 1 0 5Q-1 1-4 0Q-1-1 0-5" fill="#ffedbb"/><g id="th-light"><circle r="15" fill="url(#th-glow)"/><path d="M0-7V0" stroke="#25263c" stroke-width="3"/><circle r="4.5" stroke="#25263c" stroke-width="2"/><circle cx="-1" cy="-1" r="1.6" fill="#fff6df"/></g><g id="th-window" stroke="#25263c" stroke-width="3"><rect width="68" height="46" rx="7" fill="#ffca47"/><path fill="#fff0b1" stroke="none" d="M4 20V8Q4 4 8 4H26L10 20ZM18 21L34 4H43L26 21Z"/><path d="M34 1V39M1 17H67"/></g><g id="th-post" stroke="#25263c" stroke-width="3"><rect x="-4" y="359" width="8" height="37" rx="2" fill="#22958d"/><path d="M-7 359L-9 346H9L7 359Z" fill="#ffda64"/><path d="M-11 347L-8 338L-3 342H3L8 338L11 347Z" fill="#239b93"/><circle cy="353" r="20" fill="url(#th-glow)" stroke="none"/></g></defs><path fill="url(#th-night)" d="M0 0H360V460H0Z"/><path stroke="#fff6df" opacity=".4" stroke-width="1.3" d="M12 301h.1M146 109h.1M77 300h.1M311 129h.1M141 179h.1M204 204h.1M28 48h.1M298 310h.1M345 51h.1M144 297h.1M296 226h.1M27 232h.1M23 114h.1M95 135h.1M354 243h.1M309 114h.1M202 290h.1M7 269h.1M145 49h.1M244 172h.1M156 321h.1M170 306h.1"/><path stroke="#fff6df" opacity=".5" stroke-width="1.9500000000000002" d="M54 306h.1M305 156h.1M87 112h.1M6 186h.1M40 261h.1M108 208h.1M183 231h.1M313 64h.1M34 110h.1M314 117h.1M49 42h.1M340 55h.1M159 71h.1M4 314h.1M249 100h.1M334 285h.1M311 17h.1M231 179h.1M261 174h.1M277 87h.1M220 74h.1M22 25h.1"/><path stroke="#fff6df" opacity=".6" stroke-width="2.6" d="M184 118h.1M116 111h.1M141 205h.1M161 107h.1M39 227h.1M125 267h.1M137 211h.1M235 27h.1M230 275h.1M154 210h.1M118 320h.1M168 69h.1M28 197h.1M91 276h.1M91 151h.1M40 48h.1M279 218h.1M175 123h.1M77 218h.1M337 277h.1M16 206h.1M77 205h.1"/><use href="#th-glint" x="26" y="57"/><use href="#th-glint" x="292" y="39"/><use href="#th-glint" x="73" y="184"/><use href="#th-glint" x="312" y="234"/><use href="#th-glint" x="107" y="277"/><use href="#th-glint" x="331" y="124"/><use href="#th-glint" x="16" y="258"/><use href="#th-glint" x="168" y="35"/><path fill="#494477" d="M-6 398V314h6v-6h15v6h9V398ZM24 398V325h6v-6h21v6h9V398ZM60 398V325h6v-6h21v6h9V398ZM96 398V320h6v-6h6v6h9V398ZM117 398V316h6v-6h15v6h9V398ZM147 398V336h6v-6h10v6h9V398ZM172 398V336h6v-6h26v6h9V398ZM213 398V322h6v-6h19v6h9V398ZM247 398V313h6v-6h20v6h9V398ZM282 398V312h6v-6h7v6h9V398ZM304 398V317h6v-6h11v6h9V398ZM330 398V319h6v-6h22v6h9V398Z"/><path stroke="#aea0dc" opacity="0.52" stroke-width="3" d="M8 331v3M8 351v3M8 361v3M8 371v3M16 371v3M38 332v3M38 352v3M46 342v3M54 342v3M54 362v3M66 332v3M66 352v3M66 372v3M82 352v3M82 362v3M90 332v3M102 327v3M110 337v3M110 367v3M123 333v3M123 343v3M131 343v3M131 373v3M153 363v3M153 373v3M161 373v3M178 363v3M186 353v3M186 363v3M186 373v3M194 343v3M202 343v3M219 329v3M219 349v3M219 369v3M243 339v3M243 349v3M243 369v3M253 320v3M253 360v3M261 330v3M261 350v3M261 370v3M269 340v3M269 350v3M277 320v3M277 340v3M277 370v3M296 359v3M310 324v3M318 354v3M318 364v3M326 324v3M326 344v3M336 326v3M336 346v3M336 366v3M352 336v3M352 356v3M352 366v3M360 326v3M360 366v3"/><path stroke="#ffda89" opacity="0.52" stroke-width="3" d="M0 321v3M0 331v3M0 341v3M0 351v3M8 321v3M16 321v3M30 342v3M30 362v3M38 362v3M38 372v3M46 332v3M46 372v3M54 352v3M66 342v3M74 342v3M74 362v3M82 332v3M82 342v3M82 372v3M90 342v3M90 352v3M102 337v3M102 367v3M110 347v3M123 323v3M123 373v3M131 323v3M131 333v3M131 353v3M139 343v3M139 353v3M139 373v3M161 363v3M178 373v3M186 343v3M194 353v3M194 373v3M202 353v3M202 363v3M202 373v3M219 339v3M219 359v3M227 349v3M227 369v3M235 329v3M235 339v3M235 349v3M235 369v3M243 329v3M243 359v3M253 330v3M253 340v3M261 320v3M261 340v3M261 360v3M269 330v3M269 370v3M288 329v3M288 339v3M288 359v3M296 349v3M296 369v3M310 334v3M310 344v3M310 364v3M318 324v3M318 344v3M318 374v3M326 334v3M326 374v3M336 356v3M344 326v3M344 336v3M352 346v3M360 356v3"/><path fill="#30355d" d="M-6 398V355h6v-6h26v6h9V398ZM35 398V353h6v-6h12v6h9V398ZM62 398V350h6v-6h17v6h9V398ZM94 398V334h6v-6h23v6h9V398ZM132 398V335h6v-6h19v6h9V398ZM166 398V337h6v-6h16v6h9V398ZM197 398V339h6v-6h18v6h9V398ZM230 398V355h6v-6h25v6h9V398ZM270 398V344h6v-6h18v6h9V398ZM303 398V358h6v-6h19v6h9V398ZM337 398V359h6v-6h12v6h9V398Z"/><path stroke="#aea0dc" opacity="0.85" stroke-width="3" d="M0 362v3M16 372v3M24 362v3M24 372v3M68 357v3M68 367v3M76 357v3M84 357v3M100 341v3M100 351v3M100 361v3M100 371v3M108 351v3M116 361v3M116 371v3M124 341v3M124 361v3M124 371v3M138 372v3M146 342v3M146 352v3M146 362v3M154 342v3M154 362v3M162 342v3M172 344v3M172 374v3M188 344v3M188 354v3M188 364v3M188 374v3M211 346v3M211 356v3M219 356v3M236 362v3M244 362v3M244 372v3M252 362v3M252 372v3M260 362v3M284 371v3M292 351v3M309 365v3M325 365v3M333 365v3M333 375v3M351 366v3"/><path stroke="#ffda89" opacity="0.85" stroke-width="3" d="M8 362v3M8 372v3M16 362v3M41 370v3M57 370v3M76 367v3M116 341v3M124 351v3M138 342v3M138 352v3M154 352v3M162 362v3M162 372v3M180 354v3M180 364v3M203 346v3M219 346v3M219 366v3M236 372v3M260 372v3M276 361v3M284 351v3M309 375v3M317 365v3"/><path stroke="#25263c" stroke-width="6" d="M0 368H360M0 384H360M12 370V395M36 370V395M60 370V395M84 370V395M108 370V395M132 370V395M156 370V395M180 370V395M204 370V395M228 370V395M252 370V395M276 370V395M300 370V395M324 370V395M348 370V395"/><path stroke="#42b6ac" stroke-width="2" d="M0 367H360"/><use href="#th-post" x="12"/><use href="#th-post" x="180"/><use href="#th-post" x="348"/><g stroke="#25263c" stroke-width="3"><path fill="#12575b" d="M0 403H360V460H0Z"/><path fill="#ffcb8c" d="M-2 391H362V411H-2Z"/><path fill="#d7784e" d="M-2 410H362V421H-2Z"/><path stroke="#fff6df" d="M0 395H360"/><path stroke="#e49a60" d="M4 405H31M69 400H92M124 404H160M214 398H242M307 405H331"/></g><use href="#th-window" x="11" y="434"/><use href="#th-window" x="101" y="434"/><use href="#th-window" x="191" y="434"/><use href="#th-window" x="281" y="434"/><path d="M0 415q45 29 90 0q45 29 90 0q45 29 90 0q45 29 90 0" fill="none" stroke="#25263c" stroke-width="3"/><use href="#th-light" x="15" y="429" fill="#ffca47"/><use href="#th-light" x="45" y="435" fill="#eb5260"/><use href="#th-light" x="75" y="429" fill="#69efdb"/><use href="#th-light" x="105" y="429" fill="#ffca47"/><use href="#th-light" x="135" y="435" fill="#eb5260"/><use href="#th-light" x="165" y="429" fill="#69efdb"/><use href="#th-light" x="195" y="429" fill="#ffca47"/><use href="#th-light" x="225" y="435" fill="#eb5260"/><use href="#th-light" x="255" y="429" fill="#69efdb"/><use href="#th-light" x="285" y="429" fill="#ffca47"/><use href="#th-light" x="315" y="435" fill="#eb5260"/><use href="#th-light" x="345" y="429" fill="#69efdb"/></svg>';
  const PENONTON = '<svg aria-hidden="true" viewBox="0 0 360 130" stroke="#25263c" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"><defs><g id="th-back"><path d="M-16-43Q-31-5-17-3Q0 0 17-3Q31-5 16-43Z"/><path fill="#25263c" opacity=".14" stroke="none" d="M-17-32Q0-21 17-32L20-24Q0-15-20-24Z"/></g><g id="th-head"><path d="M-30-59Q-33-73-30-82Q-24-83-11-72Q0-75 11-72Q24-83 30-82Q33-73 30-59C46-22-46-22-30-59Z"/><path fill="none" stroke-width="2.6" d="M-34-49l-6-2m7 7-6 1M34-49l6-2m-7 7 6 1"/><path fill="none" stroke="#fff6df" stroke-width="2.7" opacity=".65" d="M-27-70v-7l6 4M27-70v-7l-6 4"/></g><g id="th-cone"><path d="M-17-69L2-104L17-69Q0-62-17-69Z"/><path fill="#fff6df" stroke="none" d="M-6-87L5-92L7-87L-10-79ZM-14-73L10-81L12-76L-6-69Z"/><path fill="#ffca47" d="M-16-72Q0-67 16-72Q22-72 19-65Q0-58-19-65Q-22-72-16-72Z"/><circle fill="#ffca47" cx="2" cy="-104" r="6"/></g></defs><g transform="translate(44 130) scale(.84)" fill="#ffad45"><use href="#th-back"/><path d="M-9-17Q0-9 9-17M-10-26Q0-19 10-26" fill="none" stroke="#de6926" stroke-width="5"/><path d="M-2-11Q-40 3-39-25" fill="none" stroke-width="16"/><path d="M-2-11Q-40 3-39-25" fill="none" stroke="#ffad45" stroke-width="9"/><path d="M-39-25v3" stroke="#fff6df" stroke-width="9"/><g transform="rotate(-9 0 -51)"><use href="#th-head"/><path stroke="none" fill="#de6926" d="M-18-67Q-11-33-8-67M-5-67Q0-25 5-67M8-67Q11-33 18-67"/><use href="#th-cone" fill="#eb5260"/></g></g><g transform="translate(99 130) scale(.69)" fill="#fff6df"><use href="#th-back"/><path d="M5-11Q35-2 34-27" fill="none" stroke-width="17"/><path d="M5-11Q35-2 34-27" fill="none" stroke="#625776" stroke-width="10"/><g transform="rotate(-5 0 -51)"><use href="#th-head"/><path stroke="none" fill="#625776" d="M-29-59Q-31-73-29-80L-13-71Q-3-53-20-47Q-36-44-29-59"/><path stroke="none" fill="#ffad45" d="M12-70L29-80Q32-57 23-56Q13-56 12-70"/><use href="#th-cone" fill="#21afaa"/></g></g><g transform="translate(285 130) scale(1.05)" fill="#a9b8d7"><use href="#th-back"/><path d="M-18-22l11 4-13 2m38-6-11 4 13 2" fill="#596189" stroke="none"/><path d="M5-12C32-2 60-8 52-30Q49-38 43-33" fill="none" stroke-width="16"/><path d="M5-12C32-2 60-8 52-30Q49-38 43-33" fill="none" stroke="#a9b8d7" stroke-width="9"/><path d="M52-30Q49-38 43-33" fill="none" stroke="#596189" stroke-width="9"/><g transform="rotate(9 0 -51)"><use href="#th-head"/><path fill="#596189" stroke="none" d="M-32-55L-17-51L-32-48M32-55L17-51L32-48M-14-67Q0-29 14-67Z"/><use href="#th-cone" fill="#9661cf"/></g></g></svg>';
  const IKON = '<svg aria-hidden="true" viewBox="0 0 48 48" stroke="#25263c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path fill="#354791" d="M6 34L25 10L36 39Z"/><path fill="#ffca47" d="M6 31Q16 37 35 35C41 35 41 42 36 43Q17 45 5 38Q0 34 6 31Z"/><path fill="#ffda56" stroke="none" d="M22 18L24 23L29 24L25 27L25 32L21 29L16 30L18 25L16 21L20 22Z"/><circle cx="25" cy="9" r="5.5" fill="#eb5260"/><path d="M36 11L40 6M38 17L44 16M37 23L41 26" stroke-width="5"/><path d="M36 11L40 6M38 17L44 16M37 23L41 26" stroke="#ffca47" stroke-width="2.7"/><path d="M9 6L11 12L16 14L11 16L9 22L7 16L2 14L7 12Z" fill="#ffca47" stroke-width="2"/></svg>';
  const LETUSAN = '<svg viewBox="0 0 200 120" aria-hidden="true" fill="none" stroke-linecap="round"><g transform="translate(70 56) scale(1)" stroke="#ffca47" stroke-width="6"><path d="M17.0 0.0L40.0 0.0"/><path d="M13.8 10.0L32.4 23.5"/><path d="M5.3 16.2L12.4 38.0"/><path d="M-5.3 16.2L-12.4 38.0"/><path d="M-13.8 10.0L-32.4 23.5"/><path d="M-17.0 0.0L-40.0 0.0"/><path d="M-13.8 -10.0L-32.4 -23.5"/><path d="M-5.3 -16.2L-12.4 -38.0"/><path d="M5.3 -16.2L12.4 -38.0"/><path d="M13.8 -10.0L32.4 -23.5"/></g><g transform="translate(150 34) scale(0.7)" stroke="#eb5260" stroke-width="6"><path d="M17.0 0.0L40.0 0.0"/><path d="M13.8 10.0L32.4 23.5"/><path d="M5.3 16.2L12.4 38.0"/><path d="M-5.3 16.2L-12.4 38.0"/><path d="M-13.8 10.0L-32.4 23.5"/><path d="M-17.0 0.0L-40.0 0.0"/><path d="M-13.8 -10.0L-32.4 -23.5"/><path d="M-5.3 -16.2L-12.4 -38.0"/><path d="M5.3 -16.2L12.4 -38.0"/><path d="M13.8 -10.0L32.4 -23.5"/></g><g transform="translate(128 86) scale(0.6)" stroke="#7fd8d0" stroke-width="6"><path d="M17.0 0.0L40.0 0.0"/><path d="M13.8 10.0L32.4 23.5"/><path d="M5.3 16.2L12.4 38.0"/><path d="M-5.3 16.2L-12.4 38.0"/><path d="M-13.8 10.0L-32.4 23.5"/><path d="M-17.0 0.0L-40.0 0.0"/><path d="M-13.8 -10.0L-32.4 -23.5"/><path d="M-5.3 -16.2L-12.4 -38.0"/><path d="M5.3 -16.2L12.4 -38.0"/><path d="M13.8 -10.0L32.4 -23.5"/></g></svg>';

  const WARNA = ['#ffda56', '#ff7a8a', '#7ff0e0', '#ffb35c', '#c9a4ff', '#9fd4ff'];
  const PUTAR = Math.PI * 2;
  const lingkar = (n, x, y, rx, ry = rx, dari = 0, sampai = PUTAR) => Array.from({ length: n }, (_, i) => { const a = dari + (sampai - dari) * i / (sampai - dari >= PUTAR ? n : n - 1); return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
  /** Titik-titik berjarak sama di sepanjang garis patah. */
  const garis = (n, ...sudut) => {
    const ruas = sudut.slice(1).map((b, i) => Math.hypot(b[0] - sudut[i][0], b[1] - sudut[i][1]));
    const total = ruas.reduce((a, b) => a + b, 0);
    return Array.from({ length: n }, (_, i) => {
      let sisa = total * i / (n - 1);
      let r = 0;
      while (r < ruas.length - 1 && sisa > ruas[r]) sisa -= ruas[r++];
      const k = ruas[r] ? sisa / ruas[r] : 0;
      return [sudut[r][0] + (sudut[r + 1][0] - sudut[r][0]) * k, sudut[r][1] + (sudut[r + 1][1] - sudut[r][1]) * k];
    });
  };
  // Tiap bentuk = titik di sekitar pusat, kira-kira dari -1 sampai 1. Isian kedua = titik aksen yang warnanya beda.
  const BENTUK = {
    bulat: [[...lingkar(22, 0, 0, 1), ...lingkar(14, 0, 0, 0.66)], lingkar(8, 0, 0, 0.32)],
    bintang: [garis(41, ...Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? 0.45 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; })), lingkar(6, 0, 0, 0.2)],
    kucing: [[...garis(9, [-0.86, -0.12], [-0.8, -0.98], [-0.32, -0.62]), ...garis(5, [-0.2, -0.64], [0.2, -0.64]), ...garis(9, [0.32, -0.62], [0.8, -0.98], [0.86, -0.12]), ...lingkar(17, 0, 0.02, 0.9, 0.78, 0.1, Math.PI - 0.1)],
      [...lingkar(5, -0.36, -0.02, 0.1), ...lingkar(5, 0.36, -0.02, 0.1), ...garis(7, [-0.24, 0.3], [-0.12, 0.42], [0, 0.28], [0.12, 0.42], [0.24, 0.3])]],
    ikan: [[...lingkar(26, -0.22, 0, 0.76, 0.5), ...garis(12, [0.52, -0.06], [1, -0.46], [0.86, 0], [1, 0.46], [0.52, 0.06])], [...lingkar(5, -0.62, -0.1, 0.08), ...lingkar(6, -0.42, 0, 0.3, 0.34, -0.9, 0.9)]],
    hati: [Array.from({ length: 34 }, (_, i) => { const a = PUTAR * i / 34; return [Math.sin(a) ** 3 * 0.98, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16.5]; }), lingkar(8, 0, -0.1, 0.3)],
    tapak: [lingkar(20, 0, 0.42, 0.56, 0.44), [...lingkar(8, -0.72, -0.14, 0.17, 0.22), ...lingkar(8, -0.27, -0.62, 0.18, 0.24), ...lingkar(8, 0.27, -0.62, 0.18, 0.24), ...lingkar(8, 0.72, -0.14, 0.17, 0.22)]],
  };
  const BIASA = ['bulat'];
  const LENGKAP = ['kucing', 'hati', 'bulat', 'ikan', 'bintang', 'tapak'];
  const BANYAK = 9; // roket yang boleh terbang bersamaan
  const NAIK = 0.55;
  const LAMA = 2.1;

  /** Kanvas di dalam wadah. Hanya menggambar selama masih ada roket, dan berhenti sendiri saat lembarnya ditutup. */
  function panggung(wadah, tenang = () => false) {
    const kanvas = document.createElement('canvas');
    wadah.replaceChildren(kanvas);
    const g = kanvas.getContext('2d');
    let roket = [];
    let jalan = false;
    let urut = 0;
    let warna = Math.floor(Math.random() * WARNA.length);
    let lebar = 0;
    let tinggi = 0;

    function ukur() {
      const skala = Math.min(2, window.devicePixelRatio || 1);
      const [w, h] = [wadah.clientWidth, wadah.clientHeight];
      if (w === lebar && h === tinggi) return;
      [lebar, tinggi] = [w, h];
      kanvas.width = Math.round(w * skala);
      kanvas.height = Math.round(h * skala);
      g.setTransform(skala, 0, 0, skala, 0, 0);
    }
    const titik = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, PUTAR); g.fill(); };
    function lukis(r, t, diam) {
      const x = r.x * lebar;
      const y = r.y * tinggi;
      if (t < NAIK && !diam) {
        const k = 1 - (1 - t / NAIK) ** 2;
        const dari = tinggi * 0.88;
        for (let i = 0; i < 7; i++) {
          const j = Math.max(0, k - i * 0.035);
          g.globalAlpha = 1 - i / 7;
          g.fillStyle = i ? '#ffca47' : '#fff6df';
          titik(x + Math.sin(j * 9 + r.x * 20) * 2, dari + (y - dari) * j, 3 - i * 0.3);
        }
        return;
      }
      const u = t - (diam ? 0 : NAIK);
      const besar = r.besar * Math.min(lebar, tinggi * 0.8);
      const buka = diam ? 1 : 1 - (1 - Math.min(1, u / 0.55)) ** 3;
      const redup = Math.max(0, Math.min(1, (LAMA - NAIK - u) / 0.75));
      const turun = diam ? 0 : u * u * 9;
      if (u < 0.16 && !diam) { g.globalAlpha = 0.8 - u * 5; g.fillStyle = '#fff6df'; titik(x, y, besar * (0.2 + u * 2.4)); }
      BENTUK[r.bentuk].forEach((isi, n) => {
        isi.forEach(([a, b], i) => {
          const kedip = !diam && u > 0.7 ? 0.62 + 0.38 * Math.sin(u * 22 + i * 2.4) : 1;
          const px = x + a * besar * buka;
          const py = y + b * besar * buka + turun;
          g.fillStyle = g.strokeStyle = WARNA[(r.warna + n * 2) % WARNA.length];
          if (buka < 0.97) { // ekor cahaya selagi menyebar
            g.globalAlpha = 0.45;
            g.lineWidth = 2;
            g.beginPath(); g.moveTo(x + a * besar * buka * 0.72, y + b * besar * buka * 0.72); g.lineTo(px, py); g.stroke();
          }
          g.globalAlpha = redup * kedip * 0.28;
          titik(px, py, 5.4);
          g.globalAlpha = redup * kedip;
          titik(px, py, 2.5);
          g.fillStyle = '#fffdf2';
          titik(px, py, 1.1);
        });
      });
    }
    function gambar(now) {
      if (!kanvas.isConnected) { jalan = false; roket = []; return; }
      g.clearRect(0, 0, lebar, tinggi);
      const diam = tenang();
      roket = roket.filter((r) => { r.mulai ??= now; const t = (now - r.mulai) / 1e3; if (t >= LAMA) return false; lukis(r, Math.max(0, t), diam); return true; });
      g.globalAlpha = 1;
      if (roket.length) requestAnimationFrame(gambar); else { jalan = false; g.clearRect(0, 0, lebar, tinggi); }
    }
    return {
      wadah,
      /** x dan y dari 0 sampai 1. Bentuk istimewa hanya saat lengkap. Mengembalikan false kalau langitnya sedang penuh. */
      luncur(x, y, lengkap) {
        if (roket.length >= BANYAK) return false;
        ukur();
        const daftar = lengkap ? LENGKAP : BIASA;
        roket.push({ x: Math.max(0.1, Math.min(0.9, x)), y: Math.max(0.12, y), bentuk: daftar[urut++ % daftar.length], warna: warna++ % WARNA.length, besar: 0.17 + Math.random() * 0.05 });
        if (!jalan) { jalan = true; requestAnimationFrame(gambar); }
        return true;
      },
    };
  }

  return { LANGIT, PENONTON, IKON, LETUSAN, BENTUK, LENGKAP, panggung };
});
