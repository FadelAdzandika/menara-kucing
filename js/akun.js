/*
 * Akun: membawa hotel ke perangkat lain lewat nickname dan password. Servernya api/akun.js, layarnya di ui.js.
 * Game tetap jalan penuh tanpa akun dan tanpa internet; akun hanya salinan dari simpanan di perangkat.
 * rev = simpanan akun terakhir yang dikenal perangkat ini. kotor = pemain sudah bermain sejak itu.
 */
(function (root, factory) {
  const buat = factory();
  if (typeof module === 'object' && module.exports) { module.exports = buat; return; }
  const web = /^https?:$/.test(location.protocol) && window.top === window; // game yang ditanam di halaman lain tidak punya servernya
  const KEY = 'menara-meong-akun';
  root.Akun = Object.freeze(buat({
    ada: web,
    versi: () => window.Kabar[0].versi,
    baca() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } },
    tulis(isi) { try { if (isi) localStorage.setItem(KEY, JSON.stringify(isi)); else localStorage.removeItem(KEY); } catch (e) { /* penyimpanan diblokir: akun hanya berlaku sampai halaman ditutup */ } },
    baruId: () => Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => (b % 36).toString(36)).join(''),
    alat: {
      baca() { try { return localStorage.getItem('menara-meong-alat'); } catch (e) { return null; } },
      tulis(id) { try { localStorage.setItem('menara-meong-alat', id); } catch (e) { /* berlaku sampai halaman ditutup */ } },
    },
    async umum(baru) {
      try { const r = await fetch('api/akun' + (baru ? '?baru=' + Date.now() : ''), { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch (e) { return null; }
    },
    async kirim(isi) {
      const body = JSON.stringify(isi);
      const batal = new AbortController();
      const jam = setTimeout(() => batal.abort(), 15e3);
      try {
        // keepalive: tetap terkirim walaupun gamenya langsung ditutup. Browser membatasinya 64 KB.
        const r = await fetch('api/akun', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: batal.signal, keepalive: body.length < 60000, cache: 'no-store' });
        const jawab = await r.json().catch(() => null);
        if (!jawab) return { gagal: 'server' };
        return r.ok || jawab.gagal ? jawab : { gagal: 'server' };
      } catch (e) { return { gagal: 'internet' }; } finally { clearTimeout(jam); }
    },
  }));
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  return function buat({ ada, baca, tulis, kirim: kirimPolos, umum = async () => null, versi = () => '', jam = Date.now, baruId = () => '', alat = { baca: () => null, tulis() {} } }) {
    let diingat = null; // cadangan kalau browser memblokir penyimpanan
    let sibuk = false;
    let ganti = 0; // bertambah tiap kali pemain berbuat sesuatu
    let pilihan = null; // isi akun yang menunggu diputuskan: { data, rev, at }

    // Selisih jam server dengan jam HP. Beda beberapa menit dianggap wajar (jawaban server juga bisa berumur semenit).
    const WAJAR = 3 * 60e3;
    let geser = 0;
    let pasti = false; // jam server sudah pernah diterima selama game terbuka
    const terimaJam = (x) => { if (!Number.isFinite(x) || x < 1.7e12) return; const beda = x - jam(); geser = Math.abs(beda) > WAJAR ? beda : 0; pasti = true; };

    let suratUmum = []; // untuk semua pemain, juga yang tanpa akun
    let suratku = []; // hanya untuk akun ini
    const polling = (x) => {
      if (!Array.isArray(x.pilihan) || x.pilihan.length < 2 || x.pilihan.length > 4 || !x.pilihan.every((y) => typeof y === 'string')) return {};
      return { pilihan: x.pilihan.slice(), hasil: hitungan(x.hasil, x.pilihan.length) };
    };
    const hitungan = (hasil, n) => Array.from({ length: n }, (_, i) => Math.max(0, Math.floor(Number(Array.isArray(hasil) ? hasil[i] : 0)) || 0));
    let kodeAlat = ''; // kode acak perangkat ini, supaya satu perangkat satu suara
    const alatIni = () => {
      if (!kodeAlat) { kodeAlat = alat.baca() || ''; if (!/^[a-z0-9]{12,40}$/.test(kodeAlat)) { kodeAlat = baruId(); alat.tulis(kodeAlat); } }
      return kodeAlat;
    };
    // Kode perangkat ikut dikirim di aksi ini, supaya admin bisa memblokir akun beserta HP-nya.
    const BERALAT = ['daftar', 'masuk', 'pulih', 'simpan', 'ambil', 'perangkat'];
    let kunci = null; // { sebab, nama } kalau perangkat ini diblokir
    async function kirim(isi) {
      const id = BERALAT.includes(isi.aksi) ? alatIni() : '';
      const r = await kirimPolos(id ? { ...isi, alat: id } : isi);
      if (r.gagal === 'hpblokir') kunci = { sebab: String(r.sebab), nama: NAMA.test(r.nama) ? r.nama : '' };
      else if (id && !r.gagal) kunci = null;
      return r;
    }
    /** Isinya datang dari luar, jadi bentuknya dirapikan sebelum dipakai layar. */
    const rapi = (daftar) => (Array.isArray(daftar) ? daftar : []).filter((x) => x && /^[a-z0-9]{8,20}$/.test(x.id) && typeof x.judul === 'string' && x.sampai > 0)
      .map((x) => ({ ...polling(x), id: String(x.id), judul: x.judul, isi: String(x.isi || ''), koin: Number(x.koin) || 0, hati: Number(x.hati) || 0, baju: String(x.baju || ''), at: Number(x.at) || 0, sampai: Number(x.sampai) }));
    const NAMA = /^[A-Za-z0-9_]{3,16}$/;
    let teman = null; // null = belum pernah dimuat
    let ajakan = 0; // ajakan berteman yang menunggu
    let ikan = []; // [nama, hari] titipan dari teman
    let tos = []; // [nama, hari] tos dari teman
    let hari = 0; // hari menurut server
    let sudahTos = true; // sudah menyapa kucing teman hari ini
    const kiriman = (isi) => (Array.isArray(isi) ? isi : []).filter((x) => Array.isArray(x) && NAMA.test(x[0]) && Number.isInteger(x[1])).map((x) => [String(x[0]), x[1]]);
    const kabarTeman = (r) => {
      ajakan = Math.max(0, Math.floor(Number(r.ajakan)) || 0);
      ikan = kiriman(r.ikan);
      tos = kiriman(r.tos);
      hari = Number.isInteger(r.hari) ? r.hari : 0;
      sudahTos = !hari || Boolean(r.sudahTos);
    };
    const angkaSaja = (x) => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).filter((y) => Number.isInteger(y[1]) && y[1] > 0));
    let temanSaat = -Infinity; // kapan daftarnya terakhir dimuat
    const rapiTeman = (daftar) => (Array.isArray(daftar) ? daftar : []).filter((x) => x && NAMA.test(x.nama) && ['y', 'k', 'm'].includes(x.status))
      .map((x) => ({ nama: String(x.nama), status: x.status, level: Number(x.level) || 1, lantai: Number(x.lantai) || 1, rupa: x.rupa && typeof x.rupa === 'object' ? x.rupa : {}, rekor: angkaSaja(x.rekor), dititipi: Boolean(x.dititipi) }))
      .sort((a, b) => a.nama.localeCompare(b.nama));
    const lupaTeman = () => { teman = null; ajakan = 0; ikan = []; tos = []; hari = 0; sudahTos = true; };
    /** Akun yang diblokir tetap diingat, jadi begitu blokirnya dibuka semuanya jalan lagi tanpa masuk ulang. */
    const catatBlokir = (r) => { const isi = siapa(); const x = r.gagal === 'blokir' ? String(r.sebab) : r.gagal ? null : ''; if (isi && x !== null && (isi.blokir || '') !== x) ubah({ blokir: x }); };
    const titipan = (r) => { if (r.surat) suratku = rapi(r.surat); if (r.teman) kabarTeman(r.teman); };

    const siapa = () => {
      const isi = baca() || diingat;
      return isi && typeof isi.token === 'string' && /^[A-Za-z0-9_]{3,16}$/.test(isi.nama) ? isi : null;
    };
    const catat = (isi) => { diingat = isi; tulis(isi); };
    const ubah = (bagian) => { const isi = siapa(); if (isi) catat({ ...isi, ...bagian }); };
    const capBaru = () => jam().toString(36) + Math.random().toString(36).slice(2, 10);
    const masih = (token) => { const isi = siapa(); return Boolean(isi && isi.token === token); };
    const lepas = () => { pilihan = null; suratku = []; lupaTeman(); catat(null); };

    /** Satu permintaan dalam satu waktu; yang kedua diabaikan, bukan diantre. */
    const sendiri = (kerja) => async (...isi) => {
      if (sibuk) return { gagal: 'sibuk' };
      sibuk = true;
      try { return await kerja(...isi); } finally { sibuk = false; }
    };

    const terima = (r) => {
      catat({ nama: r.nama, token: r.token, rev: 0, kotor: true, cap: [], at: 0, admin: Boolean(r.admin) });
      titipan(r);
      pilihan = { data: r.data, rev: r.rev, at: r.at };
      return r;
    };

    async function simpan(data, ulang = true) {
      const isi = siapa();
      if (!isi || pilihan) return { lewat: true };
      const lama = isi.cap || []; // tanda kiriman perangkat ini yang belum pasti sampai
      const cap = capBaru();
      const saat = ganti;
      ubah({ cap: [...lama, cap].slice(-8) });
      const r = await kirim({ aksi: 'simpan', token: isi.token, rev: isi.rev, data, cap, versi: versi(), ...(isi.ganti ? { ganti: true } : {}) });
      if (!masih(isi.token)) return { lewat: true };
      catatBlokir(r);
      if (r.rev && !r.gagal) { ubah({ rev: r.rev, at: jam(), kotor: ganti !== saat, cap: [cap], ganti: false }); return { ok: true }; }
      if (r.gagal === 'sesi') { lepas(); return r; }
      if (r.gagal !== 'bentrok') { ubah({ kotor: true }); return r; }
      // Simpanan terakhir di akun ternyata kiriman perangkat ini juga, hanya jawabannya yang tidak sempat sampai.
      if (lama.includes(r.cap) && ulang) { ubah({ rev: r.rev, cap: lama }); return simpan(data, false); }
      pilihan = { data: r.data, rev: r.rev, at: r.at };
      ubah({ cap: lama });
      return r;
    }

    /** Permintaan atas nama akun ini; sesi yang sudah mati melepas akunnya. */
    async function untukku(isi) {
      const aku = siapa();
      if (!aku) return { gagal: 'sesi' };
      const r = await kirim({ ...isi, token: aku.token });
      if (!masih(aku.token)) return { gagal: 'sesi' };
      catatBlokir(r);
      if (r.gagal === 'sesi') lepas();
      return r;
    }

    return {
      ada,
      siapa,
      sibuk: () => sibuk,
      pilihan: () => pilihan,
      /** Pemain berbuat sesuatu: ada yang perlu disimpan ke akun. */
      tandai() { ganti++; const isi = siapa(); if (isi && !isi.kotor) ubah({ kotor: true }); },
      /** Hotelnya baru diganti dari kode pindahan: kenaikan koinnya memang bisa besar. */
      gantiHotel() { ubah({ ganti: true, kotor: true }); },
      kunci: () => kunci,
      /** Hasil: { ok } kalau server menjawab; sesudahnya kunci() berisi blokirnya atau null. */
      async periksaHp() { if (!ada) return {}; const r = await kirim({ aksi: 'perangkat' }); return { ok: !r.gagal || r.gagal === 'hpblokir' }; },
      daftar: sendiri(async (nama, sandi, data) => {
        const cap = capBaru();
        const r = await kirim({ aksi: 'daftar', nama, sandi, data, cap, versi: versi() });
        if (!r.gagal) { pilihan = null; suratku = []; catat({ nama: r.nama, token: r.token, rev: r.rev, kotor: false, cap: [cap], at: jam() }); }
        return r;
      }),
      masuk: sendiri(async (nama, sandi) => { const r = await kirim({ aksi: 'masuk', nama, sandi }); return r.gagal ? r : terima(r); }),
      pulih: sendiri(async (nama, kode, sandi) => { const r = await kirim({ aksi: 'pulih', nama, kode, sandi }); return r.gagal ? r : terima(r); }),
      simpan: sendiri((data) => simpan(data)),
      /** Melihat apakah perangkat lain sudah menyimpan. Hasil: { sama } atau { muat } (aman langsung dipakai) atau { gagal: 'bentrok' }. */
      cek: sendiri(async () => {
        const isi = siapa();
        if (!isi) return { lewat: true };
        if (pilihan) return { gagal: 'bentrok' };
        const r = await kirim({ aksi: 'ambil', token: isi.token, rev: isi.rev });
        if (!masih(isi.token)) return { lewat: true };
        catatBlokir(r);
        if (r.gagal === 'sesi') lepas();
        if (r.gagal) return r;
        terimaJam(r.jam);
        titipan(r);
        if (Boolean(isi.admin) !== Boolean(r.admin)) ubah({ admin: Boolean(r.admin) });
        if (r.sama) return { sama: true };
        if ((isi.cap || []).includes(r.cap)) { ubah({ rev: r.rev }); return { sama: true }; }
        pilihan = { data: r.data, rev: r.rev, at: r.at };
        return isi.kotor ? { gagal: 'bentrok' } : { muat: true };
      }),
      /** Mengambil surat untuk semua pemain. Gagal = yang lama tetap dipakai. */
      /** baru = lewati simpanan sementara di Vercel, supaya surat yang barusan dikirim langsung terlihat. */
      async tengok(baru = false) { if (!ada) return; const r = await umum(baru); if (!r) return; suratUmum = rapi(Array.isArray(r) ? r : r.surat); terimaJam(r.jam); },
      /** Waktu sekarang menurut server kalau sudah diketahui, kalau belum menurut HP. */
      waktu: () => jam() + geser,
      jamPasti: () => pasti,
      surat: () => [...suratku, ...suratUmum].filter((x) => x.sampai > jam() + geser).sort((a, b) => b.at - a.at),
      teman: () => teman,
      temanBasi: () => !teman || jam() - temanSaat > 3 * 60e3,
      ajakan: () => ajakan,
      ikan: () => ikan,
      tos: () => tos,
      hari: () => hari,
      sudahTos: () => sudahTos,
      async muatTeman() {
        const r = await untukku({ aksi: 'teman' });
        if (!r.gagal) { teman = rapiTeman(r.teman); temanSaat = jam(); kabarTeman(r); }
        return r;
      },
      /** aksi: temanAjak, temanLepas, temanKunjung, temanIkan, temanTos. Daftar di layar langsung disesuaikan kalau berhasil. */
      async urusTeman(aksi, nama) {
        const r = await untukku({ aksi, nama });
        if (!r.gagal && aksi === 'temanTos') sudahTos = true;
        if (r.gagal || !teman) return r;
        const sama = (x) => x.nama.toLowerCase() === nama.toLowerCase();
        if (aksi === 'temanLepas') { teman = teman.filter((x) => !sama(x)); ajakan = teman.filter((x) => x.status === 'm').length; }
        if (aksi === 'temanIkan') teman.filter(sama).forEach((x) => { x.dititipi = true; });
        return r;
      },
      idBaru: baruId,
      async saran(isi) {
        const aku = siapa();
        if (!aku) return { gagal: 'sesi' };
        const r = await kirim({ aksi: 'saran', token: aku.token, versi: versi(), ...isi });
        if (r.gagal === 'sesi' && masih(aku.token)) lepas();
        return r;
      },
      /** Hasil: { pilihan, hasil }. pilihan = yang tercatat di server, bisa berbeda kalau akun ini sudah memilih di perangkat lain. */
      async pilih(id, pilihan) {
        const aku = siapa();
        const r = await kirim({ aksi: 'pilih', id, pilihan, pemilih: alatIni(), ...(aku ? { token: aku.token } : {}) });
        const surat = suratUmum.find((x) => x.id === id);
        if (!r.gagal && surat && surat.pilihan) surat.hasil = hitungan(r.hasil, surat.pilihan.length);
        return r;
      },
      /** Hotel di akun menggantikan yang di perangkat ini. */
      pakaiAkun() {
        const p = pilihan;
        if (!p) return null;
        pilihan = null;
        ubah({ rev: p.rev, kotor: false, cap: [], at: p.at || jam() });
        return p.data;
      },
      /** Hotel di perangkat ini yang menang; panggil simpan() sesudahnya. */
      pakaiSini() {
        if (!pilihan) return;
        ubah({ rev: pilihan.rev, kotor: true, cap: [], ganti: true });
        pilihan = null;
      },
      async keluar() {
        const isi = siapa();
        lepas();
        if (isi) await kirim({ aksi: 'keluar', token: isi.token });
      },
      hapus: sendiri(async (sandi) => {
        const isi = siapa();
        if (!isi) return { gagal: 'sesi' };
        const r = await kirim({ aksi: 'hapus', token: isi.token, sandi });
        if (!r.gagal || r.gagal === 'sesi') lepas();
        return r;
      }),
    };
  };
});
