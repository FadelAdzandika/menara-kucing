/*
 * Hitungan pemakaian dan laporan error untuk panel admin. Servernya aksi `catat` dan `masalah` di api/akun.js.
 * Yang dikirim hanya angka per hari dan info teknis: tanpa nickname, tanpa isi hotel, tanpa kode perangkat.
 * Dimuat paling dulu supaya error saat game mulai pun tertangkap. Kegagalan di sini tidak boleh mengganggu permainan.
 */
(function (root, factory) {
  const buat = factory();
  if (typeof module === 'object' && module.exports) { module.exports = buat; return; }
  const KEY = 'menara-meong-catat';
  let lama = true;
  try { lama = Boolean(localStorage.getItem('menara-meong-v1')); } catch (e) { /* dianggap pemain lama */ }
  const catat = buat({
    ada: /^https?:$/.test(location.protocol) && window.top === window,
    lama,
    asal: location.origin,
    versi: () => (window.Kabar ? window.Kabar[0].versi : ''),
    baca() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } },
    tulis(x) { try { localStorage.setItem(KEY, JSON.stringify(x)); return true; } catch (e) { return false; } },
    async kirim(isi) {
      try { return (await fetch('api/akun', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi), keepalive: true, cache: 'no-store' })).status; } catch (e) { return 0; }
    },
    /** Jenis HP, misalnya "SM-A155F, Android 14, Chrome 130, 360x800, aplikasi". */
    async perangkat() {
      const ua = navigator.userAgent;
      let hp = '';
      let os = (/Android [\d.]+/.exec(ua) || /Windows NT [\d.]+/.exec(ua) || [''])[0];
      const ios = /(iPhone|iPad).*? OS (\d+)_(\d+)/.exec(ua);
      if (ios) { hp = ios[1]; os = `iOS ${ios[2]}.${ios[3]}`; }
      try {
        const x = await navigator.userAgentData.getHighEntropyValues(['model', 'platformVersion']);
        hp = x.model || hp;
        if (x.platform && x.platform !== 'Windows') os = `${x.platform} ${parseInt(x.platformVersion, 10) || ''}`.trim();
      } catch (e) { /* hanya ada di Chrome dan turunannya */ }
      const app = (/(?:SamsungBrowser|Edg\w*|OPR|Firefox|CriOS|FxiOS)\/\d+/.exec(ua) || /Chrome\/\d+/.exec(ua) || (/Safari/.test(ua) ? ['Safari'] : ['']))[0].replace('/', ' ');
      return [hp, os, app, `${innerWidth}x${innerHeight}`, matchMedia('(display-mode: standalone)').matches ? 'aplikasi' : 'browser'].filter(Boolean).join(', ').slice(0, 80);
    },
  });
  root.Catat = catat;
  window.addEventListener('error', (e) => { if (e.message) catat.salah(e.error || e.message, `${e.filename}:${e.lineno}:${e.colno}`); });
  window.addEventListener('unhandledrejection', (e) => catat.salah(e.reason));
  window.addEventListener('load', () => setTimeout(() => catat.kirim(), 8000));
  document.addEventListener('visibilitychange', () => { if (document.hidden) catat.kirim(); });
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const HALAMAN = ['album', 'misi', 'kucingku', 'bab', 'studio', 'dinding', 'teman', 'kunjung', 'surat', 'cabang', 'pamer', 'hias', 'level', 'rekor', 'tahunbaru'];
  const JEDA = 5 * 60e3; // paling cepat antar kiriman, supaya server tidak sering ditanya
  function buat({ ada, lama = false, asal = '', versi = () => '', baca, tulis, kirim, perangkat = async () => '', jam = Date.now }) {
    const hariIni = () => Math.floor((jam() + 7 * 36e5) / 864e5); // WIB, sama dengan server
    let bisa = ada;
    let terakhir = -Infinity;
    let sibuk = false;
    const dilaporkan = new Set(); // satu error cukup sekali tiap kali game dibuka

    /** { lahir: hari pertama main (0 = sebelum ada catatan), hari, sudah: fitur yang sudah dihitung hari ini, antre: [kiriman per hari] } */
    function buku() {
      const x = baca();
      const b = x && Array.isArray(x.antre) && Array.isArray(x.sudah) ? x : { lahir: lama ? 0 : hariIni(), hari: 0, sudah: [], antre: [] };
      const h = hariIni();
      if (b.hari !== h) {
        b.hari = h;
        b.sudah = [];
        b.antre = [...b.antre, { hari: h, aktif: 1, baru: b.lahir === h ? 1 : 0, balik: b.lahir === h - 1 ? 1 : 0, n: {}, p: [] }].slice(-3);
      }
      return b;
    }
    /** Penyimpanan diblokir = tidak dicatat sama sekali, supaya satu orang tidak terhitung berkali-kali. */
    const simpan = (b) => { if (!tulis(b)) bisa = false; };

    function pakai(fitur) {
      if (!bisa) return;
      const b = buku();
      let x = b.antre[b.antre.length - 1];
      if (!x || x.hari !== b.hari) { x = { hari: b.hari, aktif: 0, baru: 0, balik: 0, n: {}, p: [] }; b.antre.push(x); }
      x.n[fitur] = (x.n[fitur] || 0) + 1;
      if (!b.sudah.includes(fitur)) { b.sudah.push(fitur); x.p.push(fitur); }
      simpan(b);
    }

    /** "ui.js:120:7" dari baris pertama jejak yang berasal dari game ini; kosong kalau dari luar, misalnya ekstensi browser. */
    const tempat = (jejak) => { const m = String(jejak || '').split('\n').filter((x) => x.includes(asal + '/')).map((x) => /([\w.-]*):(\d+):(\d+)\)?\s*$/.exec(x)).find(Boolean); return m ? `${m[1] || 'index.html'}:${m[2]}:${m[3]}` : ''; };

    return {
      HALAMAN,
      perangkat,
      main: (id) => pakai('g-' + id),
      buka: (id) => { if (HALAMAN.includes(id)) pakai('h-' + id); },
      async kirim() {
        if (!bisa || sibuk || jam() - terakhir < JEDA) return;
        sibuk = true;
        try {
          const b = buku();
          simpan(b);
          for (const x of bisa ? b.antre.slice() : []) {
            terakhir = jam();
            const status = await kirim({ aksi: 'catat', ...x });
            if (status !== 200 && status !== 400) break; // dicoba lagi nanti; 400 = harinya sudah terlalu lama
            const kini = buku(); // selama menunggu, pemain bisa sudah membuka yang lain
            const y = kini.antre.find((z) => z.hari === x.hari);
            if (!y) continue;
            Object.keys(x.n).forEach((k) => { y.n[k] -= x.n[k]; if (!(y.n[k] > 0)) delete y.n[k]; });
            y.p = y.p.filter((k) => !x.p.includes(k));
            y.aktif = y.baru = y.balik = 0;
            if (!Object.keys(y.n).length) kini.antre = kini.antre.filter((z) => z !== y);
            simpan(kini);
          }
        } catch (e) { /* hitungan boleh hilang */ } finally { sibuk = false; }
      },
      /** Melaporkan error. di = tempat dari peristiwa browser; dipakai kalau errornya tidak membawa jejak. */
      async salah(e, di) {
        try {
          if (!ada) return;
          const pesan = String((e && e.message) || e || '').replace(/https?:\/\/\S+/g, 'alamat').trim().slice(0, 160);
          const lokasi = tempat(e && e.stack) || tempat(di);
          if (!pesan || !lokasi || /ResizeObserver|^Script error/.test(pesan)) return;
          const tanda = pesan + lokasi;
          if (dilaporkan.has(tanda) || dilaporkan.size >= 5) return;
          dilaporkan.add(tanda);
          await kirim({ aksi: 'masalah', pesan, tempat: lokasi, versi: versi(), hp: await perangkat().catch(() => '') });
        } catch (x) { /* pelapor error tidak boleh membuat error baru */ }
      },
    };
  }
  buat.HALAMAN = HALAMAN;
  return buat;
});
