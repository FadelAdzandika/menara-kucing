/*
 * Notifikasi di sisi pemain: menyalakan, memilih jenisnya, dan melaporkan kapan terakhir main. Servernya api/_notif.js, penerimanya di sw.js.
 * Izin browser hanya diminta sesudah pemain menekan tombol. Semuanya pilihan; game jalan penuh tanpa ini.
 */
(function (root, factory) {
  const buat = factory();
  if (typeof module === 'object' && module.exports) { module.exports = buat; return; }
  const KEY = 'menara-meong-notif';
  const ua = navigator.userAgent;
  const pekerja = () => navigator.serviceWorker.ready;
  root.Notif = Object.assign(buat({
    ada: /^https?:$/.test(location.protocol) && window.top === window,
    luar: /FBAN|FBAV|Instagram|Line\/|musical_ly|TikTok|Twitter|; wv\)/.test(ua),
    ios: /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1),
    terpasang: () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
    dukung: () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
    izin: () => Notification.permission,
    minta: () => Notification.requestPermission(),
    baca() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } },
    tulis(x) { try { localStorage.setItem(KEY, JSON.stringify(x)); } catch (e) { /* berlaku sampai halaman ditutup */ } },
    async langganan() { return (await pekerja()).pushManager.getSubscription(); },
    async pasang(kunci) {
      const isi = atob(kunci.replace(/-/g, '+').replace(/_/g, '/'));
      return (await pekerja()).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(isi, (c) => c.charCodeAt(0)) });
    },
    async kirim(isi) {
      try {
        const r = await fetch('api/akun', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi), cache: 'no-store' });
        return await r.json();
      } catch (e) { return { gagal: 'internet' }; }
    },
  }), { GAMBAR: buat.GAMBAR });
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const JENIS = ['kangen', 'teman', 'ultah', 'surat'];
  const JEDA = 30 * 60e3; // paling cepat antar laporan waktu main
  const LAMA = 15e3; // sesudah ini dianggap gagal
  /** isi() dari ui.js: { token, bhs, kucing }. */
  function buat({ ada, luar, ios, terpasang, dukung, izin, minta, baca, tulis, langganan, pasang, kirim, jam = Date.now, acak = Math.random, lama = LAMA }) {
    const x = baca();
    const catatan = { mau: false, pernah: false, jenis: {}, ultah: null, ...(x && typeof x === 'object' ? x : {}) };
    if (!catatan.jenis || typeof catatan.jenis !== 'object') catatan.jenis = {};
    let terakhir = -Infinity;
    let sibuk = false;
    let tertunda = false; // ada perubahan yang belum terkirim karena sedang mengirim yang lain
    const simpan = () => tulis(catatan);
    const hari = () => Math.floor((jam() + 7 * 36e5) / 864e5); // WIB, sama dengan server
    const batas = (janji) => { let j; return Promise.race([janji, new Promise((_, no) => { j = setTimeout(() => no(new Error('lama')), lama); })]).finally(() => clearTimeout(j)); };
    /** nyala, mati, pasang (iPhone: harus dari Layar Utama), luar (browser di dalam aplikasi lain), blokir, atau tidak. */
    function status() {
      if (!ada) return 'tidak';
      if (luar) return 'luar';
      if (ios && !terpasang()) return 'pasang';
      if (!dukung()) return 'tidak';
      if (izin() === 'denied') return 'blokir';
      return catatan.mau && izin() === 'granted' ? 'nyala' : 'mati';
    }
    async function daftarkan(isi) {
      let alat = await batas(langganan());
      if (!alat) {
        const r = await kirim({ aksi: 'notifKunci' });
        if (!r.kunci) return { gagal: r.gagal || 'server' };
        alat = await batas(pasang(r.kunci));
      }
      const ultah = catatan.ultah && !catatan.ultah.selesai ? { nama: catatan.ultah.nama, hari: catatan.ultah.hari } : null;
      const r = await kirim({ aksi: 'notifPasang', alat: alat.toJSON ? alat.toJSON() : alat, jenis: Object.fromEntries(JENIS.map((j) => [j, catatan.jenis[j] !== false])), ultah, ...isi });
      if (r.gagal) return r;
      terakhir = jam();
      return { ok: true };
    }
    const sendiri = async (kerja) => {
      if (sibuk) return { gagal: 'sibuk' };
      sibuk = true;
      try { return await kerja(); } catch (e) { return { gagal: e.message === 'lama' ? 'server' : 'browser' }; } finally { sibuk = false; }
    };
    return {
      JENIS,
      status,
      sibuk: () => sibuk,
      pernah: () => catatan.pernah,
      mau: (j) => catatan.jenis[j] !== false,
      /** Harus dipanggil langsung dari tap, karena browser hanya mau bertanya saat itu. */
      nyalakan(isi) {
        const tanya = minta();
        return sendiri(async () => {
          if (await tanya !== 'granted') return { gagal: 'izin' };
          const r = await daftarkan(isi);
          if (r.ok) { catatan.mau = catatan.pernah = true; simpan(); }
          return r;
        });
      },
      matikan: () => sendiri(async () => {
        catatan.mau = false;
        catatan.pernah = true;
        simpan();
        const alat = await batas(langganan());
        if (!alat) return { ok: true };
        await kirim({ aksi: 'notifMati', endpoint: alat.endpoint });
        await alat.unsubscribe();
        return { ok: true };
      }),
      async ganti(j, isi) {
        if (!JENIS.includes(j)) return { gagal: 'data' };
        const dulu = catatan.jenis[j] !== false;
        catatan.jenis[j] = !dulu;
        const r = await sendiri(() => daftarkan(isi));
        if (r.gagal) catatan.jenis[j] = dulu;
        simpan();
        return r;
      },
      /** Memberi tahu server bahwa pemain baru saja main. paksa = ada yang berubah, jangan tunggu jedanya. */
      async segar(isi, paksa = false) {
        if (status() !== 'nyala' || (!paksa && !tertunda && jam() - terakhir < JEDA)) return;
        if (sibuk) { tertunda = tertunda || paksa; return; } // dicoba lagi di putaran berikutnya
        tertunda = false;
        terakhir = jam();
        await sendiri(() => daftarkan(isi));
      },
      /** Langganan yang ulang tahun hari ini, atau ''. nama = langganan yang ada sekarang; harinya direncanakan 5 sampai 8 hari ke depan. */
      ultah(nama) {
        if (status() !== 'nyala' || catatan.jenis.ultah === false) return { siapa: '', baru: false };
        const u = catatan.ultah;
        const h = hari();
        if (u && u.hari >= h && u.hari <= h + 8 && (u.selesai || nama.includes(u.nama))) return { siapa: u.hari === h && !u.selesai ? u.nama : '', baru: false };
        if (!nama.length) return { siapa: '', baru: false };
        const lain = nama.filter((n) => !u || n !== u.nama);
        const dari = lain.length ? lain : nama;
        catatan.ultah = { nama: dari[Math.floor(acak() * dari.length)], hari: h + 5 + Math.floor(acak() * 4) };
        simpan();
        return { siapa: '', baru: true };
      },
      ultahSelesai() { if (catatan.ultah) { catatan.ultah.selesai = true; simpan(); } },
    };
  }
  buat.GAMBAR = {
    kabar: '<svg aria-hidden="true" width="260" height="160" viewBox="0 0 260 160"><g stroke="#25263c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none"><path fill="#ffad45" d="M67 125Q66 74 104 70Q145 70 146 125Z"/><path fill="#fff6df" stroke="none" d="M86 120Q91 80 106 87Q120 83 127 120Z"/><path fill="#169783" d="M74 80Q101 92 137 79L134 92Q108 102 77 93Z"/><circle cx="106" cy="98" r="7" fill="#ffca47"/><path d="M103 99h6m-3 1v4" stroke-width="2"/><rect x="14" y="119" width="232" height="36" rx="9" fill="#12575b"/><path d="M25 139v6h210v-6" stroke="#35a59b"/><rect x="6" y="115" width="248" height="16" rx="8" fill="#ed9140"/><path d="M14 120h230" stroke="#ffda86" stroke-width="5"/><path fill="#ffad45" d="M82 85Q64 70 43 81L48 100Q60 96 67 103"/><path fill="#fff6df" d="M58 97Q60 82 50 79C40 76 29 83 32 94Q33 98 38 96L50 95Z"/><path d="M39 87v5m7-5v5" stroke-width="2"/><path fill="#ffca47" d="M39 103V96H34Q30 95 33 92H50Q53 95 49 96H44V103Z"/><path fill="#ffca47" d="M18 116Q21 98 41 98Q61 98 64 116Z"/><path d="M26 110q3-6 11-7" stroke="#fff6df" stroke-width="4"/><rect x="14" y="114" width="54" height="7" rx="3.5" fill="#eb5260"/><path d="M20 78Q12 83 13 92M14 70Q4 77 5 87M29 72l-4-9M38 70l2-9" stroke="#eb5260" stroke-width="4"/><path fill="#ffad45" d="M129 85Q151 84 150 112L127 114L125 104"/><path fill="#fff6df" d="M125 119C119 115 124 104 133 104Q151 101 151 115Q151 123 125 119Z"/><path d="M132 114v5m8-5v5" stroke-width="2"/><g transform="translate(42 1) scale(1.1)"><path fill="#ffad45" d="M20 43Q15 26 20 13Q30 12 43 24Q55 20 70 23Q81 10 93 9Q98 21 95 40C116 66 94 82 58 82S-1 69 20 43Z"/><g stroke="none"><path fill="#f68072" d="M24 36L23 19L36 28ZM77 26L90 15L90 34Z"/><path fill="#dc6525" d="M43 25l5 11q4 3 2-12l5-1 2 14q3 7 6-14l6 1q-2 16 2 12l5-9-6-4q-15-3-27 2M15 53l14 2-14 4M16 64l13-3-9 8M100 52l-13 3 14 3M99 64l-12-3 9 8"/><path fill="#fff6df" d="M19 67Q33 69 42 61Q57 52 72 61Q80 69 96 67C84 85 32 85 19 67"/><g fill="#25263c"><ellipse cx="39" cy="51" rx="6.5" ry="8"/><ellipse cx="75" cy="51" rx="6.5" ry="8"/><path d="M53 59Q57 57 61 59Q57 67 53 59"/></g><g fill="white"><circle cx="37" cy="48" r="2.4"/><circle cx="73" cy="48" r="2.4"/></g><path fill="#eb5260" d="M52 66Q57 80 62 66Z" stroke="#25263c" stroke-width="2"/></g><path d="M48 64q4 5 9-2 5 7 9 2" stroke-width="2.4"/><path d="M31 62h5m42 0h5" stroke="#fa806b" stroke-width="4"/></g><g transform="rotate(8 197 89)"><rect x="174" y="53" width="46" height="66" rx="9" fill="#12575b"/><rect x="179" y="58" width="36" height="55" rx="5" fill="#8bf5e3" stroke-width="2"/><path d="M192 62h10m-11 46h12"/><path d="M185 91l10-12m-10 22 19-22" stroke="#fff" stroke-width="4"/></g><path fill="#eb5260" d="M200 57Q178 55 178 33Q178 10 211 10Q244 10 244 33Q244 55 217 57L198 69Z"/><g fill="#fff6df" stroke="none"><ellipse cx="198" cy="32" rx="3.6" ry="5" transform="rotate(-25 198 32)"/><ellipse cx="206" cy="25" rx="3.6" ry="5"/><ellipse cx="216" cy="25" rx="3.6" ry="5"/><ellipse cx="224" cy="32" rx="3.6" ry="5" transform="rotate(25 224 32)"/><path d="M201 42Q211 23 221 42Q223 49 211 46Q199 49 201 42"/></g><path d="M161 40l7 4m-9 12 8-1m64 21 9-5m-9 14 11 2" stroke="#ffb120" stroke-width="4"/></g></svg>',
    langkah1: '<svg aria-hidden="true" width="120" height="96" viewBox="0 0 120 96"><g stroke="#25263c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none"><rect x="6" y="5" width="108" height="86" rx="17" fill="#25263c" stroke-width="0"/><rect x="9" y="8" width="102" height="79" rx="14" fill="#fff" stroke-width="1"/><rect x="17" y="14" width="86" height="17" rx="8" fill="#e6ebee" stroke-width="0"/><rect x="39" y="21" width="42" height="4" rx="2" fill="#a2adb8" stroke-width="0"/><path d="M93 19a4 4 0 1 0 0 6m0-9v4h-4M26 19v7m-3-4h6" fill="none" stroke-width="2"/><path d="M10 37h100" fill="none" stroke="#d6dce1" stroke-width="2"/><path d="M23 48l-7 7 7 7m9-14 6 7-6 7M82 50q5-3 9 0v12q-5-3-9 0zM91 50q4-3 9 0v12q-4-3-9 0" fill="none" stroke="#547593" stroke-width="2.4"/><rect x="43" y="80" width="34" height="4" rx="2" fill="#25263c" stroke-width="0"/><circle cx="60" cy="54" r="20" fill="#fff6c4" stroke="#ffb51b" stroke-width="5"/><path d="M54 51h-4v14h20V51h-4M60 57V41m-6 6 6-6 6 6" fill="none" stroke="#12575b" stroke-width="3.5"/></g></svg>',
    langkah2: '<svg aria-hidden="true" width="120" height="96" viewBox="0 0 120 96"><g stroke="#25263c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none"><rect x="6" y="5" width="108" height="86" rx="15" fill="#e6ebee" stroke-width="3"/><rect x="47" y="10" width="26" height="4" rx="2" fill="#a2adb8" stroke-width="0"/><rect x="12" y="19" width="96" height="65" rx="10" fill="#fff" stroke-width="0"/><rect x="19" y="27" width="33" height="5" rx="2.5" fill="#a2adb8" stroke-width="0"/><rect x="19" y="71" width="41" height="5" rx="2.5" fill="#a2adb8" stroke-width="0"/><rect x="77" y="25" width="14" height="8" rx="3" fill="#a2adb8" stroke-width="0"/><rect x="77" y="69" width="14" height="8" rx="3" fill="#a2adb8" stroke-width="0"/><rect x="12" y="39" width="96" height="25" rx="3" fill="#fff0ad" stroke-width="0"/><rect x="19" y="49" width="47" height="5" rx="2.5" fill="#12575b" stroke-width="0"/><circle cx="86" cy="51" r="17" fill="#fff6c4" stroke="#ffb51b" stroke-width="5"/><rect x="77" y="42" width="18" height="18" rx="4" fill="#fff" stroke-width="2.8"/><path d="M86 46v10m-5-5h10" fill="none" /><path d="M99 32l4-7m2 13 8-4" fill="none" stroke="#eb5260"/></g></svg>',
    langkah3: '<svg aria-hidden="true" width="120" height="96" viewBox="0 0 120 96"><g stroke="#25263c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none"><rect x="15" y="3" width="90" height="90" rx="16" fill="#eff4f5" stroke-width="3"/><rect x="48" y="8" width="24" height="5" rx="3" fill="#25263c" stroke-width="0"/><rect x="23" y="18" width="17" height="17" rx="5" fill="#a2adb8" stroke-width="0"/><rect x="49" y="18" width="17" height="17" rx="5" fill="#a2adb8" stroke-width="0"/><rect x="75" y="18" width="17" height="17" rx="5" fill="#a2adb8" stroke-width="0"/><rect x="23" y="40" width="17" height="17" rx="5" fill="#a2adb8" stroke-width="0"/><rect x="49" y="40" width="17" height="17" rx="5" fill="#a2adb8" stroke-width="0"/><rect x="23" y="62" width="17" height="17" rx="5" fill="#a2adb8" stroke-width="0"/><rect x="49" y="62" width="17" height="17" rx="5" fill="#a2adb8" stroke-width="0"/><rect x="75" y="62" width="17" height="17" rx="5" fill="#a2adb8" stroke-width="0"/><circle cx="83" cy="49" r="22" fill="#fff6c4" stroke="#ffb51b" stroke-width="5"/><rect x="67" y="33" width="32" height="32" rx="8" fill="#12575b" stroke-width="0"/><path d="M71 48q-2-7 1-11 4 0 8 4h6q4-4 8-4 2 5 1 11c5 18-29 18-24 0Z" fill="#ffad45" stroke-width="2"/><path d="M73 54q6 1 10-4 5 5 10 4-9 11-20 0" fill="#fff6df" stroke="none"/><path d="M78 49h.1m10 0h.1m-6 5 1 1 1-1" fill="none" stroke-width="2.8"/><rect x="45" y="84" width="30" height="4" rx="2" fill="#25263c" stroke-width="0"/><path d="M95 22l4-7m2 13 9-4m-5 13 7 2" fill="none" stroke="#eb5260"/></g></svg>',
  };
  buat.JENIS = JENIS;
  return buat;
});
